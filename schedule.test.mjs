import test from 'node:test';
import assert from 'node:assert/strict';
import { createSchedule, confirmBooking, setTaskDone } from './schedule.mjs';

const first = { room: '4', arrival: '2027-07-12', departure: '2027-07-15' };
const next = { room: '4', arrival: '2027-07-15', departure: '2027-07-17' };

test('confirmation adds a staff task without sharing booking details', () => {
  const initial = createSchedule([first]);
  const { schedule } = confirmBooking(initial, { ...next, notes: 'Internal memo' });
  assert.deepEqual(initial, { stays: [first], tasks: [] });
  assert.deepEqual(schedule.stays, [first, next]);
  assert.deepEqual(schedule.tasks, [{ room: '4', date: next.arrival, done: false }]);
});

test('a stale or repeated request changes nothing and produces no duplicate task', () => {
  const state = createSchedule([first, next]);
  const result = confirmBooking(state, next);
  assert.equal(result.available, false);
  assert.equal(result.schedule, state);
  assert.deepEqual(result.turnoverDates, []);
  assert.throws(() => createSchedule([next, next]), /Overlapping/);
});

test('filling a gap at both ends adds two tasks in date order', () => {
  const later = { room: '4', arrival: '2027-07-17', departure: '2027-07-21' };
  const initial = createSchedule([later, first]);
  assert.deepEqual(initial.tasks, []);
  const { schedule } = confirmBooking(initial, next);
  assert.deepEqual(schedule.tasks.map(task => task.date), [next.arrival, next.departure]);
});

test('completion and reopening only affect the chosen room on the chosen date', () => {
  const initial = createSchedule([
    { ...next, room: '5' }, { ...first, room: '5' }, first, next
  ]);
  const completed = setTaskDone(initial, '4', next.arrival, true);
  assert.deepEqual(completed.tasks.map(t => [t.room, t.done]), [['4', true], ['5', false]]);
  assert.deepEqual(setTaskDone(completed, '4', next.arrival, false), initial);
  assert.equal(initial.tasks[0].done, false);
  assert.throws(() => setTaskDone(initial, '9', next.arrival, false), /Unknown turnover/);
  assert.throws(() => setTaskDone(initial, '4', next.arrival, 'yes'), TypeError);
});

test('new confirmations keep done tasks, and reset restores the original schedule', () => {
  const reset = () => createSchedule([first, next]);
  const done = setTaskDone(reset(), '4', next.arrival, true);
  const { schedule } = confirmBooking(done, { room: '4', arrival: next.departure, departure: '2027-07-19' });
  assert.deepEqual(schedule.tasks.map(t => t.done), [true, false]);
  assert.deepEqual(reset().tasks, [{ room: '4', date: next.arrival, done: false }]);
});
