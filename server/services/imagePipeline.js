const sharp = require('sharp');
const spec = require('../config/itsSpec');

sharp.cache(false);
sharp.concurrency(1);

class PhotoValidationError extends Error {}

const measureColorfulness = async (buffer) => {
    const { data, info } = await sharp(buffer)
        .ensureAlpha()
        .resize(64, 64, { fit: 'inside' })
        .raw()
        .toBuffer({ resolveWithObject: true });

    let total = 0;
    let counted = 0;
    for (let i = 0; i < data.length; i += info.channels) {
        if (data[i + 3] < 128) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        total += (Math.abs(r - g) + Math.abs(g - b) + Math.abs(r - b)) / 3;
        counted += 1;
    }
    return counted === 0 ? 0 : total / counted;
};

const parseCropBox = (raw, imageWidth, imageHeight) => {
    let box;
    try {
        box = typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch {
        throw new PhotoValidationError('cropBox must be valid JSON');
    }

    const fields = ['cropLeft', 'cropTop', 'cropWidth', 'cropHeight'];
    if (!box || fields.some((f) => !Number.isFinite(box[f]))) {
        throw new PhotoValidationError('cropBox needs numeric cropLeft, cropTop, cropWidth and cropHeight');
    }

    const left = Math.round(box.cropLeft);
    const top = Math.round(box.cropTop);
    const width = Math.round(box.cropWidth);
    const height = Math.round(box.cropHeight);

    if (width < 16 || height < 16) {
        throw new PhotoValidationError('cropBox is too small');
    }
    if (Math.abs(width / height - spec.aspectRatio) > 0.03) {
        throw new PhotoValidationError('cropBox does not match the ITS aspect ratio');
    }
    if (left >= imageWidth || top >= imageHeight || left + width <= 0 || top + height <= 0) {
        throw new PhotoValidationError('cropBox lies outside the image');
    }
    if (width > imageWidth * 3 || height > imageHeight * 3) {
        throw new PhotoValidationError('cropBox is far larger than the image');
    }

    return { left, top, width, height };
};

const cropWithTransparentPadding = (buffer, imageWidth, imageHeight, box) => {
    const x1 = Math.max(0, box.left);
    const y1 = Math.max(0, box.top);
    const x2 = Math.min(imageWidth, box.left + box.width);
    const y2 = Math.min(imageHeight, box.top + box.height);

    return sharp(buffer)
        .rotate()
        .ensureAlpha()
        .extract({ left: x1, top: y1, width: x2 - x1, height: y2 - y1 })
        .extend({
            top: y1 - box.top,
            left: x1 - box.left,
            bottom: box.top + box.height - y2,
            right: box.left + box.width - x2,
            background: { r: 0, g: 0, b: 0, alpha: 0 },
        });
};

const encodeJpeg = (rawPixels, info, quality) =>
    sharp(rawPixels, { raw: { width: info.width, height: info.height, channels: info.channels } })
        .withMetadata({ density: spec.dpi })
        .jpeg({ quality, mozjpeg: true, chromaSubsampling: '4:4:4' })
        .toBuffer();

const compressUnderLimit = async (rawPixels, info) => {
    let low = spec.jpegQualityMin;
    let high = spec.jpegQualityMax;
    let best = null;

    for (let i = 0; i < spec.jpegSearchIterations && low <= high; i += 1) {
        const quality = Math.round((low + high) / 2);
        const jpeg = await encodeJpeg(rawPixels, info, quality);
        if (jpeg.length <= spec.maxFileSizeBytes) {
            best = { jpeg, quality };
            low = quality + 1;
        } else {
            high = quality - 1;
        }
    }

    if (!best) {
        throw new PhotoValidationError('Could not compress the photo under the size limit');
    }
    return best;
};

const processPhoto = async (inputBuffer, rawCropBox) => {
    const metadata = await sharp(inputBuffer).rotate().metadata();
    const orientedSwap = metadata.orientation >= 5;
    const imageWidth = orientedSwap ? metadata.height : metadata.width;
    const imageHeight = orientedSwap ? metadata.width : metadata.height;

    if (!imageWidth || !imageHeight) {
        throw new PhotoValidationError('Unreadable image');
    }

    const colorfulness = await measureColorfulness(await sharp(inputBuffer).rotate().toBuffer());
    if (colorfulness < spec.minColorfulness) {
        throw new PhotoValidationError('The photo looks black and white. ITS needs a color photo.');
    }

    const box = parseCropBox(rawCropBox, imageWidth, imageHeight);
    const cropped = await cropWithTransparentPadding(inputBuffer, imageWidth, imageHeight, box).png().toBuffer();

    const { data, info } = await sharp(cropped)
        .resize(spec.targetWidthPx, spec.targetHeightPx, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
        .flatten({ background: spec.backgroundColorHex })
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

    const { jpeg, quality } = await compressUnderLimit(data, info);

    return {
        jpeg,
        quality,
        width: info.width,
        height: info.height,
        sizeBytes: jpeg.length,
        dpi: spec.dpi,
        backgroundColorHex: spec.backgroundColorHex,
    };
};

module.exports = { processPhoto, PhotoValidationError };
