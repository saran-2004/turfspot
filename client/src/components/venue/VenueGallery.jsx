import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import { getSport } from '../../lib/sports.js';
import SportIcon from '../SportIcon.jsx';

// Airbnb-style gallery: 1 large photo + 2 stacked on the right (laptops),
// one photo on phones. Photos zoom slightly on hover. "View all photos"
// (or clicking any photo) opens a full-screen viewer.
// Broken photo links are dropped; no photos -> a sport-coloured placeholder.
export default function VenueGallery({ images, sport, name }) {
  const [failed, setFailed] = useState([]);
  const [viewerAt, setViewerAt] = useState(null); // index of the photo open in the viewer
  const photos = images.filter((src) => !failed.includes(src));
  const cover = getSport(sport).cover;
  const drop = (src) => setFailed((f) => [...f, src]);

  if (photos.length === 0) {
    return (
      <div className={`flex aspect-[16/7] items-center justify-center rounded-3xl bg-gradient-to-br ${cover}`}>
        <SportIcon sport={sport} className="size-16 text-white/70" />
      </div>
    );
  }

  const [main, ...rest] = photos;
  const side = rest.slice(0, 2);

  const tile = { total: photos.length, name, cover, onOpen: setViewerAt, onError: drop };

  return (
    <>
      <div className={`relative grid gap-2 overflow-hidden rounded-3xl ${side.length ? 'md:grid-cols-[2fr_1fr]' : ''}`}>
        <Tile {...tile} src={main} index={0} className="aspect-[16/10] md:aspect-auto md:h-[min(28rem,52vh)]" />
        {side.length > 0 && (
          <div className={`hidden gap-2 md:grid md:h-[min(28rem,52vh)] ${side.length === 2 ? 'md:grid-rows-2' : ''}`}>
            {side.map((src, i) => (
              <Tile key={src} {...tile} src={src} index={i + 1} />
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => setViewerAt(0)}
          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg border border-black/10 bg-white/95 px-3 py-1.5 text-sm font-semibold text-fg shadow-card backdrop-blur transition hover:bg-white"
        >
          <Images className="size-4" aria-hidden="true" />
          {photos.length > 1 ? `View all ${photos.length} photos` : 'View photo'}
        </button>
      </div>

      {viewerAt !== null && <PhotoViewer photos={photos} start={viewerAt} name={name} onClose={() => setViewerAt(null)} />}
    </>
  );
}

function Tile({ src, index, total, name, cover, onOpen, onError, className = '' }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(index)}
      className={`group relative overflow-hidden bg-gradient-to-br ${cover} ${className}`}
      aria-label={`Open photo ${index + 1} of ${total}`}
    >
      <img
        src={src}
        alt={index === 0 ? name : ''}
        onError={() => onError(src)}
        className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
      />
      <span className="absolute inset-0 bg-black/0 transition group-hover:bg-black/10" />
    </button>
  );
}

// Full-screen viewer: arrows / keyboard (← → Esc), photo counter, thumbnails.
function PhotoViewer({ photos, start, name, onClose }) {
  const [index, setIndex] = useState(start);
  const closeRef = useRef(null);
  const go = (step) => setIndex((i) => (i + step + photos.length) % photos.length);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % photos.length);
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + photos.length) % photos.length);
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // no page scrolling behind the viewer
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, photos.length]);

  return (
    <div role="dialog" aria-modal="true" aria-label={`${name} photos`} className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white">
      <div className="flex items-center justify-between px-4 py-3 sm:px-6">
        <p className="text-sm font-medium tabular-nums">{index + 1} / {photos.length}</p>
        <button ref={closeRef} type="button" onClick={onClose} className="grid size-10 place-items-center rounded-full hover:bg-white/10" aria-label="Close photos">
          <X className="size-6" />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-16">
        <img src={photos[index]} alt={`${name}, photo ${index + 1}`} className="max-h-full max-w-full rounded-lg object-contain" />
        {photos.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} className="absolute left-2 grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:left-4" aria-label="Previous photo">
              <ChevronLeft className="size-6" />
            </button>
            <button type="button" onClick={() => go(1)} className="absolute right-2 grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:right-4" aria-label="Next photo">
              <ChevronRight className="size-6" />
            </button>
          </>
        )}
      </div>

      {photos.length > 1 && (
        <div className="flex justify-center gap-2 overflow-x-auto px-4 py-4">
          {photos.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Photo ${i + 1}`}
              aria-current={i === index}
              className={`h-14 w-20 shrink-0 overflow-hidden rounded-md ring-2 transition ${i === index ? 'ring-white' : 'opacity-60 ring-transparent hover:opacity-100'}`}
            >
              <img src={src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
