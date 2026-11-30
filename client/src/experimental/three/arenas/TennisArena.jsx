import { useRef } from 'react';
import Athlete from '../athlete/Athlete.jsx';
import { bump, forehand, lerp, span } from '../athlete/poses.js';
import { TennisRacket } from '../athlete/props.jsx';
import { Ball, FloodlightTower, Line, Net, Stands } from './shared.jsx';
import { KITS, arc, loop, useDriven } from './timeline.js';

// Tennis: a baseline forehand rally on a blue hard court.
// Court runs along Z: 23.77 m long, 10.97 m wide (doubles).

const HALF_L = 23.77 / 2;
const HALF_W_DOUBLES = 10.97 / 2;
const HALF_W_SINGLES = 8.23 / 2;
const PERIOD = 2.8; // A hits at p=0, B hits at p=0.5

// Where each player meets the ball (x), and the ball's contact points
const HIT_A = { x: -1.3, z: HALF_L - 0.3 };
const HIT_B = { x: 1.7, z: -(HALF_L - 0.3) };
const CONTACT_A = [HIT_A.x, 0.95, HIT_A.z];
const CONTACT_B = [HIT_B.x, 0.95, HIT_B.z];
const BOUNCE_ON_B = [0.6, 0.06, -6.8];
const BOUNCE_ON_A = [-0.4, 0.06, 6.6];

// Player stands so the ball is on their racket (right) side.
// Facing -Z (player A), "right" is +X; facing +Z (player B), "right" is -X.
// Between shots each player shuffles towards the centre and back again.
function player(hit, facing, rightSign, contactP) {
  return (t) => {
    const p = loop(t, PERIOD);
    const u = loop(p - contactP + 0.5, 1); // forehand() has contact at u = 0.5
    const recover = bump(u, 0.6, 1) * 0.6; // drift towards x = 0 after the shot
    const baseX = hit.x - rightSign * 0.75;
    return {
      x: lerp(baseX, 0, recover * 0.7),
      z: hit.z + Math.sign(hit.z) * 0.6,
      facing,
      pose: forehand(u),
      clip: 'forehand',
      u,
    };
  };
}

const driveA = player(HIT_A, Math.PI, 1, 0);
const driveB = player(HIT_B, 0, -1, 0.5);

function TennisBall({ shadows }) {
  const ref = useRef();
  useDriven(ref, (t, mesh) => {
    const p = loop(t, PERIOD);
    let pos;
    if (p < 0.33) pos = arc(CONTACT_A, BOUNCE_ON_B, span(p, 0, 0.33), 2.4);
    else if (p < 0.5) pos = arc(BOUNCE_ON_B, CONTACT_B, span(p, 0.33, 0.5), 1.4);
    else if (p < 0.83) pos = arc(CONTACT_B, BOUNCE_ON_A, span(p, 0.5, 0.83), 2.4);
    else pos = arc(BOUNCE_ON_A, CONTACT_A, span(p, 0.83, 1), 1.4);
    mesh.position.set(...pos);
  });
  return <Ball ref={ref} radius={0.075} color="#e6ff3b" glow="#c6ff2e" glowIntensity={0.9} shadows={shadows} />;
}

function Court() {
  const line = { width: 0.07 };
  return (
    <group>
      {/* surrounds + playing area */}
      <mesh position={[0, -0.2, 0]} receiveShadow>
        <boxGeometry args={[19, 0.42, 38]} />
        <meshStandardMaterial color="#173452" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.012, 0]} receiveShadow>
        <boxGeometry args={[HALF_W_DOUBLES * 2, 0.01, HALF_L * 2]} />
        <meshStandardMaterial color="#2c69ad" roughness={0.8} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Line z={s * HALF_L} length={HALF_W_DOUBLES * 2} {...line} />
          <Line x={s * HALF_W_DOUBLES} length={HALF_L * 2} along="z" {...line} />
          <Line x={s * HALF_W_SINGLES} length={HALF_L * 2} along="z" {...line} />
          <Line z={s * 6.4} length={HALF_W_SINGLES * 2} {...line} />
          <Line z={s * (HALF_L - 0.1)} length={0.3} along="z" {...line} />
        </group>
      ))}
      <Line length={12.8} along="z" {...line} />
    </group>
  );
}

// Umpire's tall chair beside the net
function UmpireChair() {
  return (
    <group position={[-HALF_W_DOUBLES - 1.4, 0, 0]}>
      {[-0.35, 0.35].flatMap((x) =>
        [-0.35, 0.35].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 1, z]}>
            <boxGeometry args={[0.06, 2, 0.06]} />
            <meshStandardMaterial color="#2a2f28" />
          </mesh>
        ))
      )}
      <mesh position={[0, 2.05, 0]}>
        <boxGeometry args={[0.9, 0.12, 0.9]} />
        <meshStandardMaterial color="#20241f" />
      </mesh>
    </group>
  );
}

// TV angle from behind player A's baseline, looking down the court
export const tennisCamera = { position: [2.5, 11, 28], target: [0, 0, -1] };

export default function TennisArena({ lite, shadows }) {
  return (
    <group>
      <Court />
      <Net width={12.8} height={1.0} />
      {!lite && <UmpireChair />}

      <Athlete drive={driveA} kit={{ ...KITS.lime(1), shorts: '#f2f4ee' }} headgear="band" rightHand={<TennisRacket />} shadows={shadows} />
      <Athlete drive={driveB} kit={{ ...KITS.white(4), shorts: '#101310' }} headgear="cap" rightHand={<TennisRacket />} shadows={shadows} />
      <TennisBall shadows={shadows} />

      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <FloodlightTower
            key={`${sx}${sz}`}
            position={[sx * 11, 0, sz * 16]}
            height={12}
            intensity={320}
            castShadow={shadows && sx === 1 && sz === 1}
            beam={!lite}
          />
        ))
      )}
      <Stands width={19} depth={38} gap={1.5} crowd={lite ? 0 : 240} seed={11} />
    </group>
  );
}
