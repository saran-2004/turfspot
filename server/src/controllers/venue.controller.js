import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/AppError.js';
import { getManageableVenue, upcomingActiveBookingsWhere } from '../lib/access.js';
import { checkBookingWindow, releaseExpiredHolds } from '../lib/booking.js';
import { hasStarted } from '../lib/time.js';

// ---------- helpers ----------

// Average rating + review count for many venues in ONE query (avoids N+1).
async function getRatings(venueIds) {
  if (venueIds.length === 0) return new Map();
  const rows = await prisma.review.groupBy({
    by: ['venueId'],
    where: { venueId: { in: venueIds } },
    _avg: { rating: true },
    _count: { _all: true },
  });
  return new Map(
    rows.map((r) => [
      r.venueId,
      { rating: r._avg.rating ? Number(r._avg.rating.toFixed(1)) : null, reviewCount: r._count._all },
    ])
  );
}

// Free hours per venue on one day, for every venue on the page in ONE query.
// An hour is free if it hasn't started yet and at least one active court
// (of the chosen sport, if any) has no BookingSlot row for it.
async function getAvailableSlots(venues, day, sport) {
  const courtsOf = (v) => v.courts.filter((c) => c.isActive && (!sport || c.sport === sport));
  const courtIds = venues.flatMap((v) => courtsOf(v).map((c) => c.id));
  const taken = await prisma.bookingSlot.findMany({
    where: { courtId: { in: courtIds }, date: day },
    select: { courtId: true, hour: true },
  });
  const takenSet = new Set(taken.map((t) => `${t.courtId}:${t.hour}`));

  const result = new Map();
  for (const v of venues) {
    const courts = courtsOf(v);
    const free = [];
    for (let hour = v.openHour; hour < v.closeHour; hour++) {
      if (hasStarted(day, hour)) continue;
      if (courts.some((c) => !takenSet.has(`${c.id}:${hour}`))) free.push(hour);
    }
    result.set(v.id, free);
  }
  return result;
}

// Shape a venue for the search results card.
function toVenueCard(venue, ratings, slots) {
  const activeCourts = venue.courts.filter((c) => c.isActive);
  const prices = activeCourts.map((c) => c.pricePerHour);
  return {
    id: venue.id,
    name: venue.name,
    city: venue.city,
    address: venue.address,
    coverImage: venue.images[0] ?? null,
    amenities: venue.amenities,
    openHour: venue.openHour,
    closeHour: venue.closeHour,
    sports: [...new Set(activeCourts.map((c) => c.sport))],
    minPricePerHour: prices.length ? Math.min(...prices) : null, // paise
    courtCount: activeCourts.length,
    ...(ratings.get(venue.id) ?? { rating: null, reviewCount: 0 }),
    // Only when ?date= was sent: hours (e.g. [17, 18, 21]) with at least one free court
    ...(slots && { availableSlots: slots.get(venue.id) ?? [] }),
  };
}

// ---------- public ----------

