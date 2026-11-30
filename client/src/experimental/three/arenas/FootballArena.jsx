import { useRef } from 'react';
import Athlete from '../athlete/Athlete.jsx';
import { keeperReady, kick, ready, run, span, trap } from '../athlete/poses.js';
import { Ball, FloodlightTower, Line, Outline, Stands, Turf } from './shared.jsx';
import { KITS, arc, facingTo, loop, useDriven } from './timeline.js';

// Mini football turf: two players pass the ball back and forth, a teammate
// makes a curved run, a defender tracks, goalkeepers set in both goals.

const W = 26; // length (x)
const D = 16; // width (z)
const PERIOD = 3.4; // one full pass and return, seconds

const A = { x: -4.5, z: -1.2 };
const B = { x: 4.2, z: 2.6 };
const footOf = (p, toward) => {
  const dx = toward.x - p.x;
  const dz = toward.z - p.z;
  const len = Math.hypot(dx, dz);
  return [p.x + (dx / len) * 0.38, 0.11, p.z + (dz / len) * 0.38];
};
const footA = footOf(A, B);
const footB = footOf(B, A);

// Timeline (p = 0..1 over PERIOD):
//   A kicks (contact p=0.125) -> ball travels -> B traps (0.38-0.5)
//   B kicks (contact p=0.625) -> ball travels -> A traps (0.88-1.0)
function passer(self, other, kickStart, trapStart) {
  const facing = facingTo(other.x - self.x, other.z - self.z);
  return (t) => {
    const p = loop(t, PERIOD);
    const k = span(p, kickStart, kickStart + 0.25);
    const r = span(p, trapStart, trapStart + 0.12);
    let pose = ready(t);
    let clip = 'ready';
    let u = (t * 0.5) % 1;
    if (k > 0 && k < 1) [pose, clip, u] = [kick(k), 'kick', k];
    else if (r > 0 && r < 1) [pose, clip, u] = [trap(r), 'trap', r];
    return { x: self.x, z: self.z, facing, pose, clip, u };
  };
}

const driveA = passer(A, B, 0.0, 0.88);
const driveB = passer(B, A, 0.5, 0.38);

// Teammate making a looping run (ellipse), facing the way they move
function runner(cx, cz, rx, rz, speed, offset, intensity) {
  return (t) => {
    const a = t * speed + offset;
    const x = cx + Math.cos(a) * rx;
    const z = cz + Math.sin(a) * rz;
    const facing = facingTo(-Math.sin(a) * rx, Math.cos(a) * rz);
    const phase = t * 8.5 * intensity + offset;
    return { x, z, facing, pose: run(phase, intensity), clip: 'run', u: (phase / (2 * Math.PI)) % 1 };
  };
}

const driveRunner = runner(1, -4.6, 6.5, 2.2, 0.32, 0, 0.8);
const driveDefender = runner(-1.5, 4.8, 3.2, 1.4, -0.42, 2, 0.55);

// Goalkeeper shuffles across the goal mouth, following the ball's side
function keeper(side) {
  return (t) => ({
    x: side * (W / 2 - 0.9),
    z: Math.sin(t * 0.9) * 0.9,
    facing: side > 0 ? -Math.PI / 2 : Math.PI / 2,
    pose: keeperReady(t),
    clip: 'keeper',
    u: (t * 0.4) % 1,
  });
}

function Goal({ side }) {
  const x = side * (W / 2);
  const h = 2.1;
  const w = 3.6;
  const white = <meshStandardMaterial color="#f5f6f2" metalness={0.3} roughness={0.35} />;
  return (
    <group>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[x, h / 2, (s * w) / 2]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, h, 12]} />
          {white}
        </mesh>
      ))}
      <mesh position={[x, h, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, w + 0.12, 12]} />
        {white}
      </mesh>
      <mesh position={[x + side * 0.7, h / 2, 0]}>
        <boxGeometry args={[1.4, h, w]} />
        <meshStandardMaterial color="#ffffff" wireframe transparent opacity={0.28} />
      </mesh>
    </group>
  );
}

function Markings() {
  return (
    <group>
      <Outline width={W - 1} depth={D - 1} lineWidth={0.1} />
      <Line length={D - 1} along="z" width={0.1} />
      <mesh position={[0, 0.026, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.3, 2.42, 64]} />
        <meshStandardMaterial color="#f3f7ee" />
      </mesh>
      {[-1, 1].map((s) => (
        <Outline key={s} x={s * (W / 2 - 0.5 - 1.8)} width={3.6} depth={7} lineWidth={0.1} />
      ))}
    </group>
  );
}

function FootballBall({ shadows }) {
  const ref = useRef();
  useDriven(ref, (t, mesh) => {
    const p = loop(t, PERIOD);
    let pos;
    if (p < 0.125) pos = footA; // at A's feet, waiting to be kicked
    else if (p < 0.44) pos = arc(footA, footB, span(p, 0.125, 0.44), 0.55);
    else if (p < 0.625) pos = footB;
    else if (p < 0.94) pos = arc(footB, footA, span(p, 0.625, 0.94), 0.55);
    else pos = footA;
    mesh.position.set(...pos);
    mesh.rotation.x += 0.12;
    mesh.rotation.z += 0.05;
  });
  return <Ball ref={ref} radius={0.13} color="#ffffff" glow="#eaffb0" glowIntensity={0.25} shadows={shadows} />;
}

export const footballCamera = { position: [2, 9.5, 19], target: [0, 0.8, 0] };

export default function FootballArena({ lite, shadows }) {
  return (
    <group>
      <Turf width={W} depth={D} colors={['#1f6a2d', '#247634']} stripes={13} />
      <Markings />
      <Goal side={-1} />
      <Goal side={1} />

      <Athlete drive={driveA} kit={KITS.lime(0)} shadows={shadows} />
      <Athlete drive={driveB} kit={KITS.lime(2)} headgear="band" shadows={shadows} />
      <Athlete drive={keeper(-1)} kit={KITS.keeper(3)} headgear="cap" shadows={shadows} />
      {!lite && (
        <>
          <Athlete drive={driveRunner} kit={KITS.lime(4)} shadows={shadows} />
          <Athlete drive={driveDefender} kit={KITS.white(1)} shadows={shadows} />
          <Athlete drive={keeper(1)} kit={KITS.keeper(1)} shadows={shadows} />
        </>
      )}
      <FootballBall shadows={shadows} />

      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <FloodlightTower
            key={`${sx}${sz}`}
            position={[sx * (W / 2 + 3), 0, sz * (D / 2 + 3)]}
            castShadow={shadows && sx === -1 && sz === -1}
            beam={!lite}
          />
        ))
      )}
      <Stands width={W} depth={D} gap={4.5} crowd={lite ? 0 : 320} seed={7} />
    </group>
  );
}
