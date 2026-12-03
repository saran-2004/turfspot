import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useVenueMutation } from '../../hooks/useDashboard.js';
import { useVenue } from '../../hooks/useVenues.js';
import { formatHour, formatRupees } from '../../lib/format.js';
import { SPORTS, getSport } from '../../lib/sports.js';
import { ApprovalBadge, DashboardHeader } from '../../components/dashboard/parts.jsx';
import SportIcon from '../../components/SportIcon.jsx';
import { Alert, Button, PageLoader, TextField, fieldClass } from '../../components/ui.jsx';
import { OWNER_TABS } from './ownerTabs.js';

// /owner/venues/new  and  /owner/venues/:id
// New: venue form only. After saving we go to the edit page to add courts.
// Edit: venue form + courts manager + delete. The API checks ownership on every call.
export default function VenueEditorPage() {
  const { id } = useParams();
  const location = useLocation();
  const { data: venue, isPending, error } = useVenue(id);

  const tabs = OWNER_TABS.map((t) => (t.to === '/owner/venues/new' ? { ...t, active: !id } : t));
  const header = <DashboardHeader title={id ? venue?.name ?? 'Venue' : 'Add a venue'} subtitle={id ? 'Edit details, courts and prices.' : 'Players can book it once an admin approves it.'} tabs={tabs} />;

  if (id && isPending) return <>{header}<PageLoader /></>;
  if (id && (error || !venue.canManage)) {
    return (
      <>
        {header}
        <div className="mx-auto max-w-3xl px-4 py-10">
          <Alert>{error && error.status !== 404 ? error.message : "Venue not found, or it isn't yours."}</Alert>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-[70vh] bg-surface-2">
      {header}
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        {venue && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-4">
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
              <ApprovalBadge isApproved={venue.isApproved} />
              {venue.isApproved ? 'Players can find and book this venue.' : 'Players will see it after an admin approves it. You can add courts meanwhile.'}
            </div>
            <Link to={`/venues/${venue.id}`} className="text-sm font-semibold text-link hover:underline">View public page ↗</Link>
          </div>
        )}
        {location.state?.created && venue && venue.courts.length === 0 && (
          <Alert tone="success">Venue created. Now add at least one court so players have something to book.</Alert>
        )}

        {/* key: reset the form when switching between venues */}
        <VenueForm key={venue?.id ?? 'new'} venue={venue} />
        {venue && <CourtsManager venue={venue} />}
        {venue && <DeleteVenue venue={venue} />}
      </div>
    </div>
  );
}

const HOURS_OPEN = Array.from({ length: 24 }, (_, h) => h); // 0..23
const HOURS_CLOSE = Array.from({ length: 24 }, (_, h) => h + 1); // 1..24
const hourName = (h) => (h === 24 ? 'Midnight' : formatHour(h));

