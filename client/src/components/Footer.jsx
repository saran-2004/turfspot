import { Link } from 'react-router';
import { FEATURED_SPORTS } from '../lib/sports.js';
import { Logo } from './ui.jsx';

const COLUMNS = [
  {
    title: 'Play',
    links: [
      { to: '/explore', label: 'Explore venues' },
      { to: '/#availability', label: 'Open slots today' },
      { to: '/bookings', label: 'My bookings' },
    ],
  },
  {
    title: 'Sports',
    links: FEATURED_SPORTS.map((s) => ({ to: `/explore?sport=${s.value.toLowerCase()}`, label: s.label })),
  },
  {
    title: 'Company',
    links: [
      { to: '/register', label: 'List your venue', state: { role: 'OWNER' } },
      { to: '/login', label: 'Log in' },
      { to: '/credits', label: 'Photo credits' },
    ],
  },
];

// Light footer. Phones: logo full width, link columns 2 per row; laptops: 4 columns.
export default function Footer() {
  return (
    <footer className="border-t border-line bg-surface-2">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 pb-10 pt-12 sm:px-6 lg:px-8 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div className="col-span-2 md:col-span-1">
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">Book sports turfs and courts near you. Live slots, online payment, instant confirmation.</p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h3 className="text-sm font-semibold text-fg">{col.title}</h3>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} state={l.state} className="text-sm text-muted transition hover:text-link">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-subtle sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} TurfSpot · A portfolio project</p>
          <p>Prices in INR · Times in IST</p>
        </div>
      </div>
    </footer>
  );
}
