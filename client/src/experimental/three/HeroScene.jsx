import { Component, Suspense, lazy, useEffect, useState } from 'react';
import { getSport } from '../../lib/sports.js';

// Hero 3D wrapper. Decides HOW to show the stadium:
//   - no WebGL (old device / disabled GPU)  -> a real photo of the sport instead
//   - small screen or few CPU cores         -> "lite" scene (fewer players, no shadows/crowd)
//   - "reduce motion" setting               -> a still 3D frame, no animation
// and lazy-loads the 3D code (Three.js) in its own chunk, so the page,
// navbar and booking search work before (and without) it.
const SportsScene = lazy(() => import('./SportsScene.jsx'));

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

const isLiteDevice = () =>
  window.matchMedia('(max-width: 767px)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Photo of the sport, darkened, used while loading and if 3D isn't possible
function PhotoBackdrop({ sport, dim = true }) {
  const photo = getSport(sport).photo;
  return (
    <div className="absolute inset-0" aria-hidden="true">
      {photo && <img src={photo} alt="" className="size-full object-cover" />}
      <div className={`absolute inset-0 ${dim ? 'bg-black/55' : 'bg-black/35'}`} />
    </div>
  );
}

// If the 3D canvas throws (WebGL context lost, driver bug), keep the page alive
class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.warn('3D hero disabled:', error.message);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default function HeroScene({ sport }) {
  const [webgl] = useState(hasWebGL);
  const [lite] = useState(isLiteDevice);
  const [animate] = useState(() => !prefersReducedMotion());

  // Smooth sport switch: fade out, swap the arena, fade back in
  const [shown, setShown] = useState(sport);
  const [fading, setFading] = useState(false);
  useEffect(() => {
    if (sport === shown) return;
    setFading(true);
    const id = setTimeout(() => {
      setShown(sport);
      setFading(false);
    }, 380);
    return () => clearTimeout(id);
  }, [sport, shown]);

  const fallback = <PhotoBackdrop sport={shown} dim={false} />;
  if (!webgl) return fallback;

  return (
    <div
      className={`absolute inset-0 transition-opacity duration-[380ms] ease-out ${fading ? 'opacity-0' : 'opacity-100'}`}
      role="img"
      aria-label={`Animated 3D ${getSport(shown).label.toLowerCase()} scene with players under stadium floodlights`}
    >
      <SceneBoundary fallback={fallback}>
        <Suspense fallback={<PhotoBackdrop sport={shown} />}>
          <SportsScene sport={shown} lite={lite} animate={animate} />
        </Suspense>
      </SceneBoundary>
    </div>
  );
}
