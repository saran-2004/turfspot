import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { register, login, logout, me, providers, googleLogin } from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { registerSchema, loginSchema, googleLoginSchema } from '../validators/auth.validator.js';
import { isProd } from '../lib/env.js';

const router = Router();

// Slow down brute-force password guessing: 20 attempts per 15 min per IP.
// Development allows more, because the automated tests log in many times.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isProd ? 20 : 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts, please try again later' },
});

router.post('/register', authLimiter, validate({ body: registerSchema }), register);
router.post('/login', authLimiter, validate({ body: loginSchema }), login);
router.post('/google', authLimiter, validate({ body: googleLoginSchema }), googleLogin);
router.get('/providers', providers);
router.post('/logout', logout);
router.get('/me', requireAuth, me);

export default router;
