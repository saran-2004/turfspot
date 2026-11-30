import SectionHeading from './SectionHeading.jsx';

const STEPS = [
  {
    title: 'Search',
    text: 'Choose your city, sport, date and time. Only venues with a free court show up.',
    icon: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  },
  {
    title: 'Pick a slot',
    text: 'See every open hour with its price. Your slot is held for 10 minutes while you pay.',
    icon: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM9 14l2 2 4-4',
  },
  {
    title: 'Pay and play',
    text: 'Pay online and get instant confirmation. Cancel 6+ hours before for a full refund.',
    icon: 'M3 7h18v10H3zM3 11h18M7 15h3',
  },
];

// Three simple steps, each with an icon.
export default function HowItWorks() {
  return (
    <section className="py-12 sm:py-16" aria-labelledby="how-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading id="how-heading" title="How it works" intro="Book a court in under a minute." />
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="rounded-2xl border border-line bg-surface p-6">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={step.icon} />
                </svg>
              </span>
              <h3 className="mt-4 text-lg font-bold text-fg">
                <span className="text-subtle">{i + 1}. </span>
                {step.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
