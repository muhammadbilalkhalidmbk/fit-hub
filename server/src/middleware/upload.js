import crypto from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';
import { IMAGES_DIR, RECEIPTS_DIR } from '../utils/files.js';

const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function createUploader(destination) {
  return multer({
    storage: multer.diskStorage({
      destination,
      // Random names: no collisions, no user-controlled paths.
      filename: (_req, file, cb) => cb(null, crypto.randomUUID() + ALLOWED_TYPES[file.mimetype]),
    }),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    fileFilter: (_req, file, cb) => {
      if (ALLOWED_TYPES[file.mimetype]) return cb(null, true);
      cb(ApiError.badRequest('Only JPG, PNG or WEBP images are allowed'));
    },
  });
}

/** Public images (gyms, trainers, products) — served from /uploads/images. */
export const uploadImage = createUploader(IMAGES_DIR).single('image');

/** Private payment receipts — only reachable through an authorised endpoint. */
export const uploadReceipt = createUploader(RECEIPTS_DIR).single('receipt');

export const receiptPath = (filename) => path.join(RECEIPTS_DIR, path.basename(filename));
