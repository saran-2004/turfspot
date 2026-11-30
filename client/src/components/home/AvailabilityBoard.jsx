import { useState } from 'react';
import { Link } from 'react-router';
import { useVenues } from '../../hooks/useVenues.js';
import { addDaysISO, currentHourIST, todayISO } from '../../lib/dates.js';
import { formatHour, formatRupees } from '../../lib/format.js';
import SectionHeading from './SectionHeading.jsx';

// "Open slots": venues x the next few hours. Every open cell is a booking link.
// Data: GET /api/venues?date=...  ->  venues[].availableSlots (real, from the DB).
// Phones: one card per venue with time chips; tablets and up: a table.

const COLUMNS = 6;

function boardHours(isToday) {
  // Today: from the next hour that hasn't started; tomorrow: evening prime time
  const start = isToday ? Math.max(currentHourIST() + 1, 6) : 16;
  const end = Math.min(start + COLUMNS, 24);
  return Array.from({ length: Math.max(end - start, 0) }, (_, i) => start + i);
}

const slotClass =
  'inline-flex min-w-16 justify-center rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-700 transition hover:border-brand-500 hover:bg-brand-500 hover:text-white';

export default function AvailabilityBoard() {
  const today = todayISO();
  // Late at night there's nothing left to book today, so start on tomorrow
  const [day, setDay] = useState(() => (currentHourIST() >= 22 ? 'tomorrow' : 'today'));
  const date = day === 'today' ? today : addDaysISO(today, 1);
  const { data, isPending, isPlaceholderData } = useVenues({ page: 1, date, limit: 6 });
  const hours = boardHours(day === 'today');
  const tooLate = hours.length === 0;

  return (
    <section id="availability" className="scroll-mt-20 py-12 sm:py-16" aria-labelledby="board-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          id="board-heading"
          title="Open slots"
          intro="Live from the booking system. Tap a time to book it."
          action={
            <div className="inline-flex shrink-0 rounded-lg border border-line bg-surface-2 p-1 text-sm font-semibold" role="tablist" aria-label="Day">
              {['today', 'tomorrow'].map((d) => (
                <button
                  key={d}
                  role="tab"
                  aria-selected={day === d}
                  onClick={() => setDay(d)}
                  className={`rounded-md px-3 py-1.5 capitalize transition sm:px-4 ${day === d ? 'bg-white text-fg shadow-card' : 'text-muted hover:text-fg'}`}
                >
                  {d}
                </button>
              ))}
            </div>
          }
        />

        {tooLate ? (
          <p className="rounded-2xl border border-line bg-surface-2 p-8 text-center text-muted">
            Venues are closing for tonight. Check{' '}
            <button className="font-semibold text-link underline" onClick={() => setDay('tomorrow')}>tomorrow</button>.
          </p>
        ) : (
          <>
            {/* Phones: one card per venue */}
            <ul className={`space-y-3 transition-opacity md:hidden ${isPlaceholderData ? 'opacity-60' : ''}`} aria-label={`Open hours per venue on ${date}`}>
              {isPending
                ? Array.from({ length: 4 }, (_, i) => <li key={i} className="h-24 animate-pulse rounded-2xl bg-surface-2" />)
                : data.venues.map((v) => {
                    const open = hours.filter((h) => (v.availableSlots ?? []).includes(h));
                    return (
                      <li key={v.id} className="rounded-2xl border border-line bg-surface p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <Link to={`/venues/${v.id}`} className="block truncate font-semibold text-fg">{v.name}</Link>
                            <span className="text-xs text-subtle">{v.city}</span>
                          </div>
                          <span className="shrink-0 text-sm font-semibold text-fg">
                            {v.minPricePerHour != null ? formatRupees(v.minPricePerHour) : '—'}
                            <span className="font-normal text-subtle">/hr</span>
                          </span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {open.length ? (
                            open.map((h) => (
                              <Link key={h} to={`/venues/${v.id}?date=${date}&hour=${h}#book`} aria-label={`Book ${v.name} at ${formatHour(h)}`} className={slotClass}>
                                {formatHour(h)}
                              </Link>
                            ))
                          ) : (
                            <span className="text-xs text-subtle">No open slots in these hours</span>
                          )}
                        </div>
                      </li>
                    );
                  })}
            </ul>

            {/* Tablets and laptops: table */}
            <div className={`hidden overflow-x-auto rounded-2xl border border-line bg-surface transition-opacity md:block ${isPlaceholderData ? 'opacity-60' : ''}`}>
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <caption className="sr-only">Open hours per venue on {date}</caption>
                <thead>
                  <tr className="border-b border-line bg-surface-2 text-xs font-semibold text-subtle">
                    <th scope="col" className="px-5 py-3">Venue</th>
                    {hours.map((h) => (
                      <th key={h} scope="col" className="px-2 py-3 text-center">{formatHour(h)}</th>
                    ))}
                    <th scope="col" className="px-5 py-3 text-right">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {isPending
                    ? Array.from({ length: 5 }, (_, i) => (
                        <tr key={i} className="border-b border-line last:border-0">
                          <td colSpan={hours.length + 2} className="px-5 py-4"><div className="h-6 animate-pulse rounded bg-surface-2" /></td>
                        </tr>
                      ))
                    : data.venues.map((v) => {
                        const open = new Set(v.availableSlots ?? []);
                        return (
                          <tr key={v.id} className="border-b border-line last:border-0 hover:bg-surface-2/60">
                            <th scope="row" className="px-5 py-3 font-normal">
                              <Link to={`/venues/${v.id}`} className="font-semibold text-fg hover:text-link">{v.name}</Link>
                              <span className="block text-xs text-subtle">{v.city}</span>
                            </th>
                            {hours.map((h) => (
                              <td key={h} className="px-1.5 py-3 text-center">
                                {open.has(h) ? (
                                  <Link to={`/venues/${v.id}?date=${date}&hour=${h}#book`} aria-label={`Book ${v.name} at ${formatHour(h)}`} className={slotClass}>
                                    Book
                                  </Link>
                                ) : (
                                  <span className="inline-flex min-w-16 justify-center rounded-lg px-2.5 py-1.5 text-xs text-sage-400" aria-label="Not available">—</span>
                                )}
                              </td>
                            ))}
                            <td className="px-5 py-3 text-right font-semibold text-fg">
                              {v.minPricePerHour != null ? formatRupees(v.minPricePerHour) : '—'}
                              <span className="font-normal text-subtle">/hr</span>
                            </td>
                          </tr>
                        );
                      })}
                </tbody>
              </table>
            </div>
          </>
        )}
        <p className="mt-3 text-xs text-subtle">Times in IST. Slots are held for 10 minutes while you pay.</p>
      </div>
    </section>
  );
}
