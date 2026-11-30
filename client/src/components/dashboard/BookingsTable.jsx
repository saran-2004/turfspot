import { useState } from 'react';
import { Link } from 'react-router';
import { useCancelBooking } from '../../hooks/useBookings.js';
import { formatDateLabel } from '../../lib/dates.js';
import { formatHour, formatRupees } from '../../lib/format.js';
import { getSport } from '../../lib/sports.js';
import BookingStatusBadge from '../BookingStatusBadge.jsx';
import { Alert, Button } from '../ui.jsx';

// Bookings list for owners and admins: when, where, who, amount, status, cancel.
// Laptops: a table. Phones: one card per booking (a 6-column table doesn't fit).
// Owners/admins may cancel any active booking; paid ones are refunded in full
// (the server enforces this: PATCH /api/bookings/:id/cancel).
export default function BookingsTable({ bookings, showVenue = true }) {
  const cancel = useCancelBooking();
  const [confirmId, setConfirmId] = useState(null);

  const doCancel = (id) => cancel.mutate(id, { onSuccess: () => setConfirmId(null) });
  const canCancel = (b) => b.status === 'PENDING' || b.status === 'CONFIRMED';

  const cancelCell = (b) =>
    !canCancel(b) ? null : confirmId === b.id ? (
      <span className="inline-flex items-center gap-1.5">
        <Button variant="danger" className="px-2.5! py-1! text-xs" loading={cancel.isPending} onClick={() => doCancel(b.id)}>
          {b.status === 'CONFIRMED' ? `Cancel + refund ${formatRupees(b.totalAmount)}` : 'Yes, cancel'}
        </Button>
        <Button variant="ghost" className="px-2! py-1! text-xs" onClick={() => setConfirmId(null)}>Keep</Button>
      </span>
    ) : (
      <Button variant="secondary" className="px-2.5! py-1! text-xs" onClick={() => { cancel.reset(); setConfirmId(b.id); }}>
        Cancel
      </Button>
    );

  const player = (b) => (
    <>
      <span className="block font-medium text-fg">{b.user?.name}</span>
      <span className="block text-xs text-subtle">{b.user?.phone || b.user?.email}</span>
    </>
  );

  return (
    <div className="space-y-3">
      {cancel.data && <Alert tone="success">{cancel.data.message}</Alert>}
      {cancel.error && <Alert>{cancel.error.message}</Alert>}

      {/* Laptops and tablets */}
      <div className="hidden overflow-x-auto rounded-2xl border border-line bg-surface md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-surface-2 text-xs text-subtle">
            <tr>
              <th className="px-4 py-3 font-semibold">When</th>
              <th className="px-4 py-3 font-semibold">{showVenue ? 'Venue · court' : 'Court'}</th>
              <th className="px-4 py-3 font-semibold">Player</th>
              <th className="px-4 py-3 text-right font-semibold">Amount</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {bookings.map((b) => (
              <tr key={b.id} className="align-top">
                <td className="px-4 py-3">
                  <span className="block font-medium text-fg">{formatDateLabel(b.date)}</span>
                  <span className="text-xs text-subtle">{formatHour(b.startHour)} – {formatHour(b.endHour)}</span>
                </td>
                <td className="px-4 py-3">
                  {showVenue && (
                    <Link to={`/venues/${b.court.venue.id}`} className="block font-medium text-fg hover:text-link">{b.court.venue.name}</Link>
                  )}
                  <span className={showVenue ? 'text-xs text-subtle' : 'font-medium text-fg'}>
                    {b.court.name} · {getSport(b.court.sport).label}
                  </span>
                </td>
                <td className="px-4 py-3">{player(b)}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums text-fg">{formatRupees(b.totalAmount)}</td>
                <td className="px-4 py-3"><BookingStatusBadge status={b.status} /></td>
                <td className="px-4 py-3 text-right">{cancelCell(b)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Phones */}
      <ul className="space-y-3 md:hidden">
        {bookings.map((b) => (
          <li key={b.id} className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-fg">
                  {formatDateLabel(b.date)} · {formatHour(b.startHour)} – {formatHour(b.endHour)}
                </p>
                <p className="truncate text-sm text-subtle">
                  {showVenue && `${b.court.venue.name} · `}{b.court.name}
                </p>
              </div>
              <BookingStatusBadge status={b.status} />
            </div>
            <div className="mt-3 flex items-end justify-between gap-3 border-t border-line pt-3 text-sm">
              <div className="min-w-0">{player(b)}</div>
              <span className="font-bold text-fg">{formatRupees(b.totalAmount)}</span>
            </div>
            {canCancel(b) && <div className="mt-3">{cancelCell(b)}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}
