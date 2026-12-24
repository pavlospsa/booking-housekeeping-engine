// A stay occupies nights in [arrival, departure) on the property's calendar.
// Fixed-width calendar dates compare chronologically without time-zone conversions.
function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split('-').map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return year > 0 && month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1];
}

function validateStay(stay, label) {
  if (!stay || typeof stay !== 'object' || Array.isArray(stay)) {
    throw new TypeError(`${label} must be a stay object`);
  }
  if (typeof stay.room !== 'string' || !stay.room || stay.room !== stay.room.trim()) {
    throw new TypeError(`${label}.room must be a non-empty, trimmed string`);
  }
  for (const field of ['arrival', 'departure']) {
    if (!isCalendarDate(stay[field])) {
      throw new RangeError(`${label}.${field} must be a valid YYYY-MM-DD date`);
    }
  }
  if (stay.arrival >= stay.departure) {
    throw new RangeError(`${label}.departure must be after arrival`);
  }
}

/**
 * Check one proposed stay against existing reservations without changing them.
 * Only an accepted stay can create new same-day cleaning tasks.
 */
export function checkStay(stays, candidate) {
  if (!Array.isArray(stays)) throw new TypeError('stays must be an array');
  validateStay(candidate, 'candidate');

  const conflicts = [];
  const turnovers = new Set();
  for (const [index, stay] of stays.entries()) {
    validateStay(stay, `stays[${index}]`);
    if (stay.room !== candidate.room) continue;

    if (candidate.arrival < stay.departure && stay.arrival < candidate.departure) {
      conflicts.push(stay);
    }
    if (stay.departure === candidate.arrival) turnovers.add(candidate.arrival);
    if (candidate.departure === stay.arrival) turnovers.add(candidate.departure);
  }

  const available = conflicts.length === 0;
  return { available, conflicts, turnoverDates: available ? [...turnovers].sort() : [] };
}
