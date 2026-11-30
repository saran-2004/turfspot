import { addDays, formatDate, slotStartTime, todayIST } from './time.js';

// Helpers for dashboard numbers. Money is always in paise.

// The real moment the current month started in India (1st, 00:00 IST)
export function monthStartIST() {
  const today = todayIST();
  const firstOfMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  return slotStartTime(firstOfMonth, 0);
}

// The real moment, N-1 days ago, that day started in IST (start of a chart of N days)
export function daysAgoStartIST(days) {
  return slotStartTime(addDays(todayIST(), -(days - 1)), 0);
}

// [{ paidAt, totalAmount }] -> one entry per day for the last N days (IST),
// including days with no earnings, e.g. [{ date: '2026-11-17', amount: 0, bookings: 0 }, ...]
export function dailyEarnings(payments, days) {
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
  const series = new Map();
  for (let i = days - 1; i >= 0; i--) {
    series.set(formatDate(addDays(todayIST(), -i)), { amount: 0, bookings: 0 });
  }
  for (const p of payments) {
    const day = formatDate(new Date(p.paidAt.getTime() + IST_OFFSET_MS)); // the IST calendar day
    const entry = series.get(day);
    if (entry) {
      entry.amount += p.totalAmount;
      entry.bookings += 1;
    }
  }
  return [...series].map(([date, v]) => ({ date, ...v }));
}

// Upcoming without a status filter = only bookings that will actually be played.
// (Same rule as the player's "My bookings".)
export function bookingListFilter({ status, when }, today, activeStatuses) {
  return {
    ...(status ? { status } : when === 'upcoming' && { status: { in: activeStatuses } }),
    ...(when === 'upcoming' && { date: { gte: today } }),
    ...(when === 'past' && { date: { lt: today } }),
  };
}

export const bookingOrder = (when) =>
  when === 'upcoming' ? [{ date: 'asc' }, { startHour: 'asc' }] : [{ date: 'desc' }, { startHour: 'desc' }];
