import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLogger } from './logger.js';

const log = createLogger('files');

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** server/uploads — public images live in /images, private receipts in /receipts. */
export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
export const IMAGES_DIR = path.join(UPLOADS_DIR, 'images');
export const RECEIPTS_DIR = path.join(UPLOADS_DIR, 'receipts');
export const PROGRESS_DIR = path.join(UPLOADS_DIR, 'progress'); // private AI body-progress photos

/** Public URL path for an uploaded image file (stored on documents). */
export const imageUrl = (filename) => `/uploads/images/${filename}`;

/** Deletes a previously uploaded public image. A file that cannot be removed is logged, not thrown. */
export async function removeImage(url) {
  if (!url || !url.startsWith('/uploads/images/')) return;
  const filePath = path.join(IMAGES_DIR, path.basename(url));
  await fs.unlink(filePath).catch((err) => log.warn(`could not delete ${filePath}`, err.message));
}

export async function ensureUploadDirs() {
  await fs.mkdir(IMAGES_DIR, { recursive: true });
  await fs.mkdir(RECEIPTS_DIR, { recursive: true });
  await fs.mkdir(PROGRESS_DIR, { recursive: true });
}
