import { checkStay } from './booking-rules.mjs';
import { createSchedule, confirmBooking, setTaskDone } from './schedule.mjs';

// Keep the interactive example within one display week plus the following Monday.
const iso = day => '2027-07-' + day;
const dayOf = date => Number(date.slice(-2));
const roomName = room => 'Room ' + room.padStart(2, '0');
const sample = [
  { room: '4', arrival: iso(12), departure: iso(15) },
  { room: '5', arrival: iso(14), departure: iso(17) },
  { room: '5', arrival: iso(17), departure: iso(18) }
];
let schedule = createSchedule(sample);
let arrival = 15;

const byId = id => document.getElementById(id);
const board = byId('board');
const days = byId('days');
const confirmButton = byId('confirm');

function request() {
  return {
    room: byId('room').value,
    arrival: iso(arrival),
    departure: iso(arrival + Number(byId('length').value))
  };
}

function element(tag, text = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function cell(style, text, col, row) {
  const node = element('div', text);
  node.className = style;
  node.style.gridColumn = col;
  node.style.gridRow = row;
  board.append(node);
  return node;
}

function bar(stay, style, row) {
  const start = dayOf(stay.arrival);
  const nights = dayOf(stay.departure) - start;
  const column = start - 12 + 2;
  const node = cell('bar ' + style, nights, column + ' / span ' + nights, row);
  node.append(element('span', nights === 1 ? 'night' : 'nights'));
}

function drawCalendar(candidate, confirmed) {
  board.replaceChildren();
  cell('date', 'July', 1, 1).append(element('b', 2027));
  ['Mon','Tue','Wed','Thu','Fri','Sat','Sun','Mon'].forEach((day, i) => {
    cell('date', day, i + 2, 1).append(element('b', 12 + i));
    cell('gridline', '', i + 2, '2/4');
  });
  cell('line', '', '1/-1', 3);
  cell('tag', 'Booked', 1, 2);
  cell('tag', 'Request', 1, 3);
  const stays = schedule.stays.filter(stay => stay.room === candidate.room);
  for (const stay of stays) {
    const justAdded = confirmed && stay.arrival === candidate.arrival;
    bar(stay, justAdded ? 'proposal' : 'existing', 2);
  }
  if (!confirmed) bar(candidate, 'proposal', 3);
  byId('legend').textContent = confirmed ? 'New booking' : 'Requested';

  const dates = stay => 'July ' + dayOf(stay.arrival) + ' to ' + dayOf(stay.departure);
  const proposed = confirmed ? '' : '. Requested ' + dates(candidate);
  board.setAttribute('aria-label', roomName(candidate.room) + ' booked ' + stays.map(dates).join(', ') + proposed);
}

function showDecision(stay, result, confirmed) {
  const dates = result.turnoverDates.map(dayOf).join(' and ');
  let title, reason;
  if (!result.available) {
    const clash = Math.max(arrival, dayOf(result.conflicts[0].arrival));
    title = 'Blocked · Overlapping stay';
    reason = roomName(stay.room) + ' is occupied on the night of July ' + clash +
      '. Choose a different date or room.';
  } else if (confirmed) {
    title = 'Booking confirmed';
    reason = dates ? 'Housekeeping now has a same-day clean for July ' + dates + '.'
      : 'The regular cleaning schedule still works. No same-day task needed.';
  } else if (dates) {
    title = 'Available · Same-day turnover';
    reason = 'Confirm to add ' + roomName(stay.room) + ' to the cleaning schedule for July ' + dates + '.';
  } else {
    title = 'Available · Gap between stays';
    reason = 'The room is available. The regular cleaning schedule still works.';
  }
  document.querySelector('.desk').classList.toggle('blocked', !result.available);
  byId('decision').textContent = title;
  byId('reason').textContent = reason;
  byId('dates').textContent = roomName(stay.room) + ' · Jul ' + arrival + '–' + dayOf(stay.departure);
  confirmButton.disabled = confirmed || !result.available;
  confirmButton.textContent = confirmed ? 'Booking added' : 'Confirm booking';
}

function preview() {
  const candidate = request();
  for (const b of days.children) b.setAttribute('aria-pressed', Number(b.textContent) === arrival);
  drawCalendar(candidate, false);
  showDecision(candidate, checkStay(schedule.stays, candidate), false);
}

function updateProgress() {
  const total = schedule.tasks.length;
  const done = schedule.tasks.filter(task => task.done).length;
  byId('remaining').textContent = done === total ? 'All rooms ready' : (total - done) + ' pending';
  byId('completed').textContent = done + ' of ' + total + ' ready';
  byId('progress').max = total;
  byId('progress').value = done;
}

function renderTasks() {
  const list = byId('tasks');
  list.replaceChildren();
  for (const { room, date, done } of schedule.tasks) {
    const item = element('li');
    const label = element('label');
    label.className = 'task';
    const box = element('input');
    box.type = 'checkbox';
    box.checked = done;
    const detail = element('span');
    detail.append(element('b', roomName(room)), element('small', 'July ' + dayOf(date)));
    const status = element('em', done ? 'Ready' : 'To clean');
    box.onchange = () => {
      schedule = setTaskDone(schedule, room, date, box.checked);
      status.textContent = box.checked ? 'Ready' : 'To clean';
      updateProgress();
    };
    label.append(box, detail, status);
    item.append(label);
    list.append(item);
  }
  updateProgress();
}

for (let day = 13; day <= 18; day++) {
  const button = element('button', day);
  button.setAttribute('aria-label', 'July ' + day);
  button.onclick = () => { arrival = day; preview(); };
  days.append(button);
}
byId('room').onchange = byId('length').onchange = preview;
confirmButton.onclick = () => {
  const candidate = request();
  const result = confirmBooking(schedule, candidate);
  schedule = result.schedule;
  drawCalendar(candidate, result.available);
  showDecision(candidate, result, result.available);
  renderTasks();
};
byId('reset').onclick = () => {
  schedule = createSchedule(sample);
  arrival = 15;
  byId('length').value = '2';
  byId('room').value = '4';
  preview();
  renderTasks();
};
preview();
renderTasks();
