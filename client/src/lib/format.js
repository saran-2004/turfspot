// The API sends money in PAISE (integers). Only convert to rupees for display.
// 80000 -> "₹800", 45050 -> "₹450.50", 160000 -> "₹1,600"
const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatRupees(paise) {
  return rupees.format(paise / 100);
}

// plural(1, 'booking') -> "1 booking", plural(3, 'booking') -> "3 bookings"
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// 6 -> "6 AM", 13 -> "1 PM", 0/24 -> "12 AM"
export function formatHour(hour) {
  const h = hour % 24;
  const suffix = h < 12 ? 'AM' : 'PM';
  return `${h % 12 === 0 ? 12 : h % 12} ${suffix}`;
}
