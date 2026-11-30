// Sports equipment held in the athlete's hand. The hand's -Y axis points
// along the forearm, so equipment extends downwards from the grip.

export function CricketBat() {
  return (
    <group rotation={[0.25, 0, 0]}>
      {/* grip */}
      <mesh position={[0, -0.12, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.26, 8]} />
        <meshStandardMaterial color="#1b1b1b" roughness={0.9} />
      </mesh>
      {/* blade */}
      <mesh position={[0, -0.58, 0.01]} castShadow>
        <boxGeometry args={[0.1, 0.68, 0.045]} />
        <meshStandardMaterial color="#e8d3a2" roughness={0.6} />
      </mesh>
    </group>
  );
}

// Tennis racket: handle + oval frame + see-through strings
export function TennisRacket() {
  return (
    <group rotation={[0.1, 0, 0]}>
      <mesh position={[0, -0.12, 0]}>
        <cylinderGeometry args={[0.016, 0.018, 0.24, 8]} />
        <meshStandardMaterial color="#111" roughness={0.8} />
      </mesh>
      <group position={[0, -0.42, 0]} scale={[0.78, 1, 1]}>
        {/* torus/circle lie in the XY plane: the strings face forward (+Z) */}
        <mesh castShadow>
          <torusGeometry args={[0.14, 0.012, 8, 28]} />
          <meshStandardMaterial color="#d7ff3a" emissive="#5b7a00" emissiveIntensity={0.4} roughness={0.4} />
        </mesh>
        <mesh>
          <circleGeometry args={[0.135, 24]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.18} side={2} />
        </mesh>
      </group>
    </group>
  );
}

export function PickleballPaddle() {
  return (
    <group rotation={[0.1, 0, 0]}>
      <mesh position={[0, -0.08, 0]}>
        <cylinderGeometry args={[0.017, 0.017, 0.14, 8]} />
        <meshStandardMaterial color="#222" roughness={0.8} />
      </mesh>
      {/* a flat disc turned to face forward (+Z), a bit taller than wide */}
      <mesh position={[0, -0.28, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow scale={[1, 1, 1.15]}>
        <cylinderGeometry args={[0.11, 0.11, 0.018, 20]} />
        <meshStandardMaterial color="#14b8a6" roughness={0.35} />
      </mesh>
    </group>
  );
}

// Small ball shown in the bowler's hand before release
export function HeldBall({ visibleRef }) {
  return (
    <mesh ref={visibleRef} position={[0, -0.06, 0.03]}>
      <sphereGeometry args={[0.07, 12, 10]} />
      <meshStandardMaterial color="#c81e1e" roughness={0.35} />
    </mesh>
  );
}
