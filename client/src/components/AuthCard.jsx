// Shared frame for the login and register pages: a white card on a soft grey page.
export default function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="bg-surface-2">
      <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
        <div className="animate-fade-up rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-fg">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <p className="mt-6 text-center text-sm text-muted">{footer}</p>}
      </div>
    </div>
  );
}
