import { forwardRef, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

// Building blocks shared by all four sports arenas.

// Playing surface with alternating "mowing" stripes, on a raised base
export function Turf({ width, depth, colors = ['#2c8a3e', '#33994a'], stripes = 12, along = 'x', base = '#123d1c' }) {
  const n = stripes;
  const size = along === 'x' ? width / n : depth / n;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const offset = -((along === 'x' ? width : depth) / 2) + size / 2 + i * size;
        return (
          <mesh
            key={i}
            position={along === 'x' ? [offset, 0, 0] : [0, 0, offset]}
            receiveShadow
          >
            <boxGeometry args={along === 'x' ? [size, 0.04, depth] : [width, 0.04, size]} />
            <meshStandardMaterial color={colors[i % 2]} roughness={0.95} />
          </mesh>
        );
      })}
      <mesh position={[0, -0.25, 0]} receiveShadow>
        <boxGeometry args={[width + 1.2, 0.46, depth + 1.2]} />
        <meshStandardMaterial color={base} roughness={0.9} />
      </mesh>
    </group>
  );
}

// A flat painted line lying on the surface. along: 'x' or 'z'
export function Line({ x = 0, z = 0, length, along = 'x', width = 0.08, color = '#f3f7ee' }) {
  return (
    <mesh position={[x, 0.025, z]}>
      <boxGeometry args={along === 'x' ? [length, 0.006, width] : [width, 0.006, length]} />
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  );
}

// Rectangle outline
export function Outline({ width, depth, x = 0, z = 0, lineWidth, color }) {
  return (
    <group>
      <Line x={x} z={z - depth / 2} length={width} width={lineWidth} color={color} />
      <Line x={x} z={z + depth / 2} length={width} width={lineWidth} color={color} />
      <Line x={x - width / 2} z={z} length={depth} along="z" width={lineWidth} color={color} />
      <Line x={x + width / 2} z={z} length={depth} along="z" width={lineWidth} color={color} />
    </group>
  );
}

