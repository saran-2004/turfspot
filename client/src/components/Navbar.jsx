import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useCurrentUser, useLogout } from '../hooks/useAuth.js';
import { Logo } from './ui.jsx';

// Sticky glass bar (white 85% + blur); gains a soft shadow once you scroll.

// Links depend on who is logged in (guests see the player links).
// "/#..." links are home page sections; `also` = other pages where the link counts as active.
const COMMON = [
  { to: '/', label: 'Home', end: true },
  { to: '/#venues', label: 'Explore venues', also: '/explore' },
];
const LINKS_BY_ROLE = {
  PLAYER: [...COMMON, { to: '/#sports', label: 'Sports' }, { to: '/bookings', label: 'My bookings' }],
  OWNER: [...COMMON, { to: '/owner', label: 'Dashboard', end: true }, { to: '/owner/bookings', label: 'Bookings' }],
  ADMIN: [...COMMON, { to: '/admin', label: 'Admin' }],
};

// Home page sections with a nav link, in page order. Above the first one = Home.
const SPY_SECTIONS = ['sports', 'venues'];

// Scroll-spy: ONE threshold line, 60px below the sticky navbar (~140px from the
// top of the screen on laptops; the bar's real height is measured, so it works on
// every screen size). The active section is the LAST one whose top has crossed
// that line, so exactly one of Home / Sports / Explore venues is active at a time,
// and it stays active until the next section's top crosses the line.
// Sections use scroll-margin (scroll-mt-24 = 6rem), so after a click the section's
// top lands above the line and counts as reached.
const THRESHOLD_BELOW_BAR = 60;

function useHomeSection(enabled, headerRef) {
  const [section, setSection] = useState('home');
  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = (headerRef.current?.offsetHeight ?? 0) + THRESHOLD_BELOW_BAR;
      let current = 'home';
      for (const id of SPY_SECTIONS) {
        const box = document.getElementById(id)?.getBoundingClientRect();
        if (box && box.top <= line) current = id;
      }
      setSection(current);
    };
    // At most one measurement per frame while scrolling
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const resize = new ResizeObserver(schedule); // sections grow when their data loads
    resize.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      resize.disconnect();
    };
  }, [enabled, headerRef]);
  return enabled ? section : null;
}

// Click lock: clicking Sports / Explore venues / Home makes that link the active
// one straight away and keeps it while the page smooth-scrolls there (otherwise
// the scroll-spy would light up the sections in between, e.g. Sports on the way
// to Explore venues). The lock ends when scrolling stops (200ms without a scroll
// event), after 700ms if nothing scrolls, or as soon as the user scrolls by
// themselves (wheel, touch, keys); then the scroll-spy takes over again.
function useClickLock() {
  const [pinned, setPinned] = useState(null);
  useEffect(() => {
    if (!pinned) return;
    const release = () => setPinned(null);
    let timer = setTimeout(release, 700);
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(release, 200);
    };
    const userEvents = ['wheel', 'touchstart', 'keydown'];
    window.addEventListener('scroll', onScroll, { passive: true });
    userEvents.forEach((ev) => window.addEventListener(ev, release, { passive: true }));
    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      userEvents.forEach((ev) => window.removeEventListener(ev, release));
    };
  }, [pinned]);
  return [pinned, setPinned];
}

const ROLE_LABEL = { PLAYER: 'Player', OWNER: 'Venue owner', ADMIN: 'Admin' };

// "Test Player" -> "TP"
const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';

function useScrolled(threshold = 20) {
  const [scrolled, setScrolled] = useState(() => window.scrollY > threshold);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);
  return scrolled;
}

