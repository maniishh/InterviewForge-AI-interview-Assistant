'use strict';

const multer = require('multer');
const path = require('path');
const AppError = require('../utils/AppError');
const { MAX_RESUME_BYTES } = require('../services/resumeService');

const memoryUpload = multer({
  storage: multer.memoryStorage(), // Never write uploaded PDF files to disk
  limits: {
    fileSize: MAX_RESUME_BYTES,
    files: 1,
    fields: 20,
    fieldSize: 32 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const isPdfMime = file.mimetype === 'application/pdf';
    if (!isPdfMime || ext !== '.pdf') {
      return cb(AppError.badRequest('Only PDF files (.pdf) are accepted for resume upload'));
    }
    return cb(null, true);
  },
});

const uploadResumePdf = (req, res, next) => {
  if (!req.is('multipart/form-data')) {
    return next();
  }

  memoryUpload.single('resume')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(
          new AppError(
            `Resume PDF exceeds maximum size of ${Math.round(MAX_RESUME_BYTES / (1024 * 1024))} MB`,
            413,
            'FILE_TOO_LARGE'
          )
        );
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return next(AppError.badRequest('Only one resume PDF file can be uploaded at a time'));
      }
      return next(AppError.badRequest(`Upload error: ${err.message}`));
    }

    return next(err);
  });
};

module.exports = { uploadResumePdf };
