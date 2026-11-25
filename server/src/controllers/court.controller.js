import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/AppError.js';
import {
  getManageableVenue,
  getManageableCourt,
  upcomingActiveBookingsWhere,
} from '../lib/access.js';

// POST /api/venues/:venueId/courts
export async function createCourt(req, res) {
  const { venueId } = req.validated.params;
  await getManageableVenue(venueId, req.user);

  const court = await prisma.court.create({
    data: { ...req.body, venueId },
  });
  res.status(201).json({ success: true, court });
}

// PATCH /api/courts/:id
export async function updateCourt(req, res) {
  const { id } = req.validated.params;
  await getManageableCourt(id, req.user);

  // Price changes only affect NEW bookings: each booking stores its own
  // totalAmount, so existing bookings keep the price they were made at.
  const court = await prisma.court.update({ where: { id }, data: req.body });
  res.json({ success: true, court });
}

// DELETE /api/courts/:id
export async function deleteCourt(req, res) {
  const { id } = req.validated.params;
  await getManageableCourt(id, req.user);

  const upcoming = await prisma.booking.count({
    where: { courtId: id, ...upcomingActiveBookingsWhere() },
  });
  if (upcoming > 0) {
    throw new AppError(
      409,
      `This court has ${upcoming} upcoming booking(s). Set isActive to false to stop new bookings instead.`
    );
  }

  await prisma.court.delete({ where: { id } });
  res.json({ success: true, message: 'Court deleted' });
}
