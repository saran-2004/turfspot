// Input validation (zod). The server never trusts the client: these rules decide
// what reaches the database.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createBookingSchema, dateSchema } from '../src/validators/booking.validator.js';
import { googleLoginSchema, registerSchema } from '../src/validators/auth.validator.js';
import { createCourtSchema, updateCourtSchema } from '../src/validators/court.validator.js';
import { createVenueSchema, updateVenueSchema } from '../src/validators/venue.validator.js';

const ok = (schema, value) => {
  const r = schema.safeParse(value);
  assert.equal(r.success, true, r.success ? '' : JSON.stringify(r.error.issues));
  return r.data;
};
const fails = (schema, value, field) => {
  const r = schema.safeParse(value);
  assert.equal(r.success, false, `expected ${JSON.stringify(value)} to be rejected`);
  if (field) assert.ok(r.error.issues.some((i) => i.path.join('.') === field), `no error on "${field}": ${JSON.stringify(r.error.issues)}`);
  return r.error.issues;
};

const courtId = 'cmwv3egwa0004v02dyx1zs983';

describe('dates', () => {
  it('accepts a real YYYY-MM-DD date', () => ok(dateSchema, '2026-11-26'));
  it('rejects 30 February', () => fails(dateSchema, '2026-02-30'));
  it('rejects other formats and echoes the value back to help spot typos', () => {
    const [issue] = fails(dateSchema, '26/11/2026');
    assert.match(issue.message, /26\/11\/2026/);
  });
});

describe('POST /api/bookings body', () => {
  it('accepts 6 PM to 8 PM', () => ok(createBookingSchema, { courtId, date: '2026-11-26', startHour: 18, endHour: 20 }));
  it('accepts the last slot of the day (23:00 to 24:00)', () => ok(createBookingSchema, { courtId, date: '2026-11-26', startHour: 23, endHour: 24 }));
  it('rejects an end before the start', () => fails(createBookingSchema, { courtId, date: '2026-11-26', startHour: 20, endHour: 18 }, 'endHour'));
  it('rejects more than 4 hours', () => fails(createBookingSchema, { courtId, date: '2026-11-26', startHour: 10, endHour: 15 }, 'endHour'));
  it('rejects hours sent as text', () => fails(createBookingSchema, { courtId, date: '2026-11-26', startHour: '18', endHour: 20 }, 'startHour'));
  it('rejects a malformed court id', () => fails(createBookingSchema, { courtId: 'abc', date: '2026-11-26', startHour: 18, endHour: 20 }, 'courtId'));
  it('ignores a price sent by the client (the server calculates it)', () => {
    const data = ok(createBookingSchema, { courtId, date: '2026-11-26', startHour: 18, endHour: 20, totalAmount: 1 });
    assert.equal('totalAmount' in data, false);
  });
});

describe('sign-up', () => {
  const user = { name: 'Asha', email: '  Asha@Example.COM ', password: 'turf1234' };

  it('trims and lowercases the email, defaults to PLAYER', () => {
    const data = ok(registerSchema, user);
    assert.equal(data.email, 'asha@example.com');
    assert.equal(data.role, 'PLAYER');
  });
  it('allows OWNER', () => ok(registerSchema, { ...user, role: 'OWNER' }));
  it('never lets anyone sign up as ADMIN', () => fails(registerSchema, { ...user, role: 'ADMIN' }, 'role'));
  it('requires a letter and a number in the password', () => {
    fails(registerSchema, { ...user, password: '12345678' }, 'password');
    fails(registerSchema, { ...user, password: 'turfturf' }, 'password');
  });
  it('accepts only a 10-digit Indian mobile number', () => {
    ok(registerSchema, { ...user, phone: '9876543210' });
    fails(registerSchema, { ...user, phone: '12345' }, 'phone');
  });
  it('Google sign-in cannot request ADMIN either', () => fails(googleLoginSchema, { credential: 'x'.repeat(40), role: 'ADMIN' }, 'role'));
});

describe('courts', () => {
  const court = { name: 'Turf A', sport: 'football', pricePerHour: 80000 };

  it('uppercases the sport and keeps the price in paise', () => {
    const data = ok(createCourtSchema, court);
    assert.equal(data.sport, 'FOOTBALL');
    assert.equal(data.pricePerHour, 80000);
  });
  it('rejects prices below ₹10 or with fractions of a paisa', () => {
    fails(createCourtSchema, { ...court, pricePerHour: 999 }, 'pricePerHour');
    fails(createCourtSchema, { ...court, pricePerHour: 800.5 }, 'pricePerHour');
  });
  it('rejects an unknown sport', () => fails(createCourtSchema, { ...court, sport: 'quidditch' }, 'sport'));
  it('an empty surface clears it (stored as null)', () => assert.equal(ok(updateCourtSchema, { surface: '  ' }).surface, null));
  it('an update must change something', () => fails(updateCourtSchema, {}));
});

describe('venues', () => {
  const venue = { name: 'Kickoff Arena', city: 'Kochi', address: 'Near Edappally Metro', openHour: 6, closeHour: 24 };

  it('accepts a venue open until midnight', () => ok(createVenueSchema, venue));
  it('rejects opening after closing', () => fails(createVenueSchema, { ...venue, openHour: 22, closeHour: 8 }, 'closeHour'));
  it('rejects photo links that are not URLs', () => fails(createVenueSchema, { ...venue, images: ['not a url'] }));
  it('an update must change something', () => fails(updateVenueSchema, {}));
  it('an update leaves fields it did not send untouched (no defaults filled in)', () => {
    const data = ok(updateVenueSchema, { name: 'New name' });
    assert.deepEqual(Object.keys(data), ['name']);
  });
});
