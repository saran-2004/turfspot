import { Link } from 'react-router';
import { Check } from 'lucide-react';
import { getSport } from '../../lib/sports.js';

// Compact dark card for venue owners, with a photo fading in from the top
// (right column of the home page's last section)
export default function OwnerCta() {
  const photo = getSport('CRICKET').photo;
  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-forest-950 p-6 text-white shadow-lg" aria-labelledby="owner-heading">
      {photo && <img src={photo} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover opacity-40" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950 via-forest-950/85 to-forest-950/30" aria-hidden="true" />
      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">For venue owners</p>
      <h2 id="owner-heading" className="mt-1.5 text-2xl font-bold">List your turf on TurfSpot</h2>
      <ul className="mt-4 space-y-1.5 text-sm text-white/85">
        {['Slots can never be double booked', 'Online payments with automatic refunds', 'Your own schedule and pricing'].map((t) => (
          <li key={t} className="flex items-center gap-2">
            <Check className="size-4 shrink-0 text-emerald-400" aria-hidden="true" />
            {t}
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2.5">
        <Link to="/register" state={{ role: 'OWNER' }} className="rounded-full bg-gradient-to-r from-emerald-500 to-green-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-900/30 transition hover:-translate-y-0.5 hover:brightness-105">
          List your venue
        </Link>
        <Link to="/explore" className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">
          Book a venue
        </Link>
      </div>
    </section>
  );
}
