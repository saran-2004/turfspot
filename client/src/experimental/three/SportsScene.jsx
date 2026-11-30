import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import FootballArena, { footballCamera } from './arenas/FootballArena.jsx';
import CricketArena, { cricketCamera } from './arenas/CricketArena.jsx';
import TennisArena, { tennisCamera } from './arenas/TennisArena.jsx';
import PickleballArena, { pickleballCamera } from './arenas/PickleballArena.jsx';

// The hero's 3D stadium. Shows one sport's arena at a time; switching sport
// swaps the arena and flies the camera in (HeroScene fades between them).
//
// This file (and Three.js) is lazy-loaded by HeroScene, so it never slows
// down the first paint of the page.

export const ARENAS = {
  FOOTBALL: { Arena: FootballArena, camera: footballCamera },
  CRICKET: { Arena: CricketArena, camera: cricketCamera },
  TENNIS: { Arena: TennisArena, camera: tennisCamera },
  PICKLEBALL: { Arena: PickleballArena, camera: pickleballCamera },
};

// Mouse position over the whole window (-1..1). The hero text and search sit
// on top of the canvas, so the canvas itself rarely receives pointer events.
const mouse = { x: 0, y: 0 };
function useWindowMouse(enabled) {
  useEffect(() => {
    if (!enabled) return;
    const onMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [enabled]);
}

// Camera: eases in from further back whenever the sport changes, then drifts
// slowly (like a broadcast camera on a crane) and leans a little towards the mouse.
function CameraRig({ config, animate }) {
  useWindowMouse(animate);
  const { camera, size } = useThree();

  // On wide screens the headline sits on the left, so shift the picture right
  // (setViewOffset moves the image without changing the perspective).
  useEffect(() => {
    if (size.width / size.height > 1.25) {
      camera.setViewOffset(size.width, size.height, -size.width * 0.2, 0, size.width, size.height);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
  }, [camera, size]);
  const target = useMemo(() => new THREE.Vector3(...config.target), [config]);
  // Portrait phones see a narrow slice of the scene: pull the camera back so
  // the whole arena (and its players) fits behind the text.
  const portrait = size.width / size.height < 0.9;
  const base = useMemo(() => {
    const pos = new THREE.Vector3(...config.position);
    return portrait ? pos.sub(target).multiplyScalar(1.75).add(target) : pos;
  }, [config, target, portrait]);
  const start = useRef(0);
  const look = useRef(new THREE.Vector3());

  // New sport: jump back and up, then glide in (no fly-in with reduced motion)
  useEffect(() => {
    if (animate) camera.position.copy(base).multiplyScalar(1.35).add(new THREE.Vector3(0, 2, 0));
    else camera.position.copy(base);
    look.current.copy(target);
    camera.lookAt(target);
    start.current = -1; // set on the next frame from the clock
  }, [base, target, camera, animate]);

  useFrame(({ clock }, delta) => {
    if (start.current === -1) start.current = clock.elapsedTime;
    const t = clock.elapsedTime;
    const drift = animate
      ? new THREE.Vector3(Math.sin(t * 0.13) * 1.6 + mouse.x * 1.4, Math.sin(t * 0.21) * 0.35 + mouse.y * 0.7, Math.cos(t * 0.11) * 0.8)
      : new THREE.Vector3();
    const goal = base.clone().add(drift);
    // Frame-rate independent smoothing: faster during the fly-in
    const flying = t - start.current < 2;
    const k = 1 - Math.exp(-delta * (flying ? 2.2 : 1.2));
    camera.position.lerp(goal, k);
    look.current.lerp(target, k);
    camera.lookAt(look.current);
  });
  return null;
}

export default function SportsScene({ sport, lite, animate, onReady }) {
  const { Arena, camera } = ARENAS[sport] ?? ARENAS.FOOTBALL;
  const containerRef = useRef(null);
  const [visible, setVisible] = useState(true);
  const shadows = !lite;

  // Don't render frames while the hero is scrolled out of view
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // With "reduce motion" we render a single still frame (frameloop 'demand')
  const frameloop = !visible ? 'never' : animate ? 'always' : 'demand';

  return (
    <div ref={containerRef} className="size-full">
      <Canvas
        shadows={shadows ? 'soft' : false}
        dpr={lite ? [1, 1.25] : [1, 1.75]}
        frameloop={frameloop}
        camera={{ fov: 40, near: 0.5, far: 140, position: camera.position }}
        gl={{ antialias: !lite, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 0.95;
          onReady?.();
        }}
      >
        <color attach="background" args={['#060706']} />
        <fog attach="fog" args={['#060706', 28, 75]} />
        {/* Night sky ambience: cool fill from above, dark bounce from the ground */}
        <hemisphereLight args={['#2a3550', '#0b130b', 0.55]} />
        <ambientLight intensity={0.12} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
          <planeGeometry args={[220, 220]} />
          <meshStandardMaterial color="#0a0d09" roughness={1} />
        </mesh>

        <Arena key={sport} lite={lite} shadows={shadows} />
        <CameraRig config={camera} animate={animate} />
      </Canvas>
    </div>
  );
}
