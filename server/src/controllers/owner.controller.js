import { prisma } from '../lib/prisma.js';
import { ACTIVE_STATUSES, releaseExpiredHolds } from '../lib/booking.js';
import { todayIST } from '../lib/time.js';
import { bookingListFilter, bookingOrder, dailyEarnings, daysAgoStartIST, monthStartIST } from '../lib/stats.js';
import { bookingInclude, toBookingResponse } from './booking.controller.js';

const CHART_DAYS = 14;
const playerSelect = { select: { id: true, name: true, email: true, phone: true } };

// Every owner query is limited to bookings of courts at the owner's OWN venues.
const ownedBy = (ownerId) => ({ court: { venue: { ownerId } } });

// GET /api/owner/stats
// One call for the whole dashboard: headline numbers, a 14-day earnings chart,
// today's schedule and the owner's venues.
// Earnings = CONFIRMED bookings only. A paid booking that gets cancelled is
// refunded in full and becomes CANCELLED, so it drops out automatically.
export async function getOwnerStats(req, res) {
  const ownerId = req.user.id;
  const mine = ownedBy(ownerId);
  const today = todayIST();
  await releaseExpiredHolds(mine);

  const paid = { ...mine, status: 'CONFIRMED' };
  const [month, allTime, recentPayments, todaysBookings, upcomingCount, venues] = await Promise.all([
    prisma.booking.aggregate({ where: { ...paid, paidAt: { gte: monthStartIST() } }, _sum: { totalAmount: true }, _count: true }),
    prisma.booking.aggregate({ where: paid, _sum: { totalAmount: true }, _count: true }),
    prisma.booking.findMany({
      where: { ...paid, paidAt: { gte: daysAgoStartIST(CHART_DAYS) } },
      select: { paidAt: true, totalAmount: true },
    }),
    prisma.booking.findMany({
      where: { ...mine, date: today, status: { in: ACTIVE_STATUSES } },
      orderBy: [{ startHour: 'asc' }],
      include: { ...bookingInclude, user: playerSelect },
    }),
    prisma.booking.count({ where: { ...mine, date: { gte: today }, status: { in: ACTIVE_STATUSES } } }),
    prisma.venue.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, name: true, city: true, address: true, images: true, isApproved: true, openHour: true, closeHour: true,
        courts: { select: { id: true, sport: true, isActive: true, pricePerHour: true } },
      },
    }),
  ]);

  res.json({
    success: true,
    stats: {
      earningsThisMonth: month._sum.totalAmount ?? 0,
      paidBookingsThisMonth: month._count,
      earningsAllTime: allTime._sum.totalAmount ?? 0,
      paidBookingsAllTime: allTime._count,
      bookingsToday: todaysBookings.length,
      upcomingBookings: upcomingCount,
      venues: venues.length,
      pendingVenues: venues.filter((v) => !v.isApproved).length,
    },
    earningsByDay: dailyEarnings(recentPayments, CHART_DAYS),
    today: todaysBookings.map(toBookingResponse),
    venues,
  });
}

// GET /api/owner/bookings?venueId=&date=&status=&when=&page=&limit=
// Bookings at the owner's venues, with the player's contact details
// (the owner needs them to reach players, e.g. if a court floods).
export async function listOwnerBookings(req, res) {
  const { venueId, date, status, when, page, limit } = req.validated.query;
  const ownerId = req.user.id;
  await releaseExpiredHolds(ownedBy(ownerId));

  const where = {
    court: { venue: { ownerId, ...(venueId && { id: venueId }) } },
    ...bookingListFilter({ status, when }, todayIST(), ACTIVE_STATUSES),
    ...(date && { date: new Date(`${date}T00:00:00Z`) }),
  };

  const [total, bookings] = await prisma.$transaction([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      orderBy: bookingOrder(when),
      skip: (page - 1) * limit,
      take: limit,
      include: { ...bookingInclude, user: playerSelect },
    }),
  ]);

  res.json({
    success: true,
    bookings: bookings.map(toBookingResponse),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}
