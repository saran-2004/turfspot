import { useState } from 'react';
import { dateParts, formatDateLabel } from '../../lib/dates.js';
import { formatRupees } from '../../lib/format.js';

// Daily earnings bar chart (one series, so no legend: the title names it).
// data: [{ date: '2026-11-17', amount: 160000 (paise), bookings: 2 }, ...] oldest first.
//
// Built from plain divs: bar height = amount / top of the scale.
// Hover or keyboard focus on a day shows a tooltip; only the best day gets a
// direct label (not every bar); a hidden table gives screen readers the numbers.

// Round up to 1, 2 or 5 x 10^n so the gridlines land on readable values
function niceMax(value) {
  if (value <= 0) return 100000; // empty chart: scale up to ₹1,000
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 5, 10].find((s) => s * power >= value);
  return step * power;
}

export default function EarningsChart({ data, title = 'Earnings', subtitle }) {
  const [active, setActive] = useState(null);
  const max = niceMax(Math.max(...data.map((d) => d.amount)));
  const best = data.reduce((b, d, i) => (d.amount > (data[b]?.amount ?? 0) ? i : b), -1);
  const total = data.reduce((sum, d) => sum + d.amount, 0);
  const grid = [max, max / 2, 0];

  return (
    <figure className="rounded-2xl border border-line bg-surface p-5">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-semibold text-fg">{title}</h2>
          {subtitle && <p className="text-sm text-subtle">{subtitle}</p>}
        </div>
        <p className="text-sm text-muted">
          Total <span className="font-bold text-fg">{formatRupees(total)}</span>
        </p>
      </figcaption>

      <div className="mt-5 flex gap-3" aria-hidden="true">
        {/* y axis labels */}
        <div className="flex h-44 flex-col justify-between text-right text-[11px] tabular-nums text-subtle">
          {grid.map((g) => (
            <span key={g} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">{formatRupees(g)}</span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-44" onMouseLeave={() => setActive(null)}>
            {/* recessive gridlines */}
            {grid.map((g, i) => (
              <div key={g} className={`absolute inset-x-0 border-t ${i === 2 ? 'border-line' : 'border-dashed border-line/70'}`} style={{ top: `${(i / 2) * 100}%` }} />
            ))}

            <div className="absolute inset-0 flex items-end gap-[2px]">
              {data.map((d, i) => {
                const height = (d.amount / max) * 100;
                return (
                  <div
                    key={d.date}
                    className="group relative flex h-full flex-1 cursor-default items-end justify-center outline-none"
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    tabIndex={0}
                  >
                    <div
                      className={`w-full max-w-7 rounded-t-[4px] transition-colors ${
                        active === i ? 'bg-brand-600' : 'bg-brand-500'
                      } ${active !== null && active !== i ? 'opacity-60' : ''}`}
                      style={{ height: `${height}%`, minHeight: d.amount > 0 ? 3 : 0 }}
                    />
                    {/* direct label on the best day only */}
                    {i === best && active === null && d.amount > 0 && (
                      <span className="absolute -translate-y-1 text-[11px] font-semibold text-fg" style={{ bottom: `${height}%` }}>
                        {formatRupees(d.amount)}
                      </span>
                    )}
                    {active === i && (
                      <div
                        className={`pointer-events-none absolute z-10 w-max rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lift ${
                          i > data.length / 2 ? 'right-0' : 'left-0'
                        }`}
                        style={{ bottom: `calc(${Math.min(height, 70)}% + 10px)` }}
                      >
                        <p className="font-semibold text-fg">{formatDateLabel(d.date)}</p>
                        <p className="text-muted">
                          {formatRupees(d.amount)} · {d.bookings} {d.bookings === 1 ? 'booking' : 'bookings'}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* x axis: today + every 3rd day before it (fits on phones too) */}
          <div className="mt-2 flex gap-[2px] text-[11px] text-subtle">
            {data.map((d, i) => {
              const back = data.length - 1 - i; // days before today
              return (
                <span key={d.date} className="flex flex-1 justify-center whitespace-nowrap">
                  {back === 0 ? 'Today' : back % 3 === 0 ? dateParts(d.date).day : ''}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* The same numbers for screen readers */}
      <table className="sr-only">
        <caption>{title} per day</caption>
        <thead>
          <tr><th>Date</th><th>Earnings</th><th>Paid bookings</th></tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}><td>{formatDateLabel(d.date)}</td><td>{formatRupees(d.amount)}</td><td>{d.bookings}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
