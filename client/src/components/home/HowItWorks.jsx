import { CalendarCheck, CreditCard, Search } from 'lucide-react';

const STEPS = [
  { icon: Search, title: 'Search', text: 'City, sport, date and time. Only venues with a free court show up.' },
  { icon: CalendarCheck, title: 'Pick a slot', text: 'Every open hour with its price. Held for 10 minutes while you pay.' },
  { icon: CreditCard, title: 'Pay and play', text: 'Instant confirmation. Cancel 6+ hours before for a full refund.' },
];

// Compact green card with 3 numbered steps (right column of the home page's last section)
export default function HowItWorks() {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 to-green-700 p-6 text-white shadow-lg shadow-emerald-900/15" aria-labelledby="how-heading">
      <span className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-white/10" aria-hidden="true" />
      <h2 id="how-heading" className="relative text-2xl font-bold">How it works</h2>
      <p className="relative mt-1 text-sm text-emerald-50/90">Book a court in under a minute.</p>
      <ol className="relative mt-5 space-y-4">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="flex gap-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-semibold">
                <span className="text-emerald-200">{i + 1}.</span> {title}
              </span>
              <span className="mt-0.5 block text-sm leading-snug text-emerald-50/85">{text}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
