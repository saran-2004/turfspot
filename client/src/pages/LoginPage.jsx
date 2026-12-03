import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { homeFor, useCurrentUser, useLogin } from '../hooks/useAuth.js';
import AuthCard from '../components/AuthCard.jsx';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';
import { Alert, Button, TextField } from '../components/ui.jsx';

export default function LoginPage() {
  const { user } = useCurrentUser();
  const login = useLogin();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });

  // Where to go after logging in: the page that sent us here, or home.
  // Where to go next: the page that sent us here, else the role's start page
  const from = location.state?.from;

  // Already logged in (e.g. opened /login by hand)? Nothing to do here.
  if (user && !login.isPending) return <Navigate to={from ?? homeFor(user)} replace />;

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    login.mutate(form, { onSuccess: (data) => navigate(from ?? homeFor(data.user), { replace: true }) });
  };

  const fieldErrors = login.error?.fieldErrors ?? {};

  // Public demo accounts (created by the seed script) so visitors can try the app
  // without signing up. Shown in development, and in production when
  // VITE_DEMO_PASSWORD is set on Vercel.
  const demoPassword = import.meta.env.VITE_DEMO_PASSWORD ?? (import.meta.env.DEV ? 'test1234' : '');
  const tryDemo = (email) => login.mutate({ email, password: demoPassword }, { onSuccess: (data) => navigate(from ?? homeFor(data.user), { replace: true }) });

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Log in to book courts and manage your bookings."
      footer={
        <>
          New to TurfSpot?{' '}
          <Link to="/register" state={location.state} className="font-semibold text-link hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {login.error && <Alert>{login.error.message}</Alert>}

        <TextField
          label="Email"
          id="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={update('email')}
          error={fieldErrors.email}
          required
        />
        <TextField
          label="Password"
          id="password"
          type="password"
          autoComplete="current-password"
          value={form.password}
          onChange={update('password')}
          error={fieldErrors.password}
          required
        />

        <Button type="submit" className="w-full" loading={login.isPending}>
          Log in
        </Button>
      </form>

      {/* New Google users become players; owners pick their type on the register page */}
      <div className="mt-5">
        <GoogleSignInButton text="continue_with" onSuccess={(u) => navigate(from ?? homeFor(u), { replace: true })} />
      </div>

      {demoPassword && (
        <div className="mt-6 border-t border-line pt-5">
          <p className="text-center text-sm text-muted">Just looking around? Try a demo account:</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="secondary" disabled={login.isPending} onClick={() => tryDemo('player@test.com')}>
              Player demo
            </Button>
            <Button variant="secondary" disabled={login.isPending} onClick={() => tryDemo('owner@test.com')}>
              Owner demo
            </Button>
          </div>
          <p className="mt-2 text-center text-xs text-subtle">Payments are simulated. No real money.</p>
        </div>
      )}
    </AuthCard>
  );
}
