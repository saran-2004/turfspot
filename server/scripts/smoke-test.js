// End-to-end smoke test for bookings + payments (Steps 3-4).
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
const COURT_ID = process.env.TEST_COURT_ID ?? 'cmwv3egwa0004v02dyx1zs983';
const VENUE_ID = process.env.TEST_VENUE_ID ?? 'cmwv2z8cb0002v02d33wguphs'; // the venue that owns COURT_ID (its only court)
const PLAYER = {
  email: process.env.TEST_PLAYER_EMAIL ?? 'player@test.com',
  password: process.env.TEST_PLAYER_PASSWORD ?? 'test1234',
};
const OWNER = {
  email: process.env.TEST_OWNER_EMAIL ?? 'owner@test.com',
  password: process.env.TEST_OWNER_PASSWORD ?? 'test1234',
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
