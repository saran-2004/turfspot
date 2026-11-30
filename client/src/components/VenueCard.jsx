import { useState } from 'react';
import { Link } from 'react-router';
import { formatDateLabel } from '../lib/dates.js';
import { formatHour, formatRupees } from '../lib/format.js';
import { getSport } from '../lib/sports.js';
import Reveal from './Reveal.jsx';
import SportIcon from './SportIcon.jsx';

// One venue in a grid (marketplace card). Data: GET /api/venues -> venues[]
// (with availableSlots when a date was sent). The photo fades in over a
// sport-coloured backdrop, so a slow or missing photo never leaves a hole.
export default function VenueCard({ venue, index = 0, date, hour }) {
  const mainSport = getSport(venue.sports[0]);
  const [photoLoaded, setPhotoLoaded] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);

  const slots = venue.availableSlots;
  const shownSlots = slots?.slice(0, 4) ?? [];
  const more = (slots?.length ?? 0) - shownSlots.length;
  const detailsUrl = `/venues/${venue.id}`;
  // A slot chip / "Book" carries the chosen date and time to the venue page
  const bookUrl = (h) => {
    const p = new URLSearchParams();
    if (date) p.set('date', date);
    if (h !== undefined && h !== '') p.set('hour', String(h));
    return `${detailsUrl}${p.size ? `?${p}` : ''}#book`;
  };
  // Some addresses already end with the city: don't repeat it
  const address = venue.address.toLowerCase().includes(venue.city.toLowerCase()) ? venue.address : `${venue.address}, ${venue.city}`;

  return (
    <Reveal delay={(index % 4) * 70} className="h-full">
      <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition duration-200 hover:-translate-y-0.5 hover:shadow-lift">
        {/* Photo */}
        <Link to={detailsUrl} className="relative block aspect-[4/3] overflow-hidden" tabIndex={-1} aria-hidden="true">
          <div className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br ${mainSport.cover}`}>
            <SportIcon sport={mainSport.value} className="size-12 text-white/70" />
          </div>
          {venue.coverImage && !photoFailed && (
            <img
              src={venue.coverImage}
              alt=""
              loading="lazy"
              decoding="async"
              onLoad={() => setPhotoLoaded(true)}
              onError={() => setPhotoFailed(true)}
              className={`absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105 ${photoLoaded ? 'opacity-100' : 'opacity-0'}`}
            />
          )}
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-fg shadow-card">
            {venue.rating ? (
              <>
                <svg viewBox="0 0 24 24" className="size-3.5 text-star" fill="currentColor" aria-hidden="true">
                  <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" />
                </svg>
                {venue.rating} <span className="font-normal text-subtle">({venue.reviewCount})</span>
              </>
            ) : (
              'New'
            )}
          </span>
        </Link>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 text-base font-semibold leading-snug text-fg">
              <Link to={detailsUrl} className="hover:text-link focus-visible:outline-2 focus-visible:outline-brand-500">
                {venue.name}
              </Link>
            </h3>
            {venue.minPricePerHour !== null && (
              <p className="shrink-0 text-right text-base font-bold text-fg">
                {formatRupees(venue.minPricePerHour)}
                <span className="text-xs font-normal text-subtle">/hr</span>
              </p>
            )}
          </div>
          <p className="mt-0.5 truncate text-sm text-subtle">{address}</p>

          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Sports">
            {venue.sports.map((s) => (
              <li key={s} className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-2 py-0.5 text-xs font-medium text-muted">
                <SportIcon sport={s} className="size-3.5" />
                {getSport(s).label}
              </li>
            ))}
          </ul>

          {/* Free slots (only when the search had a date); each one is a booking link */}
          {slots && (
            <div className="mt-4 border-t border-line pt-3">
              <p className="text-xs font-medium text-subtle">Open slots · {formatDateLabel(date)}</p>
              {shownSlots.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {shownSlots.map((h) => (
                    <li key={h}>
                      <Link
                        to={bookUrl(h)}
                        className={`inline-block rounded-md border px-2 py-1 text-xs font-semibold transition ${
                          String(h) === String(hour)
                            ? 'border-brand-500 bg-brand-500 text-white'
                            : 'border-brand-200 bg-brand-50 text-brand-700 hover:border-brand-500 hover:bg-brand-500 hover:text-white'
                        }`}
                      >
                        {formatHour(h)}
                      </Link>
                    </li>
                  ))}
                  {more > 0 && <li className="px-1 py-1 text-xs font-medium text-subtle">+{more} more</li>}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted">No more open slots today.</p>
              )}
            </div>
          )}

          <div className="mt-auto pt-4">
            <Link to={bookUrl(hour)} className="block rounded-lg bg-brand-500 px-3 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-brand-600">
              Book now
            </Link>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

export function VenueCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-line bg-surface" aria-hidden="true">
      <div className="aspect-[4/3] bg-surface-2" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-2/3 rounded bg-surface-2" />
        <div className="h-3 w-1/2 rounded bg-surface-2" />
        <div className="h-5 w-1/3 rounded bg-surface-2" />
        <div className="h-10 rounded-lg bg-surface-2" />
      </div>
    </div>
  );
}
