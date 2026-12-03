import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { homeFor, useCurrentUser, useRegister } from '../hooks/useAuth.js';
import AuthCard from '../components/AuthCard.jsx';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';
import { Alert, Button, TextField } from '../components/ui.jsx';

const ROLES = [
  { value: 'PLAYER', title: 'I want to play', text: 'Find and book courts' },
  { value: 'OWNER', title: 'I own a venue', text: 'List courts and take bookings' },
];

export default function RegisterPage() {
  const { user } = useCurrentUser();
  const register = useRegister();
  const navigate = useNavigate();
  const location = useLocation();
  // "List your venue" links pass state.role = 'OWNER' to preselect the owner account type
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: location.state?.role === 'OWNER' ? 'OWNER' : 'PLAYER' });

  // Where to go next: the page that sent us here, else the role's start page
  const from = location.state?.from;
  if (user && !register.isPending) return <Navigate to={from ?? homeFor(user)} replace />;

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    // Phone is optional: send it only if filled in (the server rejects an empty string)
    const { phone, ...rest } = form;
    const body = phone.trim() ? { ...rest, phone: phone.trim() } : rest;
    // Registering also logs you in (the server sets the cookie)
    register.mutate(body, { onSuccess: (data) => navigate(from ?? homeFor(data.user), { replace: true }) });
  };

  // The server validates everything (one set of rules, in one place) and
  // returns per-field messages, which we show under each input.
  const fieldErrors = register.error?.fieldErrors ?? {};
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  return (
    <AuthCard
      title="Create your account"
      subtitle="It takes less than a minute."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" state={location.state} className="font-semibold text-link hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {register.error && (
          <Alert>{hasFieldErrors ? 'Please fix the highlighted fields.' : register.error.message}</Alert>
        )}

        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium text-fg">Account type</legend>
          <div className="grid grid-cols-2 gap-3">
            {ROLES.map((r) => (
              <label
                key={r.value}
                className={`cursor-pointer rounded-2xl border p-3 transition has-focus-visible:ring-2 has-focus-visible:ring-brand-500 ${
                  form.role === r.value
                    ? 'border-brand-500 bg-accent-soft ring-1 ring-brand-500'
                    : 'border-line hover:border-brand-500/50'
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value={r.value}
                  checked={form.role === r.value}
                  onChange={update('role')}
                  className="sr-only"
                />
                <span className="block text-sm font-semibold text-fg">{r.title}</span>
                <span className="mt-0.5 block text-xs text-muted">{r.text}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <TextField
          label="Full name"
          id="name"
          autoComplete="name"
          value={form.name}
          onChange={update('name')}
          error={fieldErrors.name}
          required
        />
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
          label="Mobile number (optional)"
          id="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="9876543210"
          value={form.phone}
          onChange={update('phone')}
          error={fieldErrors.phone}
        />
        <TextField
          label="Password"
          id="password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={update('password')}
          error={fieldErrors.password}
          hint="At least 8 characters, with a letter and a number."
          required
        />

        <Button type="submit" className="w-full" loading={register.isPending}>
          Create account
        </Button>
      </form>

      {/* Uses the account type picked above (Player / Venue owner) for a new account */}
      <div className="mt-5">
        <GoogleSignInButton role={form.role} text="signup_with" onSuccess={(u) => navigate(from ?? homeFor(u), { replace: true })} />
      </div>
    </AuthCard>
  );
}
