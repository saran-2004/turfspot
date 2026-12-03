import { z } from 'zod';
import { sportSchema } from './common.validator.js';
import { dateSchema } from './booking.validator.js';

// Base fields shared by create and update.
const venueFields = z.object({
  name: z.string().trim().min(3, 'Name must be at least 3 characters').max(100),
  description: z.string().trim().max(2000).optional(),
  city: z.string().trim().min(2, 'City is required').max(60),
  address: z.string().trim().min(5, 'Address is required').max(300),
  images: z.array(z.string().trim().url('Each image must be a valid URL')).max(10).default([]),
  amenities: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  // House rules shown to players (e.g. "Turf shoes only, no metal studs")
  rules: z.array(z.string().trim().min(1).max(160)).max(15).default([]),
  openHour: z.number().int().min(0).max(23).default(6),
  // closeHour 24 = open till midnight; last slot is 23:00-24:00
  closeHour: z.number().int().min(1).max(24).default(23),
});

const hoursAreValid = (v) =>
  v.openHour === undefined || v.closeHour === undefined || v.openHour < v.closeHour;
const hoursMessage = { message: 'openHour must be before closeHour', path: ['closeHour'] };

export const createVenueSchema = venueFields.refine(hoursAreValid, hoursMessage);

// For PATCH every field is optional, but at least one must be sent.
// .partial() wraps each field in optional(), which returns undefined for a
// missing field BEFORE the default runs, so fields you don't send stay untouched.
export const updateVenueSchema = venueFields
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'Send at least one field to update' })
  .refine(hoursAreValid, hoursMessage);

// GET /api/venues?city=kochi&sport=football&q=arena&page=1&limit=12&date=2026-11-28&hour=18
// date (optional): also return each venue's free hours on that day (availableSlots).
// hour (optional, needs date): only venues with a court free at that hour.
export const venueQuerySchema = z
  .object({
    city: z.string().trim().min(1).max(60).optional(),
    sport: sportSchema.optional(),
    q: z.string().trim().min(1).max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
    date: dateSchema.optional(),
    hour: z.coerce.number().int().min(0).max(23).optional(),
  })
  .refine((v) => v.hour === undefined || v.date !== undefined, {
    message: 'Send a date together with hour',
    path: ['date'],
  });
