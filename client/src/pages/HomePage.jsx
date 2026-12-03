import HeroSection from '../components/home/HeroSection.jsx';
import SportGrid from '../components/home/SportGrid.jsx';
import PopularVenues from '../components/home/PopularVenues.jsx';
import AvailabilityBoard from '../components/home/AvailabilityBoard.jsx';
import HowItWorks from '../components/home/HowItWorks.jsx';
import OwnerCta from '../components/home/OwnerCta.jsx';

// Home:
//   1. full-width photo hero with the search
//   2. "Browse by sport" strip overlapping the hero's bottom edge
//   3. Explore venues (3 per row)
//   4. one bento section: Open slots table (left) + How it works and the owner card (right)
// Fewer, denser sections instead of a long stack of full-width blocks.
export default function HomePage() {
  return (
    <>
      <HeroSection />
      <SportGrid />
      <PopularVenues />
      <section className="py-10 sm:py-12" aria-label="Open slots and how TurfSpot works">
        <div className="mx-auto grid max-w-7xl items-start gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:px-8">
          <AvailabilityBoard />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-1">
            <HowItWorks />
            <OwnerCta />
          </div>
        </div>
      </section>
    </>
  );
}
