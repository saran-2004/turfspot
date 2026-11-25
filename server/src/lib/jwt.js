import jwt from 'jsonwebtoken';
import { env, isProd } from './env.js';

export const AUTH_COOKIE = 'token';

export function signToken(user) {
  // Keep the payload small: only what we need to identify the user.
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET); // throws if invalid/expired
}

// httpOnly: JavaScript in the browser can't read it (protects against XSS token theft).
// In production the frontend (Vercel) and backend (Render) are on different domains,
// so the cookie must be sameSite 'none' + secure to be sent cross-site.
export const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days, keep in sync with JWT_EXPIRES_IN
  path: '/',
};
