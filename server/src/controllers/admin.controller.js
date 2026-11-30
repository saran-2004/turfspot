import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/AppError.js';
import { ACTIVE_STATUSES, releaseExpiredHolds } from '../lib/booking.js';
import { todayIST } from '../lib/time.js';
import { bookingListFilter, bookingOrder, dailyEarnings, daysAgoStartIST } from '../lib/stats.js';
import { bookingInclude, toBookingResponse } from './booking.controller.js';

const CHART_DAYS = 14;
const page = (p, limit, total) => ({ page: p, limit, total, totalPages: Math.ceil(total / limit) });
const contains = (q) => ({ contains: q, mode: 'insensitive' });

// GET /api/admin/stats  Platform-wide numbers for the admin overview.
export async function getAdminStats(req, res) {
  await releaseExpiredHolds();

  const [usersByRole, venuesByApproval, bookingsByStatus, revenue, refunds, pendingRefunds, recentPayments] =
    await Promise.all([
      prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
      prisma.venue.groupBy({ by: ['isApproved'], _count: { _all: true } }),
      prisma.booking.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.booking.aggregate({ where: { status: 'CONFIRMED' }, _sum: { totalAmount: true } }),
      prisma.booking.aggregate({ where: { refundAmount: { not: null } }, _sum: { refundAmount: true }, _count: true }),
      // Refund owed but Razorpay hasn't accepted it yet (the job keeps retrying)
      prisma.booking.count({ where: { refundAmount: { not: null }, razorpayRefundId: null } }),
      prisma.booking.findMany({
        where: { status: 'CONFIRMED', paidAt: { gte: daysAgoStartIST(CHART_DAYS) } },
        select: { paidAt: true, totalAmount: true },
      }),
    ]);

  // groupBy rows -> { PLAYER: 3, OWNER: 1, ... } (missing groups count as 0)
  const countBy = (rows, key, keys) =>
    Object.fromEntries(keys.map((k) => [String(k), rows.find((r) => r[key] === k)?._count._all ?? 0]));

  const venues = countBy(venuesByApproval, 'isApproved', [true, false]);
  res.json({
    success: true,
    stats: {
      users: countBy(usersByRole, 'role', ['PLAYER', 'OWNER', 'ADMIN']),
      venues: { approved: venues.true, pending: venues.false },
      bookings: countBy(bookingsByStatus, 'status', ['PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED']),
      revenue: revenue._sum.totalAmount ?? 0, // paid and not refunded
      refunded: refunds._sum.refundAmount ?? 0,
      refundCount: refunds._count,
      pendingRefunds,
    },
    earningsByDay: dailyEarnings(recentPayments, CHART_DAYS),
  });
}

// GET /api/admin/venues?status=pending|approved&q=&page=&limit=
// Pending venues first (the approval queue), then newest.
export async function listAdminVenues(req, res) {
  const { status, q, page: p, limit } = req.validated.query;
  const where = {
    ...(status && { isApproved: status === 'approved' }),
    ...(q && { OR: [{ name: contains(q) }, { city: contains(q) }, { owner: { email: contains(q) } }] }),
  };

  const [total, venues] = await prisma.$transaction([
    prisma.venue.count({ where }),
    prisma.venue.findMany({
      where,
      orderBy: [{ isApproved: 'asc' }, { createdAt: 'desc' }],
      skip: (p - 1) * limit,
      take: limit,
      include: {
        owner: { select: { id: true, name: true, email: true, phone: true } },
        courts: { select: { id: true, name: true, sport: true, pricePerHour: true, isActive: true } },
      },
    }),
  ]);
  res.json({ success: true, venues, pagination: page(p, limit, total) });
}

// PATCH /api/admin/venues/:id/approval  { isApproved }
// Approve = players can find and book it. Unapprove = hidden again (existing
// bookings stay valid; the owner and admins can still see the venue).
export async function setVenueApproval(req, res) {
  const { id } = req.validated.params;
  const { isApproved } = req.body;

  const exists = await prisma.venue.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw new AppError(404, 'Venue not found');

  const venue = await prisma.venue.update({ where: { id }, data: { isApproved } });
  res.json({
    success: true,
    message: isApproved ? 'Venue approved. Players can now find and book it.' : 'Venue hidden from players.',
    venue,
  });
}

// GET /api/admin/bookings?status=&when=&q=&page=&limit=   q = venue name, player name or email
export async function listAdminBookings(req, res) {
  const { status, when, q, page: p, limit } = req.validated.query;
  await releaseExpiredHolds();

  const where = {
    ...bookingListFilter({ status, when }, todayIST(), ACTIVE_STATUSES),
    ...(q && {
      OR: [{ court: { venue: { name: contains(q) } } }, { user: { name: contains(q) } }, { user: { email: contains(q) } }],
    }),
  };

  const [total, bookings] = await prisma.$transaction([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      orderBy: when ? bookingOrder(when) : [{ createdAt: 'desc' }], // default: newest bookings first
      skip: (p - 1) * limit,
      take: limit,
      include: { ...bookingInclude, user: { select: { id: true, name: true, email: true, phone: true } } },
    }),
  ]);
  res.json({ success: true, bookings: bookings.map(toBookingResponse), pagination: page(p, limit, total) });
}

// GET /api/admin/users?role=&q=&page=&limit=   (never returns password hashes)
export async function listAdminUsers(req, res) {
  const { role, q, page: p, limit } = req.validated.query;
  const where = {
    ...(role && { role }),
    ...(q && { OR: [{ name: contains(q) }, { email: contains(q) }] }),
  };

  const [total, users] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (p - 1) * limit,
      take: limit,
      select: {
        id: true, name: true, email: true, phone: true, role: true, createdAt: true,
        _count: { select: { venues: true, bookings: true } },
      },
    }),
  ]);
  res.json({ success: true, users, pagination: page(p, limit, total) });
}
