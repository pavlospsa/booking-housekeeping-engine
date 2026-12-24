import { checkStay } from './booking-rules.mjs';

/**
 * Validate again at confirmation time. A rejected request leaves both lists intact.
 * The only fields the housekeeping view needs are the room, date and task status.
 */
export function confirmBooking(schedule, request) {
  const result = checkStay(schedule.stays, request);
  if (!result.available) return { ...result, schedule };

  const { room, arrival, departure } = request;
  const added = result.turnoverDates.map(date => ({ room, date, done: false }));
  const tasks = [...schedule.tasks, ...added].sort((a, b) =>
    a.date.localeCompare(b.date) || a.room.localeCompare(b.room, 'en', { numeric: true })
  );
  const stays = [...schedule.stays, { room, arrival, departure }];
  return { ...result, schedule: { stays, tasks } };
}

export function createSchedule(stays = []) {
  let schedule = { stays: [], tasks: [] };
  for (const stay of stays) {
    const result = confirmBooking(schedule, stay);
    if (!result.available) throw new RangeError('Overlapping initial reservations');
    schedule = result.schedule;
  }
  return schedule;
}

// Each room has at most one turnover per date because all stays occupy at least one night.
export function setTaskDone(schedule, room, date, done) {
  if (typeof done !== 'boolean') throw new TypeError('Expected a boolean status');
  const index = schedule.tasks.findIndex(task => task.room === room && task.date === date);
  if (index === -1) throw new RangeError('Unknown turnover');
  const tasks = [...schedule.tasks];
  tasks[index] = { ...tasks[index], done };
  return { ...schedule, tasks };
}
