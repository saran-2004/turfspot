// Which dates can be booked (today up to 30 days ahead, in India time).
import { afterEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_DAYS_AHEAD, checkBookingWindow } from '../src/lib/booking.js';
import { AppError } from '../src/lib/AppError.js';

afterEach(() => mock.timers.reset());
// 10:00 IST on 26 Nov 2026
const now = () => mock.timers.enable({ apis: ['Date'], now: new Date('2026-11-26T04:30:00Z') });

const rejects = (date, message) =>
  assert.throws(() => checkBookingWindow(date), (err) => err instanceof AppError && err.statusCode === 400 && message.test(err.message));

describe('checkBookingWindow', () => {
  it('accepts today and returns it as a UTC-midnight date', () => {
    now();
    assert.equal(checkBookingWindow('2026-11-26').toISOString(), '2026-11-26T00:00:00.000Z');
  });

  it(`accepts exactly ${MAX_DAYS_AHEAD} days ahead`, () => {
    now();
    assert.doesNotThrow(() => checkBookingWindow('2026-12-26'));
  });

  it('rejects yesterday with 400', () => {
    now();
    rejects('2026-11-25', /past/);
  });

  it(`rejects ${MAX_DAYS_AHEAD + 1} days ahead with 400`, () => {
    now();
    rejects('2026-12-27', /days ahead/);
  });

  it('uses India time: at 00:30 IST the new day is already "today"', () => {
    mock.timers.enable({ apis: ['Date'], now: new Date('2026-11-25T19:00:00Z') }); // 26 Nov, 00:30 IST
    assert.doesNotThrow(() => checkBookingWindow('2026-11-26'));
    rejects('2026-11-25', /past/);
  });
});
