import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/AppError.js';
import {
  HOLD_MINUTES,
  ACTIVE_STATUSES,
  checkBookingWindow,
  releaseExpiredHolds,
} from '../lib/booking.js';
import { hasStarted, hourLabel, todayIST, toDateOnly, formatDate } from '../lib/time.js';

// What we include when returning a booking: the court and its venue.
const bookingInclude = {
  court: {
    select: {
      id: true,
      name: true,
      sport: true,
      venue: { select: { id: true, name: true, city: true, address: true, ownerId: true } },
    },
  },
};

// Clean booking shape for responses: adds readable times and hides ownerId.
function toBookingResponse(booking) {
  const { ownerId, ...venue } = booking.court.venue; // eslint-disable-line no-unused-vars
  return {
    ...booking,
    date: formatDate(booking.date),
    time: `${hourLabel(booking.startHour)}-${hourLabel(booking.endHour)}`,
    hours: booking.endHour - booking.startHour,
    court: { ...booking.court, venue },
  };
}

// Loads a booking and works out who is asking.
// Unrelated users get 404 (not 403) so we don't reveal the booking exists.
async function getBookingForUser(id, user) {
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: { ...bookingInclude, user: { select: { id: true, name: true, email: true, phone: true } } },
  });
  if (!booking) throw new AppError(404, 'Booking not found');

  const isPlayer = booking.userId === user.id;
  const isManager = user.role === 'ADMIN' || booking.court.venue.ownerId === user.id;
  if (!isPlayer && !isManager) throw new AppError(404, 'Booking not found');

  return { booking, isPlayer, isManager };
}

// ---------- availability ----------

// GET /api/courts/:id/availability?date=YYYY-MM-DD
// Public. Lists every hourly slot in the venue's opening hours for that day.
export async function getCourtAvailability(req, res) {
  const { id } = req.validated.params;
  const { date } = req.validated.query;

  const court = await prisma.court.findUnique({
    where: { id },
    include: {
      venue: { select: { id: true, name: true, ownerId: true, isApproved: true, openHour: true, closeHour: true } },
    },
  });

  const canManage =
    court && req.user && (req.user.role === 'ADMIN' || req.user.id === court.venue.ownerId);

  // Same rule as venue details: hidden courts are invisible to the public.
  if (!court || ((!court.venue.isApproved || !court.isActive) && !canManage)) {
    throw new AppError(404, 'Court not found');
  }

  const day = checkBookingWindow(date);

  // Free up any unpaid holds that have run out, then read the taken hours.
  await releaseExpiredHolds({ courtId: id, date: day });
  const taken = await prisma.bookingSlot.findMany({
    where: { courtId: id, date: day },
    select: { hour: true },
  });
  const takenHours = new Set(taken.map((s) => s.hour));

  const { openHour, closeHour } = court.venue;
  const slots = [];
  for (let hour = openHour; hour < closeHour; hour++) {
    let status = 'available';
    if (hasStarted(day, hour)) status = 'past';
    else if (takenHours.has(hour)) status = 'booked';

    slots.push({
      hour,
      label: `${hourLabel(hour)}-${hourLabel(hour + 1)}`,
      status,
      price: court.pricePerHour, // paise
    });
  }

  res.json({
    success: true,
    date,
    court: {
      id: court.id,
      name: court.name,
      sport: court.sport,
      pricePerHour: court.pricePerHour,
      isActive: court.isActive,
    },
    venue: { id: court.venue.id, name: court.venue.name, openHour, closeHour },
    availableCount: slots.filter((s) => s.status === 'available').length,
    slots,
  });
}

// ---------- player ----------

