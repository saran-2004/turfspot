// The slot picker's rules: what happens when a player taps an hour.
// A selection is { start, end } with end EXCLUSIVE ({ 18, 20 } = 6 PM to 8 PM).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_HOURS, nextSelection, selectionFromUrl } from './slots.js';

// Hours 6..23; 12 and 20 are already booked
const slots = Array.from({ length: 18 }, (_, i) => {
  const hour = i + 6;
  return { hour, status: hour === 12 || hour === 20 ? 'booked' : 'available' };
});
const tap = (selection, hour) => nextSelection(selection, hour, slots);

describe('tapping slots', () => {
  it('first tap picks one hour', () => assert.deepEqual(tap(null, 9), { start: 9, end: 10 }));

  it('tapping a later free hour stretches the booking', () => assert.deepEqual(tap({ start: 9, end: 10 }, 11), { start: 9, end: 12 }));

  it('tapping an earlier free hour stretches it backwards', () => assert.deepEqual(tap({ start: 9, end: 10 }, 7), { start: 7, end: 10 }));

  it(`never stretches past ${MAX_HOURS} hours; starts again from the tapped hour`, () => {
    assert.equal(MAX_HOURS, 4);
    assert.deepEqual(tap({ start: 6, end: 7 }, 10), { start: 10, end: 11 }); // 6..10 would be 5 hours
  });

  it('cannot stretch across a booked hour; starts again from the tapped hour', () => {
    assert.deepEqual(tap({ start: 10, end: 11 }, 13), { start: 13, end: 14 }); // 12 is booked
  });

  it('tapping a booked hour changes nothing', () => {
    const current = { start: 9, end: 10 };
    assert.equal(tap(current, 12), current);
    assert.equal(tap(null, 20), null);
  });

  it('tapping the only picked hour clears it', () => assert.equal(tap({ start: 9, end: 10 }, 9), null));

  it('tapping inside a longer booking shortens it to end there', () => assert.deepEqual(tap({ start: 6, end: 10 }, 7), { start: 6, end: 8 }));
});

describe('selection from a link (?hour=18&hours=2)', () => {
  it('keeps it when all hours are free', () => assert.deepEqual(selectionFromUrl('17', '2', slots), { start: 17, end: 19 }));

  it('falls back to one hour when a later hour is booked', () => assert.deepEqual(selectionFromUrl('19', '2', slots), { start: 19, end: 20 }));

  it('drops it when the first hour is booked', () => assert.equal(selectionFromUrl('12', '1', slots), null));

  it(`caps the length at ${MAX_HOURS} hours`, () => assert.deepEqual(selectionFromUrl('6', '9', slots), { start: 6, end: 10 }));

  it('ignores junk', () => {
    assert.equal(selectionFromUrl('abc', '2', slots), null);
    assert.equal(selectionFromUrl(undefined, undefined, slots), null);
  });
});
