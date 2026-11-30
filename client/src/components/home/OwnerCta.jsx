import { Link } from 'react-router';
import { getSport } from '../../lib/sports.js';

// Banner for venue owners: text + buttons on the left, a photo on the right (tablet and up).
export default function OwnerCta() {
  const photo = getSport('CRICKET').photo;
  return (
    <section className="pb-12 sm:pb-16" aria-labelledby="owner-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid overflow-hidden rounded-3xl bg-forest-900 text-white md:grid-cols-[1.2fr_1fr]">
          <div className="p-7 sm:p-10">
            <p className="text-sm font-semibold text-brand-300">For venue owners</p>
            <h2 id="owner-heading" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              List your turf on TurfSpot
            </h2>
            <p className="mt-3 max-w-md text-sage-300">
              Set your hours and prices, take paid bookings online and stop managing slots over the phone.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-sage-200">
              {['Slots can never be double booked', 'Online payments with automatic refunds', 'Your own schedule and pricing'].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-brand-400" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                  {t}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/register" state={{ role: 'OWNER' }} className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600">
                List your venue
              </Link>
              <Link to="/explore" className="rounded-lg border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">
                Book a venue
              </Link>
            </div>
          </div>
          <div className="relative hidden min-h-64 md:block">
            {photo && <img src={photo} alt="Cricket practice nets at a venue" loading="lazy" className="absolute inset-0 size-full object-cover" />}
          </div>
        </div>
      </div>
    </section>
  );
}
