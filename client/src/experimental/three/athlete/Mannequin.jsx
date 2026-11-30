import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import * as THREE from 'three';

// A stylised, jointed 3D athlete built from capsules and spheres.
//
// Bone hierarchy (each is a <group> we rotate every frame):
//   body (hips) ─┬─ spine ─┬─ head
//                │         ├─ lUpper ─ lFore ─ lHand
//                │         └─ rUpper ─ rFore ─ rHand (holds the bat/racket/paddle)
//                ├─ lThigh ─ lShin ─ lFoot
//                └─ rThigh ─ rShin ─ rFoot
//
// The athlete faces +Z. Limbs hang along -Y, so rotating a joint swings
// everything below it (like a real skeleton). applyPose() sets the rotations.

const HIP_HEIGHT = 0.97;
const THIGH = 0.45;
const SHIN = 0.47;
const UPPER_ARM = 0.3;
const FOREARM = 0.27;

// One body part: a capsule hanging down from its joint
function Limb({ length, radius, material, shadows }) {
  return (
    <mesh position={[0, -length / 2, 0]} material={material} castShadow={shadows}>
      <capsuleGeometry args={[radius, Math.max(0.01, length - radius * 2), 4, 10]} />
    </mesh>
  );
}

// kit: { jersey, shorts, socks, shoes, skin, hair, number? }
// headgear: 'none' | 'cap' | 'helmet' | 'band'
export const Mannequin = forwardRef(function Mannequin({ kit, headgear = 'none', rightHand, leftHand, shadows = true }, ref) {
  const j = {
    body: useRef(), spine: useRef(), head: useRef(),
    lUpper: useRef(), lFore: useRef(), rUpper: useRef(), rFore: useRef(),
    lThigh: useRef(), lShin: useRef(), lFoot: useRef(),
    rThigh: useRef(), rShin: useRef(), rFoot: useRef(),
  };

  const m = useMemo(() => {
    const mat = (color, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness });
    return {
      jersey: mat(kit.jersey, 0.6),
      shorts: mat(kit.shorts),
      skin: mat(kit.skin, 0.55),
      socks: mat(kit.socks),
      shoes: mat(kit.shoes, 0.4),
      hair: mat(kit.hair ?? '#1a1410', 0.9),
      gear: mat(kit.gear ?? kit.jersey, 0.5),
    };
  }, [kit]);

  // Called every frame by Athlete with the current pose (see poses.js)
  useImperativeHandle(ref, () => ({
    applyPose(p) {
      const v = (k, d = 0) => p[k] ?? d;
      j.body.current.position.y = HIP_HEIGHT + v('bodyY');
      j.body.current.rotation.set(v('hipsX'), v('hipsY'), v('hipsZ'));
      j.spine.current.rotation.set(v('spineX'), v('spineY'), v('spineZ'));
      j.head.current.rotation.set(v('headX'), v('headY'), 0);
      // Arms: forward swing = negative X rotation (limb hangs down -Y, athlete faces +Z)
      j.lUpper.current.rotation.set(-v('lShX'), 0, v('lShZ') + 0.1);
      j.rUpper.current.rotation.set(-v('rShX'), 0, -(v('rShZ') + 0.1));
      j.lFore.current.rotation.x = -v('lEl', 0.3);
      j.rFore.current.rotation.x = -v('rEl', 0.3);
      // Legs
      j.lThigh.current.rotation.set(-v('lHip'), 0, v('lHipZ'));
      j.rThigh.current.rotation.set(-v('rHip'), 0, -v('rHipZ'));
      j.lShin.current.rotation.x = v('lKnee');
      j.rShin.current.rotation.x = v('rKnee');
      j.lFoot.current.rotation.x = -v('lAnkle');
      j.rFoot.current.rotation.x = -v('rAnkle');
    },
  }));

  const leg = (side, thigh, shin, foot) => (
    <group ref={thigh} position={[side * 0.1, -0.02, 0]}>
      <Limb length={THIGH} radius={0.082} material={m.shorts} shadows={shadows} />
      <group ref={shin} position={[0, -THIGH, 0]}>
        <Limb length={SHIN} radius={0.06} material={m.socks} shadows={shadows} />
        <group ref={foot} position={[0, -SHIN, 0]}>
          <mesh position={[0, -0.02, 0.06]} material={m.shoes} castShadow={shadows}>
            <boxGeometry args={[0.1, 0.07, 0.25]} />
          </mesh>
        </group>
      </group>
    </group>
  );

  const arm = (side, upper, fore, hand, held) => (
    <group ref={upper} position={[side * 0.25, 0.5, 0]}>
      <Limb length={UPPER_ARM} radius={0.058} material={m.jersey} shadows={shadows} />
      <group ref={fore} position={[0, -UPPER_ARM, 0]}>
        <Limb length={FOREARM} radius={0.046} material={m.skin} shadows={shadows} />
        <group position={[0, -FOREARM - 0.03, 0]}>
          <mesh material={m.skin} castShadow={shadows}>
            <sphereGeometry args={[0.055, 10, 8]} />
          </mesh>
          {held}
        </group>
      </group>
    </group>
  );

  return (
    <group ref={j.body} position={[0, HIP_HEIGHT, 0]}>
      {/* pelvis */}
      <mesh material={m.shorts} castShadow={shadows} scale={[1.25, 0.8, 0.85]}>
        <sphereGeometry args={[0.15, 14, 10]} />
      </mesh>
      {leg(1, j.lThigh, j.lShin, j.lFoot)}
      {leg(-1, j.rThigh, j.rShin, j.rFoot)}

      <group ref={j.spine} position={[0, 0.06, 0]}>
        {/* torso: a stretched capsule, broader at the shoulders */}
        <mesh position={[0, 0.3, 0]} material={m.jersey} castShadow={shadows} scale={[1.3, 1, 0.78]}>
          <capsuleGeometry args={[0.16, 0.3, 6, 14]} />
        </mesh>
        {kit.number && (
          // A light stripe across the back, like a jersey panel
          <mesh position={[0, 0.36, -0.13]} material={m.gear}>
            <boxGeometry args={[0.26, 0.16, 0.01]} />
          </mesh>
        )}
        {/* neck + head */}
        <mesh position={[0, 0.6, 0]} material={m.skin}>
          <cylinderGeometry args={[0.05, 0.055, 0.1, 10]} />
        </mesh>
        <group ref={j.head} position={[0, 0.66, 0]}>
          <mesh position={[0, 0.11, 0]} material={m.skin} castShadow={shadows} scale={[0.92, 1.05, 1]}>
            <sphereGeometry args={[0.115, 18, 14]} />
          </mesh>
          {headgear === 'helmet' ? (
            <>
              <mesh position={[0, 0.14, -0.01]} material={m.gear} castShadow={shadows}>
                <sphereGeometry args={[0.13, 16, 12, 0, Math.PI * 2, 0, Math.PI / 1.8]} />
              </mesh>
              {/* face grille */}
              <mesh position={[0, 0.07, 0.11]} rotation={[0.2, 0, 0]}>
                <torusGeometry args={[0.1, 0.008, 6, 16, Math.PI]} />
                <meshStandardMaterial color="#b9c0c6" metalness={0.7} roughness={0.3} />
              </mesh>
            </>
          ) : headgear === 'cap' ? (
            <>
              <mesh position={[0, 0.16, 0]} material={m.gear}>
                <sphereGeometry args={[0.12, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
              </mesh>
              <mesh position={[0, 0.16, 0.1]} rotation={[0.15, 0, 0]} material={m.gear}>
                <boxGeometry args={[0.16, 0.012, 0.12]} />
              </mesh>
            </>
          ) : (
            <mesh position={[0, 0.15, -0.01]} material={m.hair}>
              <sphereGeometry args={[0.118, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2.1]} />
            </mesh>
          )}
          {headgear === 'band' && (
            <mesh position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.gear}>
              <torusGeometry args={[0.112, 0.018, 6, 20]} />
            </mesh>
          )}
        </group>

        {arm(1, j.lUpper, j.lFore, null, leftHand)}
        {arm(-1, j.rUpper, j.rFore, null, rightHand)}
      </group>
    </group>
  );
});
