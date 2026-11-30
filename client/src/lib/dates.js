// Dates for booking search, in India time (IST), as "YYYY-MM-DD" strings,
// matching what the API expects. (Same rule as server/src/lib/time.js.)
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const MAX_DAYS_AHEAD = 30; // keep in sync with server/src/lib/booking.js

export const todayISO = () => new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);

export const addDaysISO = (iso, days) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

export const currentHourIST = () => new Date(Date.now() + IST_OFFSET_MS).getUTCHours();

export const isValidISODate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s ?? '') && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

// For the date strip: { weekday: 'Sat', day: '29', month: 'Nov' }
export function dateParts(iso) {
  const parts = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
    .formatToParts(new Date(`${iso}T00:00:00Z`));
  const get = (type) => parts.find((p) => p.type === type)?.value ?? '';
  return { weekday: get('weekday'), day: get('day'), month: get('month') };
}

// "Saturday, 29 November 2026" (booking details)
export const formatLongDate = (iso) =>
  new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`)
  );

// "Today", "Tomorrow", or "Sat, 29 Nov"
export function formatDateLabel(iso) {
  const today = todayISO();
  if (iso === today) return 'Today';
  if (iso === addDaysISO(today, 1)) return 'Tomorrow';
  return new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`)
  );
}
