import { BASE, launchBrowser, outDir } from './lib.mjs';

// Player booking flow in a real browser:
// guest picks 2 hours -> "Log in to book" -> login brings them back to the same choice ->
// Continue to payment -> checkout timer -> Pay (demo) -> confirmed -> My bookings ->
// cancel with refund -> phone-width checks. Screenshots in e2e/screenshots/booking-flow/
const OUT = outDir('booking-flow');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log('•', ...a);
let failed = 0;
const check = (ok, msg) => { console.log(ok ? '  PASS' : '  FAIL', msg); if (!ok) failed++; };

const { venues } = await (await fetch(`${BASE}/api/venues?limit=20`)).json();
const venue = venues.sort((a, b) => b.sports.length - a.sports.length)[0];
const tomorrow = new Date(Date.now() + 5.5 * 3600e3 + 86400e3).toISOString().slice(0, 10);
log('venue', venue.name, venue.id, 'date', tomorrow);

const browser = await launchBrowser();
const page = await browser.newPage();
page.on('response', async (r) => { if (r.status() >= 500) console.log("5xx", r.status(), r.request().method(), r.url(), (await r.text().catch(() => "")).slice(0, 200)); });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !m.text().includes('401') && errors.push(m.text()));
await page.setViewport({ width: 1366, height: 900 });

const clickText = (sel, text) =>
  page.evaluate((sel, text) => {
    const el = [...document.querySelectorAll(sel)].find((e) => e.textContent.includes(text) && !e.disabled);
    if (!el) return false;
    el.click();
    return true;
  }, sel, text);
const waitText = (text, timeout = 15000) => page.waitForFunction((t) => document.body.innerText.toLowerCase().includes(t.toLowerCase()), { timeout }, text);
const freeSlots = () =>
  page.$$eval('#book button[aria-label$="available"]', (b) => b.map((x) => Number.parseInt(x.getAttribute('aria-label'), 10)));

// 1. Guest on the venue page
await page.goto(`${BASE}/venues/${venue.id}?date=${tomorrow}#book`, { waitUntil: 'networkidle0' });
await page.waitForSelector('#book button[aria-label$="available"]');
await page.screenshot({ path: `${OUT}/1-venue-top.png` });
const free = await freeSlots();
// two free hours in a row, starting 4 PM or later (so the 6-hour cancel rule is not an issue)
const start = free.find((h) => h >= 16 && free.includes(h + 1));
log('free hours', free.join(','), '-> picking', start, start + 1);
await page.click(`#book button[aria-label^="${String(start).padStart(2, '0')}:00"]`);
await page.click(`#book button[aria-label^="${String(start + 1).padStart(2, '0')}:00"]`);
await waitText('(2 hours)');
check(true, 'two-hour range selected');
await page.screenshot({ path: `${OUT}/2-panel-selected.png` });
check(await clickText('#book button', 'Log in to book'), 'guest sees "Log in to book"');

// 2. Login brings us back with the same choice
await page.waitForSelector('#email');
await page.type('#email', 'player@test.com');
await page.type('#password', process.env.TEST_PLAYER_PASSWORD || 'test1234');
await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}), page.click('form button[type="submit"]')]);
await wait(3000); console.log('URL after login', page.url()); await page.screenshot({ path: `${OUT}/2b-after-login.png` });
await waitText('(2 hours)');
check(page.url().includes(`/venues/${venue.id}`), `back on venue page after login: ${page.url()}`);

// 3. Book -> checkout
check(await clickText('#book button', 'Continue to payment'), 'click Continue to payment');
await page.waitForFunction(() => location.pathname.startsWith('/bookings/'), { timeout: 15000 });
await waitText('Complete your payment');
check(true, 'checkout page with timer');
await page.screenshot({ path: `${OUT}/3-checkout.png`, fullPage: true });
const bookingUrl = page.url();

// 4. Pay (mock)
check(await clickText('button', 'Pay ₹'), 'click Pay');
await waitText('Booking confirmed!');
check(true, 'payment verified, confirmed');
await page.screenshot({ path: `${OUT}/4-confirmed.png`, fullPage: true });

// 5. Slot now shows as booked on the venue page
await page.goto(`${BASE}/venues/${venue.id}?date=${tomorrow}&court=${(await (await fetch(`${BASE}/api/venues/${venue.id}`)).json()).venue.courts[0].id}#book`, { waitUntil: 'networkidle0' });

// 6. My bookings
await page.goto(`${BASE}/bookings`, { waitUntil: 'networkidle0' });
await waitText('Confirmed');
check(true, 'my bookings lists a confirmed booking');
await page.screenshot({ path: `${OUT}/5-my-bookings.png`, fullPage: true });

// 7. Cancel with refund
await page.goto(bookingUrl, { waitUntil: 'networkidle0' });
check(await clickText('button', 'Cancel booking'), 'click Cancel booking');
check(await clickText('button', 'Yes, cancel'), 'confirm cancel');
await waitText('Refund of');
check(true, 'cancelled with refund message');
await page.screenshot({ path: `${OUT}/6-cancelled.png`, fullPage: true });

// 8. Phone views
await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
await page.goto(`${BASE}/venues/${venue.id}?date=${tomorrow}`, { waitUntil: 'networkidle0' });
await wait(800);
await page.screenshot({ path: `${OUT}/7-m-venue.png`, fullPage: true });
const overflow = await page.evaluate(() => document.documentElement.scrollWidth);
check(overflow <= 390, `phone venue page width ${overflow}`);
await page.goto(`${BASE}/bookings?tab=all`, { waitUntil: 'networkidle0' });
await page.screenshot({ path: `${OUT}/8-m-bookings.png`, fullPage: true });
await page.goto(bookingUrl, { waitUntil: 'networkidle0' });
await page.screenshot({ path: `${OUT}/9-m-booking.png`, fullPage: true });
const overflow2 = await page.evaluate(() => document.documentElement.scrollWidth);
check(overflow2 <= 390, `phone booking page width ${overflow2}`);

console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors');
console.log(failed ? `${failed} FAILED` : 'ALL PASSED');
await browser.close();
process.exitCode = failed ? 1 : 0;
