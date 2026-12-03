import { z } from 'zod';
import { sportSchema } from './common.validator.js';

// Price is in PAISE: ₹800/hour = 80000.
// Limits: ₹10 to ₹1,00,000 per hour.
const pricePerHour = z
  .number({ invalid_type_error: 'pricePerHour must be a number (in paise)' })
  .int('pricePerHour must be a whole number of paise')
  .min(1000, 'Minimum price is ₹10 (1000 paise)')
  .max(10_000_000, 'Maximum price is ₹1,00,000 (10000000 paise)');

// Optional details like surface ("Artificial grass") and size ("100 ft × 60 ft").
// An empty string means "not set" and is stored as null.
const optionalText = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
  z.string().trim().max(80).nullable().optional()
);

export const createCourtSchema = z.object({
  name: z.string().trim().min(1, 'Court name is required').max(60),
  sport: sportSchema,
  pricePerHour,
  isActive: z.boolean().default(true),
  surface: optionalText,
  size: optionalText,
});

export const updateCourtSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    sport: sportSchema,
    pricePerHour,
    isActive: z.boolean(),
    surface: optionalText,
    size: optionalText,
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'Send at least one field to update' });
