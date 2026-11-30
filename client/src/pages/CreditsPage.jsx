import { PHOTO_CREDITS } from '../lib/photoCredits.js';
import Reveal from '../components/Reveal.jsx';

// Attribution for the demo venue photos. CC BY / CC BY-SA licences require
// crediting the author and licence with a link to the source.
export default function CreditsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-fg">Photo credits</h1>
      <p className="mt-2 text-muted">
        Demo venue photos are from Wikimedia Commons and used under their free licences. Thank you to the photographers.
      </p>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {PHOTO_CREDITS.map((photo, i) => (
          <Reveal as="li" key={photo.url} delay={(i % 2) * 80}>
            <figure className="flex gap-4 rounded-2xl border border-line bg-surface p-3 shadow-card">
              <img src={photo.url} alt={photo.description} loading="lazy" className="size-24 shrink-0 rounded-xl object-cover" />
              <figcaption className="min-w-0 text-sm">
                <p className="font-semibold text-fg">{photo.description}</p>
                <p className="mt-1 text-muted">by {photo.author}</p>
                <p className="mt-1 text-subtle">{photo.license}</p>
                <a href={photo.source} target="_blank" rel="noreferrer" className="mt-1 inline-block font-medium text-link hover:underline">
                  Source ↗
                </a>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </ul>
    </div>
  );
}
