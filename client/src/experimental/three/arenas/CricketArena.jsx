import { useRef } from 'react';
import Athlete from '../athlete/Athlete.jsx';
import { bat, bowl, fielder, lerp, ready, run, span, wicketkeeper } from '../athlete/poses.js';
import { CricketBat, HeldBall } from '../athlete/props.jsx';
import { Ball, FloodlightTower, Line, Stands, Turf } from './shared.jsx';
import { KITS, arc, loop, useDriven } from './timeline.js';

// Cricket: bowler's run-up and delivery, the batter's drive, a wicketkeeper
// and fielders, on a 22-yard pitch with stumps, creases and practice nets.

const PERIOD = 7; // one ball, including the bowler walking back to their mark
const STUMPS_X = 10.06; // half of 20.12 m between the wickets

// --- timeline (p = 0..1) ---
// 0.00-0.55  bowl(): run-up, gather, delivery (release p ~= 0.385), follow-through
// 0.385      ball leaves the hand
// 0.44       ball pitches (bounces)
// 0.475      bat meets ball, ball flies into the outfield
// 0.58-0.98  bowler walks back to the top of the run-up
const RELEASE = 0.385;
const BOUNCE = 0.44;
const CONTACT = 0.475;
const LANDS = 0.68;

const bowlU = (p) => Math.min(p / 0.55, 1);
// Batter/keeper clips have contact at u = 0.72; stretch them around CONTACT
const batU = (p) => Math.min(1, Math.max(0, 0.72 + (p - CONTACT) / 0.52));

const BOWLER_START = -15.5;
function bowlerX(p) {
  const u = bowlU(p);
  if (p < 0.55) {
    if (u < 0.55) return lerp(BOWLER_START, -11.4, u / 0.55);
    if (u < 0.76) return lerp(-11.4, -10.4, (u - 0.55) / 0.21);
    return lerp(-10.4, -8.6, (u - 0.76) / 0.24);
  }
  if (p < 0.58) return -8.6;
  return lerp(-8.6, BOWLER_START, span(p, 0.58, 0.98));
}

function driveBowler(t) {
  const p = loop(t, PERIOD);
  const phase = t * 9;
  const walkingBack = p >= 0.58 && p < 0.98;
  return {
    x: bowlerX(p),
    z: 0.6,
    facing: walkingBack ? -Math.PI / 2 : Math.PI / 2,
    pose: p < 0.55 ? bowl(bowlU(p), phase) : walkingBack ? run(phase, 0.35) : ready(t),
    clip: p < 0.55 ? 'bowl' : walkingBack ? 'run' : 'ready',
    u: p < 0.55 ? bowlU(p) : (phase / 6.28) % 1,
  };
}

// Right-hander, side-on: facing -Z puts the left shoulder towards the bowler (-X)
function driveBatter(t) {
  const u = batU(loop(t, PERIOD));
  return { x: STUMPS_X - 1.1, z: -0.45, facing: Math.PI, pose: bat(u), clip: 'bat', u };
}

function driveKeeper(t) {
  const u = batU(loop(t, PERIOD));
  return { x: STUMPS_X + 1.6, z: -0.2, facing: -Math.PI / 2, pose: wicketkeeper(u), clip: 'wicketkeeper', u };
}

// Non-striker backs up as the bowler runs in
function driveNonStriker(t) {
  const p = loop(t, PERIOD);
  const walk = span(p, 0.3, 0.5) * (1 - span(p, 0.7, 0.95));
  return { x: -STUMPS_X + 0.4 + walk * 1.6, z: -1.5, facing: Math.PI / 2, pose: fielder(p, t * 7), clip: 'ready', u: p };
}

// Fielder at cover: sprints to where the ball lands, then jogs back
const FIELDER_HOME = [-2, -11.5];
const LANDING = [-4.2, -12.8];
function driveFielder(t) {
  const p = loop(t, PERIOD);
  const go = span(p, CONTACT + 0.02, LANDS);
  const back = span(p, 0.78, 1);
  const x = lerp(lerp(FIELDER_HOME[0], LANDING[0], go), FIELDER_HOME[0], back);
  const z = lerp(lerp(FIELDER_HOME[1], LANDING[1], go), FIELDER_HOME[1], back);
  const moving = (go > 0 && go < 1) || (back > 0 && back < 1);
  return {
    x, z,
    facing: back > 0 && back < 1 ? Math.atan2(FIELDER_HOME[0] - LANDING[0], FIELDER_HOME[1] - LANDING[1]) : Math.PI * 0.85,
    pose: moving ? run(t * 9, back > 0 ? 0.4 : 0.9) : ready(t, 0.35),
    clip: moving ? 'run' : 'ready',
    u: p,
  };
}

function driveSlip(t) {
  return { x: STUMPS_X + 2.6, z: -2.4, facing: -Math.PI / 2 - 0.3, pose: ready(t + 1, 0.5), clip: 'ready', u: 0 };
}

// Ball: hidden in the bowler's hand, then delivery -> bounce -> hit -> outfield
const RELEASE_POS = [-10.1, 2.25, 0.85];
const BOUNCE_POS = [5.6, 0.07, 0.05];
const CONTACT_POS = [STUMPS_X - 1.35, 0.55, 0.1];
const LAND_POS = [LANDING[0] + 0.4, 0.07, LANDING[1] + 0.5];

