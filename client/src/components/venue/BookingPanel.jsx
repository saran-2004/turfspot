import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { useCurrentUser } from '../../hooks/useAuth.js';
import { useCourtsAvailability, useCreateBooking } from '../../hooks/useBookings.js';
import { MAX_DAYS_AHEAD, addDaysISO, dateParts, formatDateLabel, isValidISODate, todayISO } from '../../lib/dates.js';
import { formatHour, formatRupees } from '../../lib/format.js';
import { MAX_HOURS, nextSelection, selectionFromUrl } from '../../lib/slots.js';
import { getSport } from '../../lib/sports.js';
import { hasFloodlights } from '../../lib/amenities.js';
import { Moon } from 'lucide-react';
import SportIcon from '../SportIcon.jsx';
import { Alert, Button, Spinner } from '../ui.jsx';

const STRIP_DAYS = 14; // date buttons shown; the date input reaches up to 30 days

// The "Book a slot" panel on the venue page: court -> date -> hours -> book.
//
// Date, court and the wanted hour live in the URL (?date=&court=&hour=&hours=),
// so the "Book" links on venue cards open with that slot already picked, and
// after logging in the player comes back to the same choice.
export default function BookingPanel({ venue }) {
  const { user } = useCurrentUser();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const createBooking = useCreateBooking();
  const courts = venue.courts;

  // Date: from the URL if it's inside the booking window, else today (IST)
  const today = todayISO();
  const lastDay = addDaysISO(today, MAX_DAYS_AHEAD);
  const urlDate = params.get('date');
  const date = isValidISODate(urlDate) && urlDate >= today && urlDate <= lastDay ? urlDate : today;

  // Availability of every court on that date (to show "N free" per court)
  const results = useCourtsAvailability(courts.map((c) => c.id), date);
  const byCourt = Object.fromEntries(courts.map((c, i) => [c.id, results[i]]));

  // Court: from the URL, else the first court free at the wanted hour, else the first court
  const wantedHour = params.get('hour');
  const allLoaded = results.every((r) => r.data);
  const freeAt = (courtId, hour) =>
    byCourt[courtId].data?.slots.some((s) => s.hour === Number(hour) && s.status === 'available');
  const urlCourt = courts.find((c) => c.id === params.get('court'))?.id;
  const autoCourt = (wantedHour && allLoaded && courts.find((c) => freeAt(c.id, wantedHour))?.id) || courts[0]?.id;
  const courtId = urlCourt ?? autoCourt;
  const court = courts.find((c) => c.id === courtId);
  const current = byCourt[courtId];
  const slots = current?.data?.slots ?? [];
  const waitingForAuto = wantedHour && !urlCourt && !allLoaded;

  // Selection. Until the player taps something for this court+date, use the
  // hour from the URL (if free). Keying by court+date resets it on change.
  const key = `${courtId}|${date}`;
  const [picked, setPicked] = useState({ key: null, selection: null });
  let selection = picked.key === key ? picked.selection : selectionFromUrl(wantedHour, params.get('hours'), slots);
  // Someone may have booked a picked hour since (availability refreshes every minute)
  if (selection) {
    for (let h = selection.start; h < selection.end; h++) {
      if (!slots.some((s) => s.hour === h && s.status === 'available')) selection = null;
    }
  }
  const hours = selection ? selection.end - selection.start : 0;

  const updateUrl = (changes) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(changes)) {
          if (v === null) p.delete(k);
          else p.set(k, String(v));
        }
        return p;
      },
      { replace: true, preventScrollReset: true }
    );

  const tap = (hour) => {
    createBooking.reset();
    setPicked({ key, selection: nextSelection(selection, hour, slots) });
  };

  const book = () => {
    if (!user) {
      // Remember the exact choice so login brings the player straight back to it
      const back = new URLSearchParams({ date, court: courtId, hour: selection.start, hours });
      navigate('/login', { state: { from: `${location.pathname}?${back}#book` } });
      return;
    }
    createBooking.mutate(
      { courtId, date, startHour: selection.start, endHour: selection.end },
      { onSuccess: (booking) => navigate(`/bookings/${booking.id}`) }
    );
  };

  const isPlayer = !user || user.role === 'PLAYER';
  const floodlit = hasFloodlights(venue.amenities);
  const strip = Array.from({ length: STRIP_DAYS }, (_, i) => addDaysISO(today, i));
  const freeLeft = current?.data?.availableCount;

  return (
    <section id="book" aria-labelledby="book-heading" className="scroll-mt-20 rounded-3xl border border-line bg-surface shadow-[0_10px_30px_rgba(0,0,0,0.06)] lg:scroll-mt-24">
      <div className="border-b border-line p-5">
        <h2 id="book-heading" className="text-xl font-bold text-fg lg:text-2xl">Book a slot</h2>
        <p className="mt-0.5 text-sm text-subtle">Pick a court, a day and up to {MAX_HOURS} hours in a row.</p>
      </div>

      {courts.length === 0 ? (
        <p className="p-5 text-sm text-muted">This venue has no courts open for booking yet.</p>
      ) : (
        <div className="space-y-6 p-5">
          {/* min-w-0 on each fieldset: a fieldset won't shrink below its content's
              width otherwise, and the date strip would stretch the page on phones */}
          {/* 1. Court */}
          <fieldset className="min-w-0">
            <legend className="text-sm font-semibold text-fg">Court</legend>
            <div className="mt-2 grid gap-2">
              {courts.map((c) => {
                const active = c.id === courtId;
                const count = byCourt[c.id].data?.availableCount;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => updateUrl({ court: c.id })}
                    aria-pressed={active}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                      active ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500' : 'border-line hover:border-brand-300'
                    }`}
                  >
                    <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${active ? 'bg-brand-500 text-white' : 'bg-surface-2 text-muted'}`}>
                      <SportIcon sport={c.sport} className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-fg">{c.name}</span>
                      <span className="block text-xs text-subtle">
                        {getSport(c.sport).label}
                        {count !== undefined && ` · ${count === 0 ? 'full' : `${count} free`}`}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-bold text-fg">
                      {formatRupees(c.pricePerHour)}
                      <span className="text-xs font-normal text-subtle">/hr</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 2. Date: a strip of the next 2 weeks + a date input for later days */}
          <fieldset className="min-w-0">
            <div className="flex items-center justify-between gap-3">
              <legend className="text-sm font-semibold text-fg">Date</legend>
              <label className="text-xs font-medium text-link">
                <span className="sr-only">Pick another date</span>
                <input
                  type="date"
                  min={today}
                  max={lastDay}
                  value={date}
                  onChange={(e) => isValidISODate(e.target.value) && updateUrl({ date: e.target.value })}
                  className="rounded-md border border-line px-2 py-1 text-xs text-fg"
                />
              </label>
            </div>
            <div className="-mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
              {strip.map((d) => {
                const { weekday, day, month } = dateParts(d);
                const active = d === date;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => updateUrl({ date: d })}
                    aria-pressed={active}
                    aria-label={formatDateLabel(d)}
                    className={`flex w-14 shrink-0 flex-col items-center rounded-xl border py-2 transition ${
                      active ? 'border-brand-500 bg-brand-500 text-white' : 'border-line text-fg hover:border-brand-300'
                    }`}
                  >
                    <span className={`text-[11px] font-medium ${active ? 'text-white/85' : 'text-subtle'}`}>
                      {d === today ? 'Today' : weekday}
                    </span>
                    <span className="text-lg font-bold leading-tight">{day}</span>
                    <span className={`text-[11px] ${active ? 'text-white/85' : 'text-subtle'}`}>{month}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 3. Hours */}
          <fieldset className="min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <legend className="text-sm font-semibold text-fg">Time</legend>
              {freeLeft !== undefined && <span className="text-xs text-subtle">{freeLeft} free · {formatDateLabel(date)}</span>}
            </div>

            {current?.isError ? (
              <div className="mt-2">
                <Alert>{current.error.message}</Alert>
              </div>
            ) : !current?.data || waitingForAuto ? (
              <div className="flex justify-center py-8 text-brand-500" role="status" aria-label="Loading slots">
                <Spinner />
              </div>
            ) : slots.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No slots on this day.</p>
            ) : (
              <>
                <SlotGroups slots={slots} selection={selection} onTap={tap} floodlit={floodlit} />
                {freeLeft === 0 && (
                  <p className="mt-3 text-sm text-muted">
                    Nothing free on this court {date === today ? 'for the rest of today' : 'that day'}.{' '}
                    <button type="button" className="font-semibold text-link hover:underline" onClick={() => updateUrl({ date: addDaysISO(date, 1) })}>
                      Try the next day
                    </button>
                  </p>
                )}
              </>
            )}
          </fieldset>
        </div>
      )}

      {/* 4. Summary + book: a footer that stays stuck to the bottom while you scroll
          the slots (inside the card's own scroll area on laptops, at the bottom of
          the screen on phones), so "Continue to payment" is always in view. */}
      {courts.length > 0 && (
        <div className="sticky bottom-0 z-10 space-y-3 rounded-b-3xl border-t border-line bg-surface/95 p-4 shadow-[0_-8px_20px_-12px_rgba(0,0,0,0.25)] backdrop-blur sm:p-5">
          {selection ? (
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-fg">
                  {court.name} · {formatDateLabel(date)}
                </p>
                <p className="text-sm text-muted">
                  {formatHour(selection.start)} – {formatHour(selection.end)} ({hours} {hours === 1 ? 'hour' : 'hours'}) · {formatRupees(court.pricePerHour)}/hr
                </p>
              </div>
              <span className="shrink-0 font-display text-2xl font-extrabold text-fg">{formatRupees(court.pricePerHour * hours)}</span>
            </div>
          ) : (
            <p className="text-sm text-muted">Tap a free slot to start. Tap a later slot to make it longer.</p>
          )}

          {createBooking.error && <Alert>{createBooking.error.message}</Alert>}

          {isPlayer ? (
            <div>
              <Button className="w-full py-3" disabled={!selection} loading={createBooking.isPending} onClick={book}>
                {user ? 'Continue to payment' : 'Log in to book'}
              </Button>
              <p className="mt-1.5 text-center text-xs text-subtle">Your slots are held for 10 minutes while you pay.</p>
            </div>
          ) : (
            <Alert tone="info">Booking is for player accounts. You're logged in as {user.role.toLowerCase()}.</Alert>
          )}
        </div>
      )}
    </section>
  );
}

