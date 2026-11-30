import { useVenues } from '../../hooks/useVenues.js';
import { todayISO } from '../../lib/dates.js';
import VenueCard, { VenueCardSkeleton } from '../VenueCard.jsx';
import { Alert } from '../ui.jsx';
import SectionHeading from './SectionHeading.jsx';

// "Venues near you": a grid of venue cards with today's free slots.
// Data: GET /api/venues?date=today&limit=8 (real availability from the DB).
export default function PopularVenues() {
  const today = todayISO();
  const { data, isPending, isError, error } = useVenues({ page: 1, date: today, limit: 8 });

  return (
    <section className="border-t border-line bg-surface-2 py-12 sm:py-16" aria-labelledby="venues-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading id="venues-heading" title="Popular venues" intro="With today's open slots. Prices are per court, per hour." linkTo="/explore" />

        {isError ? (
          <Alert>{error.message}</Alert>
        ) : (
          // Phones: a row of cards you swipe sideways; tablets and up: a grid
          <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {(isPending ? Array.from({ length: 4 }, (_, i) => ({ id: i })) : data.venues).map((v, i) => (
              <li key={v.id} className="w-[80%] max-w-xs shrink-0 snap-start sm:w-auto sm:max-w-none">
                {isPending ? <VenueCardSkeleton /> : <VenueCard venue={v} index={i} date={today} />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
