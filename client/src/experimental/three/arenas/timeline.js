import { useFrame } from '@react-three/fiber';
import { lerp } from '../athlete/poses.js';

// Small helpers for choreographing a scene from one clock.

// Progress through a looping period: 0..1
export const loop = (t, period, offset = 0) => (((t + offset) % period) + period) % period / period;

// Direction (dx, dz) -> rotation.y, for an athlete facing +Z
export const facingTo = (dx, dz) => Math.atan2(dx, dz);

// Point on a parabola from a to b ([x, y, z]) peaking `height` above the straight line
export function arc(a, b, u, height) {
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 4 * height * u * (1 - u), lerp(a[2], b[2], u)];
}

// Move a mesh every frame: fn(t, mesh) sets its position/visibility
export function useDriven(ref, fn) {
  useFrame(({ clock }) => {
    if (ref.current) fn(clock.elapsedTime, ref.current);
  });
}

// Kits (team colours) shared by the arenas
const SKINS = ['#8a5636', '#c48a5c', '#5c3a24', '#a86b45', '#e2b088'];
export const skin = (i) => SKINS[i % SKINS.length];

export const KITS = {
  lime: (i = 0) => ({ jersey: '#c6ff2e', shorts: '#101310', socks: '#c6ff2e', shoes: '#0c0c0c', skin: skin(i), gear: '#101310', number: true }),
  white: (i = 1) => ({ jersey: '#eef0ea', shorts: '#1c2b55', socks: '#eef0ea', shoes: '#1c1c1c', skin: skin(i), gear: '#1c2b55', number: true }),
  blue: (i = 2) => ({ jersey: '#2b5bd7', shorts: '#2b5bd7', socks: '#0f1f4d', shoes: '#f2f2f2', skin: skin(i), gear: '#0f1f4d', number: true }),
  keeper: (i = 3) => ({ jersey: '#ff7a1a', shorts: '#151515', socks: '#ff7a1a', shoes: '#111', skin: skin(i), gear: '#151515' }),
  coral: (i = 4) => ({ jersey: '#ff6b4a', shorts: '#f4f4f0', socks: '#f4f4f0', shoes: '#f4f4f0', skin: skin(i), gear: '#ff6b4a' }),
};
