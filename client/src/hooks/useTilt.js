import { useRef } from 'react';

// 3D tilt on hover: the element leans towards the mouse, with a light sheen
// that follows the cursor. Pure CSS transforms (no 3D library), so it's cheap.
//
// Usage: const tilt = useTilt();  <div ref={tilt.ref} {...tilt.handlers}>
// The element should contain a child with class "tilt-sheen" for the shine.
//
// Skipped on touch screens (no hover) and when the user prefers reduced motion.
const canTilt = () =>
  window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useTilt({ max = 8 } = {}) {
  const ref = useRef(null);

  const onMouseMove = (e) => {
    const el = ref.current;
    if (!el || !canTilt()) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width; // 0 (left) .. 1 (right)
    const py = (e.clientY - rect.top) / rect.height; // 0 (top) .. 1 (bottom)
    const rotateY = (px - 0.5) * 2 * max;
    const rotateX = (0.5 - py) * 2 * max;
    el.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
    el.style.setProperty('--sheen-x', `${px * 100}%`);
    el.style.setProperty('--sheen-y', `${py * 100}%`);
    el.style.setProperty('--sheen-opacity', '1');
  };

  const onMouseLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = '';
    el.style.setProperty('--sheen-opacity', '0');
  };

  return { ref, handlers: { onMouseMove, onMouseLeave } };
}
