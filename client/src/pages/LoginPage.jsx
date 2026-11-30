import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { homeFor, useCurrentUser, useLogin } from '../hooks/useAuth.js';
import AuthCard from '../components/AuthCard.jsx';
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
    </AuthCard>
  );
}
