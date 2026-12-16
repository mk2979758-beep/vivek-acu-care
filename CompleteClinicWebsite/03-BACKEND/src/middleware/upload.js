import multer from 'multer';
import { ALLOWED_IMAGE_TYPES, ALLOWED_VIDEO_TYPES } from '../services/storage.js';

/**
 * Accept one image or video in memory. The file filter checks the declared MIME
 * type, and the route checks the per-type size limit before storage.
 */
export function createUploadMiddleware(cfg) {
  const maxMb = Math.max(cfg.upload.maxImageMb, cfg.upload.maxVideoMb);

  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: Math.ceil(maxMb * 1024 * 1024),
      files: 1,
      fields: 5,
      fieldSize: 16 * 1024,
    },
    fileFilter(_req, file, callback) {
      if (ALLOWED_IMAGE_TYPES.has(file.mimetype) || ALLOWED_VIDEO_TYPES.has(file.mimetype)) {
        callback(null, true);
        return;
      }
      const error = new Error('Unsupported file type. Upload JPG, PNG, WebP, GIF, MP4 or WebM only.');
      error.code = 'LIMIT_FILE_TYPE';
      callback(error);
    },
  });
}
