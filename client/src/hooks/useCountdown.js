import { useEffect, useState } from 'react';

// Seconds left until `until` (a date string), updated every second. 0 when passed.
// Used for the 10-minute slot hold while the player pays.
export function useCountdown(until) {
  const target = until ? new Date(until).getTime() : null;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!target) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [target]);

  if (!target) return null;
  return Math.max(0, Math.ceil((target - now) / 1000));
}

// 125 -> "2:05"
export const formatCountdown = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
