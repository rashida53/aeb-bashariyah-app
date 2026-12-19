const express = require('express');
const multer = require('multer');
const { rateLimit } = require('express-rate-limit');
const spec = require('../config/itsSpec');
const { requireAuth } = require('../utils/auth');
const { processPhoto, PhotoValidationError } = require('../services/imagePipeline');

const router = express.Router();

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: spec.maxUploadBytes, files: 1, fields: 2 },
    fileFilter: (req, file, cb) => {
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new PhotoValidationError('Only JPEG, PNG or WebP images are accepted'));
        }
    },
});

const photoLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many photos processed from this connection. Please wait 15 minutes and try again.' },
});

router.get('/its-spec', (req, res) => {
    res.json(spec);
});

router.post(
    '/process-photo',
    requireAuth,
    photoLimiter,
    (req, res, next) => {
        upload.single('photo')(req, res, (err) => {
            if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
                return res.status(413).json({ error: 'Image is larger than 10 MB' });
            }
            if (err) {
                return next(err);
            }
            next();
        });
    },
    async (req, res, next) => {
        if (!req.file) {
            return res.status(400).json({ error: 'No photo uploaded' });
        }

        try {
            const result = await processPhoto(req.file.buffer, req.body.cropBox);
            req.file.buffer = null;

            res.json({
                image: `data:image/jpeg;base64,${result.jpeg.toString('base64')}`,
                width: result.width,
                height: result.height,
                sizeBytes: result.sizeBytes,
                quality: result.quality,
                dpi: result.dpi,
                backgroundColorHex: result.backgroundColorHex,
            });
        } catch (err) {
            next(err);
        }
    }
);

router.use((err, req, res, next) => {
    if (err instanceof PhotoValidationError || err instanceof multer.MulterError) {
        return res.status(400).json({ error: err.message });
    }
    console.error('Photo processing failed:', err);
    res.status(500).json({ error: 'Something went wrong while creating the ITS photo. Please try again.' });
});

module.exports = router;
