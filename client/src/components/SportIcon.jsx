// Simple line icons for each sport (inherit colour via currentColor).
// Replaces emoji, which look different on every device.
const PATHS = {
  FOOTBALL: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m12 7.5 3.3 2.4-1.3 3.9h-4l-1.3-3.9z" />
      <path d="M12 3v4.5M15.3 9.9l4.3-1.4M14 13.8l2.6 3.7M10 13.8l-2.6 3.7M8.7 9.9 4.4 8.5" />
    </>
  ),
  CRICKET: (
    <>
      <path d="m4 20 3-3M6 15l9-9 3 3-9 9z" />
      <circle cx="18" cy="18" r="2.5" />
    </>
  ),
  TENNIS: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M5.6 5.6a9 9 0 0 1 0 12.8M18.4 5.6a9 9 0 0 0 0 12.8" />
    </>
  ),
  PICKLEBALL: (
    <>
      <rect x="5" y="3" width="10" height="12" rx="5" />
      <path d="M10 15v6" />
      <circle cx="18.5" cy="18" r="2.5" />
    </>
  ),
  BADMINTON: (
    <>
      <path d="M12 21a3 3 0 0 0 3-3H9a3 3 0 0 0 3 3z" />
      <path d="M9 18 6 4M15 18l3-14M12 18V4M7.5 11h9" />
    </>
  ),
  BASKETBALL: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3v18M5.6 5.6c3.5 3.5 3.5 9.3 0 12.8M18.4 5.6c-3.5 3.5-3.5 9.3 0 12.8" />
    </>
  ),
  VOLLEYBALL: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 12V3M12 12l7.8 4.5M12 12l-7.8 4.5M12 3c4 2.5 6 6 6 10M4.2 16.5c3.7.5 7.7-.8 10.8-4.5M19.8 16.5c-1.6 3.3-5 5.2-9.3 4" />
    </>
  ),
};

export default function SportIcon({ sport, className = 'size-5' }) {
  const path = PATHS[sport?.toUpperCase()] ?? <circle cx="12" cy="12" r="9" />;
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {path}
    </svg>
  );
}
