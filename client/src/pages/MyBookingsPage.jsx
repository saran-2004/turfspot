import { Link, useSearchParams } from 'react-router';
import { useMyBookings } from '../hooks/useBookings.js';
import { formatCountdown, useCountdown } from '../hooks/useCountdown.js';
import { dateParts } from '../lib/dates.js';
import { formatHour, formatRupees } from '../lib/format.js';
import { getSport } from '../lib/sports.js';
import BookingStatusBadge, { STATUS_OPTIONS } from '../components/BookingStatusBadge.jsx';
import Pagination from '../components/Pagination.jsx';
import { Alert, PageLoader, fieldClass } from '../components/ui.jsx';

const TABS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'all', label: 'All' },
];

// /bookings  Data: GET /api/bookings/mine?when=&status=&page=
// Tab, status and page are kept in the URL (?tab=past&status=CANCELLED&page=2),
// so refresh and the back button keep the same view.
export default function MyBookingsPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'upcoming';
  const status = STATUS_OPTIONS.some((s) => s.value === params.get('status')) ? params.get('status') : '';
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);

  const { data, isPending, isError, error, isPlaceholderData } = useMyBookings({
    when: tab === 'all' ? undefined : tab,
    status: status || undefined,
    page,
  });

  // Any filter change goes back to page 1
  const setFilter = (changes) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (!v || (k === 'tab' && v === 'upcoming')) p.delete(k);
      else p.set(k, v);
    }
    if (!('page' in changes)) p.delete('page');
    setParams(p);
  };

  return (
    <div className="bg-surface-2">
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-fg sm:text-4xl lg:text-5xl">My bookings</h1>
            <p className="mt-1 text-sm text-muted">Pay, view or cancel your bookings.</p>
          </div>
          <Link to="/explore" className="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">
            Book a venue
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Which bookings" className="inline-flex rounded-xl border border-line bg-surface p-1">
            {TABS.map((t) => (
              <button
                key={t.value}
                role="tab"
                aria-selected={tab === t.value}
                onClick={() => setFilter({ tab: t.value })}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                  tab === t.value ? 'bg-brand-500 text-white' : 'text-muted hover:text-fg'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-muted">
            Status
            <select
              value={status}
              onChange={(e) => setFilter({ status: e.target.value })}
              className={`${fieldClass} w-auto border-line py-1.5 focus:border-brand-500 focus:ring-brand-500/15`}
            >
              <option value="">All</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-6">
          {isPending ? (
            <PageLoader />
          ) : isError ? (
            <Alert>{error.message}</Alert>
          ) : data.bookings.length === 0 ? (
            <EmptyState tab={tab} filtered={Boolean(status)} onClear={() => setFilter({ status: '' })} />
          ) : (
            <>
              <ul className={`space-y-3 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
                {data.bookings.map((b) => (
                  <BookingRow key={b.id} booking={b} />
                ))}
              </ul>
              <Pagination page={page} totalPages={data.pagination.totalPages} onPageChange={(p) => setFilter({ page: String(p) })} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function BookingRow({ booking }) {
  const { court } = booking;
  const { weekday, day, month } = dateParts(booking.date);
  const secondsLeft = useCountdown(booking.status === 'PENDING' ? booking.expiresAt : null);
  const faded = booking.status === 'CANCELLED' || booking.status === 'EXPIRED';

  return (
    <li>
      <Link
        to={`/bookings/${booking.id}`}
        className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition hover:border-brand-300 hover:shadow-card"
      >
        <div className={`flex w-14 shrink-0 flex-col items-center rounded-xl py-2 ${faded ? 'bg-surface-2 text-subtle' : 'bg-brand-50 text-brand-700'}`}>
          <span className="text-[11px] font-medium">{weekday}</span>
          <span className="text-xl font-bold leading-tight">{day}</span>
          <span className="text-[11px]">{month}</span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-fg">{court.venue.name}</p>
          <p className="truncate text-sm text-subtle">
            {court.name} · {getSport(court.sport).label} · {court.venue.city}
          </p>
          <p className="mt-0.5 text-sm font-medium text-muted">
            {formatHour(booking.startHour)} – {formatHour(booking.endHour)}
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <BookingStatusBadge status={booking.status} />
          <span className="text-sm font-bold text-fg">{formatRupees(booking.totalAmount)}</span>
          {secondsLeft > 0 && <span className="text-xs font-semibold text-amber-700">Pay in {formatCountdown(secondsLeft)}</span>}
        </div>
      </Link>
    </li>
  );
}

function EmptyState({ tab, filtered, onClear }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-14 text-center">
      <p className="font-semibold text-fg">
        {filtered ? 'No bookings with this status' : tab === 'upcoming' ? 'No upcoming bookings' : tab === 'past' ? 'No past bookings' : 'No bookings yet'}
      </p>
      <p className="mt-1 text-sm text-muted">
        {filtered ? 'Try another status.' : 'Find a turf or court and book your first slot.'}
      </p>
      {filtered ? (
        <button onClick={onClear} className="mt-5 text-sm font-semibold text-link hover:underline">Clear filter</button>
      ) : (
        <Link to="/explore" className="mt-5 inline-block rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">
          Explore venues
        </Link>
      )}
    </div>
  );
}
