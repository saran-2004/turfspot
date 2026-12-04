// End-to-end smoke test for bookings + payments (Steps 3-4) and the owner/admin dashboards (Step 6).
//
// How to run:
//   1. Start the API in one terminal:   npm run dev
//   2. In another terminal (in server/): npm run test:smoke
//
// It talks to the running server over HTTP, exactly like Thunder Client,
// and prints ✅ / ❌ for every check. Safe to run again and again: it picks
// free slots by itself and cancels what it books (cancelled/expired test
// bookings stay in the database as history).
//
// Passwords default to test1234. If yours differ, set them first (PowerShell):
//   $env:TEST_OWNER_PASSWORD="yourpassword"; npm run test:smoke

import { prisma } from '../src/lib/prisma.js';
import { todayIST, formatDate, addDays, slotStartTime } from '../src/lib/time.js';

const BASE = process.env.API_URL ?? 'http://localhost:5000/api';
// The test books one court of a venue that has ONLY that court, so "the venue
// disappears from search when the hour is booked" is a clean check.
// Set TEST_VENUE_ID + TEST_COURT_ID to choose one; otherwise pickTestCourt() uses
// Green Field Arena if it exists, else any approved venue of the owner with exactly
// one active court (e.g. the seeded "Hoops Factory" on a fresh database / in CI).
let COURT_ID = process.env.TEST_COURT_ID ?? 'cmwv3egwa0004v02dyx1zs983';
let VENUE_ID = process.env.TEST_VENUE_ID ?? 'cmwv2z8cb0002v02d33wguphs';
const PLAYER = {
  email: process.env.TEST_PLAYER_EMAIL ?? 'player@test.com',
  password: process.env.TEST_PLAYER_PASSWORD ?? 'test1234',
};
const OWNER = {
  email: process.env.TEST_OWNER_EMAIL ?? 'owner@test.com',
  password: process.env.TEST_OWNER_PASSWORD ?? 'test1234',
};
// Created with: npm run create:admin
const ADMIN = {
  email: process.env.TEST_ADMIN_EMAIL ?? 'admin@test.com',
  password: process.env.TEST_ADMIN_PASSWORD ?? 'test1234',
};

// ---------- tiny test helpers ----------

let passed = 0;
let failed = 0;

function check(name, ok, details) {
  if (ok) {
    passed++;
    console.log(`  ✅ ${name}`);
  } else {
    failed++;
    console.log(`  ❌ ${name}`);
    if (details !== undefined) console.log(`     got: ${JSON.stringify(details)}`);
  }
  return ok;
}

// Checks the HTTP status and shows the response body if it's wrong.
function expectStatus(name, res, status) {
  return check(`${name} → ${status}`, res.status === status, { status: res.status, body: res.data });
}

function section(title) {
  console.log(`\n${title}`);
}

// A logged-in "browser": remembers the auth cookie between requests, like Thunder Client.
function makeClient() {
  let cookie = '';
  return async function request(method, path, body) {
    const res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookies = res.headers.getSetCookie();
    if (setCookies.length) cookie = setCookies.map((c) => c.split(';')[0]).join('; ');
    const data = await res.json().catch(() => null);
    return { status: res.status, data };
  };
}

// First run of `count` consecutive free hours on a date (optionally only
// hours that pass `filter`). Returns { startHour, endHour, price } or null.
async function findFreeHours(api, date, count, filter = () => true) {
  const res = await api('GET', `/courts/${COURT_ID}/availability?date=${date}`);
  if (res.status !== 200) throw new Error(`availability failed: ${JSON.stringify(res.data)}`);
  const slots = res.data.slots;
  for (let i = 0; i + count <= slots.length; i++) {
    const run = slots.slice(i, i + count);
    if (run.every((s) => s.status === 'available' && filter(s.hour))) {
      return { startHour: run[0].hour, endHour: run[0].hour + count, price: run[0].price };
    }
  }
  return null;
}

// Search: is our test venue listed as free at this hour, and which hours does it list?
async function venueInSearch(api, date, hour) {
  const res = await api('GET', `/venues?date=${date}&hour=${hour}&limit=50`);
  const listed = res.data?.venues?.some((v) => v.id === VENUE_ID) ?? false;
  const all = await api('GET', `/venues?date=${date}&limit=50`);
  const slots = all.data?.venues?.find((v) => v.id === VENUE_ID)?.availableSlots ?? [];
  return { listed, hourInSlots: slots.includes(hour) };
}

