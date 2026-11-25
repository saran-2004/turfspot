import bcrypt from 'bcrypt';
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
  // can't find out which emails are registered.
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) throw new AppError(401, 'Invalid email or password');

  res.cookie(AUTH_COOKIE, signToken(user), cookieOptions);

  const { passwordHash, updatedAt, ...safeUser } = user;
  res.json({ success: true, user: safeUser });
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
