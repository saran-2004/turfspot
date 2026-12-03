// Adds demo venues + courts so the frontend has something to search through.
//
// Run (in server/):  npm run seed:demo
//
// - Creates the demo accounts if they don't exist yet: owner@test.com (OWNER)
//   and player@test.com (PLAYER), password DEMO_PASSWORD (default test1234).
//   These are PUBLIC demo logins (the login page shows them), never real users.
// - All venues belong to the demo owner and are created APPROVED.
// - Safe to run again: venues that already exist (same owner + name) are skipped
//   (they only get the demo photos if they have no images yet).
// - Production database: only with ALLOW_DEMO_SEED=true (see DEPLOY.md).

import bcrypt from 'bcrypt';
import { prisma } from '../src/lib/prisma.js';
import { isProd } from '../src/lib/env.js';

const OWNER_EMAIL = process.env.SEED_OWNER_EMAIL ?? 'owner@test.com';
const PLAYER_EMAIL = process.env.SEED_PLAYER_EMAIL ?? 'player@test.com';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? 'test1234';

// Create the account if missing. Existing accounts are left exactly as they are.
async function ensureUser(email, name, role) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return existing;
  const user = await prisma.user.create({
    data: { email, name, role, passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10) },
  });
  console.log(`  👤 created ${role} ${email}`);
  return user;
}

// Demo photos: Wikimedia Commons, free licences (credits: client/src/lib/photoCredits.js)
const PHOTOS = {
  F4: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/DFC_5331_A_late-night_match_at_Klet_Kaeo_a_player_in_red_sprints_toward_goal_as_defenders_close_in_under_the_floodlights.jpg/960px-DFC_5331_A_late-night_match_at_Klet_Kaeo_a_player_in_red_sprints_toward_goal_as_defenders_close_in_under_the_floodlights.jpg', // Night match on an artificial turf pitch
  F1: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e7/DZ6_2354_Empty_bleachers_and_a_covered_grandstand_overlook_a_quiet_artificial-turf_sports_field_at_dusk.jpg/960px-DZ6_2354_Empty_bleachers_and_a_covered_grandstand_overlook_a_quiet_artificial-turf_sports_field_at_dusk.jpg', // Artificial turf field with a covered stand at dusk
  F2: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Five-a-Side_football_pitches%2C_Wembley_-_geograph.org.uk_-_2402018.jpg/960px-Five-a-Side_football_pitches%2C_Wembley_-_geograph.org.uk_-_2402018.jpg', // Caged five-a-side pitches
  C2: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/Buckhurst_Hill_Cricket_Club_cricket_practice_nets%2C_Essex%2C_England.jpg/960px-Buckhurst_Hill_Cricket_Club_cricket_practice_nets%2C_Essex%2C_England.jpg', // Cricket practice nets
  C1: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Bayford_Cricket_Club_cricket_nets%2C_Bayford%2C_Hertfordshire%2C_England.jpg/960px-Bayford_Cricket_Club_cricket_nets%2C_Bayford%2C_Hertfordshire%2C_England.jpg', // Cricket nets on a club ground
  B1: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Badminton_court_view.jpg/960px-Badminton_court_view.jpg', // Green badminton court with shuttlecocks
  T2: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Tennis_courts_at_Chapel_Hill_High_School.jpg/960px-Tennis_courts_at_Chapel_Hill_High_School.jpg', // Blue hard tennis courts
  T1: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cc/Hanes_Park_hard_surface_tennis_courts%2C_2026.jpg/960px-Hanes_Park_hard_surface_tennis_courts%2C_2026.jpg', // Tennis courts among trees
  P2: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Milwaukee_November_2022_34_%28Plankinton_Arcade_pickleball_court%29.jpg/960px-Milwaukee_November_2022_34_%28Plankinton_Arcade_pickleball_court%29.jpg', // Indoor pickleball court in an arcade
  P1: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Harry_B._Anderson_Tennis_Center_-_Pickleball_Courts_1-3.jpg/960px-Harry_B._Anderson_Tennis_Center_-_Pickleball_Courts_1-3.jpg', // Outdoor pickleball courts
  K1: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Empty_Courts_%2851185060136%29.jpg/960px-Empty_Courts_%2851185060136%29.jpg', // Outdoor basketball court with a mural
  V2: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Scioto_Audubon_-_Volleyball_Courts_1.jpg/960px-Scioto_Audubon_-_Volleyball_Courts_1.jpg', // Sand volleyball courts
};