function CricketBall({ heldRef, shadows }) {
  const ref = useRef();
  useDriven(ref, (t, mesh) => {
    const p = loop(t, PERIOD);
    const inPlay = p >= RELEASE && p < 0.76;
    mesh.visible = inPlay;
    if (heldRef.current) heldRef.current.visible = p < RELEASE; // ball in the bowler's hand
    if (!inPlay) return;
    let pos;
    if (p < BOUNCE) pos = arc(RELEASE_POS, BOUNCE_POS, span(p, RELEASE, BOUNCE), 0.25);
    else if (p < CONTACT) pos = arc(BOUNCE_POS, CONTACT_POS, span(p, BOUNCE, CONTACT), 0.35);
    else if (p < LANDS) pos = arc(CONTACT_POS, LAND_POS, span(p, CONTACT, LANDS), 6.5);
    else pos = LAND_POS;
    mesh.position.set(...pos);
    mesh.rotation.x += 0.3;
  });
  return <Ball ref={ref} radius={0.075} color="#d41f1f" glow="#ff3b3b" glowIntensity={0.6} shadows={shadows} />;
}

function Stumps({ x }) {
  return (
    <group position={[x, 0, 0]}>
      {[-0.11, 0, 0.11].map((z) => (
        <mesh key={z} position={[0, 0.36, z]} castShadow>
          <cylinderGeometry args={[0.019, 0.019, 0.72, 8]} />
          <meshStandardMaterial color="#f1e6c8" roughness={0.5} />
        </mesh>
      ))}
      {[-0.055, 0.055].map((z) => (
        <mesh key={z} position={[0, 0.73, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.11, 6]} />
          <meshStandardMaterial color="#e8d7a8" />
        </mesh>
      ))}
    </group>
  );
}

function Pitch() {
  return (
    <group>
      {/* the hard, pale 22-yard strip */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[22.5, 0.02, 3.05]} />
        <meshStandardMaterial color="#cdb889" roughness={0.95} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* popping crease (where the batter stands) and bowling crease */}
          <Line x={s * (STUMPS_X - 1.22)} z={0} length={3.66} along="z" width={0.06} />
          <Line x={s * STUMPS_X} z={0} length={2.64} along="z" width={0.06} />
          {[-1, 1].map((zs) => (
            <Line key={zs} x={s * (STUMPS_X - 0.61)} z={zs * 1.32} length={1.22 + 1.22} width={0.06} />
          ))}
          <Stumps x={s * STUMPS_X} />
        </group>
      ))}
      {/* 30-yard circle, faint */}
      <mesh position={[0, 0.026, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.45, 1, 1]}>
        <ringGeometry args={[11.6, 11.72, 96]} />
        <meshStandardMaterial color="#f3f7ee" transparent opacity={0.5} />
      </mesh>
    </group>
  );
}

// Practice nets lane behind the square
function PracticeNets() {
  return (
    <group position={[2, 0, -16.5]}>
      <mesh position={[0, 0.03, 0]}>
        <boxGeometry args={[20, 0.02, 3]} />
        <meshStandardMaterial color="#3a8a4a" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.7, 0]}>
        <boxGeometry args={[20, 3.4, 3.2]} />
        <meshStandardMaterial color="#d9e3d2" wireframe transparent opacity={0.18} />
      </mesh>
    </group>
  );
}

// Broadcast angle from behind the bowler, looking down the pitch at the batter
export const cricketCamera = { position: [-24, 6.2, 3.2], target: [3, 0.8, -0.5] };

export default function CricketArena({ lite, shadows }) {
  const heldRef = useRef();
  return (
    <group>
      <Turf width={42} depth={34} colors={['#22692c', '#277434']} stripes={14} />
      <Pitch />
      <PracticeNets />

      <Athlete drive={driveBowler} kit={KITS.lime(0)} rightHand={<HeldBall visibleRef={heldRef} />} shadows={shadows} />
      <Athlete drive={driveBatter} kit={KITS.blue(2)} headgear="helmet" rightHand={<CricketBat />} shadows={shadows} />
      <Athlete drive={driveKeeper} kit={KITS.lime(3)} headgear="cap" shadows={shadows} />
      {!lite && (
        <>
          <Athlete drive={driveNonStriker} kit={KITS.blue(1)} headgear="helmet" rightHand={<CricketBat />} shadows={shadows} />
          <Athlete drive={driveFielder} kit={KITS.lime(4)} headgear="cap" shadows={shadows} />
          <Athlete drive={driveSlip} kit={KITS.lime(1)} shadows={shadows} />
        </>
      )}
      <CricketBall heldRef={heldRef} shadows={shadows} />

      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <FloodlightTower
            key={`${sx}${sz}`}
            position={[sx * 22, 0, sz * 17]}
            height={16}
            intensity={480}
            castShadow={shadows && sx === 1 && sz === -1}
            beam={!lite}
          />
        ))
      )}
      <Stands width={42} depth={34} gap={2} crowd={lite ? 0 : 360} seed={3} />
    </group>
  );
}
