import { useRef } from 'react';
import Athlete from '../athlete/Athlete.jsx';
import { dink, paddleReady } from '../athlete/poses.js';
import { PickleballPaddle } from '../athlete/props.jsx';
import { Ball, FloodlightTower, Line, Net, Stands } from './shared.jsx';
import { KITS, arc, loop, useDriven } from './timeline.js';

// Pickleball doubles: four players at the kitchen line trading soft dinks.
// Court runs along Z: 13.41 m long, 6.1 m wide; kitchen (non-volley zone) 2.13 m each side.

const HALF_L = 13.41 / 2;
const HALF_W = 6.1 / 2;
const KITCHEN = 2.13;
const PERIOD = 3.2; // four shots per loop
const SHOT = 1 / 4;

// Players (facing the net). A-side faces -Z (right = +X); B-side faces +Z (right = -X).
const PLAYERS = [
  { id: 'A1', x: -1.4, z: 2.7, facing: Math.PI, right: 1 },
  { id: 'B2', x: 1.4, z: -2.7, facing: 0, right: -1 },
  { id: 'A2', x: 1.4, z: 2.7, facing: Math.PI, right: 1 },
  { id: 'B1', x: -1.4, z: -2.7, facing: 0, right: -1 },
];
// Shot order: A1 -> B2 -> A2 -> B1 -> A1 ... (player i hits at p = i * SHOT)

// The paddle meets the ball low, in front and to the right
const contactOf = (pl) => [pl.x + pl.right * 0.45, 0.45, pl.z - Math.sign(pl.z) * 0.55];

function drivePlayer(i) {
  const pl = PLAYERS[i];
  return (t) => {
    const p = loop(t, PERIOD);
    let d = p - i * SHOT;
    d = d - Math.round(d); // -0.5..0.5 around this player's contact
    const hitWindow = SHOT * 0.9;
    const hitting = Math.abs(d) < hitWindow / 2;
    const u = 0.5 + d / hitWindow;
    return {
      x: pl.x,
      z: pl.z,
      facing: pl.facing,
      pose: hitting ? dink(u) : paddleReady(t + i),
      clip: hitting ? 'dink' : 'ready',
      u: hitting ? u : 0,
    };
  };
}

function PickleBall({ shadows }) {
  const ref = useRef();
  useDriven(ref, (t, mesh) => {
    const p = loop(t, PERIOD);
    const i = Math.floor(p / SHOT) % 4;
    const u = (p - i * SHOT) / SHOT;
    const from = contactOf(PLAYERS[i]);
    const to = contactOf(PLAYERS[(i + 1) % 4]);
    // Soft arc over the net, bouncing in the kitchen before the receiver
    const bounce = [(from[0] + to[0]) / 2 + (to[0] - from[0]) * 0.3, 0.05, Math.sign(to[2]) * 1.25];
    const pos = u < 0.7 ? arc(from, bounce, u / 0.7, 1.0) : arc(bounce, to, (u - 0.7) / 0.3, 0.25);
    mesh.position.set(...pos);
  });
  return <Ball ref={ref} radius={0.08} color="#f2ff4a" glow="#d4ff2e" glowIntensity={0.9} shadows={shadows} />;
}

function Court() {
  const line = { width: 0.06 };
  return (
    <group>
      <mesh position={[0, -0.2, 0]} receiveShadow>
        <boxGeometry args={[12, 0.42, 21]} />
        <meshStandardMaterial color="#123b40" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.012, 0]} receiveShadow>
        <boxGeometry args={[HALF_W * 2, 0.01, HALF_L * 2]} />
        <meshStandardMaterial color="#1f7d70" roughness={0.75} />
      </mesh>
      {/* kitchen (non-volley zone) in a lighter shade */}
      <mesh position={[0, 0.016, 0]} receiveShadow>
        <boxGeometry args={[HALF_W * 2, 0.01, KITCHEN * 2]} />
        <meshStandardMaterial color="#2aa290" roughness={0.75} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Line z={s * HALF_L} length={HALF_W * 2} {...line} />
          <Line x={s * HALF_W} length={HALF_L * 2} along="z" {...line} />
          <Line z={s * KITCHEN} length={HALF_W * 2} {...line} />
          <Line z={s * (KITCHEN + (HALF_L - KITCHEN) / 2)} length={HALF_L - KITCHEN} along="z" {...line} />
        </group>
      ))}
    </group>
  );
}

export const pickleballCamera = { position: [9.5, 6.2, 8.5], target: [0, 0.5, 0] };

export default function PickleballArena({ lite, shadows }) {
  const kits = [KITS.lime(0), KITS.coral(2), { ...KITS.lime(3), jersey: '#a8e01c' }, KITS.coral(1)];
  return (
    <group>
      <Court />
      <Net width={HALF_W * 2 + 0.6} height={0.88} />
      {PLAYERS.map((pl, i) => (
        <Athlete
          key={pl.id}
          drive={drivePlayer(i)}
          kit={kits[i]}
          headgear={i % 2 ? 'cap' : 'band'}
          rightHand={<PickleballPaddle />}
          shadows={shadows}
        />
      ))}
      <PickleBall shadows={shadows} />

      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <FloodlightTower
            key={`${sx}${sz}`}
            position={[sx * 7.5, 0, sz * 10]}
            height={9}
            castShadow={shadows && sx === 1 && sz === 1}
            beam={!lite}
          />
        ))
      )}
      <Stands width={12} depth={21} gap={1.2} tiers={3} crowd={lite ? 0 : 150} seed={5} />
    </group>
  );
}
