import { useSyncExternalStore } from 'react';

// "Save" (heart) on a venue. Kept in this browser's localStorage, so it works
// without an account. Every component using the hook updates together.
const KEY = 'turfspot-saved-venues';
const listeners = new Set();

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
}
let saved = read();

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSavedVenues() {
  const ids = useSyncExternalStore(subscribe, () => saved);
  const toggle = (id) => {
    saved = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    localStorage.setItem(KEY, JSON.stringify(saved));
    listeners.forEach((l) => l());
  };
  return { isSaved: (id) => ids.includes(id), toggle };
}
