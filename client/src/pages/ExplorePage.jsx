import { useRef } from 'react';
import { useSearchParams } from 'react-router';
import { useVenues } from '../hooks/useVenues.js';
import { useCountUp } from '../hooks/useCountUp.js';
import { MAX_DAYS_AHEAD, addDaysISO, formatDateLabel, isValidISODate, todayISO } from '../lib/dates.js';
import { formatHour } from '../lib/format.js';
import { FEATURED_SPORTS, SPORTS, getSport } from '../lib/sports.js';
import BookingSearch from '../components/BookingSearch.jsx';
import VenueCard, { VenueCardSkeleton } from '../components/VenueCard.jsx';
import Pagination from '../components/Pagination.jsx';
import Reveal from '../components/Reveal.jsx';
import SportIcon from '../components/SportIcon.jsx';
import { Alert, Button } from '../components/ui.jsx';

const SPORT_VALUES = new Set(SPORTS.map((s) => s.value.toLowerCase()));

// All search filters live in the URL (/explore?city=Kochi&sport=football&date=2026-11-28&hour=18&page=2):
// shareable links, working back button, refresh keeps the results.
// Anything invalid in a hand-typed URL is ignored instead of causing an error.
function readFilters(params) {
  const sport = (params.get('sport') ?? '').toLowerCase();
  const page = Number.parseInt(params.get('page') ?? '1', 10);
  const today = todayISO();
  let date = params.get('date');
  if (!isValidISODate(date) || date < today || date > addDaysISO(today, MAX_DAYS_AHEAD)) date = today;
  const hourNum = Number.parseInt(params.get('hour') ?? '', 10);
  return {
    city: params.get('city') ?? '',
    sport: SPORT_VALUES.has(sport) ? sport : '',
    q: params.get('q') ?? '',
    date,
    hour: Number.isInteger(hourNum) && hourNum >= 0 && hourNum <= 23 ? String(hourNum) : '',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export default function ExplorePage() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const { data, isPending, isError, error, isPlaceholderData, refetch } = useVenues(filters);
  const resultsRef = useRef(null);

  const update = (changes) => {
    const next = { ...filters, page: 1, ...changes };
    const out = new URLSearchParams();
    for (const key of ['city', 'sport', 'q', 'hour']) if (next[key] !== '' && next[key] != null) out.set(key, next[key]);
    if (next.date && next.date !== todayISO()) out.set('date', next.date);
    if (next.page > 1) out.set('page', String(next.page));
    setParams(out);
  };

  const goToPage = (page) => {
    update({ page });
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const total = data?.pagination.total ?? 0;
  const shownTotal = useCountUp(total);
  const hasFilters = Boolean(filters.city || filters.sport || filters.q || filters.hour);
  const clear = () => update({ city: '', sport: '', q: '', hour: '' });

  return (
    <>
      {/* Header with search */}
      <section className="border-b border-line bg-gradient-to-b from-brand-50 to-white">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-8 sm:px-6 sm:pt-10">
          <h1 className="text-3xl font-extrabold tracking-tight text-fg sm:text-4xl">Find a venue</h1>
          <p className="mt-1.5 text-muted">Search by city, sport, date and time. Only venues with free courts are shown for a chosen time.</p>
          <div className="mt-6">
            <BookingSearch initial={filters} onSubmit={(v) => update(v)} showName submitLabel="Search" />
          </div>
          {/* Quick sport filters: click again to remove */}
          <div className="mt-4 flex flex-wrap gap-2" aria-label="Filter by sport">
            {FEATURED_SPORTS.map((s) => {
              const value = s.value.toLowerCase();
              const active = filters.sport === value;
              return (
                <button
                  key={s.value}
                  onClick={() => update({ sport: active ? '' : value })}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                    active ? 'border-brand-500 bg-brand-500 text-white' : 'border-line bg-white text-muted hover:border-brand-300 hover:text-fg'
                  }`}
                >
                  <SportIcon sport={s.value} className="size-4" />
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Results */}
      <section ref={resultsRef} className="mx-auto max-w-7xl scroll-mt-20 px-4 py-8 sm:px-6 sm:py-10" aria-labelledby="results-heading">
        <Reveal className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 id="results-heading" className="text-xl font-bold tracking-tight text-fg sm:text-2xl">
              {isPending ? 'Finding turfs…' : resultsTitle(shownTotal, filters)}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {formatDateLabel(filters.date)}
              {filters.hour ? ` · free at ${formatHour(Number(filters.hour))}` : ' · showing free slots for the day'}
            </p>
          </div>
          {hasFilters && (
            <button onClick={clear} className="text-sm font-semibold text-link hover:underline">
              Clear filters
            </button>
          )}
        </Reveal>

        {isError ? (
          <div className="space-y-3">
            <Alert>{error.message}</Alert>
            <Button variant="secondary" onClick={() => refetch()}>Try again</Button>
          </div>
        ) : isPending ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 6 }, (_, i) => <VenueCardSkeleton key={i} />)}
          </div>
        ) : total === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-surface-2 px-6 py-16 text-center">
            <h3 className="text-xl font-bold text-fg">No venues match</h3>
            <p className="mt-2 text-sm text-muted">
              {filters.hour ? 'Nothing is free at that time. Try another hour or date.' : 'Try another city or sport, or clear the filters.'}
            </p>
            {hasFilters && (
              <Button variant="secondary" className="mt-5" onClick={clear}>
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className={`grid grid-cols-1 gap-5 transition-opacity sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${isPlaceholderData ? 'opacity-50' : ''}`}>
              {data.venues.map((venue, i) => (
                <VenueCard key={venue.id} venue={venue} index={i} date={filters.date} hour={filters.hour} />
              ))}
            </div>
            <Pagination page={filters.page} totalPages={data.pagination.totalPages} onPageChange={goToPage} />
          </>
        )}
      </section>
    </>
  );
}

// "9 turfs", "2 football turfs in Kochi", "1 turf matching "arena""
function resultsTitle(total, { city, sport, q }) {
  let title = `${total} ${sport ? `${getSport(sport).label.toLowerCase()} ` : ''}venue${total === 1 ? '' : 's'}`;
  if (city) title += ` in ${city}`;
  if (q) title += ` matching “${q}”`;
  return title;
}
