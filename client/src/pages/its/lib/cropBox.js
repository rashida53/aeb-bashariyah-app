const ALPHA_THRESHOLD = 128;

const findHeadTop = (alphaCanvas, analysis) => {
    const { width } = alphaCanvas;
    const faceWidth = analysis.faceBox.right - analysis.faceBox.left;
    const left = Math.max(0, Math.floor(analysis.faceBox.left - faceWidth * 0.1));
    const right = Math.min(width - 1, Math.ceil(analysis.faceBox.right + faceWidth * 0.1));
    const bottom = Math.max(1, Math.floor(analysis.foreheadY));
    const { data } = alphaCanvas.getContext('2d').getImageData(left, 0, right - left + 1, bottom);
    const rowWidth = right - left + 1;
    const minPixelsPerRow = Math.max(2, Math.round(rowWidth * 0.02));

    for (let y = 0; y < bottom; y += 1) {
        let solid = 0;
        for (let x = 0; x < rowWidth; x += 1) {
            if (data[(y * rowWidth + x) * 4 + 3] >= ALPHA_THRESHOLD) solid += 1;
        }
        if (solid >= minPixelsPerRow) return y;
    }
    return analysis.foreheadY;
};

export const computeCropBox = (cutoutCanvas, analysis, spec) => {
    const headTop = findHeadTop(cutoutCanvas, analysis);

    if (headTop <= 2) {
        return {
            ok: false,
            problem: 'Your topi/rida is too close to the top edge. Hold the camera slightly further back.',
        };
    }

    const headHeight = analysis.chinY - headTop;
    if (headHeight < spec.minHeadHeightPx) {
        return { ok: false, problem: 'Your face is too small in the photo. Move a little closer to the camera.' };
    }

    const cropHeight = headHeight / spec.headHeightRatio;
    const cropWidth = cropHeight * spec.aspectRatio;
    const cropTop = headTop - cropHeight * spec.headTopMarginRatio;
    const cropLeft = analysis.centerX - cropWidth / 2;

    if (cropTop + cropHeight > cutoutCanvas.height + cropHeight * 0.02) {
        return {
            ok: false,
            problem: 'Your chin and neck are too close to the bottom edge. Hold the camera slightly further back.',
        };
    }

    return {
        ok: true,
        cropBox: { cropLeft, cropTop, cropWidth, cropHeight },
        headTop,
    };
};
