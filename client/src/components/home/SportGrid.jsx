import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { useSportCounts } from '../../hooks/useVenues.js';
import { SPORTS } from '../../lib/sports.js';
import SportIcon from '../SportIcon.jsx';
import SectionHeading from './SectionHeading.jsx';

// "Browse by sport" (#sports): its own white band right after the hero. Explore
// venues below is a separate grey band with a divider line, so the two never blur.
// One photo card per sport: dark gradient, sport icon in a glass chip, live
// venue count badge (from the API). Hover: the card lifts, the photo zooms.
// Phones: a row you swipe sideways; tablets: 4 per row; laptops: all 7 in one row.
export default function SportGrid() {
  const counts = useSportCounts(SPORTS.map((s) => s.value));

  return (
    <section id="sports" className="scroll-mt-24 bg-surface py-12 sm:py-16" aria-labelledby="sports-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="sports-heading" title="Browse by sport" intro="Pick a sport to see the venues that offer it." linkTo="/explore" linkLabel="All venues" />

        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 pt-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-7">
          {SPORTS.map((s) => {
            const count = counts[s.value];
            const badge = count === undefined ? null : count === 0 ? 'Coming soon' : `${count} venue${count === 1 ? '' : 's'}`;
            return (
              <li key={s.value} className="w-40 shrink-0 snap-start sm:w-auto">
                <Link
                  to={`/explore?sport=${s.value.toLowerCase()}`}
                  className={`group relative flex aspect-[4/5] flex-col lg:aspect-square justify-between overflow-hidden rounded-2xl bg-gradient-to-br p-3 text-white shadow-sm ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${s.cover}`}
                >
                  {s.photo && (
                    <img src={s.photo} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105" />
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/10" aria-hidden="true" />

                  <span className="relative flex items-start justify-between gap-2">
                    <span className="grid size-9 place-items-center rounded-xl border border-white/25 bg-white/15 backdrop-blur-sm">
                      <SportIcon sport={s.value} className="size-5" />
                    </span>
                    <ArrowUpRight className="size-5 opacity-0 transition duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" aria-hidden="true" />
                  </span>

                  <span className="relative">
                    <span className="block font-display text-xl font-bold uppercase leading-none tracking-wide">{s.label}</span>
                    <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${count ? 'bg-emerald-500 text-white' : 'bg-white/20 text-white/90'} ${badge ? '' : 'invisible'}`}>
                      {badge ?? '–'}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
