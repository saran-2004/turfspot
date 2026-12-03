// Booking rules the UI explains to players. Keep in sync with server/src/lib/booking.js.
import { MAX_HOURS } from './slots.js'; // longest booking in one go
export const HOLD_MINUTES = 10; // unpaid bookings hold slots this long
export const CANCEL_CUTOFF_HOURS = 6; // paid bookings: free cancellation until this many hours before

// Shown on every venue page, next to the venue's own house rules
export const BOOKING_POLICY = [
  `Your slots are held for ${HOLD_MINUTES} minutes while you pay. Unpaid holds are released automatically.`,
  `Free cancellation with a full refund up to ${CANCEL_CUTOFF_HOURS} hours before the start time.`,
  'If the venue has to cancel, you always get a full refund.',
  `Book up to ${MAX_HOURS} hours in a row, up to 30 days ahead.`,
];
