import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const AUTH_COOKIE = 'token';

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.isProduction,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

export function signToken(userId) {
  return jwt.sign({ id: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

export function setAuthCookie(res, userId) {
  res.cookie(AUTH_COOKIE, signToken(userId), cookieOptions);
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, { ...cookieOptions, maxAge: undefined });
}
