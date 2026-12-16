import { Router } from 'express';
import { AppError, asyncHandler } from '../utils/errors.js';
import { mediaAltSchema } from '../utils/validation.js';
import { ALLOWED_IMAGE_TYPES, ALLOWED_VIDEO_TYPES } from '../services/storage.js';

function safeFolder(value) {
  const cleaned = String(value || 'general')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 30);
  return cleaned || 'general';
}

export function createMediaRouter({ repo, storage, config, upload }) {
  const router = Router();
  const maxImageBytes = config.upload.maxImageMb * 1024 * 1024;
  const maxVideoBytes = config.upload.maxVideoMb * 1024 * 1024;

  router.get(
    '/',
    asyncHandler(async (_req, res) => {
      const items = await repo.list('media_library', { orderBy: 'created_at', ascending: false });
      res.json({ items });
    }),
  );

  router.post(
    '/upload',
    upload.single('file'),
    asyncHandler(async (req, res) => {
      if (!req.file) {
        throw new AppError(400, 'Choose an image or video file to upload.');
      }
      const { mimetype, buffer, size, originalname } = req.file;
      const isImage = ALLOWED_IMAGE_TYPES.has(mimetype);
      const isVideo = ALLOWED_VIDEO_TYPES.has(mimetype);
      if (!isImage && !isVideo) {
        throw new AppError(415, 'Unsupported file type. Upload JPG, PNG, WebP, GIF, MP4 or WebM only.');
      }
      if (isImage && size > maxImageBytes) {
        throw new AppError(413, `Images must be ${config.upload.maxImageMb} MB or smaller.`);
      }
      if (isVideo && size > maxVideoBytes) {
        throw new AppError(413, `Videos must be ${config.upload.maxVideoMb} MB or smaller.`);
      }

      const folder = safeFolder(req.body?.folder);
      const stored = await storage.upload({ buffer, mimeType: mimetype, folder });

      const record = {
        file_name: String(originalname || 'file').slice(0, 200),
        storage_path: stored.storage_path,
        public_url: stored.public_url,
        file_type: isVideo ? 'video' : 'image',
        mime_type: mimetype,
        size_bytes: size,
        alt_text: '',
        created_by: req.admin?.id || null,
      };

      let item;
      try {
        item = await repo.insert('media_library', record);
      } catch (error) {
        // Keep storage and database in sync if the database insert fails.
        await storage.remove(stored.storage_path).catch(() => {});
        throw error;
      }
      res.status(201).json({ item });
    }),
  );

  router.patch(
    '/:id',
    asyncHandler(async (req, res) => {
      const existing = await repo.find('media_library', req.params.id);
      if (!existing) throw new AppError(404, 'This media item no longer exists.');
      const { alt_text } = mediaAltSchema.parse(req.body ?? {});
      const item = await repo.update('media_library', req.params.id, { alt_text });
      res.json({ item });
    }),
  );

  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      const existing = await repo.find('media_library', req.params.id);
      if (!existing) throw new AppError(404, 'This media item no longer exists.');
      await storage.remove(existing.storage_path);
      await repo.delete('media_library', req.params.id);
      res.json({ success: true, id: req.params.id });
    }),
  );

  return router;
}
