import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { useCurrentUser, useLogout } from '../hooks/useAuth.js';
import { Logo } from './ui.jsx';

// Sticky white bar with a hairline border; gains a soft shadow once you scroll.

// Links depend on who is logged in (guests see the player links)
const COMMON = [
  { to: '/', label: 'Home', end: true },
  { to: '/explore', label: 'Explore venues' },
];
const LINKS_BY_ROLE = {
  PLAYER: [...COMMON, { to: '/#sports', label: 'Sports' }, { to: '/bookings', label: 'My bookings' }],
  OWNER: [...COMMON, { to: '/owner', label: 'Dashboard', end: true }, { to: '/owner/bookings', label: 'Bookings' }],
  ADMIN: [...COMMON, { to: '/admin', label: 'Admin' }],
};

const ROLE_LABEL = { PLAYER: 'Player', OWNER: 'Venue owner', ADMIN: 'Admin' };

function useScrolled(threshold = 8) {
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

  // Close the mobile menu when the page changes
  useEffect(() => setMenuOpen(false), [location.pathname, location.hash]);

  const handleLogout = () => logout.mutate(undefined, { onSuccess: () => navigate('/') });

  const linkClass = ({ isActive }, to) => {
    // "/#sports" shouldn't look active just because we're on "/"
    const active = to.includes('#') ? location.hash === to.slice(1) : isActive && !(to === '/' && location.hash);
    return `relative px-1 py-2 text-sm font-medium transition ${
      active
        ? 'text-fg after:absolute after:inset-x-1 after:-bottom-0.5 after:h-[2px] after:rounded-full after:bg-brand-500 font-semibold'
        : 'text-muted hover:text-fg'
    }`;
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur transition-shadow duration-300 ${
        scrolled ? 'shadow-[0_6px_20px_-14px_rgb(16_24_20/0.35)]' : ''
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6" aria-label="Main">
        <Link to="/" aria-label="TurfSpot home" className="shrink-0">
          <Logo />
        </Link>

        <div className="hidden items-center gap-7 lg:flex">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={(s) => linkClass(s, l.to)}>
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {isLoading ? null : user ? (
            <div className="hidden items-center gap-3 sm:flex">
              <div className="hidden text-right leading-tight md:block">
                <p className="text-sm font-semibold text-fg">{user.name}</p>
                <p className="text-xs text-subtle">{ROLE_LABEL[user.role]}</p>
              </div>
              <button
                onClick={handleLogout}
                disabled={logout.isPending}
                className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-fg transition hover:bg-surface-2 disabled:opacity-60"
              >
                Log out
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-fg transition hover:bg-surface-2">
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-on-brand transition hover:bg-brand-600"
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
              <NavLink key={l.to} to={l.to} end={l.end} className="border-b border-line/60 px-1 py-3.5 text-base font-semibold text-fg">
                {l.label}
              </NavLink>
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
