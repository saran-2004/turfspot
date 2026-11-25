import { AppError } from '../lib/AppError.js';
import { AUTH_COOKIE, verifyToken } from '../lib/jwt.js';
import { prisma } from '../lib/prisma.js';

// Checks the JWT cookie and attaches the logged-in user to req.user.
export async function requireAuth(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) throw new AppError(401, 'Not logged in');

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new AppError(401, 'Session expired or invalid, please log in again');
  }

  // Load the user from DB so deleted users or changed roles take effect immediately.
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, name: true, email: true, phone: true, role: true },
  });
  if (!user) throw new AppError(401, 'User no longer exists');

  req.user = user;
  next();
}

// Like requireAuth, but never blocks the request.
// Used on public routes that show extra data to the owner/admin
// (e.g. an owner can view their own venue before it is approved).
export async function optionalAuth(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) return next();

  try {
    const payload = verifyToken(token);
    req.user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, phone: true, role: true },
    });
  } catch {
    // invalid/expired token: just treat as a guest
  }
  next();
}

// Role guard. Use AFTER requireAuth.
// Example: router.post('/venues', requireAuth, requireRole('OWNER', 'ADMIN'), createVenue)
export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(403, 'You do not have permission to do this');
    }
    next();
  };