function Card({ title, subtitle, children }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="text-lg font-bold text-fg">{title}</h2>
      {subtitle && <p className="mt-0.5 text-sm text-subtle">{subtitle}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

// ---------- venue details ----------

function VenueForm({ venue }) {
  const navigate = useNavigate();
  const save = useVenueMutation(venue?.id);
  const [form, setForm] = useState(() => ({
    name: venue?.name ?? '',
    city: venue?.city ?? '',
    address: venue?.address ?? '',
    description: venue?.description ?? '',
    openHour: venue?.openHour ?? 6,
    closeHour: venue?.closeHour ?? 23,
    // Lists are edited as plain text: amenities comma-separated, photos one URL per line
    amenities: venue?.amenities.join(', ') ?? '',
    images: venue?.images.join('\n') ?? '',
    rules: venue?.rules?.join('\n') ?? '',
  }));
  const update = (field) => (e) => {
    save.reset();
    setForm((f) => ({ ...f, [field]: e.target.value }));
  };

  const submit = (e) => {
    e.preventDefault();
    const body = {
      name: form.name,
      city: form.city,
      address: form.address,
      description: form.description,
      openHour: Number(form.openHour),
      closeHour: Number(form.closeHour),
      amenities: form.amenities.split(',').map((a) => a.trim()).filter(Boolean),
      images: form.images.split('\n').map((u) => u.trim()).filter(Boolean),
      rules: form.rules.split('\n').map((r) => r.trim()).filter(Boolean),
    };
    if (venue) save.mutate({ method: 'patch', path: `/venues/${venue.id}`, body });
    else
      save.mutate(
        { method: 'post', path: '/venues', body },
        { onSuccess: (data) => navigate(`/owner/venues/${data.venue.id}`, { state: { created: true } }) }
      );
  };

  // Server errors are per field; list items come back as "images.2" -> show under "images"
  const errors = {};
  for (const [k, v] of Object.entries(save.error?.fieldErrors ?? {})) errors[k.split('.')[0]] ??= v;

  return (
    <Card title="Venue details">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {save.error && !Object.keys(errors).length && <Alert>{save.error.message}</Alert>}
        {save.isSuccess && venue && <Alert tone="success">Saved.</Alert>}

        <TextField label="Venue name" id="name" value={form.name} onChange={update('name')} error={errors.name} placeholder="e.g. Kickoff Arena" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="City" id="city" value={form.city} onChange={update('city')} error={errors.city} placeholder="e.g. Kochi" />
          <TextField label="Address" id="address" value={form.address} onChange={update('address')} error={errors.address} placeholder="Street, area" />
        </div>

        <Area label="Description" id="description" rows={3} value={form.description} onChange={update('description')} error={errors.description} hint="What makes it good: surface, floodlights, parking…" />

        <div className="grid gap-4 sm:grid-cols-2">
          <HourSelect label="Opens at" id="openHour" value={form.openHour} onChange={update('openHour')} hours={HOURS_OPEN} error={errors.openHour} />
          <HourSelect label="Closes at" id="closeHour" value={form.closeHour} onChange={update('closeHour')} hours={HOURS_CLOSE} error={errors.closeHour} />
        </div>

        <TextField label="Amenities" id="amenities" value={form.amenities} onChange={update('amenities')} error={errors.amenities} hint="Separate with commas, e.g. Parking, Floodlights, Washroom" />
        <Area label="Photo URLs" id="images" rows={3} value={form.images} onChange={update('images')} error={errors.images} hint="One image link per line (max 10). The first one is the cover photo." />
        <Area label="Venue rules (optional)" id="rules" rows={3} value={form.rules} onChange={update('rules')} error={errors.rules} hint="One rule per line, e.g. Turf shoes only, no metal studs. Shown to players before they pay." />

        <div className="flex justify-end">
          <Button type="submit" loading={save.isPending}>{venue ? 'Save changes' : 'Create venue'}</Button>
        </div>
      </form>
    </Card>
  );
}

function Area({ label, id, error, hint, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-fg">{label}</label>
      <textarea
        id={id}
        aria-invalid={Boolean(error)}
        className={`${fieldClass} ${error ? 'border-red-400 focus:ring-red-500/15' : 'border-line focus:border-brand-500 focus:ring-brand-500/15'}`}
        {...props}
      />
      {error ? <p className="mt-1.5 text-sm text-red-600">{error}</p> : hint && <p className="mt-1.5 text-sm text-subtle">{hint}</p>}
    </div>
  );
}

function HourSelect({ label, id, hours, error, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-fg">{label}</label>
      <select id={id} className={`${fieldClass} ${error ? 'border-red-400' : 'border-line focus:border-brand-500 focus:ring-brand-500/15'}`} {...props}>
        {hours.map((h) => (
          <option key={h} value={h}>{hourName(h)}</option>
        ))}
      </select>
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}

// ---------- courts ----------

// Prices are typed in rupees and sent in paise (the API's unit): ₹800 -> 80000
const toPaise = (rupees) => Math.round(Number(rupees) * 100);

function CourtsManager({ venue }) {
  return (
    <Card title="Courts" subtitle="Each court is booked separately. Pause a court to stop new bookings without deleting it.">
      {venue.courts.length > 0 && (
        <ul className="mb-6 divide-y divide-line overflow-hidden rounded-xl border border-line">
          {venue.courts.map((c) => (
            <CourtRow key={c.id} court={c} venueId={venue.id} />
          ))}
        </ul>
      )}
      <AddCourt venueId={venue.id} />
    </Card>
  );
}

function CourtRow({ court, venueId }) {
  const save = useVenueMutation(venueId);
  const [mode, setMode] = useState('view'); // 'view' | 'edit' | 'delete'
  const [draft, setDraft] = useState({ name: court.name, price: court.pricePerHour / 100, surface: court.surface ?? '', size: court.size ?? '' });

  const run = (method, body, after) => save.mutate({ method, path: `/courts/${court.id}`, body }, { onSuccess: after });

  return (
    <li className="px-4 py-3">
      {mode === 'edit' ? (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            run('patch', { name: draft.name, pricePerHour: toPaise(draft.price), surface: draft.surface, size: draft.size }, () => setMode('view'));
          }}
        >
          <TextField label="Court name" id={`name-${court.id}`} className="min-w-40 flex-1" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} error={save.error?.fieldErrors.name} />
          <TextField label="Price per hour (₹)" id={`price-${court.id}`} className="w-40" type="number" min="10" step="1" value={draft.price} onChange={(e) => setDraft((d) => ({ ...d, price: e.target.value }))} error={save.error?.fieldErrors.pricePerHour} />
          <TextField label="Surface (optional)" id={`surface-${court.id}`} className="min-w-48 flex-1" value={draft.surface} onChange={(e) => setDraft((d) => ({ ...d, surface: e.target.value }))} error={save.error?.fieldErrors.surface} placeholder="Artificial grass" />
          <TextField label="Size (optional)" id={`size-${court.id}`} className="w-44" value={draft.size} onChange={(e) => setDraft((d) => ({ ...d, size: e.target.value }))} error={save.error?.fieldErrors.size} placeholder="100 ft × 60 ft" />
          <div className="flex gap-2">
            <Button type="submit" loading={save.isPending}>Save</Button>
            <Button type="button" variant="ghost" onClick={() => { save.reset(); setMode('view'); }}>Cancel</Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${court.isActive ? 'bg-brand-50 text-brand-600' : 'bg-surface-2 text-subtle'}`}>
            <SportIcon sport={court.sport} className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold text-fg">{court.name}</span>
            <span className="text-sm text-subtle">
              {getSport(court.sport).label} · {formatRupees(court.pricePerHour)}/hr
              {(court.surface || court.size) && ` · ${[court.surface, court.size].filter(Boolean).join(' · ')}`}
              {!court.isActive && <span className="ml-2 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold text-muted">Paused</span>}
            </span>
          </span>
          {mode === 'delete' ? (
            <span className="flex items-center gap-2 text-sm">
              Delete this court?
              <Button variant="danger" className="py-1.5!" loading={save.isPending} onClick={() => run('delete')}>Delete</Button>
              <Button variant="ghost" className="py-1.5!" onClick={() => { save.reset(); setMode('view'); }}>Keep</Button>
            </span>
          ) : (
            <span className="flex flex-wrap gap-1">
              <Button variant="ghost" className="py-1.5!" loading={save.isPending} onClick={() => run('patch', { isActive: !court.isActive })}>
                {court.isActive ? 'Pause' : 'Resume'}
              </Button>
              <Button variant="ghost" className="py-1.5!" onClick={() => { save.reset(); setMode('edit'); }}>Edit</Button>
              <Button variant="ghost" className="py-1.5! text-red-600! hover:bg-red-50!" onClick={() => { save.reset(); setMode('delete'); }}>Delete</Button>
            </span>
          )}
        </div>
      )}
      {/* e.g. 409 "This court has 2 upcoming booking(s)..." */}
      {save.error && mode !== 'edit' && <div className="mt-2"><Alert>{save.error.message}</Alert></div>}
    </li>
  );
}

function AddCourt({ venueId }) {
  const save = useVenueMutation(venueId);
  const empty = { name: '', sport: 'FOOTBALL', price: '', surface: '', size: '' };
  const [form, setForm] = useState(empty);
  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const errors = save.error?.fieldErrors ?? {};

  const submit = (e) => {
    e.preventDefault();
    save.mutate(
      { method: 'post', path: `/venues/${venueId}/courts`, body: { name: form.name, sport: form.sport, pricePerHour: toPaise(form.price), surface: form.surface, size: form.size } },
      { onSuccess: () => setForm(empty) }
    );
  };

  return (
    <form onSubmit={submit} noValidate className="rounded-xl bg-surface-2 p-4">
      <p className="mb-3 text-sm font-semibold text-fg">Add a court</p>
      {save.error && !Object.keys(errors).length && <div className="mb-3"><Alert>{save.error.message}</Alert></div>}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px_150px_auto] sm:items-start">
        <TextField label="Name" id="court-name" value={form.name} onChange={update('name')} error={errors.name} placeholder="e.g. Turf A (5-a-side)" />
        <div>
          <label htmlFor="court-sport" className="mb-1.5 block text-sm font-medium text-fg">Sport</label>
          <select id="court-sport" value={form.sport} onChange={update('sport')} className={`${fieldClass} border-line focus:border-brand-500 focus:ring-brand-500/15`}>
            {SPORTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
        <TextField label="Price per hour (₹)" id="court-price" type="number" min="10" step="1" value={form.price} onChange={update('price')} error={errors.pricePerHour} placeholder="800" />
        <Button type="submit" className="sm:mt-[26px]" loading={save.isPending}>Add court</Button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <TextField label="Surface (optional)" id="court-surface" value={form.surface} onChange={update('surface')} error={errors.surface} placeholder="e.g. Artificial grass (FIFA Quality Pro)" />
        <TextField label="Size (optional)" id="court-size" value={form.size} onChange={update('size')} error={errors.size} placeholder="e.g. 100 ft × 60 ft" />
      </div>
    </form>
  );
}

// ---------- delete ----------

function DeleteVenue({ venue }) {
  const navigate = useNavigate();
  const remove = useVenueMutation(venue.id);
  const [confirming, setConfirming] = useState(false);

  return (
    <section className="rounded-2xl border border-red-200 bg-surface p-5 sm:p-6">
      <h2 className="font-bold text-fg">Delete venue</h2>
      <p className="mt-1 text-sm text-muted">
        Removes the venue, its courts and its booking history. Not possible while players have upcoming bookings; pause the courts instead.
      </p>
      {remove.error && <div className="mt-3"><Alert>{remove.error.message}</Alert></div>}
      <div className="mt-4 flex gap-2">
        {confirming ? (
          <>
            <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate({ method: 'delete', path: `/venues/${venue.id}` }, { onSuccess: () => navigate('/owner') })}>
              Yes, delete {venue.name}
            </Button>
            <Button variant="secondary" onClick={() => { remove.reset(); setConfirming(false); }}>Keep it</Button>
          </>
        ) : (
          <Button variant="secondary" className="text-red-600!" onClick={() => setConfirming(true)}>Delete venue</Button>
        )}
      </div>
    </section>
  );
}
