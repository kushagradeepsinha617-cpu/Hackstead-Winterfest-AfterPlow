/** @typedef {'east' | 'west'} Ramp */
/** @typedef {{ start: number, ramp: Ramp }} Job */

export const end = 40;
export const plow = 15;
export const duration = 10;
export const slots = [0, 15, 25];
export const names = { east: 'East Ramp', west: 'West Ramp' };
export const original = [
  { start: 0, ramp: 'east' },
  { start: 15, ramp: 'west' },
  { start: 25, ramp: 'east' },
];

const links = [
  ['home', 'east-crossing'],
  ['east-crossing', 'warming-center', 'east'],
  ['west-stop', 'west-crossing'],
  ['west-crossing', 'warming-center', 'west'],
];
const origins = ['home', 'west-stop'];

function canReachCenter(origin, ramps) {
  const visited = new Set([origin]);
  const queue = [origin];
  for (const current of queue) {
    if (current === 'warming-center') return true;
    for (const [from, to, ramp] of links) {
      if (ramp && !ramps[ramp]) continue;
      const neighbor = current === from ? to : current === to ? from : null;
      if (neighbor && !visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
  }
  return false;
}

function validate(jobs) {
  for (const [index, job] of jobs.entries()) {
    if (!slots.includes(job.start) || !Object.hasOwn(names, job.ramp) || job.start + duration > end) {
      throw new Error('Invalid clearing job.');
    }
    if (index > 0 && jobs[index - 1].start + duration > job.start) {
      throw new Error('The crew can do only one job at a time.');
    }
  }
}

/** @param {Job[]} jobs */
export function simulate(jobs) {
  const sorted = [...jobs].sort((a, b) => a.start - b.start);
  validate(sorted);
  // Complete jobs before the plow at the same timestamp so newly deposited snow wins.
  const events = sorted.map(job => ({ time: job.start + duration, ramp: job.ramp }));
  events.push({ time: plow, ramp: null });
  events.sort((a, b) => a.time - b.time);

  const ramps = { east: false, west: false };
  const reblocked = new Set();
  const frames = [{ time: 0, road: false, ramps: { ...ramps }, routes: origins.map(() => false), message: 'Snow blocks both step-free approaches.' }];
  let road = false;
  let repeats = 0;
  for (const { time, ramp } of events) {
    let message;
    if (ramp === null) {
      road = true;
      if (ramps.east) {
        reblocked.add('east');
        message = 'The plow clears Main Street and reblocks East Ramp.';
      } else {
        message = 'The plow clears Main Street and leaves snow at East Ramp.';
      }
      ramps.east = false;
    } else if (ramps[ramp]) {
      message = names[ramp] + ' was already clear when the crew arrived.';
    } else {
      if (reblocked.delete(ramp)) repeats++;
      ramps[ramp] = true;
      message = 'The crew clears ' + names[ramp] + '.';
    }
    const frame = { time, road, ramps: { ...ramps }, routes: origins.map(origin => canReachCenter(origin, ramps)), message };
    if (frames.at(-1).time === time) frames.pop();
    frames.push(frame);
  }

  const journeys = origins.map((_, index) => {
    const changes = frames.filter((frame, position) => position > 0 && frame.routes[index] !== frames[position - 1].routes[index]);
    const disconnected = frames.reduce((total, frame, position) =>
      total + (frame.routes[index] ? 0 : (frames[position + 1]?.time ?? end) - frame.time), 0);
    return {
      disconnected,
      firstOpen: changes.find(frame => frame.routes[index])?.time ?? null,
      lastOpen: frames.at(-1).routes[index] ? changes.at(-1)?.time ?? null : null,
      interruptions: changes.filter(frame => !frame.routes[index]).map(frame => frame.time),
    };
  });

  return {
    frames, journeys, repeats,
    disconnected: journeys.reduce((total, journey) => total + journey.disconnected, 0),
    available: frames.at(-1).routes.filter(Boolean).length,
    fullyRestored: journeys.every(journey => journey.lastOpen !== null)
      ? Math.max(...journeys.map(journey => journey.lastOpen))
      : Infinity,
  };
}

export function frameAt(result, time) {
  return result.frames.findLast(frame => frame.time <= time) ?? result.frames[0];
}

export function recommend() {
  const candidates = [];
  function assign(index, jobs) {
    if (index === slots.length) {
      candidates.push({ jobs, result: simulate(jobs) });
      return;
    }
    assign(index + 1, jobs);
    for (const ramp of ['east', 'west']) {
      const start = slots[index];
      if ((jobs.at(-1)?.start ?? -duration) + duration <= start && start + duration <= end) {
        assign(index + 1, [...jobs, { start, ramp }]);
      }
    }
  }
  assign(0, []);
  candidates.sort((a, b) =>
    a.result.disconnected - b.result.disconnected ||
    a.result.repeats - b.result.repeats ||
    a.result.fullyRestored - b.result.fullyRestored ||
    a.jobs.length - b.jobs.length);
  return candidates[0];
}

export function clock(minute) {
  return minute === null ? 'Never' : '08:' + String(minute).padStart(2, '0');
}
