import { z } from 'zod';
import { cuid } from './common.validator.js';
import { MAX_HOURS_PER_BOOKING } from '../lib/booking.js';

// "YYYY-MM-DD" that is a real calendar date (rejects 2026-02-30).
export const dateSchema = z
  .string({ required_error: 'date is required (YYYY-MM-DD)' })
  .trim()
  .superRefine((s, ctx) => {
    // Echo the value back so a typo (quotes, slashes, wrong order) is easy to spot.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `date must be in YYYY-MM-DD format, e.g. 2026-11-26 (received "${s.slice(0, 30)}")`,
      });
    }
  })
  .refine((s) => {
    // Wrong format is already reported by the regex above; don't add a second error.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return true;
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, 'date is not a real calendar date');

// GET /api/courts/:id/availability?date=2026-11-26
export const availabilityQuerySchema = z.object({ date: dateSchema });

// POST /api/bookings
// endHour is exclusive: { startHour: 18, endHour: 20 } = 6pm to 8pm (2 slots).
// The price is NOT accepted from the client; the server calculates it.
export const createBookingSchema = z
  .object({
    courtId: cuid,
    date: dateSchema,
    startHour: z.number({ invalid_type_error: 'startHour must be a number' }).int().min(0).max(23),
    endHour: z.number({ invalid_type_error: 'endHour must be a number' }).int().min(1).max(24),
  })
  .refine((v) => v.startHour < v.endHour, {
    message: 'endHour must be after startHour',
    path: ['endHour'],
  })
  .refine((v) => v.endHour - v.startHour <= MAX_HOURS_PER_BOOKING, {
    message: `You can book at most ${MAX_HOURS_PER_BOOKING} hours at a time`,
    path: ['endHour'],
  });

// GET /api/bookings/mine?status=CONFIRMED&when=upcoming&page=1&limit=10
export const myBookingsQuerySchema = z.object({
  status: z
    .preprocess(
      (v) => (typeof v === 'string' ? v.trim().toUpperCase() : v),
      z.enum(['PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED'])
    )
    .optional(),
  when: z.enum(['upcoming', 'past']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
