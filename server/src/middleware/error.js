import fs from 'node:fs/promises';
import mongoose from 'mongoose';
import multer from 'multer';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('http');

export function notFound(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

/** Converts library-specific errors into a consistent ApiError. */
function normalize(err) {
  if (err instanceof ApiError) return err;

  if (err instanceof mongoose.Error.VersionError) {
    return ApiError.conflict('This record was just changed by someone else. Please refresh and try again.');
  }
  if (err instanceof mongoose.Error.CastError) {
    return ApiError.badRequest(`Invalid ${err.path}`);
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.fromEntries(
      Object.entries(err.errors).map(([field, e]) => [field, e.message]),
    );
    return ApiError.badRequest('Please fix the highlighted fields', errors);
  }
  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return new ApiError(409, `That ${field} is already in use`, { [field]: `This ${field} is already in use` });
  }
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'That image is too large. Please choose a smaller one.' : err.message;
    return ApiError.badRequest(message);
  }
  if (err?.type === 'entity.parse.failed') {
    return ApiError.badRequest('Malformed JSON body');
  }

  return new ApiError(500, 'Something went wrong on our side');
}

// eslint-disable-next-line no-unused-vars
export async function errorHandler(err, req, res, _next) {
  const apiError = normalize(err);

  // A request that failed after multer saved a file should not leave orphans behind.
  if (req.file?.path) {
    await fs.unlink(req.file.path).catch((err) => log.warn('could not remove an orphaned upload', err.message));
  }

  if (apiError.statusCode >= 500) log.error(`${req.method} ${req.originalUrl} failed`, err);

  res.status(apiError.statusCode).json({
    message: apiError.message,
    ...(apiError.errors && { errors: apiError.errors }),
    ...(!env.isProduction && apiError.statusCode >= 500 && { stack: err.stack }),
  });
}
