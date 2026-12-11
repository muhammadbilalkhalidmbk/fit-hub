import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { AUTH_COOKIE, verifyToken } from '../utils/token.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('auth');

/**
 * Runs on every request: if a valid auth cookie is present, attaches the
 * logged-in user to `req.user`. Never blocks the request on its own.
 */
export async function loadUser(req, _res, next) {
  req.user = null;
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) return next();

  try {
    const { id, iat } = verifyToken(token);
    const user = await User.findById(id);
    // "iat" is in whole seconds, so compare at the same precision.
    const changedAt = Math.floor((user?.passwordChangedAt?.getTime() ?? 0) / 1000);
    if (user?.isActive && iat >= changedAt) req.user = user;
  } catch (err) {
    // Invalid or expired token: treat the request as anonymous.
    log.debug('ignored an invalid auth token', err.message);
  }
  next();
}

/** Blocks the request unless a user is logged in. */
export function requireAuth(req, _res, next) {
  if (!req.user) throw ApiError.unauthorized();
  next();
}

/** Blocks the request unless the logged-in user has one of the given roles. */
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!roles.includes(req.user.role)) throw ApiError.forbidden();
    next();
  };
}

export const isAdmin = (req) => req.user?.role === 'admin';
