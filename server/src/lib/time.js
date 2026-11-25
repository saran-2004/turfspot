// Date/time helpers. All venues are in India, so "today" and "has this slot
// started?" are worked out in IST (UTC+5:30), not in the server's timezone
// (Render servers run in UTC).
//
// How dates are stored: Booking.date is a Postgres DATE column. Prisma reads
// and writes it as a JS Date at 00:00 UTC, e.g. "2026-11-26" -> 2026-11-26T00:00:00Z.
// So a "date" in this app is always a Date at UTC midnight.

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// "2026-11-26" -> Date at 2026-11-26T00:00:00Z
export function toDateOnly(dateString) {
  return new Date(`${dateString}T00:00:00Z`);
}

// Date -> "2026-11-26"
export function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

export function addDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}

// Today's date in India. Shifting "now" by +5:30 and reading the UTC date
// gives the IST calendar date (e.g. 01:00 IST on the 26th is still the 25th in UTC).
export function todayIST() {
  return toDateOnly(formatDate(new Date(Date.now() + IST_OFFSET_MS)));
}

// The real moment a slot starts. 18:00 IST on a date = date + 18h - 5h30m (in UTC).
export function slotStartTime(date, hour) {
  return new Date(date.getTime() + hour * HOUR_MS - IST_OFFSET_MS);
}

// True once the slot's start time has passed. A slot that is in progress
// counts as started, so it can't be booked or cancelled by the player.
export function hasStarted(date, hour) {
  return slotStartTime(date, hour) <= new Date();
}

// 18 -> "18:00", 24 -> "24:00"
export function hourLabel(hour) {
  return `${String(hour).padStart(2, '0')}:00`;
}
