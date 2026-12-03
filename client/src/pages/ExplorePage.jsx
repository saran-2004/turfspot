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
  // Header photo follows the chosen sport (football by default)
  const headerPhoto = getSport(filters.sport || 'FOOTBALL').photo ?? getSport('FOOTBALL').photo;

  return (
    <>
      {/* Header: short dark photo band (same look as the home hero) */}
      <section className="relative isolate overflow-hidden bg-forest-950">
        {headerPhoto && <img src={headerPhoto} alt="" className="absolute inset-0 -z-10 size-full object-cover object-[50%_45%] opacity-60" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/60 to-black/20" aria-hidden="true" />
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 sm:pt-10 lg:px-8">
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl lg:text-5xl">Find a venue</h1>
          <p className="mt-1.5 max-w-2xl text-white/80">Search by city, sport, date and time. Only venues with free courts are shown for a chosen time.</p>
        </div>
      </section>

      {/* Search card overlapping the header's bottom edge, then results on soft grey */}
      <div className="bg-surface-2">
        <div className="relative z-10 mx-auto -mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
          <BookingSearch initial={filters} onSubmit={(v) => update(v)} showName submitLabel="Search" className="shadow-xl shadow-slate-900/10" />
        </div>

        <section ref={resultsRef} className="mx-auto max-w-7xl scroll-mt-20 px-4 pb-10 pt-6 sm:px-6 lg:scroll-mt-24 lg:px-8" aria-labelledby="results-heading">
          <Reveal className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <div>
              <h2 id="results-heading" className="text-xl font-bold text-fg sm:text-2xl">
                {isPending ? 'Finding turfs…' : resultsTitle(shownTotal, filters)}
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                {formatDateLabel(filters.date)}
                {filters.hour ? ` · free at ${formatHour(Number(filters.hour))}` : ' · showing free slots for the day'}
              </p>
            </div>
            {/* Quick sport filters: click again to remove */}
            <div className="flex flex-wrap items-center gap-2" aria-label="Filter by sport">
              {FEATURED_SPORTS.map((s) => {
                const value = s.value.toLowerCase();
                const active = filters.sport === value;
                return (
                  <button
                    key={s.value}
                    onClick={() => update({ sport: active ? '' : value })}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                      active ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-200 bg-white text-muted hover:border-brand-300 hover:text-fg'
                    }`}
                  >
                    <SportIcon sport={s.value} className="size-4" />
                    {s.label}
                  </button>
                );
              })}
              {hasFilters && (
                <button onClick={clear} className="ml-1 text-sm font-semibold text-link hover:underline">
                  Clear filters
                </button>
              )}
            </div>
          </Reveal>

          {isError ? (
            <div className="space-y-3">
              <Alert>{error.message}</Alert>
              <Button variant="secondary" onClick={() => refetch()}>Try again</Button>
            </div>
          ) : isPending ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => <VenueCardSkeleton key={i} />)}
            </div>
          ) : total === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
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
              <div className={`grid grid-cols-1 gap-5 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${isPlaceholderData ? 'opacity-50' : ''}`}>
                {data.venues.map((venue, i) => (
                  <VenueCard key={venue.id} venue={venue} index={i} date={filters.date} hour={filters.hour} />
                ))}
              </div>
              <Pagination page={filters.page} totalPages={data.pagination.totalPages} onPageChange={goToPage} />
            </>
          )}
        </section>
      </div>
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
