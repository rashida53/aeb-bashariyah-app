import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useMutation } from '@apollo/client';
import Nav from '../../components/Nav';
import Auth from '../../utils/auth';
import CameraCapture from './components/CameraCapture';
import { analyzeFace, loadFaceLandmarker } from './lib/faceCheck';
import { preloadBackgroundRemoval, removeImageBackground } from './lib/backgroundRemoval';
import { computeCropBox } from './lib/cropBox';
import { blobToCanvas, canvasToBlob, downscaleCanvas, measureColorfulness } from './lib/imageUtils';
import { RECORD_DOWNLOAD } from './gql/mutations';
import './Its.css';

const STEPS = [
    { key: 'check', label: 'Checking face, eyes and head position' },
    { key: 'background', label: 'Removing background' },
    { key: 'server', label: 'Creating ITS photo' },
];

const formatKb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

const Its = () => {
    const [spec, setSpec] = useState(null);
    const [specError, setSpecError] = useState('');
    const [stage, setStage] = useState('start');
    const [step, setStep] = useState(null);
    const [progress, setProgress] = useState('');
    const [problems, setProblems] = useState([]);
    const [original, setOriginal] = useState(null);
    const [result, setResult] = useState(null);
    const [errorDetail, setErrorDetail] = useState('');
    const [recordDownload] = useMutation(RECORD_DOWNLOAD);

    const onDownload = () => {
        recordDownload().catch(() => {});
    };

    const photoFile = useMemo(() => {
        if (!result?.image) return null;
        const [header, base64] = result.image.split(',');
        const mime = (header.match(/data:([^;]+)/) || [])[1] || 'image/jpeg';
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        return new File([bytes], 'its-photo.jpg', { type: mime });
    }, [result]);

    const photoUrl = useMemo(() => (photoFile ? URL.createObjectURL(photoFile) : null), [photoFile]);

    useEffect(() => () => {
        if (photoUrl) URL.revokeObjectURL(photoUrl);
    }, [photoUrl]);

    const canShare = !!photoFile && !!navigator.canShare && navigator.canShare({ files: [photoFile] });

    const onShare = async () => {
        try {
            await navigator.share({ files: [photoFile], title: 'ITS Photo' });
            onDownload();
        } catch (err) {
            if (err?.name !== 'AbortError') {
                window.open(photoUrl, '_blank');
            }
        }
    };

    useEffect(() => {
        fetch('/api/its-spec')
            .then((res) => {
                if (!res.ok) throw new Error();
                return res.json();
            })
            .then(setSpec)
            .catch(() => setSpecError('Could not load the ITS photo settings. Refresh the page to try again.'));
    }, []);

    const warmUp = useCallback(() => {
        if (!spec) return;
        loadFaceLandmarker().catch(() => {});
        preloadBackgroundRemoval(spec.backgroundRemovalModel).catch(() => {});
    }, [spec]);

    const reject = (messages) => {
        setProblems(messages);
        setStep(null);
        setStage('rejected');
    };

    const processCanvas = async (sourceCanvas) => {
        setStage('processing');
        setProblems([]);
        setResult(null);
        setProgress('');
        setErrorDetail('');
        let phase = 'Preparing image';

        const working = downscaleCanvas(sourceCanvas, spec.workingMaxDimensionPx);
        setOriginal(working.toDataURL('image/jpeg', 0.9));

        try {
            setStep('check');
            if (measureColorfulness(working) < spec.minColorfulness) {
                return reject(['This looks like a black and white photo. ITS needs a color photo.']);
            }

            phase = 'Loading face check';
            const landmarker = await loadFaceLandmarker();
            phase = 'Checking face';
            const analysis = analyzeFace(landmarker, working, spec);
            if (!analysis.ok) {
                return reject(analysis.problems);
            }

            setStep('background');
            phase = 'Removing background';
            const inputBlob = await canvasToBlob(working, 'image/png');
            const cutoutBlob = await removeImageBackground(inputBlob, spec.backgroundRemovalModel, (key, current, total) => {
                if (key.startsWith('fetch') && total > 0) {
                    setProgress(`Downloading background model (first time only): ${Math.round((current / total) * 100)}%`);
                } else if (key.startsWith('compute')) {
                    setProgress('Separating you from the background...');
                }
            });
            setProgress('');

            phase = 'Reading background result';
            let cutoutCanvas = await blobToCanvas(cutoutBlob);
            let uploadBlob = cutoutBlob;
            if (cutoutCanvas.width !== working.width || cutoutCanvas.height !== working.height) {
                const resized = document.createElement('canvas');
                resized.width = working.width;
                resized.height = working.height;
                resized.getContext('2d').drawImage(cutoutCanvas, 0, 0, working.width, working.height);
                cutoutCanvas = resized;
                uploadBlob = await canvasToBlob(resized, 'image/png');
            }

            const crop = computeCropBox(cutoutCanvas, analysis, spec);
            if (!crop.ok) {
                return reject([crop.problem]);
            }

            setStep('server');
            phase = 'Uploading to server';
            const form = new FormData();
            form.append('cropBox', JSON.stringify(crop.cropBox));
            form.append('photo', uploadBlob, 'cutout.png');

            const res = await fetch('/api/process-photo', {
                method: 'POST',
                headers: { authorization: `Bearer ${Auth.getToken()}` },
                body: form,
            });
            const body = await res.json().catch(() => ({}));

            if (res.status === 401) {
                Auth.logout();
                return undefined;
            }
            if (!res.ok) {
                return reject([body.error || 'The photo could not be processed. Please try again.']);
            }

            setResult(body);
            setStep(null);
            setStage('result');
        } catch (err) {
            const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
            console.error(phase, err);
            setErrorDetail(`${phase} - ${message}`);
            reject([
                'Something went wrong while preparing your photo. Check your internet connection and try again.',
            ]);
        }
        return undefined;
    };

    const onCameraError = useCallback((message) => {
        setProblems([message]);
        setStage('rejected');
    }, []);

    const retake = () => {
        setStage('start');
        setProblems([]);
        setResult(null);
        setOriginal(null);
        setErrorDetail('');
    };

    const startCamera = () => {
        warmUp();
        setStage('camera');
    };

    return (
        <>
            <Nav />
            <div className="pageContainer itsPage">
                <h1>Image Tool</h1>

                {specError && <div className="formSubmitError itsBlock">{specError}</div>}

                {spec && stage === 'start' && (
                    <>
                        <div className="card itsLibas">
                            <span className="itsBadge">Libas al Anwar</span>
                            <p>
                                Wear your kurta and saya with a <strong>topi</strong> (gents, no paghri or feta), or a{' '}
                                <strong>rida</strong> with your full face visible (ladies). Kurta, saya and rida should not be
                                grey or golden.
                            </p>
                        </div>

                        <div className="card">
                            <h4>Before you take the photo</h4>
                            <ul className="itsChecklist">
                                <li>Stand in soft, even daylight. No flash, and no shadows on your face.</li>
                                <li>If you wear glasses, make sure there is no glare on the lenses.</li>
                                <li>Ask someone to take the photo with the back camera, held level with your face.</li>
                                <li>Look straight at the camera with both eyes open.</li>
                                <li>Keep your whole topi/rida and the top of your shoulders in view.</li>
                                <li>You will need a strong Internet connection, Wifi is preferred.</li>
                            </ul>
                            <div className="itsActions">
                                <button type="button" className="btnPrimary btnWithIcon" onClick={startCamera}>
                                    <svg className="btnIcon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                                        <path d="M9 4.5 7.6 6.5H5a2.5 2.5 0 0 0-2.5 2.5v8.5A2.5 2.5 0 0 0 5 20h14a2.5 2.5 0 0 0 2.5-2.5V9A2.5 2.5 0 0 0 19 6.5h-2.6L15 4.5H9Z" />
                                        <circle cx="12" cy="13" r="3.75" />
                                    </svg>
                                    Capture
                                </button>
                            </div>
                        </div>
                    </>
                )}

                {spec && stage === 'camera' && (
                    <div className="card">
                        <CameraCapture spec={spec} onCapture={processCanvas} onCancel={retake} onError={onCameraError} />
                    </div>
                )}

                {stage === 'processing' && (
                    <div className="card">
                        <ol className="itsSteps">
                            {STEPS.map((s) => {
                                const index = STEPS.findIndex((x) => x.key === step);
                                const mine = STEPS.findIndex((x) => x.key === s.key);
                                const state = mine < index ? 'done' : mine === index ? 'active' : 'todo';
                                return (
                                    <li key={s.key} className={`itsStep ${state}`}>
                                        {state === 'active' && <span className="itsSpinner" aria-hidden="true" />}
                                        {s.label}
                                    </li>
                                );
                            })}
                        </ol>
                        {progress && <p className="itsNote">{progress}</p>}
                    </div>
                )}

                {stage === 'rejected' && (
                    <div className="card">
                        <h4>Let&rsquo;s try that again</h4>
                        <ul className="itsProblems">
                            {problems.map((p) => (
                                <li key={p}>{p}</li>
                            ))}
                        </ul>
                        {errorDetail && <p className="itsErrorDetail">Details: {errorDetail}</p>}
                        <div className="itsActions">
                            <button type="button" className="btnPrimary" onClick={retake}>
                                Retake
                            </button>
                        </div>
                    </div>
                )}

                {stage === 'result' && result && (
                    <div className="card">
                        <div className="itsCompare">
                            <figure>
                                <img src={original} alt="Your original" />
                                <figcaption>Original</figcaption>
                            </figure>
                            <figure>
                                <img src={result.image} alt="ITS-ready result" className="itsFinal" />
                                <figcaption>ITS-Ready</figcaption>
                            </figure>
                        </div>
                        <div className="itsBadges">
                            <span className="itsBadge">{result.width} &times; {result.height} px</span>
                            <span className="itsBadge">{spec.widthMm} &times; {spec.heightMm} mm at {result.dpi} DPI</span>
                            <span className="itsBadge">
                                <span className="itsSwatch" style={{ backgroundColor: result.backgroundColorHex }} />
                                Light Grey {result.backgroundColorHex}
                            </span>
                            <span className="itsBadge">{formatKb(result.sizeBytes)}</span>
                        </div>
                        <div className="itsActions">
                            {canShare && (
                                <button type="button" className="btnPrimary" onClick={onShare}>
                                    Save / Share ITS Photo
                                </button>
                            )}
                            <a
                                className={`${canShare ? 'btnSecondary' : 'btnPrimary'} itsDownload`}
                                href={photoUrl || result.image}
                                download="its-photo.jpg"
                                onClick={onDownload}
                            >
                                Download ITS Photo (.jpg)
                            </a>
                            <button type="button" className="btnSecondary" onClick={retake}>
                                Retake
                            </button>
                        </div>
                    </div>
                )}

            </div>
        </>
    );
};

export default Its;