// Prices are in PAISE (₹800 = 80000). images[0] is the card cover.
const VENUES = [
  {
    name: 'Kickoff Arena',
    images: [PHOTOS.F4, PHOTOS.F2],
    city: 'Kochi',
    address: 'Near Edappally Metro, Edappally, Kochi',
    description: 'Floodlit 5-a-side and 7-a-side turfs with FIFA-grade artificial grass.',
    amenities: ['Parking', 'Floodlights', 'Washroom', 'Drinking water'],
    openHour: 6,
    closeHour: 24,
    courts: [
      { name: '5-a-side Turf', sport: 'FOOTBALL', pricePerHour: 90000 },
      { name: '7-a-side Turf', sport: 'FOOTBALL', pricePerHour: 140000 },
    ],
  },
  {
    name: 'Shuttle Hub',
    images: [PHOTOS.B1],
    city: 'Kochi',
    address: 'Panampilly Nagar, Kochi',
    description: 'Indoor wooden badminton courts with BWF-approved mats.',
    amenities: ['Parking', 'Changing room', 'Racket rental', 'Air conditioned'],
    openHour: 5,
    closeHour: 23,
    courts: [
      { name: 'Court 1', sport: 'BADMINTON', pricePerHour: 40000 },
      { name: 'Court 2', sport: 'BADMINTON', pricePerHour: 40000 },
      { name: 'Court 3', sport: 'BADMINTON', pricePerHour: 45000 },
    ],
  },
  {
    name: 'Boundary Line Cricket Ground',
    images: [PHOTOS.C2, PHOTOS.C1],
    city: 'Bengaluru',
    address: 'Sarjapur Road, Bengaluru',
    description: 'Box cricket and full-length nets with bowling machine.',
    amenities: ['Parking', 'Floodlights', 'Washroom', 'Equipment rental'],
    openHour: 6,
    closeHour: 23,
    courts: [
      { name: 'Box Cricket', sport: 'CRICKET', pricePerHour: 120000 },
      { name: 'Practice Nets', sport: 'CRICKET', pricePerHour: 60000 },
    ],
  },
  {
    name: 'Smash Point Sports Centre',
    images: [PHOTOS.P2, PHOTOS.T2, PHOTOS.P1, PHOTOS.T1],
    city: 'Bengaluru',
    address: 'HSR Layout Sector 2, Bengaluru',
    description: 'Multi-sport centre: tennis, pickleball and badminton under one roof.',
    amenities: ['Parking', 'Cafe', 'Washroom', 'Coaching'],
    openHour: 6,
    closeHour: 22,
    courts: [
      { name: 'Tennis Court (hard)', sport: 'TENNIS', pricePerHour: 70000 },
      { name: 'Pickleball Court A', sport: 'PICKLEBALL', pricePerHour: 50000 },
      { name: 'Pickleball Court B', sport: 'PICKLEBALL', pricePerHour: 50000 },
      { name: 'Badminton Court', sport: 'BADMINTON', pricePerHour: 45000 },
    ],
  },
  {
    name: 'Hoops Factory',
    images: [PHOTOS.K1],
    city: 'Bengaluru',
    address: 'Indiranagar 100 Feet Road, Bengaluru',
    description: 'Full-size outdoor basketball court with glass backboards.',
    amenities: ['Floodlights', 'Washroom', 'Drinking water'],
    openHour: 6,
    closeHour: 22,
    courts: [{ name: 'Full Court', sport: 'BASKETBALL', pricePerHour: 80000 }],
  },
  {
    name: 'Marina Turf Club',
    images: [PHOTOS.F1, PHOTOS.V2],
    city: 'Chennai',
    address: 'Besant Nagar, Chennai',
    description: 'Football turf and beach-style volleyball court near Elliot’s Beach.',
    amenities: ['Parking', 'Floodlights', 'Washroom', 'Showers'],
    openHour: 6,
    closeHour: 23,
    courts: [
      { name: 'Main Turf', sport: 'FOOTBALL', pricePerHour: 110000 },
      { name: 'Sand Volleyball', sport: 'VOLLEYBALL', pricePerHour: 50000 },
    ],
  },
  {
    name: 'Velachery Sports Park',
    images: [PHOTOS.C1, PHOTOS.B1],
    city: 'Chennai',
    address: 'Velachery Main Road, Chennai',
    description: 'Cricket nets and badminton courts, open early for morning players.',
    amenities: ['Parking', 'Washroom', 'Cafe'],
    openHour: 5,
    closeHour: 22,
    courts: [
      { name: 'Cricket Nets', sport: 'CRICKET', pricePerHour: 55000 },
      { name: 'Badminton Court 1', sport: 'BADMINTON', pricePerHour: 35000 },
    ],
  },
  {
    name: 'Rockfort Sports Arena',
    images: [PHOTOS.F2, PHOTOS.B1],
    city: 'Tiruchirappalli',
    address: 'Thillai Nagar, Trichy',
    description: 'Badminton and box cricket in the heart of Trichy.',
    amenities: ['Parking', 'Floodlights', 'Washroom'],
    openHour: 6,
    closeHour: 23,
    courts: [
      { name: 'Box Cricket', sport: 'CRICKET', pricePerHour: 90000 },
      { name: 'Badminton Court', sport: 'BADMINTON', pricePerHour: 30000 },
    ],
  },
];

