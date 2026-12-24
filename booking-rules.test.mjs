import test from 'node:test';
import assert from 'node:assert/strict';
import { checkStay } from './booking-rules.mjs';

const booked = Object.freeze({ room: '4', arrival: '2027-07-12', departure: '2027-07-15' });
const proposed = (arrival, departure) => ({ room: '4', arrival, departure });
const free = { available: true, conflicts: [], turnoverDates: [] };

test('a vacant room and an unrelated room remain available', () => {
  assert.deepEqual(checkStay([], booked), free);
  assert.deepEqual(checkStay([booked], { ...booked, room: '5' }), free);
  assert.deepEqual(checkStay([booked], proposed('2027-07-16', '2027-07-18')), free);
});

test('a July 14 arrival conflicts, but a July 15 arrival creates a cleaning task', () => {
  const stays = Object.freeze([booked]);
  assert.deepEqual(checkStay(stays, proposed('2027-07-14', '2027-07-17')), {
    available: false, conflicts: [booked], turnoverDates: [],
  });
  assert.deepEqual(checkStay(stays, proposed('2027-07-15', '2027-07-17')), {
    ...free, turnoverDates: ['2027-07-15'],
  });
});

test('a stay that fills a gap creates two sorted, unique turnovers', () => {
  const next = proposed('2027-07-17', '2027-07-21');
  const gap = proposed('2027-07-15', '2027-07-17');
  assert.deepEqual(checkStay([next, booked, next], gap), {
    ...free, turnoverDates: ['2027-07-15', '2027-07-17'],
  });
});

test('identical, nested, enclosing and partially overlapping stays all conflict', () => {
  for (const candidate of [
    booked,
    proposed('2027-07-13', '2027-07-14'),
    proposed('2027-07-11', '2027-07-16'),
    proposed('2027-07-10', '2027-07-13'),
  ]) {
    assert.deepEqual(checkStay([booked], candidate), {
      available: false, conflicts: [booked], turnoverDates: [],
    });
  }
});

test('a rejected stay lists all conflicts and suppresses potential turnovers', () => {
  const second = proposed('2027-07-16', '2027-07-18');
  const adjacent = proposed('2027-07-19', '2027-07-21');
  const candidate = proposed('2027-07-13', '2027-07-19');
  assert.deepEqual(checkStay([adjacent, booked, second], candidate), {
    available: false, conflicts: [booked, second], turnoverDates: [],
  });
});

test('leap days and year boundaries are calendar dates', () => {
  assert.deepEqual(checkStay([], proposed('2028-02-29', '2028-03-01')), free);
  const previous = proposed('2027-12-29', '2028-01-01');
  assert.deepEqual(checkStay([previous], proposed('2028-01-01', '2028-01-02')), {
    ...free, turnoverDates: ['2028-01-01'],
  });
});

test('malformed dates, impossible days and empty or reversed stays are rejected', () => {
  for (const date of ['2027-7-02', '2027-02-29', '2100-02-29', '2027-04-31', '2027-13-01', '2027-01-00', '2027-07-10T00:00Z', null]) {
    assert.throws(() => checkStay([], proposed(date, '2101-07-15')), /candidate\.arrival/);
  }
  for (const departure of ['2027-07-12', '2027-07-11']) {
    assert.throws(() => checkStay([], proposed('2027-07-12', departure)), /after arrival/);
  }
});

test('invalid inputs identify the record or field at fault', () => {
  assert.throws(() => checkStay(null, booked), /stays must be an array/);
  assert.throws(() => checkStay([], null), /candidate must be a stay object/);
  for (const room of ['', ' ', ' 4', 4, undefined]) {
    assert.throws(() => checkStay([], { ...booked, room }), /candidate\.room/);
  }
  const invalid = { ...booked, room: '5', departure: 'invalid' };
  assert.throws(() => checkStay([booked, invalid], booked), /stays\[1\]\.departure/);
});
