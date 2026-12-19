const widthMm = 25;
const heightMm = 30;
const dpi = 300;
const mmPerInch = 25.4;

const targetWidthPx = Math.round((widthMm / mmPerInch) * dpi);
const targetHeightPx = Math.round((heightMm / mmPerInch) * dpi);

module.exports = {
    widthMm,
    heightMm,
    dpi,
    targetWidthPx,
    targetHeightPx,
    aspectRatio: targetWidthPx / targetHeightPx,
    backgroundColorHex: '#D3D3D3',
    maxFileSizeBytes: 500 * 1024,
    maxUploadBytes: 10 * 1024 * 1024,
    headHeightRatio: 0.85,
    headTopMarginRatio: 0.04,
    minHeadHeightPx: 300,
    maxYawDegrees: 12,
    maxPitchDegrees: 12,
    maxRollDegrees: 8,
    minEyeAspectRatio: 0.18,
    minColorfulness: 4,
    workingMaxDimensionPx: 1280,
    backgroundRemovalModel: 'isnet_fp16',
    jpegQualityMin: 40,
    jpegQualityMax: 95,
    jpegSearchIterations: 7,
};
