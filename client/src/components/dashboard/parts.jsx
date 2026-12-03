import { NavLink } from 'react-router';

// Small building blocks shared by the owner dashboard and the admin panel.

// A headline number: label, big value, optional note under it.
export function StatTile({ label, value, note, tone = 'default' }) {
  return (
    <div className={`rounded-2xl border p-5 ${tone === 'attention' ? 'border-amber-300 bg-amber-50' : 'border-line bg-surface'}`}>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-fg">{value}</p>
      {note && <p className="mt-1 text-xs text-subtle">{note}</p>}
    </div>
  );
}

// Page title + tabs under it (owner: Overview / Bookings / venues)
export function DashboardHeader({ title, subtitle, tabs = [], action }) {
  return (
    <div className="border-b border-line bg-surface">
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-fg sm:text-4xl lg:text-5xl">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          {action}
        </div>
        <nav className="-mb-px mt-6 flex gap-6 overflow-x-auto [scrollbar-width:none]" aria-label="Sections">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                `whitespace-nowrap border-b-2 pb-3 text-sm font-semibold transition ${
                  (t.active ?? isActive) ? 'border-brand-500 text-fg' : 'border-transparent text-muted hover:text-fg'
                }`
              }
            >
              {t.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}

// Venue approval pill
export function ApprovalBadge({ isApproved }) {
  return isApproved ? (
    <span className="inline-flex rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-semibold text-brand-800">Live</span>
  ) : (
    <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">Waiting for approval</span>
  );
}

// Segmented control (e.g. Upcoming / Past / All)
export function Segmented({ options, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-xl border border-line bg-surface p-1">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
            value === o.value ? 'bg-brand-500 text-white' : 'text-muted hover:text-fg'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// A labelled <select> that fits in a filter row
export function FilterSelect({ label, value, onChange, options }) {
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-fg outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}

// Search box that only searches on Enter / button (not on every key)
export function SearchForm({ value, onSearch, placeholder }) {
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(new FormData(e.currentTarget).get('q').trim());
      }}
      className="flex gap-2"
    >
      <input
        key={value}
        name="q"
        defaultValue={value}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-56 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-fg outline-none placeholder:text-subtle focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
      />
      <button className="rounded-lg bg-surface-2 px-3 py-1.5 text-sm font-semibold text-fg ring-1 ring-line hover:bg-line">Search</button>
    </form>
  );
}
