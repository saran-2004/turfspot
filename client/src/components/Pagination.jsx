// Previous / 1 2 3 / Next. Hidden when there is only one page.
export default function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const base =
    'min-w-10 rounded-lg px-3 py-2 text-sm font-semibold transition disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-brand-500';
  const idle = 'text-muted hover:bg-surface-2 hover:text-fg';

  return (
    <nav className="mt-12 flex flex-wrap items-center justify-center gap-1.5" aria-label="Pagination">
      <button className={`${base} ${idle}`} onClick={() => onPageChange(page - 1)} disabled={page === 1}>
        ← Previous
      </button>
      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          aria-current={p === page ? 'page' : undefined}
          className={`${base} ${p === page ? 'bg-brand-500 text-white' : idle}`}
        >
          {p}
        </button>
      ))}
      <button className={`${base} ${idle}`} onClick={() => onPageChange(page + 1)} disabled={page === totalPages}>
        Next →
      </button>
    </nav>
  );
}
