import React, { useEffect, useRef, useState } from 'react';
import { analyzeFace, liveHint, loadFaceLandmarker } from '../lib/faceCheck';
import { videoFrameToCanvas } from '../lib/imageUtils';

const HINT_INTERVAL_MS = 400;
const BACK = 'environment';
const FRONT = 'user';

export default function CameraCapture({ spec, onCapture, onCancel, onError }) {
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const [ready, setReady] = useState(false);
    const [hint, setHint] = useState('Starting camera...');
    const [aligned, setAligned] = useState(false);
    const [facing, setFacing] = useState(BACK);
    const [canSwitch, setCanSwitch] = useState(false);

    useEffect(() => {
        let cancelled = false;
        setReady(false);
        setAligned(false);
        setHint('Starting camera...');

        const start = async () => {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                onError('This browser cannot open the camera. Try Chrome or Safari on your phone.');
                return;
            }
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 1600 } },
                    audio: false,
                });
                if (cancelled) {
                    stream.getTracks().forEach((t) => t.stop());
                    return;
                }
                streamRef.current = stream;
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
                setReady(true);
                setHint('Line up the face and topi/rida with the outline.');
                const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
                if (!cancelled) setCanSwitch(devices.filter((d) => d.kind === 'videoinput').length > 1);
            } catch (err) {
                const denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
                onError(
                    denied
                        ? 'Camera access was blocked. Allow the camera for this site in your browser settings, then tap Retake.'
                        : 'The camera could not be started. Close any other app using the camera, then tap Retake.'
                );
            }
        };

        start();

        return () => {
            cancelled = true;
            if (streamRef.current) {
                streamRef.current.getTracks().forEach((t) => t.stop());
                streamRef.current = null;
            }
        };
    }, [facing, onError]);

    useEffect(() => {
        if (!ready) return undefined;
        let stopped = false;
        let timer = null;

        const tick = async () => {
            try {
                const landmarker = await loadFaceLandmarker();
                if (stopped || !videoRef.current) return;
                const analysis = analyzeFace(landmarker, videoRef.current, spec);
                const message = liveHint(analysis);
                setHint(message || 'Looks good. Hold still and tap Capture.');
                setAligned(!message);
            } catch {
                setHint('Line up the face and topi/rida with the outline.');
            }
            if (!stopped) timer = setTimeout(tick, HINT_INTERVAL_MS);
        };

        tick();
        return () => {
            stopped = true;
            clearTimeout(timer);
        };
    }, [ready, spec]);

    const capture = () => {
        const canvas = videoFrameToCanvas(videoRef.current);
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
        }
        onCapture(canvas);
    };

    const switchCamera = () => setFacing((f) => (f === BACK ? FRONT : BACK));

    return (
        <div className="itsCamera">
            <div className="itsCameraFrame">
                <video
                    ref={videoRef}
                    className={`itsCameraVideo ${facing === FRONT ? 'mirrored' : ''}`}
                    playsInline
                    muted
                />
                <svg className={`itsGuide ${aligned ? 'aligned' : ''}`} viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                    <path d="M50 14 C33 14 27 27 27 44 C27 62 37 76 50 76 C63 76 73 62 73 44 C73 27 67 14 50 14 Z" />
                    <path d="M14 125 C16 100 30 90 42 86 M58 86 C70 90 84 100 86 125" />
                </svg>
            </div>
            <p className={`itsHint ${aligned ? 'aligned' : ''}`} role="status" aria-live="polite">{hint}</p>
            <div className="itsActions">
                <button type="button" className="btnPrimary" onClick={capture} disabled={!ready}>
                    Capture
                </button>
                {canSwitch && (
                    <button type="button" className="btnSecondary" onClick={switchCamera} disabled={!ready}>
                        {facing === BACK ? 'Switch to Front Camera' : 'Switch to Back Camera'}
                    </button>
                )}
                <button type="button" className="btnSecondary" onClick={onCancel}>
                    Cancel
                </button>
            </div>
        </div>
    );
}
