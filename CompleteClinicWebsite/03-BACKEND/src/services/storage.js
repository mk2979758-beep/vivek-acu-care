import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { AppError } from '../utils/errors.js';

const EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

export const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
export const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm']);

export function buildStoragePath(folder, mimeType) {
  const safeFolder = String(folder || 'general')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 30) || 'general';
  const extension = EXTENSIONS[mimeType] || 'bin';
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${safeFolder}/${year}/${month}/${randomUUID()}.${extension}`;
}

/** Supabase Storage driver used in production. */
export class SupabaseStorage {
  constructor(client, bucket) {
    this.client = client;
    this.bucket = bucket;
  }

  async upload({ buffer, mimeType, folder }) {
    const storagePath = buildStoragePath(folder, mimeType);
    const { error } = await this.client.storage.from(this.bucket).upload(storagePath, buffer, {
      contentType: mimeType,
      cacheControl: '31536000',
      upsert: false,
    });
    if (error) {
      console.error('[storage] Supabase upload failed:', error.message);
      throw new AppError(502, 'The media file could not be uploaded to storage. Check the storage bucket and limits.');
    }
    const { data } = this.client.storage.from(this.bucket).getPublicUrl(storagePath);
    return { storage_path: storagePath, public_url: data.publicUrl };
  }

  async remove(storagePath) {
    const { error } = await this.client.storage.from(this.bucket).remove([storagePath]);
    if (error) {
      console.error('[storage] Supabase delete failed:', error.message);
      throw new AppError(502, 'The media file could not be deleted from storage.');
    }
  }
}

/** Local disk driver for demo mode and automated tests only. */
export class LocalStorage {
  constructor(uploadsDir, publicBaseUrl) {
    this.uploadsDir = uploadsDir;
    this.publicBaseUrl = publicBaseUrl.replace(/\/$/, '');
  }

  async upload({ buffer, mimeType, folder }) {
    const storagePath = buildStoragePath(folder, mimeType);
    const fullPath = path.join(this.uploadsDir, storagePath);
    await fs.promises.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.promises.writeFile(fullPath, buffer);
    return {
      storage_path: storagePath,
      public_url: `${this.publicBaseUrl}/uploads/${storagePath}`,
    };
  }

  async remove(storagePath) {
    const fullPath = path.resolve(this.uploadsDir, storagePath);
    const root = path.resolve(this.uploadsDir) + path.sep;
    if (!fullPath.startsWith(root)) {
      throw new AppError(400, 'Invalid media path.');
    }
    try {
      await fs.promises.unlink(fullPath);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
}