async function slotStatus(api, date, hour) {
  const res = await api('GET', `/courts/${COURT_ID}/availability?date=${date}`);
  return res.data?.slots?.find((s) => s.hour === hour)?.status;
}

// Book -> order -> mock pay. Returns everything later checks need.
async function bookAndGetPayment(api, date, range) {
  const booking = await api('POST', '/bookings', { courtId: COURT_ID, date, ...range });
  expectStatus(`book ${date} ${range.startHour}:00-${range.endHour}:00`, booking, 201);
  const bookingId = booking.data?.booking?.id;
  const order = await api('POST', '/payments/order', { bookingId });
  expectStatus('create payment order', order, 200);
  const orderId = order.data?.order?.id;
  const pay = await api('POST', '/payments/mock-pay', { orderId });
  expectStatus('mock pay', pay, 200);
  return { bookingId, orderId, booking: booking.data?.booking, order: order.data, payment: pay.data };
}

const verifyBody = (p) => ({
  razorpay_order_id: p.razorpay_order_id,
  razorpay_payment_id: p.razorpay_payment_id,
  razorpay_signature: p.razorpay_signature,
});

// ---------- the tests ----------

async function pickTestCourt(owner) {
  if (process.env.TEST_COURT_ID && process.env.TEST_VENUE_ID) return true;
  const mine = (await owner('GET', '/venues/mine')).data?.venues ?? [];
  const activeCourts = (v) => v.courts.filter((c) => c.isActive);
  const suitable = (v) => v.isApproved && activeCourts(v).length === 1;
  const venue = mine.find((v) => v.id === VENUE_ID && suitable(v)) ?? mine.find(suitable);
  if (!check('found an approved venue with exactly one active court', Boolean(venue))) {
    console.log('  Run "npm run seed:demo" first, or set TEST_VENUE_ID and TEST_COURT_ID.');
    return false;
  }
  VENUE_ID = venue.id;
  COURT_ID = activeCourts(venue)[0].id;
  console.log(`  ℹ testing with ${venue.name} / ${activeCourts(venue)[0].name}`);
  return true;
}

