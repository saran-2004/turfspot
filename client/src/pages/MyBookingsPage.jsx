import { useCurrentUser } from '../hooks/useAuth.js';

// Placeholder: only reachable when logged in as a player (see router.jsx).
// Part 5d fills this page with the real booking list.
export default function MyBookingsPage() {
  const { user } = useCurrentUser();
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-2xl font-bold tracking-tight">My bookings</h1>
      <p className="mt-2 text-muted">
        Logged in as {user.email}. Your bookings will appear here (coming in part 5d).
      </p>
    </div>
  );
}
