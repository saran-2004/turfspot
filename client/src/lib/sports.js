import { PHOTO_CREDITS } from './photoCredits.js';

// Must match the Sport enum in server/prisma/schema.prisma.
//
// featured: sports that rotate in the home hero and get a thumbnail.
// hero:     the large hero photo (1280 px, real players where available),
//           `focus` = CSS object-position so the action stays in frame.
// photo:    smaller photo used on cards/thumbnails.
// cover:    gradient shown behind a card while its photo loads (or if it has none).
const photo = (match) => PHOTO_CREDITS.find((p) => p.description.toLowerCase().includes(match))?.url;
const hero1280 = (url) => url?.replace('/960px-', '/1280px-');

export const SPORTS = [
  {
    value: 'FOOTBALL', label: 'Football', featured: true,
    hero: photo('floodlit night match'), focus: '55% 45%',
    photo: photo('night match on an artificial'),
    place: 'Edappally, Kochi', session: '7-a-side · floodlit · 6 AM to midnight',
    tagline: 'Floodlit 5s and 7s on FIFA-grade turf',
    cover: 'from-forest-600 to-forest-900',
  },
  {
    value: 'CRICKET', label: 'Cricket', featured: true,
    hero: photo('bowler in delivery stride'), focus: '50% 40%',
    photo: photo('practice nets'),
    place: 'Sarjapur Road, Bengaluru', session: 'Box cricket & nets · bowling machine',
    tagline: 'Box cricket and practice nets',
    cover: 'from-clay to-brand-800',
  },
  {
    value: 'TENNIS', label: 'Tennis', featured: true,
    // No freely licensed photo of everyday (non-pro) players was found; court only.
    hero: hero1280(photo('blue hard tennis')), focus: '60% 55%',
    photo: photo('blue hard tennis'),
    place: 'HSR Layout, Bengaluru', session: 'Hard courts · lit for evening play',
    tagline: 'Hard courts, lit for evening rallies',
    cover: 'from-sky-700 to-forest-900',
  },
  {
    value: 'PICKLEBALL', label: 'Pickleball', featured: true,
    hero: photo('rallying on an outdoor pickleball'), focus: '62% 55%',
    photo: photo('indoor pickleball'),
    place: 'HSR Layout, Bengaluru', session: 'Doubles courts · paddles on loan',
    tagline: 'Quick games on fast courts',
    cover: 'from-sage-500 to-forest-800',
  },
  { value: 'BADMINTON', label: 'Badminton', cover: 'from-forest-500 to-forest-900', photo: photo('badminton') },
  { value: 'BASKETBALL', label: 'Basketball', cover: 'from-brand-600 to-brand-900', photo: photo('basketball') },
  { value: 'VOLLEYBALL', label: 'Volleyball', cover: 'from-sage-400 to-clay', photo: photo('volleyball') },
];

export const FEATURED_SPORTS = SPORTS.filter((s) => s.featured);

const BY_VALUE = Object.fromEntries(SPORTS.map((s) => [s.value, s]));

export function getSport(value) {
  return BY_VALUE[value?.toUpperCase()] ?? { value, label: value, cover: 'from-forest-600 to-forest-900' };
}