// GET /api/venues?city=&sport=&q=&page=&limit=&date=&hour=
export async function listVenues(req, res) {
  const { city, sport, q, page, limit, date, hour } = req.validated.query;

  // With a date: free up expired holds first, so availability is accurate
  let day = null;
  if (date) {
    day = checkBookingWindow(date); // 400 if in the past or too far ahead
    await releaseExpiredHolds({ date: day });
  }
  const hourFilter = hour !== undefined;
  const courtFilter = { isActive: true, ...(sport && { sport }) };

  const where = {
    isApproved: true, // players only ever see approved venues
    ...(city && { city: { equals: city, mode: 'insensitive' } }),
    ...(q && { name: { contains: q, mode: 'insensitive' } }),
    ...(sport && !hourFilter && { courts: { some: courtFilter } }),
    // "Free at 6 PM": open at that hour AND some matching court has no booked slot then.
    // Done in the database, so pagination totals stay correct.
    ...(hourFilter && {
      openHour: { lte: hour },
      closeHour: { gt: hour },
      courts: { some: { ...courtFilter, slots: { none: { date: day, hour } } } },
    }),
    // A time that has already started today can't be booked: no results
    ...(hourFilter && hasStarted(day, hour) && { id: { in: [] } }),
  };

  // Count and page in one transaction so totals match the page
  const [total, venues] = await prisma.$transaction([
    prisma.venue.count({ where }),
    prisma.venue.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: { courts: { select: { id: true, sport: true, pricePerHour: true, isActive: true } } },
    }),
  ]);

  const [ratings, slots] = await Promise.all([
    getRatings(venues.map((v) => v.id)),
    day ? getAvailableSlots(venues, day, sport) : null,
  ]);

  res.json({
    success: true,
    venues: venues.map((v) => toVenueCard(v, ratings, slots)),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

// GET /api/venues/cities -> distinct cities that have approved venues (for the search dropdown)
export async function listCities(req, res) {
  const rows = await prisma.venue.findMany({
    where: { isApproved: true },
    distinct: ['city'],
    select: { city: true },
    orderBy: { city: 'asc' },
  });
  res.json({ success: true, cities: rows.map((r) => r.city) });
}

// GET /api/venues/:id
export async function getVenue(req, res) {
  const { id } = req.validated.params;

  const venue = await prisma.venue.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true } },
      courts: { orderBy: { createdAt: 'asc' } },
      reviews: {
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { user: { select: { id: true, name: true } } },
      },
    },
  });

  const canManage =
    venue && req.user && (req.user.role === 'ADMIN' || req.user.id === venue.ownerId);

  // Unapproved venues are invisible to everyone except their owner and admins.
  // 404 (not 403) so we don't reveal that the venue exists.
  if (!venue || (!venue.isApproved && !canManage)) {
    throw new AppError(404, 'Venue not found');
  }

  const ratings = await getRatings([venue.id]);
  const { rating, reviewCount } = ratings.get(venue.id) ?? { rating: null, reviewCount: 0 };

  res.json({
    success: true,
    venue: {
      ...venue,
      // the public only sees active courts; owner/admin see all
      courts: canManage ? venue.courts : venue.courts.filter((c) => c.isActive),
      rating,
      reviewCount,
      canManage: Boolean(canManage),
    },
  });
}

// ---------- owner ----------

// GET /api/venues/mine
export async function listMyVenues(req, res) {
  const venues = await prisma.venue.findMany({
    where: { ownerId: req.user.id },
    orderBy: { createdAt: 'desc' },
    include: { courts: { orderBy: { createdAt: 'asc' } } },
  });
  res.json({ success: true, venues });
}

// POST /api/venues
export async function createVenue(req, res) {
  const venue = await prisma.venue.create({
    data: {
      ...req.body,
      ownerId: req.user.id,
      isApproved: false, // always starts pending; an admin approves it (Step 6)
    },
  });
  res.status(201).json({
    success: true,
    message: 'Venue created. It will be visible to players after admin approval.',
    venue,
  });
}

// PATCH /api/venues/:id
export async function updateVenue(req, res) {
  const { id } = req.validated.params;
  const existing = await getManageableVenue(id, req.user);

  // If only one of openHour/closeHour is sent, check it against the stored value
  const openHour = req.body.openHour ?? existing.openHour;
  const closeHour = req.body.closeHour ?? existing.closeHour;
  if (openHour >= closeHour) {
    throw new AppError(400, 'openHour must be before closeHour');
  }

  const venue = await prisma.venue.update({ where: { id }, data: req.body });
  res.json({ success: true, venue });
}

// DELETE /api/venues/:id
export async function deleteVenue(req, res) {
  const { id } = req.validated.params;
  await getManageableVenue(id, req.user);

  // Deleting cascades to courts and bookings, so refuse if players have upcoming bookings.
  const upcoming = await prisma.booking.count({
    where: { court: { venueId: id }, ...upcomingActiveBookingsWhere() },
  });
  if (upcoming > 0) {
    throw new AppError(
      409,
      `This venue has ${upcoming} upcoming booking(s). Cancel them or deactivate its courts instead.`
    );
  }

  await prisma.venue.delete({ where: { id } });
  res.json({ success: true, message: 'Venue deleted' });
}