// Slots grouped by part of the day, so a long day is easy to scan.
// Evening slots at venues with floodlights get a moon icon ("under floodlights").
const PARTS = [
  { label: 'Morning', test: (h) => h < 12 },
  { label: 'Afternoon', test: (h) => h >= 12 && h < 17 },
  { label: 'Evening', test: (h) => h >= 17 },
];

function SlotGroups({ slots, selection, onTap, floodlit }) {
  return (
    <div className="mt-3 space-y-4">
      {PARTS.map((part) => {
        const group = slots.filter((s) => part.test(s.hour));
        if (group.length === 0) return null;
        const free = group.filter((s) => s.status === 'available').length;
        return (
          <div key={part.label}>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-subtle">
              {part.label}
              {part.label === 'Evening' && floodlit && (
                <span className="inline-flex items-center gap-1 normal-case tracking-normal text-subtle">
                  · <Moon className="size-3.5" aria-hidden="true" /> under floodlights
                </span>
              )}
              <span className="ml-auto font-normal normal-case tracking-normal">{free} free</span>
            </p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
              {group.map((s) => {
                const inRange = selection && s.hour >= selection.start && s.hour < selection.end;
                const isFree = s.status === 'available';
                const night = floodlit && s.hour >= 18;
                return (
                  <button
                    key={s.hour}
                    type="button"
                    disabled={!isFree}
                    onClick={() => onTap(s.hour)}
                    aria-pressed={Boolean(inRange)}
                    aria-label={`${s.label}, ${isFree ? 'available' : s.status}${night ? ', under floodlights' : ''}`}
                    className={`relative rounded-full border px-1 py-2 text-center text-sm font-semibold transition ${
                      inRange
                        ? 'border-brand-600 bg-brand-600 text-white shadow-[0_4px_12px_-4px_rgb(18_135_61/0.6)]'
                        : isFree
                          ? 'border-line bg-surface text-fg hover:border-brand-500 hover:bg-brand-50'
                          : s.status === 'booked'
                            ? 'cursor-not-allowed border-transparent bg-surface-2 text-subtle/70 line-through'
                            : 'cursor-not-allowed border-transparent bg-surface-2/60 text-subtle/50'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {formatHour(s.hour)}
                      {night && isFree && <Moon className={`size-3 ${inRange ? 'text-white/85' : 'text-subtle'}`} aria-hidden="true" />}
                    </span>
                    <span className={`block text-[11px] font-normal no-underline ${inRange ? 'text-white/85' : 'text-subtle'}`}>
                      {s.status === 'booked' ? 'Booked' : s.status === 'past' ? 'Gone' : formatRupees(s.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-subtle">
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border border-line bg-surface" /> Free</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full bg-brand-600" /> Selected</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full bg-surface-2" /> <span className="line-through">Booked</span></span>
      </p>
    </div>
  );
}