export default function Navbar() {
  const { user, isLoading } = useCurrentUser();
  const logout = useLogout();
  const navigate = useNavigate();
  const location = useLocation();
  const scrolled = useScrolled();
  const [menuOpen, setMenuOpen] = useState(false);
  const LINKS = LINKS_BY_ROLE[user?.role] ?? LINKS_BY_ROLE.PLAYER;
  const headerRef = useRef(null);
  const onHome = location.pathname === '/';
  const spySection = useHomeSection(onHome, headerRef);
  const [pinned, setPinned] = useClickLock();
  // The single active home section: a just-clicked link wins, otherwise the scroll-spy.
  // 'home' | 'sports' | 'venues' | null (other pages)
  const section = onHome ? (pinned ?? spySection) : null;

  // Keep the URL in step with the section you scrolled to (/#sports or /), so a
  // refresh or a shared link lands in the same place. Only when the section
  // changes, and marked { spy: true } so Layout doesn't scroll again.
  // `wanted` = the hash the spy is aiming for. A fast scroll can pass a section
  // while the previous URL update is still landing, so we re-check after each
  // spy update. A real click (not { spy }) wins: we stop correcting the URL.
  // Only the scroll-spy writes the URL, and not while a click lock is on: a click
  // is a real navigation of its own, and a { spy } update racing it would stop
  // Layout from scrolling to the section.
  const urlSection = onHome && !pinned ? spySection : null;
  const lastSection = useRef(urlSection);
  const wanted = useRef(null);
  useEffect(() => {
    if (!urlSection) return;
    if (urlSection !== lastSection.current) {
      lastSection.current = urlSection;
      wanted.current = urlSection === 'home' ? '' : `#${urlSection}`;
    } else if (!location.state?.spy) {
      wanted.current = null;
    }
    if (wanted.current !== null && location.hash !== wanted.current) {
      navigate({ pathname: '/', search: location.search, hash: wanted.current }, { replace: true, preventScrollReset: true, state: { spy: true } });
    }
  }, [urlSection, location.hash, location.search, location.state, navigate]);

  // Close the mobile menu when the page changes
  useEffect(() => setMenuOpen(false), [location.pathname, location.hash]);

  const handleLogout = () => logout.mutate(undefined, { onSuccess: () => navigate('/') });

  // On the home page, Home and the section links follow the scroll-spy.
  // Elsewhere a link is active on its own page (and its sub-pages unless `end`).
  const isLinkActive = ({ to, end, also }) => {
    const { pathname } = location;
    if (onHome) return to === '/' ? section === 'home' : to.startsWith('/#') && section === to.slice(2);
    const onPage = (path) => pathname === path || (!end && pathname.startsWith(`${path}/`));
    if (also && onPage(also)) return true;
    return !to.startsWith('/#') && to !== '/' && onPage(to);
  };

  // From another page, "/#sports" navigates home and Layout scrolls to the section.
  // Clicking a link to where the URL already is (e.g. Home while on "/") is not a
  // navigation, so nothing would scroll. Scroll by hand in that case.
  const handleLinkClick = (e, to) => {
    setMenuOpen(false);
    if (!(to === '/' || to.startsWith('/#'))) return;
    setPinned(to === '/' ? 'home' : to.slice(2)); // this link is THE active one now
    if (!onHome) return; // navigates home; Layout scrolls to the section
    const hash = to === '/' ? '' : to.slice(1);
    if (hash !== location.hash) return; // a real navigation: Layout scrolls
    e.preventDefault();
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Green text + an underline that grows from the centre (scale-x animation)
  const linkClass = (active) =>
    `relative px-1 py-2 font-display text-[1.1rem] font-bold uppercase tracking-wide transition-colors duration-200
     after:absolute after:inset-x-1 after:-bottom-1 after:h-[3px] after:origin-center after:rounded-full after:bg-brand-500 after:transition-transform after:duration-300 after:ease-out ${
      active ? 'text-brand-600 after:scale-x-100' : 'text-muted after:scale-x-0 hover:text-fg hover:after:scale-x-50'
    }`;

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 border-b bg-white/85 backdrop-blur-md transition-[box-shadow,border-color] duration-300 ${
        scrolled ? 'border-line/70 shadow-[0_8px_24px_-12px_rgb(15_23_42/0.18)]' : 'border-line'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:h-20 lg:px-8" aria-label="Main">
        <Link to="/" aria-label="TurfSpot home" className="shrink-0">
          <Logo />
        </Link>

        <div className="hidden items-center gap-8 xl:gap-10 lg:flex">
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} onClick={(e) => handleLinkClick(e, l.to)} aria-current={isLinkActive(l) ? 'page' : undefined} className={linkClass(isLinkActive(l))}>
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {isLoading ? null : user ? (
            <div className="hidden items-center gap-3 sm:flex">
              <div className="flex items-center gap-2.5 rounded-full border border-line bg-white/70 py-1 pl-1 pr-1 md:pr-4">
                <span
                  className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-green-600 text-sm font-bold text-white shadow-sm ring-2 ring-white"
                  aria-hidden="true"
                >
                  {initials(user.name)}
                </span>
                <span className="hidden leading-tight md:block">
                  <span className="block text-sm font-semibold text-fg">{user.name}</span>
                  <span className="block text-xs text-subtle">{ROLE_LABEL[user.role]}</span>
                </span>
              </div>
              <button
                onClick={handleLogout}
                disabled={logout.isPending}
                className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-fg transition hover:bg-surface-2 disabled:opacity-60 lg:px-5 lg:py-2.5 lg:text-base"
              >
                Log out
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-fg transition hover:bg-surface-2 lg:px-4 lg:py-2.5 lg:text-base">
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-on-brand transition hover:bg-brand-600 lg:px-5 lg:py-2.5 lg:text-base"
              >
                Sign up
              </Link>
            </div>
          )}

          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="grid size-10 place-items-center rounded-lg text-fg transition hover:bg-surface-2 lg:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div id="mobile-menu" className="border-t border-line bg-bg px-4 pb-5 pt-2 lg:hidden">
          <div className="flex flex-col">
            {LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={(e) => handleLinkClick(e, l.to)}
                aria-current={isLinkActive(l) ? 'page' : undefined}
                className={`border-b border-line/60 px-1 py-3.5 font-display text-xl font-bold uppercase tracking-wide ${isLinkActive(l) ? 'text-brand-600' : 'text-fg'}`}
              >
                {l.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            {user ? (
              <button onClick={handleLogout} className="flex-1 rounded-lg border border-line py-3 text-sm font-semibold text-fg">
                Log out ({user.name.split(' ')[0]})
              </button>
            ) : (
              <>
                <Link to="/login" className="flex-1 rounded-lg border border-line py-3 text-center text-sm font-semibold text-fg">
                  Log in
                </Link>
                <Link to="/register" className="flex-1 rounded-lg bg-brand-500 py-3 text-center text-sm font-semibold text-on-brand">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
