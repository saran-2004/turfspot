import { Link } from 'react-router';

// Section header: title + optional one-line intro on the left; on the right an
// optional "See all" link, or any `action` (e.g. a today/tomorrow toggle).
// compact: smaller gap below (inside cards)
export default function SectionHeading({ id, title, intro, linkTo, linkLabel = 'See all', action, tone = 'dark', compact = false }) {
  const light = tone === 'light';
  return (
    <div className={`flex items-end justify-between gap-4 ${compact ? 'mb-4' : 'mb-5 sm:mb-6'}`}>
      <div className="min-w-0">
        <h2 id={id} className={`text-2xl font-bold sm:text-3xl ${light ? 'text-white' : 'text-fg'}`}>
          {title}
        </h2>
        {intro && <p className={`mt-1.5 text-sm sm:text-base ${light ? 'text-sage-300' : 'text-muted'}`}>{intro}</p>}
      </div>
      {action}
      {linkTo && (
        <Link to={linkTo} className="shrink-0 text-sm font-semibold text-link hover:underline">
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}
