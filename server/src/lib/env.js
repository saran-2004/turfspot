import 'dotenv/config';
import { z } from 'zod';

// Validate environment variables once at startup.
// If something required is missing, the server refuses to start
// with a clear message instead of crashing later in a random request.
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  // "true" = without Razorpay keys, production uses labelled demo (mock) payments
  // instead of switching payments off. For the public portfolio demo.
  DEMO_PAYMENTS: z.enum(['true', 'false']).default('false'),
  // How many proxies sit in front of the app. Render alone = 1.
  // Vercel rewrite -> Render = 2 (so req.ip is the player's IP, not Vercel's).
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  // Emails (Brevo). Set BOTH the API key and a sender address you verified in
  // Brevo, or NEITHER (development then prints emails to the terminal).
  BREVO_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  EMAIL_FROM_NAME: z.string().trim().min(1).default('TurfSpot'),
  // "Continue with Google": the OAuth Client ID from Google Cloud (ends with
  // .apps.googleusercontent.com). Public, not a secret. Not set = button hidden.
  GOOGLE_CLIENT_ID: z.string().optional(),
})
  // Empty lines like "RAZORPAY_KEY_ID=" count as not set
  .transform((e) => ({
    ...e,
    RAZORPAY_KEY_ID: e.RAZORPAY_KEY_ID?.trim() || undefined,
    RAZORPAY_KEY_SECRET: e.RAZORPAY_KEY_SECRET?.trim() || undefined,
    DEMO_PAYMENTS: e.DEMO_PAYMENTS === 'true',
    BREVO_API_KEY: e.BREVO_API_KEY?.trim() || undefined,
    EMAIL_FROM: e.EMAIL_FROM?.trim() || undefined,
    GOOGLE_CLIENT_ID: e.GOOGLE_CLIENT_ID?.trim() || undefined,
  }))
  .refine((e) => Boolean(e.RAZORPAY_KEY_ID) === Boolean(e.RAZORPAY_KEY_SECRET), {
    message: 'Set both RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET, or neither (mock payments in development)',
    path: ['RAZORPAY_KEY_SECRET'],
  })
  .refine((e) => Boolean(e.BREVO_API_KEY) === Boolean(e.EMAIL_FROM), {
    message: 'Set both BREVO_API_KEY and EMAIL_FROM (your verified Brevo sender), or neither',
    path: ['EMAIL_FROM'],
  })
  .refine((e) => !e.GOOGLE_CLIENT_ID || e.GOOGLE_CLIENT_ID.endsWith('.apps.googleusercontent.com'), {
    message: 'GOOGLE_CLIENT_ID should end with .apps.googleusercontent.com (use the Client ID, not the secret)',
    path: ['GOOGLE_CLIENT_ID'],
  })
  .refine((e) => !e.EMAIL_FROM || z.string().email().safeParse(e.EMAIL_FROM).success, {
    message: 'EMAIL_FROM must be an email address',
    path: ['EMAIL_FROM'],
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  for (const issue of parsed.error.issues) {
    console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';
