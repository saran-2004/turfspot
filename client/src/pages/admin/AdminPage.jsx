import { Link, useSearchParams } from 'react-router';
import { useAdminList, useAdminStats, useSetApproval } from '../../hooks/useDashboard.js';
import { formatHour, formatRupees, plural } from '../../lib/format.js';
import { getSport } from '../../lib/sports.js';
import { STATUS_OPTIONS } from '../../components/BookingStatusBadge.jsx';
import BookingsTable from '../../components/dashboard/BookingsTable.jsx';
import EarningsChart from '../../components/dashboard/EarningsChart.jsx';
import { ApprovalBadge, DashboardHeader, FilterSelect, SearchForm, Segmented, StatTile } from '../../components/dashboard/parts.jsx';
import Pagination from '../../components/Pagination.jsx';
import { Alert, Button, PageLoader } from '../../components/ui.jsx';

const TABS = ['overview', 'venues', 'bookings', 'users'];
const LABELS = { overview: 'Overview', venues: 'Venues', bookings: 'Bookings', users: 'Users' };

// /admin?tab=overview|venues|bookings|users  (+ each tab's filters, all in the URL)
export default function AdminPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'overview';
  const { data: overview } = useAdminStats(); // also gives the pending count for the tab label
  const pending = overview?.stats.venues.pending ?? 0;

  // Change one filter: empty values are removed and the page goes back to 1
  const setFilter = (key, value) => {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value);
    else p.delete(key);
    if (key !== 'page') p.delete('page');
    setParams(p);
  };
  const filters = { get: (k) => params.get(k) ?? '', set: setFilter, page: Math.max(1, Number.parseInt(params.get('page'), 10) || 1) };

  const tabs = TABS.map((t) => ({
    to: t === 'overview' ? '/admin' : `/admin?tab=${t}`,
    label: t === 'venues' && pending ? `Venues (${pending} to review)` : LABELS[t],
    active: t === tab,
  }));

  return (
    <div className="min-h-[70vh] bg-surface-2">
      <DashboardHeader title="Admin" subtitle="Approve venues and keep an eye on the whole platform." tabs={tabs} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {tab === 'overview' && <Overview />}
        {tab === 'venues' && <VenuesTab filters={filters} />}
        {tab === 'bookings' && <BookingsTab filters={filters} />}
        {tab === 'users' && <UsersTab filters={filters} />}
      </div>
    </div>
  );
}

function ListState({ query, empty, children }) {
  if (query.isPending) return <PageLoader />;
  if (query.isError) return <Alert>{query.error.message}</Alert>;
  if (query.data.pagination.total === 0) {
    return <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-14 text-center text-sm text-muted">{empty}</div>;
  }
  return <div className={`transition-opacity ${query.isPlaceholderData ? 'opacity-60' : ''}`}>{children}</div>;
}

// ---------- overview ----------

