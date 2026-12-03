import { ChevronDown, ChevronRight, Clock, Layers, MapPin, Navigation, Ruler, ShieldCheck, Star, Wallet } from 'lucide-react';
import { amenityIcon } from '../../lib/amenities.js';
import { formatHour, formatRupees } from '../../lib/format.js';
import { BOOKING_POLICY } from '../../lib/policy.js';
import { getSport } from '../../lib/sports.js';
import SportIcon from '../SportIcon.jsx';

// The white cards in the venue page's left column. Each one only shows real
// data from GET /api/venues/:id; sections with nothing to show are hidden.

export function Card({ id, title, children, className = '' }) {
  return (
    <section id={id} className={`min-w-0 scroll-mt-24 rounded-2xl border border-slate-200 bg-surface p-5 shadow-[0_1px_3px_rgb(15_23_42/0.04)] ${className}`}>
      {title && <h2 className="mb-3.5 text-xl font-bold text-fg lg:text-2xl">{title}</h2>}
      {children}
    </section>
  );
}

// Key facts in one row split by thin dividers (2 x 2 on phones): courts,
// opening hours, price range, surface. Sits inside the Overview card.
export function AtAGlance({ venue }) {
  const prices = venue.courts.map((c) => c.pricePerHour);
  const surfaces = [...new Set(venue.courts.map((c) => c.surface).filter(Boolean))];
  const hoursOpen = venue.closeHour - venue.openHour;
  const stats = [
    { icon: Layers, label: 'Courts', value: `${venue.courts.length} ${venue.courts.length === 1 ? 'court' : 'courts'}`, note: [...new Set(venue.courts.map((c) => getSport(c.sport).label))].join(', ') },
    { icon: Clock, label: 'Open', value: `${formatHour(venue.openHour)} – ${formatHour(venue.closeHour)}`, note: `${hoursOpen} hours a day` },
    prices.length > 0 && {
      icon: Wallet,
      label: 'Price',
      value: Math.min(...prices) === Math.max(...prices) ? formatRupees(prices[0]) : `${formatRupees(Math.min(...prices))} – ${formatRupees(Math.max(...prices))}`,
      note: 'per court, per hour',
    },
    surfaces.length > 0 && { icon: Ruler, label: 'Surface', value: surfaces[0], note: surfaces.length > 1 ? `+${surfaces.length - 1} more` : 'see courts below' },
  ].filter(Boolean);

  return (
    <dl className="grid grid-cols-2 gap-y-4 rounded-xl bg-slate-50 py-4 ring-1 ring-slate-200/70 sm:grid-cols-4 sm:divide-x sm:divide-slate-200">
      {stats.map(({ icon: Icon, label, value, note }) => (
        <div key={label} className="flex min-w-0 gap-3 px-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
            <Icon className="size-[1.1rem]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-subtle">{label}</dt>
            <dd className="font-display text-lg font-bold leading-tight text-fg">{value}</dd>
            {note && <dd className="truncate text-xs text-subtle">{note}</dd>}
          </div>
        </div>
      ))}
    </dl>
  );
}

// Courts with their details. Clicking one selects it in the booking panel.
export function CourtCards({ courts, selectedId, onSelect }) {
  if (courts.length === 0) return <p className="text-muted">No courts yet.</p>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {courts.map((c) => {
        const selected = c.id === selectedId;
        return (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onSelect(c.id)}
              aria-pressed={selected}
              className={`group flex h-full w-full flex-col rounded-xl border p-4 text-left transition ${
                selected ? 'border-brand-500 bg-brand-50/60 ring-1 ring-brand-500' : 'border-line hover:border-brand-300 hover:shadow-card'
              }`}
            >
              <span className="flex items-start gap-3">
                <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${selected ? 'bg-brand-500 text-white' : 'bg-brand-50 text-brand-600'}`}>
                  <SportIcon sport={c.sport} className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-fg">{c.name}</span>
                  <span className="text-sm text-subtle">{getSport(c.sport).label}</span>
                </span>
                <span className="shrink-0 font-display text-xl font-bold text-fg">
                  {formatRupees(c.pricePerHour)}
                  <span className="font-sans text-xs font-normal text-subtle">/hr</span>
                </span>
              </span>
              {(c.surface || c.size) && (
                <span className="mt-3 flex flex-wrap gap-1.5">
                  {c.surface && <span className="rounded-md bg-surface-2 px-2 py-0.5 text-xs text-muted">{c.surface}</span>}
                  {c.size && <span className="rounded-md bg-surface-2 px-2 py-0.5 text-xs text-muted">{c.size}</span>}
                </span>
              )}
              <span className={`mt-3 inline-flex items-center gap-1 text-sm font-semibold ${selected ? 'text-brand-700' : 'text-link'}`}>
                {selected ? 'Selected for booking' : 'Book this court'}
                {!selected && <ChevronRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" />}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// Amenities as an icon grid (icons picked by keyword, see lib/amenities.js)
export function AmenitiesGrid({ amenities }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
      {amenities.map((a) => {
        const Icon = amenityIcon(a);
        return (
          <li key={a} className="flex items-center gap-3 text-sm font-medium text-fg">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#ecfdf5] text-brand-600">
              <Icon className="size-[1.15rem]" aria-hidden="true" />
            </span>
            {a}
          </li>
        );
      })}
    </ul>
  );
}

// Map preview (Google Maps embed by address; no API key needed) + directions.
// The iframe loads lazily, only when scrolled near.
export function LocationCard({ venue, fullAddress }) {
  const query = `${venue.name}, ${fullAddress}`;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-line bg-surface-2">
        <iframe
          title={`Map showing ${venue.name}`}
          src={`https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="block h-52 w-full sm:h-56"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-start gap-2 text-muted">
          <MapPin className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden="true" />
          {fullAddress}
        </p>
        <a
          href={directions}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          <Navigation className="size-4" aria-hidden="true" />
          Get directions
        </a>
      </div>
    </div>
  );
}

// House rules (from the owner) + TurfSpot's booking and cancellation policy.
// Native <details>: keyboard accessible and works without extra JavaScript.
export function RulesAccordion({ rules }) {
  const groups = [
    rules.length > 0 && { title: 'Venue rules', items: rules, open: true },
    { title: 'Cancellation and payments', items: BOOKING_POLICY, open: rules.length === 0 },
  ].filter(Boolean);
  return (
    <div className="divide-y divide-line overflow-hidden rounded-xl border border-line">
      {groups.map((g) => (
        <details key={g.title} open={g.open} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 font-semibold text-fg hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-brand-600" aria-hidden="true" />
              {g.title}
            </span>
            <ChevronDown className="size-5 text-subtle transition group-open:rotate-180" aria-hidden="true" />
          </summary>
          <ul className="space-y-2 px-4 pb-4 pl-11 text-sm text-muted">
            {g.items.map((item) => (
              <li key={item} className="list-disc">{item}</li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}

export function Reviews({ reviews }) {
  if (reviews.length === 0) return <p className="text-muted">No reviews yet.</p>;
  return (
    <ul className="space-y-4">
      {reviews.map((r) => (
        <li key={r.id} className="rounded-xl border border-line p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-fg">{r.user.name}</span>
            <Stars value={r.rating} />
          </div>
          {r.comment && <p className="mt-1.5 text-sm text-muted">{r.comment}</p>}
        </li>
      ))}
    </ul>
  );
}

export function Stars({ value }) {
  return (
    <span className="flex" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`size-4 ${n <= value ? 'fill-star text-star' : 'text-line'}`} aria-hidden="true" />
      ))}
    </span>
  );
}
