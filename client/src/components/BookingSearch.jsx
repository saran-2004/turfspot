import { useEffect, useState } from 'react';
import { useCities } from '../hooks/useVenues.js';
import { MAX_DAYS_AHEAD, addDaysISO, currentHourIST, todayISO } from '../lib/dates.js';
import { formatHour } from '../lib/format.js';
import { SPORTS } from '../lib/sports.js';
import { Button } from './ui.jsx';

// Location · Sport · Date · Time (+ optional venue name) search panel.
// Used in the hero (navigates to /explore) and on /explore (updates the URL).
// It only collects the values; the parent decides what to do with them.

const HOURS = Array.from({ length: 19 }, (_, i) => i + 5); // 5 AM .. 11 PM

function Field({ label, icon, children, stacked }) {
  return (
    <label
      className={`group relative block min-w-0 transition focus-within:bg-surface-2 ${
        stacked ? 'border-b border-line px-1 py-3 last-of-type:border-b-0 hover:bg-surface-2/50' : 'rounded-xl px-3.5 py-2 hover:bg-surface-2/60'
      }`}
    >
      <span className="font-score flex items-center gap-1.5 text-[11px] font-semibold text-subtle">
        {icon}
        {label}
      </span>
      {children}
    </label>
  );
}

const control =
  'mt-0.5 block w-full cursor-pointer appearance-none truncate bg-transparent pr-4 text-sm font-semibold text-fg outline-none';

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" className="size-3.5 text-link" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ICONS = {
  pin: 'M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  ball: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 3v18M3 12h18',
  calendar: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
};

// layout: 'bar' (one row on wide screens), 'compact' (2 x 2 fields + full-width button,
// for the home hero column) or 'stack' (one field per row)
export default function BookingSearch({ initial = {}, onSubmit, showName = false, submitLabel = 'Find turfs', className = '', layout = 'bar' }) {
  const stacked = layout === 'stack';
  const compact = layout === 'compact';
  const { data: cities = [] } = useCities();
  const today = todayISO();
  const [form, setForm] = useState(() => ({
    city: initial.city ?? '',
    sport: initial.sport ?? '',
    date: initial.date ?? today,
    hour: initial.hour ?? '',
    q: initial.q ?? '',
  }));

  // Keep in sync when the parent's values change (e.g. URL changed, hero sport tab clicked)
  const key = JSON.stringify(initial);
  useEffect(() => {
    setForm((f) => ({ ...f, ...Object.fromEntries(Object.entries(initial).filter(([, v]) => v !== undefined)) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const isToday = form.date === today;
  const nowHour = currentHourIST();

  // Picking today with an hour that has already started clears the hour
  useEffect(() => {
    if (isToday && form.hour !== '' && Number(form.hour) <= nowHour) setForm((f) => ({ ...f, hour: '' }));
  }, [isToday, form.hour, nowHour]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ ...form, q: form.q.trim() });
  };

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      aria-label="Find a turf"
      className={
        stacked
          ? `flex flex-col ${className}`
          : compact
            ? `grid grid-cols-2 gap-1 rounded-2xl border border-line bg-surface p-2 shadow-lift ${className}`
            : `grid items-center gap-1 rounded-2xl border border-line bg-surface p-2 shadow-card sm:grid-cols-2 ${
              showName ? 'lg:grid-cols-[1fr_1fr_1fr_0.9fr_1.2fr_auto]' : 'lg:grid-cols-[1.1fr_1fr_1fr_0.9fr_auto]'
            } ${className}`
      }
    >
      <Field stacked={stacked} label="Location" icon={<Icon d={ICONS.pin} />}>
        <select className={control} value={form.city} onChange={set('city')} aria-label="Location">
          <option value="">Any city</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </Field>

      <Field stacked={stacked} label="Sport" icon={<Icon d={ICONS.ball} />}>
        <select className={control} value={form.sport} onChange={set('sport')} aria-label="Sport">
          <option value="">All sports</option>
          {SPORTS.map((s) => (
            <option key={s.value} value={s.value.toLowerCase()}>{s.label}</option>
          ))}
        </select>
      </Field>

      <Field stacked={stacked} label="Date" icon={<Icon d={ICONS.calendar} />}>
        <input
          type="date"
          className={control}
          value={form.date}
          min={today}
          max={addDaysISO(today, MAX_DAYS_AHEAD)}
          onChange={set('date')}
          aria-label="Date"
          required
        />
      </Field>

      <Field stacked={stacked} label="Time" icon={<Icon d={ICONS.clock} />}>
        <select className={control} value={form.hour} onChange={set('hour')} aria-label="Time">
          <option value="">Any time</option>
          {HOURS.map((h) => (
            <option key={h} value={h} disabled={isToday && h <= nowHour}>
              {formatHour(h)}
            </option>
          ))}
        </select>
      </Field>

      {showName && (
        <Field stacked={stacked} label="Venue" icon={<Icon d={ICONS.search} />}>
          <input type="search" className={`${control} placeholder:text-subtle`} placeholder="Name (optional)" value={form.q} onChange={set('q')} aria-label="Venue name" />
        </Field>
      )}

      <Button
        type="submit"
        className={stacked ? 'mt-5 h-12 w-full' : compact ? 'col-span-2 m-1 h-12' : 'm-1 h-12 px-6 sm:col-span-2 lg:col-span-1'}
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d={ICONS.search} />
        </svg>
        {submitLabel}
      </Button>
    </form>
  );
}
