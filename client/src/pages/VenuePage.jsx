import { Link, useParams } from 'react-router';
import { useVenue } from '../hooks/useVenues.js';
import { Alert, PageLoader } from '../components/ui.jsx';

// Placeholder for part 5c (venue details, courts, slot picker and booking).
// For now it just proves the link from the search results works.
export default function VenuePage() {
  const { id } = useParams();
  const { data: venue, isPending, error } = useVenue(id);

  if (isPending) return <PageLoader />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link to="/" className="text-sm font-semibold text-link hover:underline">← Back to search</Link>
      {error ? (
        <div className="mt-6">
          {/* 400 = malformed id in the URL, 404 = no such (or unapproved) venue */}
          <Alert>{[400, 404].includes(error.status) ? 'Venue not found.' : error.message}</Alert>
        </div>
      ) : (
        <>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">{venue.name}</h1>
          <p className="mt-1 text-muted">{venue.address}, {venue.city}</p>
          <p className="mt-6 text-muted">Courts, slot picker and booking are coming in part 5c.</p>
        </>
      )}
    </div>
  );
}
