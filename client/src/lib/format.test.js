// Money arrives from the API in paise; hours are 0-24.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatHour, formatRupees, plural } from './format.js';

describe('formatRupees (paise in, rupees out)', () => {
  it('whole rupees, Indian digit grouping', () => {
    assert.equal(formatRupees(80000), '₹800');
    assert.equal(formatRupees(160000), '₹1,600');
    assert.equal(formatRupees(10000000), '₹1,00,000');
  });
  it('keeps paise when there are some', () => assert.equal(formatRupees(45050), '₹450.5'));
  it('zero', () => assert.equal(formatRupees(0), '₹0'));
});

describe('formatHour', () => {
  it('morning, noon, evening', () => {
    assert.equal(formatHour(6), '6 AM');
    assert.equal(formatHour(12), '12 PM');
    assert.equal(formatHour(18), '6 PM');
  });
  it('midnight is 12 AM whether written 0 or 24', () => {
    assert.equal(formatHour(0), '12 AM');
    assert.equal(formatHour(24), '12 AM');
  });
});

describe('plural', () => {
  it('adds an s except for 1', () => {
    assert.equal(plural(1, 'booking'), '1 booking');
    assert.equal(plural(0, 'booking'), '0 bookings');
    assert.equal(plural(3, 'venue'), '3 venues');
  });
});
