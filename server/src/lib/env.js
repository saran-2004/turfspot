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
})
  // Empty lines like "RAZORPAY_KEY_ID=" count as not set
  .transform((e) => ({
    ...e,
    RAZORPAY_KEY_ID: e.RAZORPAY_KEY_ID?.trim() || undefined,
    RAZORPAY_KEY_SECRET: e.RAZORPAY_KEY_SECRET?.trim() || undefined,
    DEMO_PAYMENTS: e.DEMO_PAYMENTS === 'true',
  }))
  .refine((e) => Boolean(e.RAZORPAY_KEY_ID) === Boolean(e.RAZORPAY_KEY_SECRET), {
    message: 'Set both RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET, or neither (mock payments in development)',
    path: ['RAZORPAY_KEY_SECRET'],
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
