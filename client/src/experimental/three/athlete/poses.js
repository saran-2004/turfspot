// Procedural animation clips for the stylised athletes.
//
// Each clip is a function (u, ...options) -> pose, where u is progress through
// the movement (0..1, or a running phase for loops) and a pose is a set of joint
// angles in radians. Mannequin.applyPose() turns a pose into bone rotations.
//
// Angle conventions (all from the athlete's point of view):
//   lHip / rHip     + = leg swings forward      lKnee / rKnee  + = knee bends
//   lShX / rShX     + = arm swings forward/up   lShZ / rShZ    + = arm raised out sideways
//   lEl / rEl       + = elbow bends             spineX + = lean forward, spineY + = twist left
//   bodyY           hip height offset (negative = crouch)
//
// Because every clip is just maths on `u`, the scene can drive athletes and
// the ball from ONE clock, so a kick always lands exactly when the ball leaves.

const { sin, cos, max, min, PI } = Math;

export const clamp01 = (x) => min(1, max(0, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
// 0..1 progress of `u` through the window [a, b]
export const span = (u, a, b) => clamp01((u - a) / (b - a));
// Up-and-down bump over [a, b] (0 -> 1 -> 0)
export const bump = (u, a, b) => sin(span(u, a, b) * PI);

// Bent-knee athletic stance: thighs forward by `a`, shins back, hips drop so
// the feet stay under the body.
export function crouch(a) {
  return {
    lHip: a, rHip: a,
    lKnee: 2 * a, rKnee: 2 * a,
    lAnkle: -a, rAnkle: -a,
    bodyY: -0.92 * (1 - cos(a)),
    spineX: a * 0.55,
  };
}

// Mix two poses (missing joints count as 0)
export function blend(a, b, t) {
  const out = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out[k] = lerp(a[k] ?? 0, b[k] ?? 0, t);
  return out;
}

// ---------- locomotion ----------

// Running loop. `phase` keeps increasing (radians); `s` = intensity (0.4 jog .. 1 sprint)
export function run(phase, s = 1) {
  const sw = sin(phase);
  const c = cos(phase);
  return {
    lHip: 0.75 * s * sw,
    rHip: -0.75 * s * sw,
    lKnee: s * (0.2 + 1.15 * max(0, c)),
    rKnee: s * (0.2 + 1.15 * max(0, -c)),
    lAnkle: 0.2 * s * sw,
    rAnkle: -0.2 * s * sw,
    lShX: -0.65 * s * sw,
    rShX: 0.65 * s * sw,
    lEl: 1.3, rEl: 1.3,
    lShZ: 0.1, rShZ: 0.1,
    spineX: 0.12 + 0.1 * s,
    spineY: 0.12 * s * sw, // shoulders counter-rotate a little
    bodyY: -0.03 + 0.06 * s * Math.abs(sw),
  };
}

// Small idle "ready" bounce on the balls of the feet
export function ready(t, depth = 0.28) {
  return { ...crouch(depth + 0.03 * sin(t * 4)), lShX: 0.35, rShX: 0.35, lEl: 0.9, rEl: 0.9, lShZ: 0.2, rShZ: 0.2 };
}

// ---------- football ----------

// Right-foot pass/shot. u: 0..1, ball contact at u = 0.5
export function kick(u) {
  const back = span(u, 0.1, 0.42);
  const strike = span(u, 0.42, 0.56);
  const recover = span(u, 0.62, 1);
  const rHip = lerp(lerp(0, -0.85, smooth(back)), 1.25, smooth(strike)) * (1 - smooth(recover));
  const rKnee = lerp(lerp(0.3, 1.5, smooth(back)), 0.15, smooth(strike)) * (1 - recover) + 0.2 * recover;
  return {
    ...crouch(0.22),
    rHip,
    rKnee,
    lShZ: 0.9 * (1 - recover * 0.6),
    rShZ: 0.55 * (1 - recover * 0.6),
    lShX: 0.4,
    rShX: -0.3 * strike,
    lEl: 0.5, rEl: 0.5,
    spineX: 0.15 - 0.18 * bump(u, 0.4, 0.7),
    spineY: 0.35 * bump(u, 0.2, 0.65),
  };
}

// Cushion the ball with the left foot. u: 0..1
export function trap(u) {
  const lift = bump(u, 0.2, 0.8);
  return { ...crouch(0.25), lHip: 0.25 + 0.55 * lift, lKnee: 0.5 + 0.4 * lift, lShZ: 0.6, rShZ: 0.6, lEl: 0.6, rEl: 0.6 };
}

// Goalkeeper: low and wide, arms up and out, little side shuffle bounce
export function keeperReady(t) {
  return {
    ...crouch(0.42 + 0.03 * sin(t * 6)),
    lShX: 0.75, rShX: 0.75,
    lShZ: 0.75, rShZ: 0.75,
    lEl: 0.7, rEl: 0.7,
    lHip: 0.42, rHip: 0.42,
    lHipZ: 0.15, rHipZ: 0.15,
  };
}

// ---------- cricket ----------

// Bowler: run-up, gather (jump), windmill delivery, follow-through.
// u: 0..1 over one delivery, release at u ~= 0.7
export function bowl(u, phase) {
  if (u < 0.55) return run(phase, 0.85);

  const gather = span(u, 0.55, 0.64);
  const deliver = span(u, 0.64, 0.76);
  const follow = span(u, 0.76, 1);

  // Bowling arm turns over the top: from behind (-0.7) through straight up (PI) to forward-down
  const rShX = deliver > 0 ? lerp(-0.7, PI + 0.9, smooth(deliver)) : lerp(0.4, -0.7, smooth(gather));
  const lShX = deliver > 0 ? lerp(2.7, -0.4, smooth(deliver)) : lerp(0.3, 2.7, smooth(gather));

  if (follow > 0) {
    // decelerating jog with the body folding through
    return blend(
      { ...run(phase, 0.7), spineX: 0.5, rShX: PI + 0.9 - 0.4 * follow },
      run(phase, 0.35),
      smooth(follow)
    );
  }
  return {
    bodyY: 0.18 * bump(u, 0.55, 0.66),
    lHip: lerp(0.9, 0.55, deliver),
    lKnee: lerp(1.1, 0.12, smooth(gather)),
    rHip: lerp(-0.2, -0.6, deliver),
    rKnee: lerp(1.2, 0.5, deliver),
    lShX, rShX,
    lShZ: 0.15, rShZ: 0.05,
    lEl: 0.2, rEl: 0.05,
    spineX: lerp(-0.25, 0.55, smooth(deliver)),
    spineY: lerp(-0.6, 0.4, smooth(deliver)),
  };
}

// Right-handed batter, side-on. u: 0..1 over one ball; contact at u ~= 0.72
export function bat(u) {
  const backlift = span(u, 0.6, 0.69);
  const swing = span(u, 0.69, 0.76);
  const follow = span(u, 0.76, 0.86);
  const reset = span(u, 0.9, 1);

  // Hands together in front; the bat hangs from the right hand
  let shX = lerp(0.45, 1.5, smooth(backlift));
  shX = lerp(shX, 0.55, smooth(swing));
  shX = lerp(shX, 2.1, smooth(follow));
  shX = lerp(shX, 0.45, smooth(reset));

  let twist = lerp(0, -0.75, smooth(backlift));
  twist = lerp(twist, 0.55, smooth(swing));
  twist = lerp(twist, 1.05, smooth(follow));
  twist = lerp(twist, 0, smooth(reset));

  const stride = smooth(span(u, 0.62, 0.72)) * (1 - smooth(reset));
  return {
    ...crouch(0.22),
    lHip: 0.22 + 0.45 * stride, // front foot strides towards the ball
    lKnee: 0.44 - 0.2 * stride,
    lShX: shX, rShX: shX,
    lShZ: -0.25, rShZ: -0.25, // arms in, hands together
    lEl: 0.35, rEl: 0.45,
    spineX: 0.28,
    spineY: twist,
    headY: 1.15 - twist * 0.6, // eyes on the bowler
  };
}

// Wicketkeeper: deep squat, gloves together; rises as the ball arrives
export function wicketkeeper(u) {
  const rise = bump(u, 0.66, 0.9);
  return { ...crouch(lerp(0.95, 0.55, rise)), lShX: 0.9, rShX: 0.9, lShZ: -0.15, rShZ: -0.15, lEl: 0.5, rEl: 0.5 };
}

// Fielder walking in with the bowler, then set
export function fielder(u, phase) {
  const walking = u > 0.45 && u < 0.7;
  return walking ? run(phase, 0.3) : ready(phase / 3, 0.3);
}

// ---------- tennis ----------

// Forehand groundstroke, right-handed. u: 0..1, contact at u = 0.5
export function forehand(u) {
  const prep = smooth(span(u, 0.05, 0.38));
  const swing = smooth(span(u, 0.38, 0.55));
  const follow = smooth(span(u, 0.55, 0.75));
  const recover = smooth(span(u, 0.78, 1));

  let twist = lerp(0, -1.0, prep); // turn shoulders, racket back
  twist = lerp(twist, 0.55, swing);
  twist = lerp(twist, 0.9, follow);
  twist = lerp(twist, 0, recover);

  let rShX = lerp(0.4, -0.35, prep);
  rShX = lerp(rShX, 0.9, swing);
  rShX = lerp(rShX, 1.9, follow);
  rShX = lerp(rShX, 0.4, recover);

  let rShZ = lerp(0.2, 1.0, prep);
  rShZ = lerp(rShZ, 0.55, swing);
  rShZ = lerp(rShZ, -0.2, follow);
  rShZ = lerp(rShZ, 0.2, recover);

  return {
    ...crouch(0.3),
    spineY: twist,
    rShX, rShZ,
    rEl: lerp(0.5, 1.4, follow) * (1 - recover) + 0.5 * recover,
    lShX: lerp(0.4, 1.1, prep) * (1 - swing) + 0.3 * swing,
    lShZ: 0.3,
    lEl: 0.6,
    lHip: 0.3 + 0.25 * prep * (1 - recover),
  };
}

// ---------- pickleball ----------

// Soft dink: low, paddle pushed up and forward from below. u: 0..1, contact 0.5
export function dink(u) {
  const push = bump(u, 0.3, 0.75);
  return {
    ...crouch(0.48),
    rShX: 0.45 + 0.6 * push,
    rShZ: 0.25,
    rEl: 0.5 - 0.3 * push,
    lShX: 0.5, lShZ: 0.35, lEl: 1.1,
    spineX: 0.45 + 0.1 * push,
  };
}

export function paddleReady(t) {
  return { ...crouch(0.42 + 0.025 * sin(t * 5)), rShX: 0.75, rEl: 1.0, rShZ: 0.2, lShX: 0.6, lEl: 1.1, lShZ: 0.3 };
}
