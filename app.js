import { clock, end, frameAt, names, original, plow, recommend, simulate, slots } from './simulation.js';
import { drawMap } from './map.js';

const el = id => document.getElementById(id);
const baseline = simulate(original);
const suggestion = recommend();
let jobs = original;
let revised = baseline;
let time = 0;
let follow = false;
let timer;

for (const start of slots) {
  const field = document.createElement('label');
  field.textContent = clock(start);
  const select = document.createElement('select');
  select.id = 'slot-' + start;
  for (const [value, label] of [['', 'No job'], ['east', 'Clear East Ramp'], ['west', 'Clear West Ramp']]) {
    select.add(new Option(label, value));
  }
  select.onchange = () => {
    jobs = slots.flatMap(slot => {
      const ramp = el('slot-' + slot).value;
      return ramp ? [{ start: slot, ramp }] : [];
    });
    updateSchedule('Schedule updated. Both timelines use the same storm events.');
  };
  field.append(select);
  el('slots').append(field);
}

function drawPlan(id, result) {
  const frame = frameAt(result, time);
  const status = frame.routes.map((open, index) =>
    '<span class="' + (open ? 'available' : 'unavailable') + '"><b>' +
    (index === 0 ? 'Maya’s route' : 'West Stop route') + '</b>' +
    (open ? 'Available' : 'Blocked') + '</span>').join('');
  const map = el('map-' + id);
  map.setAttribute('aria-label', 'Northfield at ' + clock(time) + '. ' + frame.message + ' Maya’s route is ' +
    (frame.routes[0] ? 'available' : 'blocked') + '. West Stop route is ' + (frame.routes[1] ? 'available.' : 'blocked.'));
  drawMap(map, frame, follow);
  el('road-' + id).textContent = frame.road ? 'ROAD CLEAR' : 'ROAD SNOWED IN';
  el('road-' + id).classList.toggle('road-clear', frame.road);
  el('snapshot-' + id).innerHTML = status;
  el('note-' + id).textContent = follow
    ? 'Maya · ' + (frame.routes[0] ? 'Can reach the warming center now.' : 'East Ramp blocks the route now.')
    : clock(frame.time) + ' · ' + frame.message;
}

function drawTime() {
  el('time').value = time;
  el('time').setAttribute('aria-valuetext', clock(time));
  el('time').style.setProperty('--progress', (time / end * 100) + '%');
  el('clock').value = clock(time);
  drawPlan('a', baseline);
  drawPlan('b', revised);
}

function drawComparison() {
  const rows = [
    ['Disconnected journey-minutes', baseline.disconnected, revised.disconnected],
    ['Repeat clearing jobs', baseline.repeats, revised.repeats],
    ['Journeys available', baseline.available + ' / 2', revised.available + ' / 2'],
    ['Maya’s first opening', clock(baseline.journeys[0].firstOpen), clock(revised.journeys[0].firstOpen)],
    ['Maya’s final reopening', clock(baseline.journeys[0].lastOpen), clock(revised.journeys[0].lastOpen)],
  ];
  el('comparison').innerHTML = '<table><thead><tr><th scope="col">Metric</th><th scope="col">Original</th><th scope="col">Revised</th></tr></thead><tbody>' +
    rows.map(([label, before, after]) => '<tr><th scope="row">' + label + '</th><td>' + before + '</td><td>' + after + '</td></tr>').join('') +
    '</tbody></table>';
}

function updateSchedule(message) {
  revised = simulate(jobs);
  for (const start of slots) el('slot-' + start).value = jobs.find(job => job.start === start)?.ramp ?? '';
  el('schedule-summary').textContent = jobs.length ? jobs.map(job => names[job.ramp].replace(' Ramp', '')).join(' → ') : 'No clearing jobs scheduled';
  el('recommendation').textContent = message;
  drawTime();
  drawComparison();
}

function pause() {
  clearInterval(timer);
  timer = undefined;
  el('play').textContent = '▶ Play';
}

el('play').onclick = () => {
  if (timer !== undefined) {
    pause();
    return;
  }
  if (time >= end) {
    time = 0;
    drawTime();
  }
  el('play').textContent = 'Ⅱ Pause';
  timer = setInterval(() => {
    time += 1;
    drawTime();
    if (time >= end) pause();
  }, 430);
};
el('time').oninput = event => {
  pause();
  time = Number(event.target.value);
  drawTime();
};
el('jump').onclick = () => {
  pause();
  time = plow;
  drawTime();
};
el('follow').onclick = () => {
  follow = !follow;
  el('follow').setAttribute('aria-pressed', follow);
  drawTime();
};
el('suggest').onclick = () => {
  pause();
  jobs = suggestion.jobs;
  updateSchedule('Clear West Ramp at 08:00 and East Ramp after the 08:15 plow pass. West opens at 08:10, and Maya’s route opens at 08:25 without being reblocked.');
};
el('reset').onclick = () => {
  pause();
  time = 0;
  jobs = original;
  follow = false;
  el('follow').setAttribute('aria-pressed', 'false');
  updateSchedule('Try the suggested order or assign jobs yourself.');
};
window.addEventListener('resize', drawTime);
updateSchedule('Try the suggested order or assign jobs yourself.');
