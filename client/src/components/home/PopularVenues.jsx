import { useVenues } from '../../hooks/useVenues.js';
import { todayISO } from '../../lib/dates.js';
import VenueCard, { VenueCardSkeleton } from '../VenueCard.jsx';
import { Alert } from '../ui.jsx';
import SectionHeading from './SectionHeading.jsx';

// "Explore venues" (#venues, the navbar's Explore venues link on the home page):
// 6 venue cards with today's free slots, 3 per row on laptops.
// Data: GET /api/venues?date=today&limit=6 (real availability from the DB).
// "See all" opens /explore with search and filters.
export default function PopularVenues() {
  const today = todayISO();
  const { data, isPending, isError, error } = useVenues({ page: 1, date: today, limit: 6 });

  return (
    <section id="venues" className="scroll-mt-24 border-y border-slate-200 bg-surface-2 py-12 sm:py-16" aria-labelledby="venues-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="venues-heading" title="Explore venues" intro="Popular picks with today's open slots. Prices are per court, per hour." linkTo="/explore" />

        {isError ? (
          <Alert>{error.message}</Alert>
        ) : (
          // Phones: a row of cards you swipe sideways; tablets: 2 per row; laptops: 3
          <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-3">
            {(isPending ? Array.from({ length: 3 }, (_, i) => ({ id: i })) : data.venues).map((v, i) => (
              <li key={v.id} className="w-[82%] max-w-sm shrink-0 snap-start sm:w-auto sm:max-w-none">
                {isPending ? <VenueCardSkeleton /> : <VenueCard venue={v} index={i} date={today} />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
