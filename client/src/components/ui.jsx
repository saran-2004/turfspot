// Small reusable UI pieces, so every page looks the same.
// Colours use the role tokens from index.css (surface, fg, muted, line...).

export function Button({ variant = 'primary', loading = false, className = '', children, disabled, ...props }) {
  const styles = {
    // Green with white text
    primary: 'bg-brand-500 text-on-brand hover:bg-brand-600 focus-visible:outline-brand-500',
    secondary: 'bg-surface text-fg ring-1 ring-line hover:bg-surface-2 focus-visible:outline-brand-500',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600',
    ghost: 'text-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-brand-500',
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition duration-200
        focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-60
        ${styles[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}

// Shared look for inputs and selects
export const fieldClass =
  'block w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-fg outline-none transition placeholder:text-subtle focus:ring-4';

// Label + input + error/hint text. `error` comes from the server's field errors.
export function TextField({ label, id, error, hint, className = '', ...props }) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-fg">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`${fieldClass} ${
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
            : 'border-line focus:border-brand-500 focus:ring-brand-500/15'
        }`}
        {...props}
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-subtle">{hint}</p>
      ) : null}
    </div>
  );
}

export function Alert({ tone = 'error', children }) {
  const styles = {
    error: 'border-red-500/30 bg-red-500/10 text-red-700',
    success: 'border-brand-500/30 bg-brand-500/10 text-brand-800',
    info: 'border-sky-500/30 bg-sky-500/10 text-sky-800',
  };
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm ${styles[tone]}`}>
      {children}
    </div>
  );
}

export function Spinner({ className = 'size-6' }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function PageLoader() {
  return (
    <div className="flex justify-center py-24 text-brand-500" role="status" aria-label="Loading">
      <Spinner className="size-8" />
    </div>
  );
}

// Raised card used for panels and forms
export function Card({ className = '', children }) {
  return (
    <div className={`rounded-2xl border border-line bg-surface shadow-card ${className}`}>{children}</div>
  );
}

// Brand mark: a green rounded square with pitch lines + a sporty italic
// wordmark (Barlow Condensed). `tone="light"` for dark backgrounds.
export function Logo({ tone = 'dark' }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-9 lg:size-11" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#16a34a" />
        <rect x="7" y="9" width="18" height="14" rx="1.5" fill="none" stroke="#fff" strokeWidth="1.8" />
        <path d="M16 9v14" stroke="#fff" strokeWidth="1.8" />
        <circle cx="16" cy="16" r="3" fill="none" stroke="#fff" strokeWidth="1.8" />
      </svg>
      <span className={`font-display text-[1.75rem] font-extrabold uppercase italic leading-none tracking-wide lg:text-[2.1rem] ${tone === 'light' ? 'text-white' : 'text-fg'}`}>
        Turf<span className="text-brand-500">Spot</span>
      </span>
    </span>
  );
}
