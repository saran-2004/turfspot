import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { useVenue } from '../hooks/useVenues.js';
import { formatHour, formatRupees } from '../lib/format.js';
import { getSport } from '../lib/sports.js';
import SportIcon from '../components/SportIcon.jsx';
import BookingPanel from '../components/venue/BookingPanel.jsx';
import { Alert, PageLoader } from '../components/ui.jsx';

// /venues/:id  Venue details + the booking panel (#book).
// Data: GET /api/venues/:id (active courts, latest reviews, rating).
export default function VenuePage() {
  const { id } = useParams();
  const location = useLocation();
  const { data: venue, isPending, error } = useVenue(id);

  // "Book" links end with #book: scroll to the panel once the page has loaded.
  // (The router can't do it itself because the panel only exists after loading.)
  const loaded = Boolean(venue);
  useEffect(() => {
    if (loaded && location.hash === '#book') document.getElementById('book')?.scrollIntoView({ block: 'start' });
  }, [loaded, location.hash]);

  if (isPending) return <PageLoader />;

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        {/* 400 = malformed id in the URL, 404 = no such (or unapproved) venue */}
        <Alert>{[400, 404].includes(error.status) ? 'Venue not found.' : error.message}</Alert>
        <Link to="/explore" className="mt-6 inline-block text-sm font-semibold text-link hover:underline">
          ← Browse venues
        </Link>
      </div>
    );
  }

  const sports = [...new Set(venue.courts.map((c) => c.sport))];
  const minPrice = venue.courts.length ? Math.min(...venue.courts.map((c) => c.pricePerHour)) : null;
  const fullAddress = venue.address.toLowerCase().includes(venue.city.toLowerCase())
    ? venue.address
    : `${venue.address}, ${venue.city}`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venue.name}, ${fullAddress}`)}`;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-sm text-subtle">
        <Link to="/explore" className="hover:text-link">Venues</Link>
        <span className="mx-1.5">/</span>
        <Link to={`/explore?city=${encodeURIComponent(venue.city)}`} className="hover:text-link">{venue.city}</Link>
        <span className="mx-1.5">/</span>
        <span className="text-muted">{venue.name}</span>
      </nav>

      {/* Title */}
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl">{venue.name}</h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <Rating venue={venue} />
            <span>{fullAddress}</span>
            <span>
              Open {formatHour(venue.openHour)} – {formatHour(venue.closeHour)}
            </span>
          </p>
        </div>
        {minPrice !== null && (
          <p className="text-sm text-muted">
            From <span className="text-xl font-bold text-fg">{formatRupees(minPrice)}</span>/hr
          </p>
        )}
      </div>

      {venue.canManage && !venue.isApproved && (
        <div className="mt-4">
          <Alert tone="info">Only you can see this venue until an admin approves it.</Alert>
        </div>
      )}

      <Gallery images={venue.images} sport={sports[0] ?? 'FOOTBALL'} name={venue.name} />

      {/* Phones: booking right after the photos. Laptops: details left, sticky booking right. */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
        <aside className="min-w-0 lg:col-start-2 lg:row-start-1">
          <div className="lg:sticky lg:top-20">
            <BookingPanel venue={venue} />
          </div>
        </aside>

        <div className="min-w-0 space-y-10 lg:col-start-1 lg:row-start-1">
          {venue.description && (
            <Section title="About">
              <p className="whitespace-pre-line leading-relaxed text-muted">{venue.description}</p>
            </Section>
          )}

          <Section title="Courts and prices">
            {venue.courts.length === 0 ? (
              <p className="text-muted">No courts yet.</p>
            ) : (
              <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                {venue.courts.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                      <SportIcon sport={c.sport} className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-fg">{c.name}</span>
                      <span className="text-sm text-subtle">{getSport(c.sport).label}</span>
                    </span>
                    <span className="font-bold text-fg">
                      {formatRupees(c.pricePerHour)}
                      <span className="text-sm font-normal text-subtle">/hr</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {venue.amenities.length > 0 && (
            <Section title="Amenities">
              <ul className="flex flex-wrap gap-2">
                {venue.amenities.map((a) => (
                  <li key={a} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm text-fg">
                    <svg viewBox="0 0 20 20" className="size-4 text-brand-500" fill="currentColor" aria-hidden="true">
                      <path d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0z" />
                    </svg>
                    {a}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Location">
            <p className="text-muted">{fullAddress}</p>
            <a href={mapsUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-link hover:underline">
              Open in Google Maps ↗
            </a>
          </Section>

          <Section title="Reviews">
            {venue.reviews.length === 0 ? (
              <p className="text-muted">No reviews yet.</p>
            ) : (
              <ul className="space-y-4">
                {venue.reviews.map((r) => (
                  <li key={r.id} className="rounded-xl border border-line p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-fg">{r.user.name}</span>
                      <Stars value={r.rating} />
                    </div>
                    {r.comment && <p className="mt-1.5 text-sm text-muted">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold text-fg">{title}</h2>
      {children}
    </section>
  );
}

function Rating({ venue }) {
  if (!venue.rating) return <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">New</span>;
  return (
    <span className="inline-flex items-center gap-1 font-semibold text-fg">
      <Star className="size-4 text-star" />
      {venue.rating}
      <span className="font-normal text-subtle">({venue.reviewCount} reviews)</span>
    </span>
  );
}

function Stars({ value }) {
  return (
    <span className="flex" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`size-4 ${n <= value ? 'text-star' : 'text-line'}`} />
      ))}
    </span>
  );
}

function Star({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" />
    </svg>
  );
}

// Photos: one big + two small on laptops, one photo with a counter on phones.
// Broken photos are dropped; no photos -> a sport-coloured placeholder.
function Gallery({ images, sport, name }) {
  const [failed, setFailed] = useState([]);
  const shown = images.filter((src) => !failed.includes(src)).slice(0, 3);
  const cover = getSport(sport).cover;
  const drop = (src) => setFailed((f) => [...f, src]);

  if (shown.length === 0) {
    return (
      <div className={`mt-5 flex aspect-[16/7] items-center justify-center rounded-2xl bg-gradient-to-br ${cover}`}>
        <SportIcon sport={sport} className="size-16 text-white/70" />
      </div>
    );
  }

  const [main, ...rest] = shown;
  return (
    <div className={`mt-5 grid gap-2 overflow-hidden rounded-2xl ${rest.length ? 'md:grid-cols-[2fr_1fr]' : ''}`}>
      <div className={`relative aspect-[16/10] bg-gradient-to-br md:aspect-auto md:h-[min(420px,50vh)] ${cover}`}>
        <img src={main} alt={name} onError={() => drop(main)} className="absolute inset-0 size-full object-cover" />
        {images.length > 1 && (
          <span className="absolute bottom-3 right-3 rounded-md bg-black/60 px-2 py-0.5 text-xs font-semibold text-white md:hidden">
            1 / {images.length}
          </span>
        )}
      </div>
      {rest.length > 0 && (
        <div className="hidden gap-2 md:grid md:h-[min(420px,50vh)] md:grid-rows-2">
          {rest.map((src) => (
            <div key={src} className={`relative bg-gradient-to-br ${cover} ${rest.length === 1 ? 'row-span-2' : ''}`}>
              <img src={src} alt="" onError={() => drop(src)} className="absolute inset-0 size-full object-cover" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
