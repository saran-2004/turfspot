// Dashboard maths: earnings per India-time day, and the booking list filters.
import { afterEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { bookingListFilter, dailyEarnings, monthStartIST } from '../src/lib/stats.js';

afterEach(() => mock.timers.reset());
// 15:00 IST on 26 Nov 2026
const now = () => mock.timers.enable({ apis: ['Date'], now: new Date('2026-11-26T09:30:00Z') });

describe('dailyEarnings', () => {
  it('returns one entry per day, including days with no earnings', () => {
    now();
    const series = dailyEarnings([], 3);
    assert.deepEqual(series, [
      { date: '2026-11-24', amount: 0, bookings: 0 },
      { date: '2026-11-25', amount: 0, bookings: 0 },
      { date: '2026-11-26', amount: 0, bookings: 0 },
    ]);
  });

  it('puts a payment at 01:30 IST (20:00 UTC the evening before) on the India day', () => {
    now();
    const series = dailyEarnings(
      [
        { paidAt: new Date('2026-11-25T20:00:00Z'), totalAmount: 90000 }, // 26 Nov 01:30 IST
        { paidAt: new Date('2026-11-26T05:00:00Z'), totalAmount: 140000 }, // 26 Nov 10:30 IST
        { paidAt: new Date('2026-11-25T10:00:00Z'), totalAmount: 80000 }, // 25 Nov
      ],
      2
    );
    assert.deepEqual(series, [
      { date: '2026-11-25', amount: 80000, bookings: 1 },
      { date: '2026-11-26', amount: 230000, bookings: 2 },
    ]);
  });

  it('ignores payments older than the chart', () => {
    now();
    const series = dailyEarnings([{ paidAt: new Date('2026-10-01T10:00:00Z'), totalAmount: 50000 }], 7);
    assert.equal(series.reduce((sum, d) => sum + d.amount, 0), 0);
  });
});

describe('monthStartIST', () => {
  it('is 1 Nov 00:00 IST = 31 Oct 18:30 UTC', () => {
    now();
    assert.equal(monthStartIST().toISOString(), '2026-10-31T18:30:00.000Z');
  });
});

describe('bookingListFilter', () => {
  const today = new Date('2026-11-26T00:00:00Z');
  const active = ['PENDING', 'CONFIRMED'];

  it('"upcoming" without a status shows only bookings that will be played', () => {
    assert.deepEqual(bookingListFilter({ when: 'upcoming' }, today, active), { status: { in: active }, date: { gte: today } });
  });
  it('an explicit status wins', () => {
    assert.deepEqual(bookingListFilter({ when: 'upcoming', status: 'CANCELLED' }, today, active), { status: 'CANCELLED', date: { gte: today } });
  });
  it('"past" is everything before today', () => {
    assert.deepEqual(bookingListFilter({ when: 'past' }, today, active), { date: { lt: today } });
  });
  it('no filters = everything', () => {
    assert.deepEqual(bookingListFilter({}, today, active), {});
  });
});
