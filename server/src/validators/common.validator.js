import { z } from 'zod';

// Prisma uses cuid() ids, so reject anything that isn't one before hitting the DB.
export const cuid = z.string().cuid('Invalid id');

export const idParamSchema = z.object({ id: cuid });
export const venueIdParamSchema = z.object({ venueId: cuid });

export const SPORTS = [
  'FOOTBALL',
  'CRICKET',
  'BADMINTON',
  'TENNIS',
  'BASKETBALL',
  'PICKLEBALL',
  'VOLLEYBALL',
];

// Accepts "football", "Football" or "FOOTBALL"
export const sportSchema = z.preprocess(
  (v) => (typeof v === 'string' ? v.trim().toUpperCase() : v),
  z.enum(SPORTS, { errorMap: () => ({ message: `Sport must be one of: ${SPORTS.join(', ')}` }) })
);
