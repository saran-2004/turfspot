import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useCities, useVenues } from '../../hooks/useVenues.js';
import { FEATURED_SPORTS, SPORTS } from '../../lib/sports.js';
import BookingSearch from '../BookingSearch.jsx';
import CrossfadeImage, { preloadImages } from '../CrossfadeImage.jsx';
import SportIcon from '../SportIcon.jsx';

// Marketplace hero (like Playo / Airbnb):
//   left  - headline, the search form (the main action), popular sport chips, live numbers
//   right - a sports photo that rotates through football, cricket, tennis, pickleball
//           (crossfade, never blank). Pointing at a sport chip previews that sport's
//           photo; the dots under the photo pick one and pause the rotation.
// Phones: one column; the photo sits under the search and is shorter.

const AUTOPLAY_MS = 6000;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function useTabVisible() {
  const [visible, setVisible] = useState(() => document.visibilityState === 'visible');
  useEffect(() => {
    const on = () => setVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return visible;
}

// Real numbers from the API: approved venues and cities
function Stats() {
  const { data: venues } = useVenues({ page: 1, limit: 1 });
  const { data: cities } = useCities();
  const items = [
    [venues?.pagination.total, 'venues'],
    [cities?.length, 'cities'],
    [SPORTS.length, 'sports'],
  ];
  return (
    <dl className="mt-8 flex gap-8 border-t border-line pt-6">
      {items.map(([value, label]) => (
        <div key={label}>
          <dt className="sr-only">{label}</dt>
          <dd className="text-2xl font-bold text-fg">
            {value ?? '–'}
            <span className="ml-1.5 text-sm font-medium text-subtle">{label}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default function HeroSection() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const tabVisible = useTabVisible();
  const [animate] = useState(() => !reducedMotion());

  // ?arena=cricket opens on that sport (and pins it)
  const initial = useMemo(() => {
    const wanted = params.get('arena')?.toUpperCase();
    return FEATURED_SPORTS.some((s) => s.value === wanted) ? wanted : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [autoIndex, setAutoIndex] = useState(0);
  const [selected, setSelected] = useState(initial); // picked with the dots (pins the photo)
  const [hovered, setHovered] = useState(null); // sport chip under the pointer (preview)
  const [formActive, setFormActive] = useState(false); // user is filling in the search

  // `wanted` = the sport we're switching to; `shown` = the one actually on screen.
  // The caption follows `shown`, so it never names a sport whose photo isn't visible yet.
  const shownValue = hovered ?? selected ?? FEATURED_SPORTS[autoIndex].value;
  const wanted = FEATURED_SPORTS.find((s) => s.value === shownValue);
  const [onScreen, setOnScreen] = useState(shownValue);
  const shown = FEATURED_SPORTS.find((s) => s.value === onScreen) ?? wanted;
  const handleShown = (src) => {
    const sport = FEATURED_SPORTS.find((s) => s.hero === src);
    if (sport) setOnScreen(sport.value);
  };
  const playing = animate && !selected && !hovered && !formActive && tabVisible;

  // Autoplay: one timeout per slide
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => setAutoIndex((i) => (i + 1) % FEATURED_SPORTS.length), AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [playing, autoIndex]);

  // After the first photo has loaded, warm up the other three
  useEffect(() => {
    const id = setTimeout(() => preloadImages(FEATURED_SPORTS.map((s) => s.hero)), 1200);
    return () => clearTimeout(id);
  }, []);

  const pick = (value) => {
    setSelected(value);
    setAutoIndex(FEATURED_SPORTS.findIndex((s) => s.value === value));
  };

  const search = (values) => {
    const out = new URLSearchParams();
    for (const key of ['city', 'sport', 'date', 'hour', 'q']) if (values[key] !== '' && values[key] != null) out.set(key, values[key]);
    navigate(`/explore?${out}`);
  };

  return (
    <section className="border-b border-line bg-gradient-to-b from-brand-50 to-white" aria-label="Find and book a sports venue">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14 lg:py-16">
        {/* ---------- Text + search ---------- */}
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-semibold text-brand-700">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-400 opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-brand-500" />
            </span>
            Live slot availability
          </p>
          <h1 className="mt-4 text-4xl font-extrabold leading-[1.1] tracking-tight text-fg sm:text-5xl xl:text-[3.5rem]">
            Book sports venues <em className="text-brand-500">near you</em>
          </h1>
          <p className="mt-4 max-w-xl text-base text-muted sm:text-lg">
            Football turfs, cricket nets, tennis and pickleball courts. See open slots, pay online and play.
          </p>

          <div
            className="mt-7"
            onFocusCapture={() => setFormActive(true)}
            onBlurCapture={(e) => !e.currentTarget.contains(e.relatedTarget) && setFormActive(false)}
          >
            <BookingSearch layout="compact" onSubmit={search} submitLabel="Search venues" />
          </div>

          {/* Popular sports: pointing at one previews its photo, clicking searches it */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm text-subtle">Popular:</span>
            {FEATURED_SPORTS.map((s) => (
              <Link
                key={s.value}
                to={`/explore?sport=${s.value.toLowerCase()}`}
                onMouseEnter={() => setHovered(s.value)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(s.value)}
                onBlur={() => setHovered(null)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                  s.value === shownValue ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line bg-white text-muted hover:border-brand-300 hover:text-fg'
                }`}
              >
                <SportIcon sport={s.value} className="size-4" />
                {s.label}
              </Link>
            ))}
          </div>

          <Stats />
        </div>

        {/* ---------- Rotating photo ---------- */}
        <div className="min-w-0">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-forest-800 shadow-lift lg:aspect-[4/5] lg:max-h-[min(560px,72vh)] lg:w-full">
            <CrossfadeImage
              src={wanted.hero}
              focus={wanted.focus}
              onShown={handleShown}
              alt={`${shown.label} at a TurfSpot venue`}
              kenBurns={animate}
              priority
              className="absolute! inset-0"
              placeholder={<div className={`absolute inset-0 bg-gradient-to-br ${wanted.cover}`} />}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent" aria-hidden="true" />

            {/* Caption card */}
            <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 sm:inset-x-5 sm:bottom-5">
              <div key={shown.value} className="animate-fade-up rounded-2xl bg-white/95 px-4 py-3 shadow-card backdrop-blur">
                <p className="flex items-center gap-2 text-sm font-bold text-fg">
                  <SportIcon sport={shown.value} className="size-4 text-brand-500" />
                  {shown.label}
                </p>
                <p className="mt-0.5 text-xs text-muted">{shown.place} · {shown.session}</p>
              </div>
            </div>
          </div>

          {/* Dots: pick a sport (pauses the rotation); the active one fills up while playing */}
          <div className="mt-4 flex items-center justify-center gap-2" role="tablist" aria-label="Choose a photo">
            {FEATURED_SPORTS.map((s, i) => {
              const active = s.value === shownValue;
              return (
                <button
                  key={s.value}
                  role="tab"
                  aria-selected={active}
                  aria-label={s.label}
                  onClick={() => pick(s.value)}
                  className={`relative h-2 overflow-hidden rounded-full transition-all duration-300 ${active ? 'w-10 bg-brand-200' : 'w-2 bg-line hover:bg-sage-400'}`}
                >
                  {active && (
                    <span
                      key={playing ? autoIndex : 'still'}
                      className={`absolute inset-0 origin-left rounded-full bg-brand-500 ${playing ? 'animate-progress' : ''}`}
                      style={playing ? { animationDuration: `${AUTOPLAY_MS}ms` } : undefined}
                    />
                  )}
                  <span className="sr-only">{i + 1}</span>
                </button>
              );
            })}
            {selected && animate && (
              <button onClick={() => setSelected(null)} className="ml-2 text-xs font-semibold text-link hover:underline">
                Resume
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
