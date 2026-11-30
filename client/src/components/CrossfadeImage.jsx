import { useEffect, useRef, useState } from 'react';

// An image that never goes blank when its `src` changes.
//
// How it avoids the "image disappears" problem:
//   1. Every image is a LAYER stacked in the same box. The current layer stays
//      fully visible until the next one is ready.
//   2. A new src is PRELOADED and DECODED off-screen first (new Image() +
//      img.decode()), so it can paint instantly. Only then is it added on top
//      and faded in.
//   3. Old layers are removed only after the new one has finished fading in.
//   4. Underneath everything there's a coloured backdrop (`placeholder`), so even
//      before the very first photo loads, or if a URL is broken, it's never empty.
//
// kenBurns: slow zoom/drift on each photo while it's shown.
export default function CrossfadeImage({
  src,
  alt = '',
  focus = '50% 50%',
  kenBurns = false,
  duration = 900,
  className = '',
  imgClassName = '',
  placeholder,
  priority = false,
  onShown, // called with the src once that image is actually visible
}) {
  const [layers, setLayers] = useState(() => (src ? [{ src, focus, id: 0, visible: true }] : []));
  const nextId = useRef(1);
  const latest = useRef(src);

  // When a layer has finished fading in (and is still the top one), drop the ones under it
  const handleShown = (id) =>
    setLayers((ls) => (ls.at(-1)?.id === id && ls.at(-1).visible ? ls.filter((l) => l.id === id) : ls));

  useEffect(() => {
    latest.current = src;
    // No photo (e.g. a venue without images): clear the layers so the placeholder
    // shows, instead of leaving the previous item's photo on screen
    if (!src) {
      setLayers([]);
      return;
    }
    if (layers.at(-1)?.src === src) return;

    let cancelled = false;
    const img = new Image();
    img.src = src;
    // decode() resolves once the image can be painted without a flash; if it fails
    // (broken URL), we simply keep showing the current layer.
    img
      .decode()
      .then(() => {
        // Ignore if another change happened meanwhile (user hovered something else)
        if (cancelled || latest.current !== src) return;
        const id = nextId.current++;
        setLayers((ls) => [...ls, { src, focus, id, visible: false }]);
        // Next frame: make it visible, so the CSS opacity transition runs
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, visible: true } : l)));
            onShown?.(src);
          })
        );
        // Safety net: clean up old layers even if transitionend never fires
        setTimeout(() => handleShown(id), duration + 200);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {placeholder}
      {layers.map((layer, i) => (
        <div
          key={layer.id}
          className="absolute inset-0 transition-opacity ease-out"
          style={{ opacity: layer.visible ? 1 : 0, transitionDuration: `${duration}ms` }}
          onTransitionEnd={(e) => e.propertyName === 'opacity' && layer.visible && handleShown(layer.id)}
        >
          <img
            src={layer.src}
            alt={i === layers.length - 1 ? alt : ''}
            decoding="async"
            fetchPriority={priority && layer.id === 0 ? 'high' : 'auto'}
            onLoad={layer.id === 0 ? () => onShown?.(layer.src) : undefined}
            className={`size-full object-cover ${kenBurns ? 'animate-kenburns' : ''} ${imgClassName}`}
            style={{ objectPosition: layer.focus, '--kb-x': layer.id % 2 ? '-1.5%' : '1.5%' }}
          />
        </div>
      ))}
    </div>
  );
}

// Warm up the browser cache for images we'll probably show next
export function preloadImages(urls) {
  urls.filter(Boolean).forEach((url) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  });
}
