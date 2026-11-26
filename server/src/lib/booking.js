import { prisma } from './prisma.js';
import { AppError } from './AppError.js';
import { todayIST, toDateOnly, addDays } from './time.js';

// Booking rules (change them here)
export const HOLD_MINUTES = 10; // how long a PENDING booking holds its slots while the player pays
export const MAX_DAYS_AHEAD = 30; // players can book today up to 30 days ahead
export const MAX_HOURS_PER_BOOKING = 4;
// Refund policy: players can cancel a PAID booking (full refund) only if it
// starts at least this many hours from now. Owners/admins can always cancel (full refund).
export const PLAYER_CANCEL_CUTOFF_HOURS = 6;

export const ACTIVE_STATUSES = ['PENDING', 'CONFIRMED'];

// Throws 400 if the date is before today (IST) or too far ahead.
// Returns the date as a Date at UTC midnight, ready for Prisma.
export function checkBookingWindow(dateString) {
  const day = toDateOnly(dateString);
  const today = todayIST();
  if (day < today) {
    throw new AppError(400, 'This date is in the past');
  }
  if (day > addDays(today, MAX_DAYS_AHEAD)) {
    throw new AppError(400, `You can only book up to ${MAX_DAYS_AHEAD} days ahead`);
  }
  return day;
}

// Lazy expiry: frees the slots of PENDING bookings whose payment window has passed.
//
// The BookingSlot rows of an unpaid booking still exist until something deletes
// them, and while they exist the UNIQUE(courtId, date, hour) constraint blocks
// other players. So before reading or booking slots we clean up the stale
// holds for just that court/date (or user, or booking). Step 4 adds a scheduled
// job that calls this for everything, so this stays as a safety net.
//
// `where` narrows which bookings to check, e.g. { courtId, date } or { userId }.
export async function releaseExpiredHolds(where = {}) {
  const stale = await prisma.booking.findMany({
    where: { ...where, status: 'PENDING', expiresAt: { lt: new Date() } },
    select: { id: true },
  });
  if (stale.length === 0) return 0;

  const ids = stale.map((b) => b.id);

  // Both steps in one transaction. The status check is repeated inside each
  // query, so a booking that got paid in the meantime is never touched, and
  // only bookings that are now EXPIRED lose their slots.
  const [expired] = await prisma.$transaction([
    prisma.booking.updateMany({
      where: { id: { in: ids }, status: 'PENDING', expiresAt: { lt: new Date() } },
      data: { status: 'EXPIRED' },
    }),
    prisma.bookingSlot.deleteMany({
      where: { bookingId: { in: ids }, booking: { status: 'EXPIRED' } },
    }),
  ]);
  return expired.count;
}
