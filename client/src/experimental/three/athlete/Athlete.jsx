import { Suspense, useEffect, useMemo, useRef } from 'react';
import { createPortal, useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { Mannequin } from './Mannequin.jsx';
import { ATHLETE_MODEL } from './models.config.js';

// One athlete in a scene.
//
// `drive(t)` is called every frame with the scene clock and returns:
//   { x, z, facing, pose, clip, u }
//   - x, z, facing: where the athlete stands and which way they face (radians)
//   - pose: joint angles for the built-in Mannequin (see poses.js)
//   - clip, u: animation name + progress 0..1, used if a real GLB model is set
//
// The scene owns the timeline, so athletes, ball and camera stay in sync.
export default function Athlete({ drive, kit, headgear, rightHand, leftHand, shadows = true }) {
  const root = useRef();
  const body = useRef();
  const latest = useRef(null);

  useFrame(({ clock }) => {
    const s = drive(clock.elapsedTime);
    latest.current = s;
    root.current.position.set(s.x, s.y ?? 0, s.z);
    root.current.rotation.y = s.facing;
    if (!ATHLETE_MODEL) body.current?.applyPose(s.pose);
  });

  return (
    <group ref={root}>
      {ATHLETE_MODEL ? (
        // While the model downloads, show the Mannequin so the scene is never empty
        <Suspense fallback={<Mannequin ref={body} kit={kit} headgear={headgear} rightHand={rightHand} leftHand={leftHand} shadows={shadows} />}>
          <ModelAthlete latest={latest} rightHand={rightHand} shadows={shadows} />
        </Suspense>
      ) : (
        <Mannequin ref={body} kit={kit} headgear={headgear} rightHand={rightHand} leftHand={leftHand} shadows={shadows} />
      )}
    </group>
  );
}

// Real rigged model (GLB + skeletal animations), configured in models.config.js.
// Instead of letting animations play freely, we "scrub" them: set each frame's
// animation time from the scene's progress value u, so a kick in the model
// lands at exactly the same moment as the Mannequin's would.
function ModelAthlete({ latest, rightHand, shadows }) {
  const { scene, animations } = useGLTF(ATHLETE_MODEL.url);
  // Each athlete needs its own copy of the skeleton
  const model = useMemo(() => cloneSkinned(scene), [scene]);
  const { actions, mixer } = useAnimations(animations, model);
  const current = useRef(null);
  const hand = useMemo(() => model.getObjectByName(ATHLETE_MODEL.rightHandBone), [model]);

  useEffect(() => {
    model.traverse((o) => {
      if (o.isMesh) o.castShadow = shadows;
    });
  }, [model, shadows]);

  useFrame(() => {
    const s = latest.current;
    if (!s) return;
    const name = ATHLETE_MODEL.clips[s.clip] ?? ATHLETE_MODEL.clips.ready;
    const action = actions[name];
    if (!action) return;
    if (current.current !== action) {
      current.current?.stop();
      action.play();
      action.paused = true; // we set the time ourselves
      current.current = action;
    }
    action.time = (s.u % 1) * action.getClip().duration;
    mixer.update(0);
  });

  return (
    <group scale={ATHLETE_MODEL.scale ?? 1}>
      <primitive object={model} />
      {hand && rightHand && createPortal(rightHand, hand)}
    </group>
  );
}

if (ATHLETE_MODEL) useGLTF.preload(ATHLETE_MODEL.url);
