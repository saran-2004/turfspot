import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Building2, ChevronLeft, ChevronRight, MapPin, Trophy } from 'lucide-react';
import { useCities, useVenues } from '../../hooks/useVenues.js';
import { FEATURED_SPORTS, SPORTS } from '../../lib/sports.js';
import BookingSearch from '../BookingSearch.jsx';
import CrossfadeImage, { preloadImages } from '../CrossfadeImage.jsx';
import SportIcon from '../SportIcon.jsx';

// Home hero: a full-width sports photo that rotates through football, cricket,
// tennis and pickleball (crossfade, never blank), darkened on the left so the
// white headline, search card, sport chips and live numbers read on top.
// Bottom right: caption of the photo on screen + arrows and dots.
// Pointing at a sport chip previews its photo; arrows/dots pin one (Resume restarts).
// The hero fills the screen below the navbar (100svh minus the bar's height);
// the next section starts after it.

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

// Real numbers from the API (approved venues, cities), shown as small metric badges
function Stats() {
  const { data: venues } = useVenues({ page: 1, limit: 1 });
  const { data: cities } = useCities();
  const items = [
    { icon: Building2, value: venues?.pagination.total, label: 'venues' },
    { icon: MapPin, value: cities?.length, label: 'cities' },
    { icon: Trophy, value: SPORTS.length, label: 'sports' },
  ];
  return (
    <dl className="mt-6 flex flex-wrap gap-2.5">
      {items.map(({ icon: Icon, value, label }) => (
        <div key={label} className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/10 py-1.5 pl-1.5 pr-4 backdrop-blur">
          <span className="grid size-8 place-items-center rounded-full bg-emerald-500 text-white">
            <Icon className="size-4" aria-hidden="true" />
          </span>
          <dt className="sr-only">{label}</dt>
          <dd className="text-sm text-white/75">
            <span className="mr-1 font-display text-xl font-extrabold tabular-nums text-white">{value ?? '–'}</span>
            {label}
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
  // Arrows: previous / next photo (pins it, like the dots)
  const step = (dir) => {
    const i = FEATURED_SPORTS.findIndex((s) => s.value === shownValue);
    pick(FEATURED_SPORTS[(i + dir + FEATURED_SPORTS.length) % FEATURED_SPORTS.length].value);
  };

  const search = (values) => {
    const out = new URLSearchParams();
    for (const key of ['city', 'sport', 'date', 'hour', 'q']) if (values[key] !== '' && values[key] != null) out.set(key, values[key]);
    navigate(`/explore?${out}`);
  };

  return (
    <section
      className="relative isolate flex min-h-[calc(100svh-4rem)] items-center overflow-hidden bg-forest-950 lg:min-h-[calc(100svh-5rem)]"
      aria-label="Find and book a sports venue"
    >
      {/* Full-width rotating photo behind everything (crossfade, never blank) */}
      <CrossfadeImage
        src={wanted.hero}
        focus={wanted.focus}
        onShown={handleShown}
        alt={`${shown.label} at a TurfSpot venue`}
        kenBurns={animate}
        priority
        className="absolute! inset-0 -z-10"
        placeholder={<div className={`absolute inset-0 bg-gradient-to-br ${wanted.cover}`} />}
      />
      {/* Dark overlays: strong on the left (text side), plus the bottom edge */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/55 to-black/10" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-black/10 to-transparent" aria-hidden="true" />

      <div className="relative mx-auto flex w-full max-w-7xl flex-col justify-center self-stretch px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
            Live slot availability
          </p>
          <h1 className="mt-4 text-4xl font-extrabold leading-[1.05] text-white sm:text-5xl xl:text-[3.75rem]">
            Book sports venues <em className="text-emerald-400">near you</em>
          </h1>
          <p className="mt-3 max-w-xl text-base text-white/80 sm:text-lg">
            Football turfs, cricket nets, tennis and pickleball courts. See open slots, pay online and play.
          </p>

          <div
            className="mt-6"
            onFocusCapture={() => setFormActive(true)}
            onBlurCapture={(e) => !e.currentTarget.contains(e.relatedTarget) && setFormActive(false)}
          >
            <BookingSearch layout="compact" onSubmit={search} submitLabel="Search venues" />
          </div>

          {/* Popular sports: pointing at one previews its photo, clicking searches it */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm text-white/70">Popular:</span>
            {FEATURED_SPORTS.map((s) => (
              <Link
                key={s.value}
                to={`/explore?sport=${s.value.toLowerCase()}`}
                onMouseEnter={() => setHovered(s.value)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(s.value)}
                onBlur={() => setHovered(null)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium backdrop-blur transition ${
                  s.value === shownValue ? 'border-emerald-400 bg-emerald-500 text-white' : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <SportIcon sport={s.value} className="size-4" />
                {s.label}
              </Link>
            ))}
          </div>

          <Stats />
        </div>

        {/* Bottom right: what's on the photo + arrows and dots */}
        <div className="mt-8 flex flex-col items-start gap-3 lg:absolute lg:bottom-10 lg:right-8 lg:mt-0 lg:items-end">
          <div key={shown.value} className="hidden animate-fade-up rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-white shadow-lg backdrop-blur-md sm:block">
            <p className="flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide">
              <span className="grid size-7 place-items-center rounded-lg bg-emerald-500">
                <SportIcon sport={shown.value} className="size-4" />
              </span>
              {shown.label}
              <span className="font-sans text-sm font-medium normal-case tracking-normal text-white/80">· {shown.place}</span>
            </p>
            <p className="mt-1 text-xs text-white/75">{shown.session}</p>
          </div>

          {/* Arrows + dots: pick a photo (pauses the rotation); the active dot fills up while playing */}
          <div className="flex items-center gap-3">
            <ArrowButton label="Previous photo" onClick={() => step(-1)}>
              <ChevronLeft className="size-5" aria-hidden="true" />
            </ArrowButton>
            <div className="flex items-center gap-2" role="tablist" aria-label="Choose a photo">
              {FEATURED_SPORTS.map((s, i) => {
                const active = s.value === shownValue;
                return (
                  <button
                    key={s.value}
                    role="tab"
                    aria-selected={active}
                    aria-label={s.label}
                    onClick={() => pick(s.value)}
                    className={`relative h-2 overflow-hidden rounded-full transition-all duration-300 ${active ? 'w-10 bg-white/30' : 'w-2 bg-white/40 hover:bg-white/70'}`}
                  >
                    {active && (
                      <span
                        key={playing ? autoIndex : 'still'}
                        className={`absolute inset-0 origin-left rounded-full bg-emerald-400 ${playing ? 'animate-progress' : ''}`}
                        style={playing ? { animationDuration: `${AUTOPLAY_MS}ms` } : undefined}
                      />
                    )}
                    <span className="sr-only">{i + 1}</span>
                  </button>
                );
              })}
            </div>
            <ArrowButton label="Next photo" onClick={() => step(1)}>
              <ChevronRight className="size-5" aria-hidden="true" />
            </ArrowButton>
            {selected && animate && (
              <button onClick={() => setSelected(null)} className="text-xs font-semibold text-white underline-offset-2 hover:underline">
                Resume
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function ArrowButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid size-9 place-items-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/25"
    >
      {children}
    </button>
  );
}
