import { Link } from 'react-router';
import { useSportCounts } from '../../hooks/useVenues.js';
import { SPORTS } from '../../lib/sports.js';
import SectionHeading from './SectionHeading.jsx';

// "Browse by sport": one photo tile per sport with a live venue count.
// Phones: a row you swipe sideways; tablets and up: a grid.
export default function SportGrid() {
  const counts = useSportCounts(SPORTS.map((s) => s.value));

  return (
    <section id="sports" className="scroll-mt-20 py-12 sm:py-16" aria-labelledby="sports-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading id="sports-heading" title="Browse by sport" intro="Pick a sport to see the venues that offer it." linkTo="/explore" linkLabel="All venues" />

        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-7">
          {SPORTS.map((s) => {
            const count = counts[s.value];
            return (
              <li key={s.value} className="w-36 shrink-0 snap-start sm:w-auto">
                <Link
                  to={`/explore?sport=${s.value.toLowerCase()}`}
                  className="group block overflow-hidden rounded-2xl border border-line bg-surface transition hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <span className={`relative block aspect-square overflow-hidden bg-gradient-to-br ${s.cover}`}>
                    {s.photo && (
                      <img src={s.photo} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />
                    )}
                  </span>
                  <span className="block px-3 py-2.5">
                    <span className="block text-sm font-semibold text-fg">{s.label}</span>
                    <span className="block text-xs text-subtle">
                      {count === undefined ? ' ' : count === 0 ? 'Coming soon' : `${count} venue${count === 1 ? '' : 's'}`}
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
