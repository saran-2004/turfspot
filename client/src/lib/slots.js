// Slot selection rules for the slot picker (pure functions, no React).
//
// A selection is { start, end } with end EXCLUSIVE, same as the API:
// { start: 18, end: 20 } = 6 PM to 8 PM = 2 hours. null = nothing picked.
// The server checks all of this again; this only makes the picker friendly.

export const MAX_HOURS = 4; // keep in sync with MAX_HOURS_PER_BOOKING in server/src/lib/booking.js

const isFree = (slots, hour) => slots.some((s) => s.hour === hour && s.status === 'available');

// Are all hours from..to-1 free?
const allFree = (slots, from, to) => {
  for (let h = from; h < to; h++) if (!isFree(slots, h)) return false;
  return true;
};

// The selection after the player taps `hour`:
// - tap a free hour with nothing picked     -> that one hour
// - tap a free hour just after/before it    -> stretch the range (all hours in between
//   must be free, max 4 hours); otherwise start again from the tapped hour
// - tap the only picked hour                -> clear
// - tap inside a longer range               -> shorten it to end at that hour
export function nextSelection(selection, hour, slots) {
  if (!isFree(slots, hour)) return selection;
  if (!selection) return { start: hour, end: hour + 1 };

  const { start, end } = selection;
  if (hour >= start && hour < end) {
    if (end - start === 1) return null;
    return { start, end: hour + 1 };
  }
  if (hour >= end && hour + 1 - start <= MAX_HOURS && allFree(slots, end, hour + 1)) {
    return { start, end: hour + 1 };
  }
  if (hour < start && end - hour <= MAX_HOURS && allFree(slots, hour, start)) {
    return { start: hour, end };
  }
  return { start: hour, end: hour + 1 };
}

// A selection taken from the URL (?hour=18&hours=2) only counts if those hours are free.
export function selectionFromUrl(hour, hours, slots) {
  const start = Number.parseInt(hour, 10);
  if (!Number.isInteger(start)) return null;
  const length = Math.min(Math.max(Number.parseInt(hours, 10) || 1, 1), MAX_HOURS);
  if (allFree(slots, start, start + length)) return { start, end: start + length };
  return isFree(slots, start) ? { start, end: start + 1 } : null;
}