// Demo court details (standard regulation sizes) and house rules.
// Only DEMO data: real owners type their own in the venue editor.
const COURT_DETAILS = {
  FOOTBALL: (name) => ({
    surface: 'Artificial grass (FIFA Quality Pro)',
    size: /7/.test(name) ? '150 ft × 90 ft' : '100 ft × 60 ft',
  }),
  CRICKET: (name) =>
    /net/i.test(name)
      ? { surface: 'Matting wicket on artificial turf', size: '66 ft net lane' }
      : { surface: 'Artificial turf with matting pitch', size: '90 ft × 60 ft' },
  BADMINTON: () => ({ surface: 'Synthetic mat on wooden floor', size: '44 ft × 20 ft' }),
  TENNIS: () => ({ surface: 'Acrylic hard court', size: '78 ft × 36 ft' }),
  PICKLEBALL: () => ({ surface: 'Acrylic hard court', size: '44 ft × 20 ft' }),
  BASKETBALL: () => ({ surface: 'Acrylic-coated concrete', size: '94 ft × 50 ft' }),
  VOLLEYBALL: () => ({ surface: 'Beach sand', size: '59 ft × 29.5 ft' }),
};
const courtDetails = (court) => COURT_DETAILS[court.sport]?.(court.name) ?? {};

function demoRules(sports) {
  const rules = ['Please arrive 10 minutes before your slot.'];
  if (sports.includes('FOOTBALL')) rules.push('Turf shoes or moulded studs only. No metal studs.');
  if (sports.some((s) => ['BADMINTON', 'TENNIS', 'PICKLEBALL', 'BASKETBALL'].includes(s))) {
    rules.push('Non-marking sports shoes only on the courts.');
  }
  rules.push('Bring your own racket, bat or ball. Bibs are free at the front desk.');
  rules.push('No food, smoking or glass bottles on the playing area.');
  return rules;
}

async function main() {
  if (isProd && process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Refusing to seed in production. Set ALLOW_DEMO_SEED=true if you really mean it.');
  }

  const owner = await ensureUser(OWNER_EMAIL, 'Turf Owner', 'OWNER');
  await ensureUser(PLAYER_EMAIL, 'Test Player', 'PLAYER');
  if (owner.role !== 'OWNER') throw new Error(`${OWNER_EMAIL} exists but is not an OWNER.`);

  let created = 0;
  let photosAdded = 0;
  let detailsAdded = 0;
  for (const { courts, ...venue } of VENUES) {
    const exists = await prisma.venue.findFirst({
      where: { ownerId: owner.id, name: venue.name },
      include: { courts: true },
    });
    if (exists) {
      // Fill the newer optional fields once, only where they are still empty
      let filled = false;
      if (exists.rules.length === 0) {
        await prisma.venue.update({ where: { id: exists.id }, data: { rules: demoRules(courts.map((c) => c.sport)) } });
        filled = true;
      }
      for (const c of exists.courts.filter((c) => !c.surface && !c.size)) {
        await prisma.court.update({ where: { id: c.id }, data: courtDetails(c) });
        filled = true;
      }
      if (filled) detailsAdded++;

      // Venues seeded before photos existed: add the photos once (never overwrite an owner's own)
      if (exists.images.length === 0 && venue.images.length > 0) {
        await prisma.venue.update({ where: { id: exists.id }, data: { images: venue.images } });
        photosAdded++;
        console.log(`  🖼️  ${venue.name} (added ${venue.images.length} photo${venue.images.length > 1 ? 's' : ''})`);
      } else {
        console.log(`  ⏭️  ${venue.name} (already exists)`);
      }
      continue;
    }
    await prisma.venue.create({
      data: {
        ...venue,
        rules: demoRules(courts.map((c) => c.sport)),
        ownerId: owner.id,
        isApproved: true,
        courts: { create: courts.map((c) => ({ ...c, ...courtDetails(c) })) },
      },
    });
    created++;
    console.log(`  ✅ ${venue.name}, ${venue.city} (${courts.length} court${courts.length > 1 ? 's' : ''})`);
  }
  console.log(`\nDone: ${created} venue(s) created, photos added to ${photosAdded}, court details/rules added to ${detailsAdded} existing venue(s).`);
}

try {
  await main();
} catch (err) {
  console.error('❌', err.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
