import { useSearchParams } from 'react-router';
import { useOwnerBookings, useOwnerStats } from '../../hooks/useDashboard.js';
import { isValidISODate } from '../../lib/dates.js';
import { STATUS_OPTIONS } from '../../components/BookingStatusBadge.jsx';
import BookingsTable from '../../components/dashboard/BookingsTable.jsx';
import { DashboardHeader, FilterSelect, Segmented } from '../../components/dashboard/parts.jsx';
import Pagination from '../../components/Pagination.jsx';
import { Alert, PageLoader } from '../../components/ui.jsx';
import { OWNER_TABS } from './ownerTabs.js';

const WHEN = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'all', label: 'All' },
];

// /owner/bookings  Data: GET /api/owner/bookings. Filters live in the URL
// (?when=&venueId=&status=&date=&page=), so the dashboard can link to one venue's bookings.
export default function OwnerBookingsPage() {
  const [params, setParams] = useSearchParams();
  const { data: owner } = useOwnerStats(); // for the venue dropdown (already cached from the dashboard)
  const venues = owner?.venues ?? [];

  const when = WHEN.some((w) => w.value === params.get('when')) ? params.get('when') : 'upcoming';
  const venueId = params.get('venueId') ?? '';
  const status = params.get('status') ?? '';
  const date = isValidISODate(params.get('date')) ? params.get('date') : '';
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);

  const { data, isPending, isError, error, isPlaceholderData } = useOwnerBookings({
    when: when === 'all' ? undefined : when,
    venueId,
    status,
    date,
    page,
  });

  // Any filter change goes back to page 1
  const setFilter = (key, value) => {
    const p = new URLSearchParams(params);
    if (!value || (key === 'when' && value === 'upcoming')) p.delete(key);
    else p.set(key, value);
    if (key !== 'page') p.delete('page');
    setParams(p);
  };

  return (
    <div className="min-h-[70vh] bg-surface-2">
      <DashboardHeader title="Bookings" subtitle="Who is playing when, at your venues." tabs={OWNER_TABS} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Segmented label="Which bookings" options={WHEN} value={when} onChange={(v) => setFilter('when', v)} />
          {venues.length > 1 && (
            <FilterSelect
              label="Venue"
              value={venueId}
              onChange={(v) => setFilter('venueId', v)}
              options={[{ value: '', label: 'All venues' }, ...venues.map((v) => ({ value: v.id, label: v.name }))]}
            />
          )}
          <FilterSelect
            label="Status"
            value={status}
            onChange={(v) => setFilter('status', v)}
            options={[{ value: '', label: 'All' }, ...STATUS_OPTIONS]}
          />
          <label className="flex items-center gap-2 text-sm text-muted">
            Date
            <input
              type="date"
              value={date}
              onChange={(e) => setFilter('date', e.target.value)}
              className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-fg"
            />
          </label>
        </div>

        <div className={`mt-6 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
          {isPending ? (
            <PageLoader />
          ) : isError ? (
            <Alert>{error.message}</Alert>
          ) : data.bookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-14 text-center">
              <p className="font-semibold text-fg">No bookings match these filters</p>
              <p className="mt-1 text-sm text-muted">New bookings show up here as soon as players book.</p>
            </div>
          ) : (
            <>
              <p className="mb-3 text-sm text-subtle">{data.pagination.total} bookings</p>
              <BookingsTable bookings={data.bookings} showVenue={venues.length !== 1} />
              <Pagination page={page} totalPages={data.pagination.totalPages} onPageChange={(p) => setFilter('page', String(p))} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
