// Coloured pill for a booking status. "Awaiting payment" reads better than PENDING.
const STATUS = {
  PENDING: { label: 'Awaiting payment', className: 'bg-amber-100 text-amber-800' },
  CONFIRMED: { label: 'Confirmed', className: 'bg-brand-100 text-brand-800' },
  CANCELLED: { label: 'Cancelled', className: 'bg-red-100 text-red-700' },
  EXPIRED: { label: 'Expired', className: 'bg-surface-2 text-muted' },
};

export const STATUS_OPTIONS = Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }));

export default function BookingStatusBadge({ status, className = '' }) {
  const s = STATUS[status] ?? { label: status, className: 'bg-surface-2 text-muted' };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.className} ${className}`}>
      {s.label}
    </span>
  );
}
