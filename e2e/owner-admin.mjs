import { BASE, launchBrowser, outDir } from './lib.mjs';

// Owner + admin in a real browser: owner dashboard and chart, venue editor (server
// field errors, add court, pause/resume), owner cancels a paid booking with refund,
// admin approves the new venue, the public can see it, phone widths, cleanup.
// Screenshots in e2e/screenshots/owner-admin/
const OUT = outDir('owner-admin');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (ok, msg) => { console.log(ok ? '  PASS' : '  FAIL', msg); if (!ok) failed++; };

// --- API helper with its own cookie (to set up a paid booking) ---
function client() {
  let cookie = '';
  return async (method, path, body) => {
    const r = await fetch(`${BASE}/api${path}`, { method, headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) }, body: body && JSON.stringify(body) });
    const sc = r.headers.getSetCookie(); if (sc.length) cookie = sc.map((c) => c.split(';')[0]).join('; ');
    return { status: r.status, data: await r.json().catch(() => null) };
  };
}
const player = client();
await player('POST', '/auth/login', { email: 'player@test.com', password: 'test1234' });
const { venues } = (await player('GET', '/venues?limit=20')).data;
const venue = venues.find((v) => v.name === 'Smash Point Sports Centre') ?? venues[0];
const court = (await player('GET', `/venues/${venue.id}`)).data.venue.courts[0];
const day = new Date(Date.now() + 5.5 * 3600e3 + 2 * 86400e3).toISOString().slice(0, 10);
const slots = (await player('GET', `/courts/${court.id}/availability?date=${day}`)).data.slots;
const free = slots.find((s) => s.status === 'available');
const b = (await player('POST', '/bookings', { courtId: court.id, date: day, startHour: free.hour, endHour: free.hour + 1 })).data.booking;
const order = (await player('POST', '/payments/order', { bookingId: b.id })).data.order;
const pay = (await player('POST', '/payments/mock-pay', { orderId: order.id })).data;
const v = await player('POST', '/payments/verify', { razorpay_order_id: pay.razorpay_order_id, razorpay_payment_id: pay.razorpay_payment_id, razorpay_signature: pay.razorpay_signature });
check(v.status === 200, `setup: player paid booking ${b.id} on ${day} ${free.hour}:00`);

const browser = await launchBrowser();
const errors = [];
async function newPage(w = 1366, h = 900, mobile = false) {
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !m.text().includes('401') && errors.push(m.text()));
  await p.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile });
  return p;
}
const clickText = (p, sel, text) => p.evaluate((sel, text) => {
  const el = [...document.querySelectorAll(sel)].find((e) => e.textContent.trim().includes(text) && !e.disabled);
  if (el) el.click(); return Boolean(el);
}, sel, text);
const waitText = (p, t, timeout = 20000) => p.waitForFunction((t) => document.body.innerText.toLowerCase().includes(t.toLowerCase()), { timeout }, t);
async function login(p, email) {
  await p.goto(`${BASE}/login`, { waitUntil: 'networkidle0' });
  await p.type('#email', email); await p.type('#password', 'test1234');
  await p.click('form button[type="submit"]');
}

// ---------- owner ----------
console.log('Owner');
const o = await newPage();
await login(o, 'owner@test.com');
await o.waitForFunction(() => location.pathname === '/owner', { timeout: 20000 });
check(true, 'owner lands on /owner after login');
await waitText(o, 'Earnings this month');
await wait(800);
await o.screenshot({ path: `${OUT}/1-owner-dashboard.png`, fullPage: true });
await o.hover('figure [tabindex="0"]:last-of-type');
await wait(200);
await o.screenshot({ path: `${OUT}/1b-chart-hover.png` });
check(await o.evaluate(() => [...document.querySelectorAll('nav a')].some((a) => a.textContent === 'Dashboard')), 'navbar shows Dashboard');

// Create a venue
const name = `E2E Test Arena ${Date.now() % 100000}`;
await o.goto(`${BASE}/owner/venues/new`, { waitUntil: 'networkidle0' });
await clickText(o, 'button', 'Create venue');
await waitText(o, 'at least 3');
check(true, 'empty form shows the server field errors');
await o.type('#name', name);
await o.type('#city', 'Kochi');
await o.type('#address', '12 Test Road, Kakkanad');
await o.type('#amenities', 'Parking, Floodlights');
await o.select('#closeHour', '22');
await clickText(o, 'button', 'Create venue');
await o.waitForFunction(() => /\/owner\/venues\/c/.test(location.pathname), { timeout: 20000 });
await waitText(o, 'Venue created');
const newVenueId = o.url().split('/').pop();
check(true, `venue created, editor open (${newVenueId})`);

