import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

const MEDIAPIPE_VERSION = '1.5.0';
const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
const MODEL_URL =
    'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

const LANDMARK = {
    foreheadTop: 10,
    chin: 152,
    rightEyeOuter: 33,
    rightEyeInner: 133,
    rightEyeTop: 159,
    rightEyeBottom: 145,
    leftEyeOuter: 263,
    leftEyeInner: 362,
    leftEyeTop: 386,
    leftEyeBottom: 374,
};

let landmarkerPromise = null;

export const loadFaceLandmarker = () => {
    if (!landmarkerPromise) {
        landmarkerPromise = (async () => {
            const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
            return FaceLandmarker.createFromOptions(fileset, {
                baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
                runningMode: 'IMAGE',
                numFaces: 2,
                outputFacialTransformationMatrixes: true,
            });
        })().catch((err) => {
            landmarkerPromise = null;
            throw err;
        });
    }
    return landmarkerPromise;
};

const toDegrees = (radians) => (radians * 180) / Math.PI;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const eyeAspectRatio = (points, outer, inner, top, bottom) =>
    distance(points[top], points[bottom]) / distance(points[outer], points[inner]);

const headPoseFromMatrix = (matrix) => {
    const m = matrix.data;
    const r = (row, col) => m[col * 4 + row];
    return {
        pitch: toDegrees(Math.atan2(r(2, 1), r(2, 2))),
        yaw: toDegrees(Math.atan2(-r(2, 0), Math.hypot(r(2, 1), r(2, 2)))),
    };
};

export const analyzeFace = (landmarker, source, spec) => {
    const width = source.videoWidth || source.width;
    const height = source.videoHeight || source.height;
    const result = landmarker.detect(source);
    const faces = result.faceLandmarks || [];

    if (faces.length === 0) {
        return { ok: false, faceCount: 0, problems: ['No face found. Face the camera in good, even light.'] };
    }
    if (faces.length > 1) {
        return { ok: false, faceCount: faces.length, problems: ['More than one face found. Only you should be in the photo.'] };
    }

    const points = faces[0].map((p) => ({ x: p.x * width, y: p.y * height }));
    const problems = [];

    const rightEar = eyeAspectRatio(points, LANDMARK.rightEyeOuter, LANDMARK.rightEyeInner, LANDMARK.rightEyeTop, LANDMARK.rightEyeBottom);
    const leftEar = eyeAspectRatio(points, LANDMARK.leftEyeOuter, LANDMARK.leftEyeInner, LANDMARK.leftEyeTop, LANDMARK.leftEyeBottom);
    const eyeOpenness = Math.min(rightEar, leftEar);
    if (eyeOpenness < spec.minEyeAspectRatio) {
        problems.push('Keep both eyes open.');
    }

    const eyeLine = {
        x: points[LANDMARK.leftEyeOuter].x - points[LANDMARK.rightEyeOuter].x,
        y: points[LANDMARK.leftEyeOuter].y - points[LANDMARK.rightEyeOuter].y,
    };
    const roll = toDegrees(Math.atan2(eyeLine.y, eyeLine.x));

    const matrix = result.facialTransformationMatrixes && result.facialTransformationMatrixes[0];
    const { yaw, pitch } = matrix ? headPoseFromMatrix(matrix) : { yaw: 0, pitch: 0 };

    if (Math.abs(yaw) > spec.maxYawDegrees) {
        problems.push('Turn to face the camera directly, not to the side.');
    }
    if (Math.abs(pitch) > spec.maxPitchDegrees) {
        problems.push('Hold your head level. Don\u2019t look up or down.');
    }
    if (Math.abs(roll) > spec.maxRollDegrees) {
        problems.push('Keep your head straight, not tilted.');
    }

    const xs = points.map((p) => p.x);
    const faceBox = {
        left: Math.min(...xs),
        right: Math.max(...xs),
        top: points[LANDMARK.foreheadTop].y,
        bottom: points[LANDMARK.chin].y,
    };

    return {
        ok: problems.length === 0,
        faceCount: 1,
        problems,
        pose: { yaw, pitch, roll },
        eyeOpenness,
        faceBox,
        chinY: points[LANDMARK.chin].y,
        foreheadY: points[LANDMARK.foreheadTop].y,
        centerX: (faceBox.left + faceBox.right) / 2,
        width,
        height,
    };
};

export const liveHint = (analysis) => {
    if (analysis.faceCount !== 1) return analysis.problems[0];
    const faceHeightRatio = (analysis.faceBox.bottom - analysis.faceBox.top) / analysis.height;
    const offCenter = Math.abs(analysis.centerX / analysis.width - 0.5);
    if (faceHeightRatio < 0.22) return 'Move a little closer.';
    if (faceHeightRatio > 0.5) return 'Move back so your whole topi/rida and shoulders fit.';
    if (offCenter > 0.12) return 'Center your face in the outline.';
    if (analysis.problems.length > 0) return analysis.problems[0];
    return null;
};
