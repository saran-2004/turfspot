import HeroSection from '../components/home/HeroSection.jsx';
import SportGrid from '../components/home/SportGrid.jsx';
import PopularVenues from '../components/home/PopularVenues.jsx';
import AvailabilityBoard from '../components/home/AvailabilityBoard.jsx';
import HowItWorks from '../components/home/HowItWorks.jsx';
import OwnerCta from '../components/home/OwnerCta.jsx';

// Home (marketplace layout): search hero, browse by sport, popular venues,
// open slots table, how it works, banner for venue owners.
export default function HomePage() {
  return (
    <>
      <HeroSection />
      <SportGrid />
      <PopularVenues />
      <AvailabilityBoard />
      <HowItWorks />
      <OwnerCta />
    </>
  );
}
