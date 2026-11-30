import { z } from 'zod';
import { cuid } from './common.validator.js';
import { dateSchema, myBookingsQuerySchema } from './booking.validator.js';

// Query strings for the owner and admin dashboards.

const q = z.string().trim().min(1).max(100).optional();
const page = z.coerce.number().int().min(1).default(1);
const limit = z.coerce.number().int().min(1).max(50).default(20);

// GET /api/owner/bookings?venueId=&date=&status=&when=&page=&limit=
export const ownerBookingsQuerySchema = myBookingsQuerySchema.extend({
  venueId: cuid.optional(),
  date: dateSchema.optional(),
  limit,
});

// GET /api/admin/bookings?status=&when=&q=&page=&limit=   (q = venue, player name or email)
export const adminBookingsQuerySchema = myBookingsQuerySchema.extend({ q, limit });

// GET /api/admin/venues?status=pending|approved&q=&page=&limit=
export const adminVenuesQuerySchema = z.object({
  status: z.enum(['pending', 'approved']).optional(),
  q,
  page,
  limit,
});

// PATCH /api/admin/venues/:id/approval  { isApproved: true | false }
export const approvalSchema = z.object({
  isApproved: z.boolean({ required_error: 'isApproved is required', invalid_type_error: 'isApproved must be true or false' }),
});

// GET /api/admin/users?role=&q=&page=&limit=
export const adminUsersQuerySchema = z.object({
  role: z
    .preprocess((v) => (typeof v === 'string' ? v.trim().toUpperCase() : v), z.enum(['PLAYER', 'OWNER', 'ADMIN']))
    .optional(),
  q,
  page,
  limit,
});