// A net across the court along X (posts at both ends + translucent mesh)
export function Net({ width, height, z = 0, color = '#f5f7f2' }) {
  return (
    <group position={[0, 0, z]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * width) / 2, height / 2 + 0.05, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, height + 0.1, 10]} />
          <meshStandardMaterial color="#c9cfc4" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[width, height, 0.01]} />
        <meshStandardMaterial color="#0b0b0b" transparent opacity={0.55} wireframe />
      </mesh>
      <mesh position={[0, height, 0]}>
        <boxGeometry args={[width, 0.06, 0.03]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

// Glowing ball the scene moves every frame (via the forwarded ref)
export const Ball = forwardRef(function Ball({ radius, color, glow = '#000', glowIntensity = 0.4, shadows }, ref) {
  return (
    <mesh ref={ref} castShadow={shadows}>
      <sphereGeometry args={[radius, 20, 16]} />
      <meshStandardMaterial color={color} emissive={glow} emissiveIntensity={glowIntensity} roughness={0.4} />
    </mesh>
  );
});

// Floodlight tower: pole + bright lamp panel + a soft visible light beam
// pointing at `target`. Only some towers cast shadows (expensive).
export function FloodlightTower({ position, target = [0, 0, 0], height = 14, castShadow = false, beam = true, intensity = 230 }) {
  const lamp = useMemo(() => new THREE.Vector3(position[0], height, position[2]), [position, height]);
  const tgt = useMemo(() => new THREE.Vector3(...target), [target]);
  const targetObj = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.copy(tgt);
    return o;
  }, [tgt]);

  // Beam: an open cone stretched from the lamp to the ground, very transparent
  const beamRef = useRef();
  useLayoutEffect(() => {
    if (!beamRef.current) return;
    const dir = new THREE.Vector3().subVectors(lamp, tgt);
    const len = dir.length();
    beamRef.current.position.copy(tgt).addScaledVector(dir, 0.5);
    beamRef.current.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    beamRef.current.scale.set(1, len, 1);
  }, [lamp, tgt]);

  const facing = Math.atan2(tgt.x - lamp.x, tgt.z - lamp.z);

  return (
    <group>
      <mesh position={[position[0], height / 2, position[2]]}>
        <cylinderGeometry args={[0.12, 0.22, height, 8]} />
        <meshStandardMaterial color="#20241d" metalness={0.5} roughness={0.6} />
      </mesh>
      <group position={lamp} rotation={[0, facing, 0]}>
        <mesh rotation={[-0.5, 0, 0]}>
          <boxGeometry args={[2.4, 1.2, 0.25]} />
          <meshStandardMaterial color="#fffdf0" emissive="#fff8d6" emissiveIntensity={4} />
        </mesh>
      </group>
      <primitive object={targetObj} />
      <spotLight
        position={lamp}
        target={targetObj}
        angle={0.55}
        penumbra={0.7}
        intensity={intensity}
        distance={60}
        decay={1.7}
        color="#fff6dd"
        castShadow={castShadow}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      {beam && (
        <mesh ref={beamRef}>
          <cylinderGeometry args={[0.5, 4.5, 1, 32, 1, true]} />
          <meshBasicMaterial
            color="#f4ffe0"
            transparent
            opacity={0.016}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
}

// Tiered stands with a crowd of tiny figures (one InstancedMesh = one draw call)
export function Stands({ width, depth, gap = 4, tiers = 4, crowd = 260, seed = 1 }) {
  const crowdRef = useRef();
  const sides = useMemo(
    () => [
      // Behind the pitch and on both ends; none on the camera side (+z),
      // so nothing blocks the view of the players.
      { pos: [0, 0, -(depth / 2 + gap)], rot: 0, len: width + 6 },
      { pos: [-(width / 2 + gap), 0, 0], rot: Math.PI / 2, len: depth + 4 },
      { pos: [width / 2 + gap, 0, 0], rot: -Math.PI / 2, len: depth + 4 },
    ],
    [width, depth, gap]
  );

  useLayoutEffect(() => {
    const mesh = crowdRef.current;
    if (!mesh || crowd === 0) return;
    let s = seed;
    const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647); // deterministic
    const palette = ['#2a3226', '#3a2a24', '#1f2a3a', '#c6ff2e', '#3b3b3b', '#47302a', '#283828'];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const color = new THREE.Color();
    for (let i = 0; i < crowd; i++) {
      const side = sides[i % sides.length];
      const tier = Math.floor(rand() * tiers);
      const along = (rand() - 0.5) * side.len;
      const out = tier * 1.1 + 0.6;
      const local = new THREE.Vector3(along, 0.95 + tier * 0.75, -out);
      local.applyAxisAngle(new THREE.Vector3(0, 1, 0), side.rot);
      local.add(new THREE.Vector3(...side.pos));
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), side.rot);
      m.compose(local, q, new THREE.Vector3(1, 0.8 + rand() * 0.4, 1));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, color.set(palette[Math.floor(rand() * palette.length)]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [sides, tiers, crowd, seed]);

  return (
    <group>
      {sides.map((side, i) => (
        <group key={i} position={side.pos} rotation={[0, side.rot, 0]}>
          {Array.from({ length: tiers }, (_, t) => (
            <mesh key={t} position={[0, 0.3 + t * 0.75, -(t * 1.1 + 0.6)]} receiveShadow>
              <boxGeometry args={[side.len, 0.6 + t * 1.5, 1.1]} />
              <meshStandardMaterial color="#121511" roughness={0.95} />
            </mesh>
          ))}
          {/* LED advertising board along the front of the stand */}
          <mesh position={[0, 0.32, 0.2]}>
            <boxGeometry args={[side.len * 0.7, 0.22, 0.05]} />
            <meshStandardMaterial color="#0b0d09" emissive="#c6ff2e" emissiveIntensity={0.06} />
          </mesh>
        </group>
      ))}
      {crowd > 0 && (
        <instancedMesh ref={crowdRef} args={[null, null, crowd]}>
          <capsuleGeometry args={[0.16, 0.35, 2, 6]} />
          <meshStandardMaterial roughness={0.9} />
        </instancedMesh>
      )}
    </group>
  );
}
