import { useEffect, useRef, useState } from 'react';

// Animates a number from its previous value to `target`, like a scoreboard.
// Uses requestAnimationFrame (synced to the screen's refresh) with an ease-out curve.
// With "reduce motion" on, it jumps straight to the new value.
export function useCountUp(target, duration = 700) {
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);

  useEffect(() => {
    const from = fromRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (from === target || reduced) {
      fromRef.current = target;
      setValue(target);
      return;
    }

    let frame;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - (1 - t) ** 3; // ease-out cubic: fast start, gentle stop
      const current = Math.round(from + (target - from) * eased);
      setValue(current);
      fromRef.current = current;
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}
