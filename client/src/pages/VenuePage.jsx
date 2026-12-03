import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import { BadgeCheck, Heart, MapPin, Share2, Star } from 'lucide-react';
import { useSavedVenues } from '../hooks/useSavedVenues.js';
import { useVenue } from '../hooks/useVenues.js';
import { formatHour, formatRupees } from '../lib/format.js';
import BookingPanel from '../components/venue/BookingPanel.jsx';
import VenueGallery from '../components/venue/VenueGallery.jsx';
import { AmenitiesGrid, AtAGlance, Card, CourtCards, LocationCard, Reviews, RulesAccordion } from '../components/venue/VenueSections.jsx';
import { Alert, PageLoader } from '../components/ui.jsx';

// /venues/:id  Venue details + the booking panel (#book).
// Data: GET /api/venues/:id (active courts with surface/size, rules, latest reviews, rating).
// Layout: soft grey page with white cards. Laptops: details left, sticky booking card right.
// Phones: header, photos, booking card, then the details.
export default function VenuePage() {
  const { id } = useParams();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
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
  const fullAddress = venue.address.toLowerCase().includes(venue.city.toLowerCase())
    ? venue.address
    : `${venue.address}, ${venue.city}`;

  // Clicking a court on the left selects it in the booking card (it reads ?court= from the URL)
  const selectCourt = (courtId) => {
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        p.set('court', courtId);
        return p;
      },
      { replace: true, preventScrollReset: true }
    );
    document.getElementById('book')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="bg-canvas">
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-sm text-subtle">
          <Link to="/explore" className="hover:text-link">Venues</Link>
          <span className="mx-1.5">/</span>
          <Link to={`/explore?city=${encodeURIComponent(venue.city)}`} className="hover:text-link">{venue.city}</Link>
          <span className="mx-1.5">/</span>
          <span className="text-muted">{venue.name}</span>
        </nav>

        <VenueHeader venue={venue} fullAddress={fullAddress} />

        {venue.canManage && !venue.isApproved && (
          <div className="mt-4">
            <Alert tone="info">Only you can see this venue until an admin approves it.</Alert>
          </div>
        )}

        <div className="mt-5">
          <VenueGallery images={venue.images} sport={sports[0] ?? 'FOOTBALL'} name={venue.name} />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-8">
          <aside className="min-w-0 lg:col-start-2 lg:row-start-1">
            {/* Sticky on laptops, but never taller than the screen: a pinned card that is
                taller than the window would hide its own bottom (evening slots, Continue).
                Padding + negative margin leave room so the card's shadow isn't clipped. */}
            <div className="lg:sticky lg:top-[5.25rem] lg:-m-3 lg:max-h-[calc(100svh-5.75rem)] lg:overflow-y-auto lg:overscroll-contain lg:p-3">
              <BookingPanel venue={venue} />
            </div>
          </aside>

          <div className="min-w-0 space-y-5 lg:col-start-1 lg:row-start-1">
            {/* Overview: description + key facts in one card */}
            <Card title="Overview">
              {venue.description && <p className="mb-4 whitespace-pre-line leading-relaxed text-muted">{venue.description}</p>}
              <AtAGlance venue={venue} />
            </Card>

            <Card title="Courts and prices">
              <CourtCards courts={venue.courts} selectedId={params.get('court')} onSelect={selectCourt} />
            </Card>

            {venue.amenities.length > 0 && (
              <Card title="Amenities">
                <AmenitiesGrid amenities={venue.amenities} />
              </Card>
            )}

            {/* Rules and location are about the same height: side by side on wide screens */}
            <div className="grid gap-5 xl:grid-cols-2">
              <Card title="Venue rules & policies">
                <RulesAccordion rules={venue.rules ?? []} />
              </Card>
              <Card id="location" title="Location">
                <LocationCard venue={venue} fullAddress={fullAddress} />
              </Card>
            </div>

            <Card title="Reviews">
              <Reviews reviews={venue.reviews} />
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

// Name, real rating, verified badge, location link, hours | price, share, save
function VenueHeader({ venue, fullAddress }) {
  const { isSaved, toggle } = useSavedVenues();
  const [copied, setCopied] = useState(false);
  const saved = isSaved(venue.id);
  const minPrice = venue.courts.length ? Math.min(...venue.courts.map((c) => c.pricePerHour)) : null;

  // Phones: the system share sheet. Laptops: copy the link.
  const share = async () => {
    const url = window.location.href.split('#')[0];
    if (navigator.share) {
      navigator.share({ title: venue.name, text: `Book ${venue.name} on TurfSpot`, url }).catch(() => {});
      return;
    }
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const iconButton = 'inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold text-fg transition hover:bg-surface-2';

  return (
    <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-extrabold text-fg sm:text-4xl lg:text-5xl">{venue.name}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
          {venue.rating ? (
            <span className="inline-flex items-center gap-1 font-semibold text-fg">
              <Star className="size-4 fill-star text-star" aria-hidden="true" />
              {venue.rating}
              <span className="font-normal text-subtle">({venue.reviewCount} {venue.reviewCount === 1 ? 'review' : 'reviews'})</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-subtle">
              <Star className="size-4" aria-hidden="true" /> No reviews yet
            </span>
          )}
          {venue.isApproved && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700" title="Checked and approved by the TurfSpot team">
              <BadgeCheck className="size-4" aria-hidden="true" /> Verified venue
            </span>
          )}
          <a href="#location" className="inline-flex items-center gap-1 underline-offset-2 hover:text-link hover:underline">
            <MapPin className="size-4 text-brand-600" aria-hidden="true" />
            {fullAddress}
          </a>
          <span>Open {formatHour(venue.openHour)} – {formatHour(venue.closeHour)}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {minPrice !== null && (
          <p className="mr-1 text-sm text-muted">
            From <span className="font-display text-3xl font-extrabold text-fg">{formatRupees(minPrice)}</span>/hr
          </p>
        )}
        <button type="button" onClick={share} className={iconButton} aria-live="polite">
          <Share2 className="size-4" aria-hidden="true" />
          {copied ? 'Link copied' : 'Share'}
        </button>
        <button type="button" onClick={() => toggle(venue.id)} aria-pressed={saved} className={iconButton} title="Saved on this device">
          <Heart className={`size-4 transition ${saved ? 'fill-red-500 text-red-500' : ''}`} aria-hidden="true" />
          {saved ? 'Saved' : 'Save'}
        </button>
      </div>
    </div>
  );
}
