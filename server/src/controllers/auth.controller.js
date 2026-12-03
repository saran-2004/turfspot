import bcrypt from 'bcrypt';
import { OAuth2Client } from 'google-auth-library';
import { env } from '../lib/env.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/AppError.js';
import { AUTH_COOKIE, cookieOptions, signToken } from '../lib/jwt.js';

const SALT_ROUNDS = 10;

// Never send passwordHash to the client
const publicUser = { id: true, name: true, email: true, phone: true, role: true, createdAt: true };

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, phone, password, role } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError(409, 'An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: { name, email, phone, passwordHash, role },
    select: publicUser,
  });

  res.cookie(AUTH_COOKIE, signToken(user), cookieOptions);
  res.status(201).json({ success: true, user });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });

  // Same message for "no user" and "wrong password" so attackers
  // can't find out which emails are registered. Accounts made with Google have
  // no password (passwordHash null), so a password can never match them.
  const valid = user?.passwordHash && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) throw new AppError(401, 'Invalid email or password');

  res.cookie(AUTH_COOKIE, signToken(user), cookieOptions);

  const { passwordHash, googleId, updatedAt, ...safeUser } = user;
  res.json({ success: true, user: safeUser });
}

// GET /api/auth/providers
// Which extra sign-in options are switched on. The Google Client ID is public
// (it's in every page that shows a Google button), so the frontend reads it from
// here and it only has to be set once, on the server.
export function providers(req, res) {
  res.json({ success: true, google: env.GOOGLE_CLIENT_ID ? { clientId: env.GOOGLE_CLIENT_ID } : null });
}

// POST /api/auth/google  { credential, role? }
// "Continue with Google". The browser gets an ID token from Google's button;
// we check it HERE with Google's library: signed by Google, not expired, and made
// for OUR Client ID (audience). Only then do we trust the email inside it.
//   - known Google account (googleId)         -> log in
//   - existing TurfSpot account, same email    -> link Google to it, log in
//   - new email                                -> create the account (no password)
const googleClient = new OAuth2Client();

export async function googleLogin(req, res) {
  if (!env.GOOGLE_CLIENT_ID) throw new AppError(503, 'Google sign-in is not set up on this server');
  const { credential, role } = req.body;

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: env.GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch {
    throw new AppError(401, 'Google sign-in failed. Please try again.');
  }
  // Google has confirmed the person owns this address (needed before linking accounts)
  if (!payload?.email || !payload.email_verified) {
    throw new AppError(401, 'Your Google account email is not verified');
  }

  const email = payload.email.toLowerCase();
  let user = await prisma.user.findUnique({ where: { googleId: payload.sub } });
  let created = false;

  if (!user) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      user = await prisma.user.update({ where: { id: existing.id }, data: { googleId: payload.sub } });
    } else {
      const name = (payload.name || email.split('@')[0]).slice(0, 60);
      user = await prisma.user.create({ data: { name, email, googleId: payload.sub, role } });
      created = true;
    }
  }

  res.cookie(AUTH_COOKIE, signToken(user), cookieOptions);
  const { passwordHash, googleId, updatedAt, ...safeUser } = user;
  res.status(created ? 201 : 200).json({ success: true, user: safeUser, created });
}

// POST /api/auth/logout
export function logout(req, res) {
  // clearCookie needs the same options (except maxAge) to match the cookie
  const { maxAge, ...clearOptions } = cookieOptions;
  res.clearCookie(AUTH_COOKIE, clearOptions);
  res.json({ success: true, message: 'Logged out' });
}

// GET /api/auth/me
export function me(req, res) {
  res.json({ success: true, user: req.user });
}
