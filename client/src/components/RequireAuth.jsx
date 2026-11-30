import { Navigate, Outlet, useLocation } from 'react-router';
import { useCurrentUser } from '../hooks/useAuth.js';
import { PageLoader } from './ui.jsx';

// Wraps pages that need a logged-in user (optionally with a specific role).
// Not logged in -> send to /login, remembering where they wanted to go,
// so after logging in they land back on that page.
//
// This is for a nice user experience only. The REAL protection is on the
// server: every API route checks the cookie and role itself.
export default function RequireAuth({ roles }) {
  const { user, isLoading } = useCurrentUser();
  const location = useLocation();

  if (isLoading) return <PageLoader />;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-semibold">This page isn't for your account type</h1>
        <p className="mt-2 text-muted">You're logged in as {user.role.toLowerCase()}.</p>
      </div>
    );
  }

  return <Outlet />;
}
