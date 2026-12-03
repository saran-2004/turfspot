import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('Enter a valid email');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email,
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')
    .optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password is too long') // bcrypt only uses the first 72 bytes
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/\d/, 'Password must contain a number'),
  // Users can sign up as a player or a venue owner. ADMIN is never self-assigned.
  role: z.enum(['PLAYER', 'OWNER']).default('PLAYER'),
});

// "Continue with Google": the ID token (a signed JWT) Google's button gives the browser.
// role only matters when this creates a new account (from the register page).
export const googleLoginSchema = z.object({
  credential: z.string().min(20, 'Missing Google credential').max(5000),
  role: z.enum(['PLAYER', 'OWNER']).default('PLAYER'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});