// Add a court, pause, resume
await o.type('#court-name', 'Turf X');
await o.select('#court-sport', 'FOOTBALL');
await o.type('#court-price', '900');
await clickText(o, 'button', 'Add court');
await waitText(o, '₹900/hr');
check(true, 'court added at ₹900/hr');
await clickText(o, 'li button', 'Pause');
await waitText(o, 'Paused');
check(true, 'court paused');
await clickText(o, 'li button', 'Resume');
await o.waitForFunction(() => !document.body.innerText.includes('Paused'), { timeout: 15000 });
check(true, 'court resumed');
await o.screenshot({ path: `${OUT}/2-venue-editor.png`, fullPage: true });

// Bookings: cancel the paid booking with refund
await o.goto(`${BASE}/owner/bookings?venueId=${venue.id}&date=${day}`, { waitUntil: 'networkidle0' });
await waitText(o, 'Test Player');
await o.screenshot({ path: `${OUT}/3-owner-bookings.png`, fullPage: true });
check(await clickText(o, 'table button', 'Cancel'), 'click Cancel in the table');
check(await clickText(o, 'table button', 'Cancel + refund'), 'confirm Cancel + refund');
await waitText(o, 'Refund of');
check(true, 'owner cancel shows refund message');

// ---------- admin ----------
console.log('Admin');
const a = await newPage();
await login(a, 'admin@test.com');
await a.waitForFunction(() => location.pathname === '/admin', { timeout: 20000 });
check(true, 'admin lands on /admin');
await waitText(a, 'Revenue');
await wait(600);
await a.screenshot({ path: `${OUT}/4-admin-overview.png`, fullPage: true });
await a.goto(`${BASE}/admin?tab=venues&status=pending`, { waitUntil: 'networkidle0' });
await waitText(a, name);
await a.screenshot({ path: `${OUT}/5-admin-venues.png`, fullPage: true });
const approved = await a.evaluate((name) => {
  const li = [...document.querySelectorAll('li')].find((l) => l.innerText.includes(name));
  const btn = li && [...li.querySelectorAll('button')].find((x) => x.textContent.includes('Approve'));
  btn?.click(); return Boolean(btn);
}, name);
check(approved, 'click Approve on the new venue');
await waitText(a, 'Venue approved');
check(true, 'approval message');
const pub = await fetch(`${BASE}/api/venues/${newVenueId}`);
check(pub.status === 200, `public can now open the venue (${pub.status})`);
await a.goto(`${BASE}/admin?tab=bookings`, { waitUntil: 'networkidle0' });
await waitText(a, 'bookings');
await a.screenshot({ path: `${OUT}/6-admin-bookings.png` });
await a.goto(`${BASE}/admin?tab=users`, { waitUntil: 'networkidle0' });
await waitText(a, 'admin@test.com');
await a.screenshot({ path: `${OUT}/7-admin-users.png` });

// Player can't open owner/admin pages
const pl = await newPage();
await login(pl, 'player@test.com');
await pl.waitForFunction(() => location.pathname === '/', { timeout: 20000 });
await pl.goto(`${BASE}/admin`, { waitUntil: 'networkidle0' });
check(await pl.evaluate(() => document.body.innerText.toLowerCase().includes("isn't for your account type")), 'player sees "not for your account type" on /admin');

// ---------- phones ----------
for (const [p, path, tag] of [[await newPage(390, 844, true), '/owner', 'owner'], [null, '/admin?tab=venues', 'admin']]) {
  const page = p ?? (await newPage(390, 844, true));
  await login(page, tag === 'owner' ? 'owner@test.com' : 'admin@test.com');
  await page.waitForFunction((t) => location.pathname === t, { timeout: 20000 }, tag === 'owner' ? '/owner' : '/admin');
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle0' });
  await wait(800);
  await page.screenshot({ path: `${OUT}/8-m-${tag}.png`, fullPage: true });
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  check(w <= 390, `phone ${path} width ${w}`);
  if (tag === 'owner') {
    await page.goto(`${BASE}/owner/venues/${newVenueId}`, { waitUntil: 'networkidle0' });
    await wait(500);
    await page.screenshot({ path: `${OUT}/9-m-editor.png`, fullPage: true });
    const w2 = await page.evaluate(() => document.documentElement.scrollWidth);
    check(w2 <= 390, `phone venue editor width ${w2}`);
    await page.goto(`${BASE}/owner/bookings`, { waitUntil: 'networkidle0' });
    const w3 = await page.evaluate(() => document.documentElement.scrollWidth);
    check(w3 <= 390, `phone owner bookings width ${w3}`);
  }
}

// ---------- cleanup: delete the test venue through the UI ----------
await o.goto(`${BASE}/owner/venues/${newVenueId}`, { waitUntil: 'networkidle0' });
await clickText(o, 'section button', 'Delete venue');
await clickText(o, 'section button', 'Yes, delete');
await o.waitForFunction(() => location.pathname === '/owner', { timeout: 20000 });
check(true, 'test venue deleted, back on dashboard');

console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no page errors');
console.log(failed ? `${failed} FAILED` : 'ALL PASSED');
await browser.close();
process.exitCode = failed ? 1 : 0;