// POST /api/bookings  { courtId, date, startHour, endHour }
export async function createBooking(req, res) {
  const { courtId, date, startHour, endHour } = req.body;

  const court = await prisma.court.findUnique({
    where: { id: courtId },
    include: { venue: { select: { isApproved: true, openHour: true, closeHour: true } } },
  });
  if (!court || !court.venue.isApproved) throw new AppError(404, 'Court not found');
  if (!court.isActive) throw new AppError(400, 'This court is not taking bookings right now');

  const { openHour, closeHour } = court.venue;
  if (startHour < openHour || endHour > closeHour) {
    throw new AppError(
      400,
      `This venue is open from ${hourLabel(openHour)} to ${hourLabel(closeHour)}`
    );
  }

  const day = checkBookingWindow(date);
  if (hasStarted(day, startHour)) {
    throw new AppError(400, 'This slot has already started. Please pick a later time.');
  }

  await releaseExpiredHolds({ courtId, date: day });

  const hours = [];
  for (let h = startHour; h < endHour; h++) hours.push(h);

  try {
    // One nested write = one database transaction. If ANY slot row breaks
    // UNIQUE(courtId, date, hour), the whole thing rolls back, including the booking.
    const booking = await prisma.booking.create({
      data: {
        userId: req.user.id,
        courtId,
        date: day,
        startHour,
        endHour,
        totalAmount: court.pricePerHour * hours.length, // price decided by the server
        status: 'PENDING',
        expiresAt: new Date(Date.now() + HOLD_MINUTES * 60 * 1000),
        slots: { create: hours.map((hour) => ({ courtId, date: day, hour })) },
      },
      include: bookingInclude,
    });

    res.status(201).json({
      success: true,
      message: `Slots held for ${HOLD_MINUTES} minutes. Complete payment to confirm.`,
      booking: toBookingResponse(booking),
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError(409, 'One or more of these slots is already booked. Please pick another time.');
    }
    throw err;
  }
}

// GET /api/bookings/mine?status=&when=upcoming|past&page=&limit=
export async function listMyBookings(req, res) {
  const { status, when, page, limit } = req.validated.query;

  await releaseExpiredHolds({ userId: req.user.id });

  const today = todayIST();
  const where = {
    userId: req.user.id,
    ...(status && { status }),
    ...(when === 'upcoming' && { date: { gte: today } }),
    ...(when === 'past' && { date: { lt: today } }),
  };

  // Upcoming: soonest first. Otherwise: newest first.
  const orderBy =
    when === 'upcoming'
      ? [{ date: 'asc' }, { startHour: 'asc' }]
      : [{ date: 'desc' }, { startHour: 'desc' }];

  const [total, bookings] = await prisma.$transaction([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: bookingInclude,
    }),
  ]);

  res.json({
    success: true,
    bookings: bookings.map(toBookingResponse),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

// GET /api/bookings/:id  (the player who booked, the venue owner, or an admin)
export async function getBooking(req, res) {
  const { id } = req.validated.params;
  await releaseExpiredHolds({ id });

  const { booking, isPlayer, isManager } = await getBookingForUser(id, req.user);

  res.json({
    success: true,
    booking: {
      ...toBookingResponse(booking),
      canCancel: canCancel(booking, isPlayer, isManager),
    },
  });
}

// Players can cancel until the slot starts; the venue owner and admins any time.
function canCancel(booking, isPlayer, isManager) {
  if (!ACTIVE_STATUSES.includes(booking.status)) return false;
  if (isManager) return true;
  return isPlayer && !hasStarted(booking.date, booking.startHour);
}

// PATCH /api/bookings/:id/cancel
export async function cancelBooking(req, res) {
  const { id } = req.validated.params;
  await releaseExpiredHolds({ id });

  const { booking, isPlayer, isManager } = await getBookingForUser(id, req.user);

  if (!ACTIVE_STATUSES.includes(booking.status)) {
    throw new AppError(409, `This booking is already ${booking.status.toLowerCase()}`);
  }
  if (!canCancel(booking, isPlayer, isManager)) {
    throw new AppError(400, 'This booking has already started and can no longer be cancelled');
  }

  // Cancel and free the slots together. The status filter means that if two
  // cancel requests race, only the first one changes anything.
  const [updated] = await prisma.$transaction([
    prisma.booking.updateMany({
      where: { id, status: { in: ACTIVE_STATUSES } },
      data: { status: 'CANCELLED' },
    }),
    prisma.bookingSlot.deleteMany({ where: { bookingId: id } }),
  ]);
  if (updated.count === 0) throw new AppError(409, 'This booking was already cancelled');

  // TODO Step 4: if booking.status was CONFIRMED, start a Razorpay refund here.
  const fresh = await prisma.booking.findUnique({ where: { id }, include: bookingInclude });

  res.json({
    success: true,
    message: 'Booking cancelled and slots released',
    booking: toBookingResponse(fresh),
  });
}