async function main() {
  const health = await fetch(`${BASE}/health`).catch(() => null);
  if (!health?.ok) {
    console.log(`❌ The API isn't running at ${BASE}. Start it with "npm run dev" first.`);
    process.exitCode = 1;
    return;
  }

  const player = makeClient();
  const owner = makeClient();

  section('Setup');
  const p = await player('POST', '/auth/login', PLAYER);
  const o = await owner('POST', '/auth/login', OWNER);
  expectStatus(`log in as ${PLAYER.email}`, p, 200);
  expectStatus(`log in as ${OWNER.email}`, o, 200);
  if (p.status !== 200 || o.status !== 200) {
    console.log('\nCan\'t continue without both logins. Check the passwords (see the top of this file).');
    process.exitCode = 1;
    return;
  }

  if (!(await pickTestCourt(owner))) {
    process.exitCode = 1;
    return;
  }

  const futureDate = formatDate(addDays(todayIST(), 3));

  // ---- Part A: pay for a booking ----
  section(`Part A: book and pay (${futureDate})`);
  const rangeA = await findFreeHours(player, futureDate, 2);
  if (!check('found 2 free hours in a row', Boolean(rangeA))) return;

  const before = await venueInSearch(player, futureDate, rangeA.startHour);
  check('search by date+hour lists the venue while the hour is free', before.listed && before.hourInSlots, before);

  const a = await bookAndGetPayment(player, futureDate, rangeA);
  check('booking is PENDING', a.booking?.status === 'PENDING', a.booking?.status);
  check('price = 2 × pricePerHour (set by the server)', a.booking?.totalAmount === rangeA.price * 2, a.booking?.totalAmount);
  if (!check('payments are in mock mode', a.order?.mode === 'mock', a.order?.mode)) {
    console.log('     Real Razorpay keys are set; this script only automates mock mode. Use the test checkout page.');
    return;
  }

  const overlap = await player('POST', '/bookings', {
    courtId: COURT_ID,
    date: futureDate,
    startHour: rangeA.startHour + 1,
    endHour: rangeA.startHour + 2,
  });
  expectStatus('overlapping booking is blocked', overlap, 409);

  const orderAgain = await player('POST', '/payments/order', { bookingId: a.bookingId });
  check('second order request reuses the same order id', orderAgain.data?.order?.id === a.orderId, orderAgain.data);

  const ownerOrder = await owner('POST', '/payments/order', { bookingId: a.bookingId });
  expectStatus('owner cannot pay for a booking', ownerOrder, 403);

  const fake = await player('POST', '/payments/verify', {
    ...verifyBody(a.payment),
    razorpay_signature: '0'.repeat(64),
  });
  expectStatus('fake signature is rejected', fake, 400);

  const tampered = await player('POST', '/payments/verify', {
    ...verifyBody(a.payment),
    razorpay_payment_id: 'pay_someone_else',
  });
  expectStatus('real signature with a changed payment id is rejected', tampered, 400);

  const verified = await player('POST', '/payments/verify', verifyBody(a.payment));
  expectStatus('verify real payment', verified, 200);
  const vb = verified.data?.booking;
  check('booking is CONFIRMED', vb?.status === 'CONFIRMED', vb?.status);
  check('paidAt is set and expiresAt cleared', Boolean(vb?.paidAt) && vb?.expiresAt === null, { paidAt: vb?.paidAt, expiresAt: vb?.expiresAt });

  const verifiedAgain = await player('POST', '/payments/verify', verifyBody(a.payment));
  expectStatus('verifying the same payment twice', verifiedAgain, 200);
  check('… says already confirmed', verifiedAgain.data?.message === 'Booking already confirmed', verifiedAgain.data?.message);

  const payAgain = await player('POST', '/payments/order', { bookingId: a.bookingId });
  expectStatus('cannot create an order for a paid booking', payAgain, 409);

  check('paid slots show as booked', (await slotStatus(player, futureDate, rangeA.startHour)) === 'booked');
  const during = await venueInSearch(player, futureDate, rangeA.startHour);
  check('search by date+hour hides the venue once its only court is booked', !during.listed && !during.hourInSlots, during);

  // ---- Part B: cancel a paid booking ----
  section('Part B: player cancels a paid booking (6+ hours ahead)');
  const cancelA = await player('PATCH', `/bookings/${a.bookingId}/cancel`);
  expectStatus('cancel', cancelA, 200);
  const cb = cancelA.data?.booking;
  check('status is CANCELLED', cb?.status === 'CANCELLED', cb?.status);
  check('full refund recorded', cb?.refundAmount === rangeA.price * 2, cb?.refundAmount);
  check('refund sent (refund id saved)', /^rfnd_/.test(cb?.razorpayRefundId ?? ''), cb?.razorpayRefundId);
  check('message mentions the refund', /Refund of ₹/.test(cancelA.data?.message ?? ''), cancelA.data?.message);
  check('slots are free again', (await slotStatus(player, futureDate, rangeA.startHour)) === 'available');
  const after = await venueInSearch(player, futureDate, rangeA.startHour);
  check('…and search lists it again after cancelling', after.listed && after.hourInSlots, after);

  const cancelTwice = await player('PATCH', `/bookings/${a.bookingId}/cancel`);
  expectStatus('cancelling twice', cancelTwice, 409);

  // ---- Part C: 6-hour rule ----
  const today = formatDate(todayIST());
  section(`Part C: 6-hour cancellation rule (${today})`);
  const within6h = (hour) => {
    const msUntil = slotStartTime(todayIST(), hour) - Date.now();
    return msUntil > 5 * 60 * 1000 && msUntil < 6 * 3_600_000; // starts in 5 min .. 6 h
  };
  const rangeC = await findFreeHours(player, today, 1, within6h);
  if (!rangeC) {
    console.log('  ⏭️  Skipped: no free slot today that starts within the next 6 hours (venue closed / too late in the day).');
  } else {
    const c = await bookAndGetPayment(player, today, rangeC);
    const vc = await player('POST', '/payments/verify', verifyBody(c.payment));
    expectStatus('verify payment', vc, 200);

    const playerCancel = await player('PATCH', `/bookings/${c.bookingId}/cancel`);
    expectStatus('player cancel within 6 hours is refused', playerCancel, 400);
    check(
      '… with the 6-hour message',
      /at least 6 hours/.test(playerCancel.data?.message ?? ''),
      playerCancel.data?.message
    );

    const ownerView = await owner('GET', `/bookings/${c.bookingId}`);
    check('owner sees canCancel: true', ownerView.data?.booking?.canCancel === true, ownerView.data?.booking?.canCancel);

    const ownerCancel = await owner('PATCH', `/bookings/${c.bookingId}/cancel`);
    expectStatus('owner cancel is allowed', ownerCancel, 200);
    check('owner cancel gives a full refund', ownerCancel.data?.booking?.refundAmount === rangeC.price, ownerCancel.data?.booking?.refundAmount);
    check('refund id saved', /^rfnd_/.test(ownerCancel.data?.booking?.razorpayRefundId ?? ''));
  }

  // ---- Part D: hold expires before payment is verified ----
  section(`Part D: payment arrives after the 10-minute hold (${futureDate})`);
  const rangeD = await findFreeHours(player, futureDate, 1);
  if (!check('found a free hour', Boolean(rangeD))) return;
  const d = await bookAndGetPayment(player, futureDate, rangeD);

  // Instead of waiting 10 minutes, move the hold's expiry into the past.
  await prisma.booking.update({
    where: { id: d.bookingId },
    data: { expiresAt: new Date(Date.now() - 60 * 1000) },
  });
  console.log('  ⏩ moved expiresAt 1 minute into the past (simulates waiting 10 minutes)');

  check('expired hold frees the slot', (await slotStatus(player, futureDate, rangeD.startHour)) === 'available');

  const lateVerify = await player('POST', '/payments/verify', verifyBody(d.payment));
  expectStatus('late payment cannot confirm', lateVerify, 409);
  const lb = lateVerify.data?.booking;
  check('booking is EXPIRED', lb?.status === 'EXPIRED', lb?.status);
  check('full refund recorded', lb?.refundAmount === rangeD.price, lb?.refundAmount);
  check('refund sent (refund id saved)', /^rfnd_/.test(lb?.razorpayRefundId ?? ''), lb?.razorpayRefundId);

  const orderExpired = await player('POST', '/payments/order', { bookingId: d.bookingId });
  expectStatus('cannot create an order for an expired booking', orderExpired, 409);

  await dashboards(player, owner, futureDate);
  await googleSignIn();
}

