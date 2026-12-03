import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Heart, MapPin, Star } from 'lucide-react';
import { useSavedVenues } from '../hooks/useSavedVenues.js';
import { formatDateLabel } from '../lib/dates.js';
import { formatHour, formatRupees } from '../lib/format.js';
import { getSport } from '../lib/sports.js';
import Reveal from './Reveal.jsx';
import SportIcon from './SportIcon.jsx';

// One venue in a grid (marketplace card). Data: GET /api/venues -> venues[]
// (with availableSlots when a date was sent). The photo fades in over a
// sport-coloured backdrop, so a slow or missing photo never leaves a hole.
//
// Badges are honest: "New" = no reviews yet; "Top rated" = 4.5+ from 3+ reviews.
// The rating shown is the real average from reviews.
const TOP_RATED = { minRating: 4.5, minReviews: 3 };

function badgeFor(venue) {
  if (!venue.reviewCount) return 'New';
  if (venue.rating >= TOP_RATED.minRating && venue.reviewCount >= TOP_RATED.minReviews) return 'Top rated';
  return null;
}

export default function VenueCard({ venue, index = 0, date, hour }) {
  const mainSport = getSport(venue.sports[0]);
  const [photoLoaded, setPhotoLoaded] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const { isSaved, toggle } = useSavedVenues();
  const saved = isSaved(venue.id);
  const badge = badgeFor(venue);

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
    <Reveal delay={(index % 3) * 80} className="h-full">
      <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-surface shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/70">
        {/* Photo */}
        <div className="relative aspect-[16/10] overflow-hidden">
          <Link to={detailsUrl} className="absolute inset-0" tabIndex={-1} aria-hidden="true">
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
                className={`absolute inset-0 size-full object-cover transition duration-700 ease-out group-hover:scale-105 ${photoLoaded ? 'opacity-100' : 'opacity-0'}`}
              />
            )}
            <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/35 to-transparent" />
          </Link>

          {badge && (
            <span className="pointer-events-none absolute left-3 top-3 rounded-full border border-white/30 bg-black/40 px-2.5 py-1 text-xs font-semibold text-white shadow-sm backdrop-blur-md">
              {badge}
            </span>
          )}
          <button
            type="button"
            onClick={() => toggle(venue.id)}
            aria-pressed={saved}
            aria-label={saved ? `Remove ${venue.name} from saved` : `Save ${venue.name}`}
            title="Saved on this device"
            className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/90 text-fg shadow-sm backdrop-blur transition hover:scale-110 active:scale-95"
          >
            <Heart className={`size-[1.1rem] transition ${saved ? 'fill-red-500 text-red-500' : ''}`} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 text-lg font-bold leading-snug text-fg">
              <Link to={detailsUrl} className="hover:text-link focus-visible:outline-2 focus-visible:outline-brand-500">
                {venue.name}
              </Link>
            </h3>
            {venue.rating ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-fg">
                <Star className="size-4 fill-star text-star" aria-hidden="true" />
                {venue.rating}
                <span className="font-normal text-subtle">({venue.reviewCount})</span>
              </span>
            ) : null}
          </div>
          <p className="mt-1 flex items-center gap-1 truncate text-sm text-subtle">
            <MapPin className="size-3.5 shrink-0 text-brand-600" aria-hidden="true" />
            <span className="truncate">{address}</span>
          </p>

          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Sports">
            {venue.sports.map((s) => (
              <li key={s} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                <SportIcon sport={s} className="size-3.5" />
                {getSport(s).label}
              </li>
            ))}
          </ul>

          {/* Free slots (only when the search had a date); each one is a booking link */}
          {slots && (
            <div className="mt-4">
              <p className="text-xs font-medium text-subtle">Open slots · {formatDateLabel(date)}</p>
              {shownSlots.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {shownSlots.map((h) => (
                    <li key={h}>
                      <Link
                        to={bookUrl(h)}
                        className={`inline-block rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                          String(h) === String(hour)
                            ? 'border-brand-500 bg-brand-500 text-white'
                            : 'border-slate-200 bg-white text-fg hover:border-brand-500 hover:bg-brand-500 hover:text-white'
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

          {/* Footer: price + Book now (the arrow slides on hover) */}
          <div className="mt-auto pt-4">
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
              {venue.minPricePerHour !== null ? (
                <p className="text-fg">
                  <span className="font-display text-2xl font-extrabold">{formatRupees(venue.minPricePerHour)}</span>
                  <span className="text-sm text-subtle">/hr</span>
                </p>
              ) : (
                <span />
              )}
              <Link
                to={bookUrl(hour)}
                className="group/book inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-green-500 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-emerald-600/30 transition hover:brightness-105 hover:shadow-md hover:shadow-emerald-600/30"
              >
                Book now
                <ArrowRight className="size-4 transition-transform duration-200 group-hover/book:translate-x-1 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

export function VenueCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-slate-200/80 bg-surface" aria-hidden="true">
      <div className="aspect-[16/10] bg-surface-2" />
      <div className="space-y-3 p-5">
        <div className="h-4 w-2/3 rounded bg-surface-2" />
        <div className="h-3 w-1/2 rounded bg-surface-2" />
        <div className="h-5 w-1/3 rounded bg-surface-2" />
        <div className="h-10 rounded-lg bg-surface-2" />
      </div>
    </div>
  );
}