function Overview() {
  const { data, isPending, isError, error } = useAdminStats();
  if (isPending) return <PageLoader />;
  if (isError) return <Alert>{error.message}</Alert>;
  const { stats } = data;
  const b = stats.bookings;

  return (
    <div className="space-y-8">
      {stats.venues.pending > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4">
          <p className="text-sm font-medium text-amber-900">
            {stats.venues.pending} {stats.venues.pending === 1 ? 'venue is' : 'venues are'} waiting for approval.
          </p>
          <Link to="/admin?tab=venues&status=pending" className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600">Review now</Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Revenue (paid, not refunded)" value={formatRupees(stats.revenue)} note={plural(b.CONFIRMED, 'confirmed booking')} />
        <StatTile
          label="Refunded"
          value={formatRupees(stats.refunded)}
          note={stats.pendingRefunds ? `${stats.pendingRefunds} still being retried` : `${plural(stats.refundCount, 'refund')}, none pending`}
          tone={stats.pendingRefunds ? 'attention' : 'default'}
        />
        <StatTile label="Venues" value={stats.venues.approved + stats.venues.pending} note={`${stats.venues.approved} live · ${stats.venues.pending} pending`} />
        <StatTile label="Users" value={stats.users.PLAYER + stats.users.OWNER + stats.users.ADMIN} note={`${plural(stats.users.PLAYER, 'player')} · ${plural(stats.users.OWNER, 'owner')} · ${plural(stats.users.ADMIN, 'admin')}`} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <EarningsChart data={data.earningsByDay} title="Platform revenue" subtitle="Last 14 days, by payment date (refunds excluded)" />
        </div>
        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-semibold text-fg">Bookings by status</h2>
          <dl className="mt-4 space-y-3 text-sm">
            {STATUS_OPTIONS.map((s) => (
              <div key={s.value} className="flex items-center justify-between">
                <dt className="text-muted">{s.label}</dt>
                <dd>
                  <Link to={`/admin?tab=bookings&status=${s.value}`} className="font-semibold tabular-nums text-fg hover:text-link">{b[s.value]}</Link>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}

// ---------- venues (approval queue) ----------

function VenuesTab({ filters }) {
  const status = filters.get('status');
  const q = filters.get('q');
  const query = useAdminList('venues', { status, q, page: filters.page, limit: 10 });
  const approval = useSetApproval();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Venue status"
          value={status}
          onChange={(v) => filters.set('status', v)}
          options={[{ value: '', label: 'All' }, { value: 'pending', label: 'Waiting' }, { value: 'approved', label: 'Live' }]}
        />
        <SearchForm value={q} onSearch={(v) => filters.set('q', v)} placeholder="Name, city or owner email" />
      </div>
      {approval.data && <Alert tone="success">{approval.data.message}</Alert>}
      {approval.error && <Alert>{approval.error.message}</Alert>}

      <ListState query={query} empty="No venues match.">
        <ul className="space-y-3">
          {query.data?.venues.map((v) => (
            <li key={v.id} className="flex flex-wrap items-start gap-4 rounded-2xl border border-line bg-surface p-4">
              <div className="min-w-0 flex-1 basis-64">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/venues/${v.id}`} className="font-semibold text-fg hover:text-link">{v.name}</Link>
                  <ApprovalBadge isApproved={v.isApproved} />
                </div>
                <p className="text-sm text-subtle">{v.address}, {v.city} · {formatHour(v.openHour)} – {formatHour(v.closeHour)}</p>
                <p className="mt-1 text-sm text-muted">
                  Owner: <span className="font-medium text-fg">{v.owner.name}</span> · {v.owner.email}{v.owner.phone && ` · ${v.owner.phone}`}
                </p>
                <p className="mt-1 text-xs text-subtle">
                  {v.courts.length === 0
                    ? 'No courts yet'
                    : v.courts.map((c) => `${c.name} (${getSport(c.sport).label}, ${formatRupees(c.pricePerHour)}/hr${c.isActive ? '' : ', paused'})`).join(' · ')}
                  {' · '}{v.images.length} photos · added {new Date(v.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </p>
              </div>
              <div className="flex gap-2">
                <Link to={`/venues/${v.id}`} className="rounded-xl px-3 py-2.5 text-sm font-semibold text-muted ring-1 ring-line hover:bg-surface-2">Preview</Link>
                {v.isApproved ? (
                  <Button variant="secondary" loading={approval.isPending && approval.variables?.id === v.id} onClick={() => approval.mutate({ id: v.id, isApproved: false })}>
                    Hide
                  </Button>
                ) : (
                  <Button loading={approval.isPending && approval.variables?.id === v.id} onClick={() => approval.mutate({ id: v.id, isApproved: true })}>
                    Approve
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
        <Pagination page={filters.page} totalPages={query.data?.pagination.totalPages ?? 1} onPageChange={(p) => filters.set('page', String(p))} />
      </ListState>
    </div>
  );
}

// ---------- bookings ----------

function BookingsTab({ filters }) {
  const status = filters.get('status');
  const when = filters.get('when');
  const q = filters.get('q');
  const query = useAdminList('bookings', { status, when, q, page: filters.page });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <Segmented
            label="When"
            value={when}
            onChange={(v) => filters.set('when', v)}
            options={[{ value: '', label: 'Newest' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'past', label: 'Past' }]}
          />
          <FilterSelect label="Status" value={status} onChange={(v) => filters.set('status', v)} options={[{ value: '', label: 'All' }, ...STATUS_OPTIONS]} />
        </div>
        <SearchForm value={q} onSearch={(v) => filters.set('q', v)} placeholder="Venue, player name or email" />
      </div>
      <ListState query={query} empty="No bookings match.">
        <p className="mb-3 text-sm text-subtle">{query.data?.pagination.total} bookings</p>
        <BookingsTable bookings={query.data?.bookings ?? []} />
        <Pagination page={filters.page} totalPages={query.data?.pagination.totalPages ?? 1} onPageChange={(p) => filters.set('page', String(p))} />
      </ListState>
    </div>
  );
}

// ---------- users ----------

const ROLE_STYLE = {
  PLAYER: 'bg-sky-100 text-sky-800',
  OWNER: 'bg-brand-100 text-brand-800',
  ADMIN: 'bg-forest-900 text-white',
};

function UsersTab({ filters }) {
  const role = filters.get('role');
  const q = filters.get('q');
  const query = useAdminList('users', { role, q, page: filters.page });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Role"
          value={role}
          onChange={(v) => filters.set('role', v)}
          options={[{ value: '', label: 'All' }, { value: 'PLAYER', label: 'Players' }, { value: 'OWNER', label: 'Owners' }, { value: 'ADMIN', label: 'Admins' }]}
        />
        <SearchForm value={q} onSearch={(v) => filters.set('q', v)} placeholder="Name or email" />
      </div>
      <ListState query={query} empty="No users match.">
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-line bg-surface-2 text-xs text-subtle">
              <tr>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Contact</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 text-right font-semibold">Venues</th>
                <th className="px-4 py-3 text-right font-semibold">Bookings</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {query.data?.users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium text-fg">{u.name}</td>
                  <td className="px-4 py-3 text-muted">
                    <span className="block">{u.email}</span>
                    {u.phone && <span className="text-xs text-subtle">{u.phone}</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_STYLE[u.role]}`}>{u.role.toLowerCase()}</span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{u._count.venues}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{u._count.bookings}</td>
                  <td className="px-4 py-3 text-muted">{new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={filters.page} totalPages={query.data?.pagination.totalPages ?? 1} onPageChange={(p) => filters.set('page', String(p))} />
      </ListState>
    </div>
  );
}