// ---- Part E: owner dashboard + admin panel (Step 6) ----
async function dashboards(player, owner, futureDate) {
  section('Part E1: owner dashboard');
  const guest = makeClient();
  expectStatus('guest cannot open owner stats', await guest('GET', '/owner/stats'), 401);
  expectStatus('player cannot open owner stats', await player('GET', '/owner/stats'), 403);

  const before = await owner('GET', '/owner/stats');
  expectStatus('owner stats', before, 200);
  check('14 days of earnings', before.data?.earningsByDay?.length === 14, before.data?.earningsByDay?.length);
  check('lists the test venue', before.data?.venues?.some((v) => v.id === VENUE_ID));

  const range = await findFreeHours(player, futureDate, 1);
  if (!check('found a free hour for the dashboard test', Boolean(range))) return;
  const e = await bookAndGetPayment(player, futureDate, range);
  expectStatus('verify payment', await player('POST', '/payments/verify', verifyBody(e.payment)), 200);

  const after = await owner('GET', '/owner/stats');
  check(
    'earnings this month went up by the price',
    after.data?.stats?.earningsThisMonth - before.data?.stats?.earningsThisMonth === range.price,
    [before.data?.stats?.earningsThisMonth, after.data?.stats?.earningsThisMonth]
  );
  check('upcoming bookings went up by 1', after.data?.stats?.upcomingBookings - before.data?.stats?.upcomingBookings === 1);
  const todayKey = formatDate(todayIST());
  const todayBar = (r) => r.data?.earningsByDay?.find((d) => d.date === todayKey)?.amount ?? 0;
  check("today's bar in the chart includes it", todayBar(after) - todayBar(before) === range.price);

  const list = await owner('GET', `/owner/bookings?venueId=${VENUE_ID}&date=${futureDate}&when=upcoming`);
  expectStatus('owner bookings filtered by venue + date', list, 200);
  const row = list.data?.bookings?.find((b) => b.id === e.bookingId);
  check('booking is listed with the player contact', row?.user?.email === PLAYER.email, row?.user);
  expectStatus('bad venueId', await owner('GET', '/owner/bookings?venueId=nope'), 400);

  const cancel = await owner('PATCH', `/bookings/${e.bookingId}/cancel`);
  expectStatus('owner cancels the booking (full refund)', cancel, 200);
  const afterCancel = await owner('GET', '/owner/stats');
  check(
    'earnings drop back after the refund',
    afterCancel.data?.stats?.earningsThisMonth === before.data?.stats?.earningsThisMonth,
    afterCancel.data?.stats?.earningsThisMonth
  );
  const upcoming = await player('GET', '/bookings/mine?when=upcoming&limit=50');
  check(
    "player's Upcoming list has no cancelled/expired bookings",
    upcoming.data?.bookings?.every((b) => ['PENDING', 'CONFIRMED'].includes(b.status))
  );

  section('Part E2: admin panel');
  const admin = makeClient();
  const a = await admin('POST', '/auth/login', ADMIN);
  if (!expectStatus(`log in as ${ADMIN.email}`, a, 200)) {
    console.log('  ⏭️  Skipped admin checks: create the admin first with "npm run create:admin".');
    return;
  }
  expectStatus('owner cannot open admin stats', await owner('GET', '/admin/stats'), 403);
  const stats = await admin('GET', '/admin/stats');
  expectStatus('admin stats', stats, 200);
  check('counts users by role', stats.data?.stats?.users?.PLAYER >= 1 && stats.data?.stats?.users?.ADMIN >= 1, stats.data?.stats?.users);

  // Approval flow on a brand-new venue
  const created = await owner('POST', '/venues', {
    name: `Smoke Test Venue ${Date.now()}`,
    city: 'Testville',
    address: '1 Test Street, Testville',
    openHour: 6,
    closeHour: 22,
  });
  expectStatus('owner creates a venue', created, 201);
  const newId = created.data?.venue?.id;
  const queue = await admin('GET', '/admin/venues?status=pending&limit=50');
  check('it is in the pending queue', queue.data?.venues?.some((v) => v.id === newId));
  expectStatus('public cannot see it yet', await guest('GET', `/venues/${newId}`), 404);
  expectStatus('approval needs a boolean', await admin('PATCH', `/admin/venues/${newId}/approval`, { isApproved: 'yes' }), 400);
  expectStatus('owner cannot approve', await owner('PATCH', `/admin/venues/${newId}/approval`, { isApproved: true }), 403);
  expectStatus('admin approves', await admin('PATCH', `/admin/venues/${newId}/approval`, { isApproved: true }), 200);
  expectStatus('public can see it now', await guest('GET', `/venues/${newId}`), 200);
  expectStatus('admin hides it again', await admin('PATCH', `/admin/venues/${newId}/approval`, { isApproved: false }), 200);
  expectStatus('hidden from the public again', await guest('GET', `/venues/${newId}`), 404);
  expectStatus('owner deletes the test venue', await owner('DELETE', `/venues/${newId}`), 200);

  const bookings = await admin('GET', `/admin/bookings?q=${encodeURIComponent(PLAYER.email)}&limit=5`);
  expectStatus('admin searches bookings by player email', bookings, 200);
  check('results belong to that player', bookings.data?.bookings?.length > 0 && bookings.data.bookings.every((b) => b.user.email === PLAYER.email));

  const owners = await admin('GET', '/admin/users?role=owner');
  expectStatus('admin lists owners', owners, 200);
  check('only owners, no password hashes', owners.data?.users?.every((u) => u.role === 'OWNER' && !('passwordHash' in u)));
}

