import { Link } from 'react-router';
import { useCurrentUser } from '../../hooks/useAuth.js';
import { useOwnerStats } from '../../hooks/useDashboard.js';
import { formatHour, formatRupees, plural } from '../../lib/format.js';
import { getSport } from '../../lib/sports.js';
import BookingStatusBadge from '../../components/BookingStatusBadge.jsx';
import EarningsChart from '../../components/dashboard/EarningsChart.jsx';
import { ApprovalBadge, DashboardHeader, StatTile } from '../../components/dashboard/parts.jsx';
import SportIcon from '../../components/SportIcon.jsx';
import { Alert, PageLoader } from '../../components/ui.jsx';
import { OWNER_TABS } from './ownerTabs.js';

// /owner  Everything an owner checks daily, from ONE request: GET /api/owner/stats
export default function OwnerDashboardPage() {
  const { user } = useCurrentUser();
  const { data, isPending, isError, error } = useOwnerStats();

  return (
    <div className="min-h-[70vh] bg-surface-2">
      <DashboardHeader
        title="Dashboard"
        subtitle={`Welcome back, ${user.name.split(' ')[0]}.`}
        tabs={OWNER_TABS}
        action={
          <Link to="/owner/venues/new" className="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">
            + Add venue
          </Link>
        }
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {isPending ? (
          <PageLoader />
        ) : isError ? (
          <Alert>{error.message}</Alert>
        ) : data.venues.length === 0 ? (
          <FirstVenue />
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatTile
                label="Earnings this month"
                value={formatRupees(data.stats.earningsThisMonth)}
                note={`${plural(data.stats.paidBookingsThisMonth, 'paid booking')} · ${formatRupees(data.stats.earningsAllTime)} all time`}
              />
              <StatTile label="Bookings today" value={data.stats.bookingsToday} note="Paid or awaiting payment" />
              <StatTile label="Upcoming bookings" value={data.stats.upcomingBookings} note="Today and later" />
              <StatTile
                label="Venues"
                value={data.stats.venues}
                note={data.stats.pendingVenues ? `${data.stats.pendingVenues} waiting for approval` : 'All live'}
                tone={data.stats.pendingVenues ? 'attention' : 'default'}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="min-w-0 lg:col-span-2">
                <EarningsChart data={data.earningsByDay} title="Earnings" subtitle="Last 14 days, by payment date (refunds excluded)" />
              </div>
              <TodaySchedule bookings={data.today} />
            </div>

            <section>
              <h2 className="mb-3 text-lg font-bold text-fg">Your venues</h2>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.venues.map((v) => (
                  <VenueRow key={v.id} venue={v} />
                ))}
              </ul>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

function TodaySchedule({ bookings }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="font-semibold text-fg">Today</h2>
        <Link to="/owner/bookings" className="text-sm font-semibold text-link hover:underline">All bookings</Link>
      </div>
      {bookings.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No bookings today.</p>
      ) : (
        <ul className="mt-3 max-h-72 divide-y divide-line overflow-y-auto">
          {bookings.map((b) => (
            <li key={b.id} className="flex items-center gap-3 py-3">
              <span className="w-16 shrink-0 text-sm font-semibold tabular-nums text-fg">{formatHour(b.startHour)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-fg">{b.user.name}</span>
                <span className="block truncate text-xs text-subtle">
                  {b.court.name} · {b.hours} h · {b.user.phone || b.user.email}
                </span>
              </span>
              <BookingStatusBadge status={b.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function VenueRow({ venue }) {
  const active = venue.courts.filter((c) => c.isActive);
  const sports = [...new Set(venue.courts.map((c) => c.sport))];
  const sport = getSport(sports[0] ?? 'FOOTBALL');
  return (
    <li className="flex gap-4 rounded-2xl border border-line bg-surface p-4">
      <div className={`relative size-20 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br ${sport.cover}`}>
        {venue.images[0] ? (
          <img src={venue.images[0]} alt="" className="size-full object-cover" onError={(e) => e.currentTarget.remove()} />
        ) : (
          <SportIcon sport={sport.value} className="absolute inset-0 m-auto size-8 text-white/70" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="truncate font-semibold text-fg">{venue.name}</p>
        </div>
        <p className="truncate text-sm text-subtle">{venue.city}</p>
        <div className="mt-1.5"><ApprovalBadge isApproved={venue.isApproved} /></div>
        <p className="mt-1.5 text-xs text-subtle">
          {active.length} of {venue.courts.length} courts taking bookings · {formatHour(venue.openHour)} – {formatHour(venue.closeHour)}
        </p>
        <div className="mt-3 flex gap-4 text-sm font-semibold">
          <Link to={`/owner/venues/${venue.id}`} className="text-link hover:underline">Manage</Link>
          <Link to={`/owner/bookings?venueId=${venue.id}`} className="text-link hover:underline">Bookings</Link>
          <Link to={`/venues/${venue.id}`} className="text-muted hover:text-fg">View page</Link>
        </div>
      </div>
    </li>
  );
}

// Empty state for a brand-new owner: the 3 steps to start getting bookings
function FirstVenue() {
  const steps = [
    ['Add your venue', 'Name, address, opening hours and photos.'],
    ['Add courts', 'One per turf or court, each with its sport and hourly price.'],
    ['Get approved', 'An admin checks the listing, then players can book it.'],
  ];
  return (
    <div className="rounded-2xl border border-line bg-surface p-8 text-center">
      <h2 className="text-xl font-bold text-fg">List your first venue</h2>
      <ol className="mx-auto mt-6 grid max-w-3xl gap-4 text-left sm:grid-cols-3">
        {steps.map(([title, text], i) => (
          <li key={title} className="rounded-xl bg-surface-2 p-4">
            <span className="grid size-7 place-items-center rounded-full bg-brand-500 text-sm font-bold text-white">{i + 1}</span>
            <p className="mt-3 font-semibold text-fg">{title}</p>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ol>
      <Link to="/owner/venues/new" className="mt-6 inline-block rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">
        Add venue
      </Link>
    </div>
  );
}
