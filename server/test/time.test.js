// India-time (IST) date helpers. The server runs in UTC, so these decide what
// "today" is and whether a slot has started for players in India.
import { afterEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, formatDate, hasStarted, hourLabel, slotStartTime, toDateOnly, todayIST } from '../src/lib/time.js';

afterEach(() => mock.timers.reset());
const setNow = (iso) => mock.timers.enable({ apis: ['Date'], now: new Date(iso) });

describe('dates are stored as UTC midnight', () => {
  it('toDateOnly and formatDate round-trip', () => {
    const d = toDateOnly('2026-11-26');
    assert.equal(d.toISOString(), '2026-11-26T00:00:00.000Z');
    assert.equal(formatDate(d), '2026-11-26');
  });

  it('addDays crosses month and year ends', () => {
    assert.equal(formatDate(addDays(toDateOnly('2026-11-30'), 1)), '2026-12-01');
    assert.equal(formatDate(addDays(toDateOnly('2026-12-31'), 1)), '2027-01-01');
    assert.equal(formatDate(addDays(toDateOnly('2026-12-01'), -1)), '2026-11-30');
  });
});

describe('todayIST', () => {
  it('is already the next day in India at 00:30 IST (19:00 UTC)', () => {
    setNow('2026-11-25T19:00:00Z');
    assert.equal(formatDate(todayIST()), '2026-11-26');
  });

  it('is still the same day at 23:59 IST (18:29 UTC)', () => {
    setNow('2026-11-25T18:29:00Z');
    assert.equal(formatDate(todayIST()), '2026-11-25');
  });
});

describe('slot times', () => {
  it('18:00 IST is 12:30 UTC on the same date', () => {
    assert.equal(slotStartTime(toDateOnly('2026-11-26'), 18).toISOString(), '2026-11-26T12:30:00.000Z');
  });

  it('a slot counts as started from its first minute (it can no longer be booked)', () => {
    setNow('2026-11-26T12:30:00Z'); // exactly 18:00 IST
    assert.equal(hasStarted(toDateOnly('2026-11-26'), 18), true);
    assert.equal(hasStarted(toDateOnly('2026-11-26'), 19), false);
  });

  it('hourLabel pads hours', () => {
    assert.equal(hourLabel(6), '06:00');
    assert.equal(hourLabel(24), '24:00');
  });
});