// Part F: "Continue with Google". A real Google token can't be made in a script,
// so this checks the guards: config endpoint, validation, fake tokens rejected,
// and Google-only accounts (no password) can't be logged into with a password.
async function googleSignIn() {
  section('Part F: Google sign-in guards');
  const guest = makeClient();
  const providers = await guest('GET', '/auth/providers');
  expectStatus('providers endpoint', providers, 200);
  const clientId = providers.data?.google?.clientId;
  check(`google is ${clientId ? 'on' : 'off'} and well-formed`, providers.data?.google === null || clientId?.endsWith('.apps.googleusercontent.com'));

  expectStatus('missing credential -> 400', await guest('POST', '/auth/google', {}), 400);
  expectStatus("admin role can't be requested -> 400", await guest('POST', '/auth/google', { credential: 'x'.repeat(40), role: 'ADMIN' }), 400);
  expectStatus(
    `fake token -> ${clientId ? "401 (rejected by Google's check)" : '503 (not set up)'}`,
    await guest('POST', '/auth/google', { credential: `${'a'.repeat(30)}.${'b'.repeat(30)}.${'c'.repeat(30)}` }),
    clientId ? 401 : 503
  );

  // An account created by Google has passwordHash = null
  const email = 'google-only-smoke@example.com';
  await prisma.user.deleteMany({ where: { email } });
  await prisma.user.create({ data: { email, name: 'Google Only', googleId: 'smoke-test-google-sub' } });
  try {
    expectStatus('password login to a Google-only account -> 401', await guest('POST', '/auth/login', { email, password: 'anything123' }), 401);
  } finally {
    await prisma.user.deleteMany({ where: { email } });
  }
}

try {
  await main();
} catch (err) {
  failed++;
  console.error('\n💥 The test script itself crashed:', err);
} finally {
  await prisma.$disconnect();
  console.log(`\n${failed === 0 ? '🎉' : '⚠️ '} ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
}
