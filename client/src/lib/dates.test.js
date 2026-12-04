// Booking dates in India time, as "YYYY-MM-DD" strings (what the API expects).
import { afterEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { addDaysISO, currentHourIST, dateParts, formatDateLabel, formatLongDate, isValidISODate, todayISO } from './dates.js';

afterEach(() => mock.timers.reset());
const setNow = (iso) => mock.timers.enable({ apis: ['Date'], now: new Date(iso) });

describe('India time', () => {
  it('after midnight in India it is already the next day (even though UTC is not)', () => {
    setNow('2026-11-25T19:00:00Z'); // 00:30 IST on the 26th
    assert.equal(todayISO(), '2026-11-26');
    assert.equal(currentHourIST(), 0);
  });

  it('6:30 PM IST is hour 18', () => {
    setNow('2026-11-26T13:00:00Z');
    assert.equal(currentHourIST(), 18);
  });
});

describe('date strings', () => {
  it('addDaysISO crosses month and year ends', () => {
    assert.equal(addDaysISO('2026-11-30', 1), '2026-12-01');
    assert.equal(addDaysISO('2026-12-31', 1), '2027-01-01');
    assert.equal(addDaysISO('2026-12-01', -1), '2026-11-30');
  });

  it('isValidISODate', () => {
    assert.equal(isValidISODate('2026-11-26'), true);
    assert.equal(isValidISODate('26-11-2026'), false);
    assert.equal(isValidISODate(''), false);
    assert.equal(isValidISODate(undefined), false);
  });

  it('dateParts for the date strip', () => {
    assert.deepEqual(dateParts('2026-11-28'), { weekday: 'Sat', day: '28', month: 'Nov' });
  });

  it('formatLongDate', () => assert.equal(formatLongDate('2026-12-04'), 'Friday, 4 December 2026'));
});

describe('formatDateLabel', () => {
  it('Today / Tomorrow / a short date', () => {
    setNow('2026-11-26T06:00:00Z');
    assert.equal(formatDateLabel('2026-11-26'), 'Today');
    assert.equal(formatDateLabel('2026-11-27'), 'Tomorrow');
    assert.equal(formatDateLabel('2026-11-29'), 'Sun, 29 Nov');
  });
});
