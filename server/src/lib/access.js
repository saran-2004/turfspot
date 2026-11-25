import { prisma } from './prisma.js';
import { AppError } from './AppError.js';
import { todayIST } from './time.js';

// Ownership checks used by every "manage" route.
// An OWNER may only touch their own venues/courts; an ADMIN may touch any.

export async function getManageableVenue(venueId, user) {
  const venue = await prisma.venue.findUnique({ where: { id: venueId } });
  if (!venue) throw new AppError(404, 'Venue not found');
  if (user.role !== 'ADMIN' && venue.ownerId !== user.id) {
    throw new AppError(403, 'You can only manage your own venues');
  }
  return venue;
}

export async function getManageableCourt(courtId, user) {
  const court = await prisma.court.findUnique({
    where: { id: courtId },
    include: { venue: { select: { id: true, ownerId: true } } },
  });
  if (!court) throw new AppError(404, 'Court not found');
  if (user.role !== 'ADMIN' && court.venue.ownerId !== user.id) {
    throw new AppError(403, 'You can only manage courts of your own venues');
  }
  return court;
}

// Today's date in India (IST), as a Date at 00:00 UTC to match @db.Date columns.
// (Using the UTC date would be wrong between 00:00 and 05:30 IST.)
export function today() {
  return todayIST();
}

// Bookings that still matter: not cancelled/expired, and today or later.
// Used to block deleting a venue/court that people have booked.
export function upcomingActiveBookingsWhere() {
  return {
    status: { in: ['PENDING', 'CONFIRMED'] },
    date: { gte: today() },
  };
}
