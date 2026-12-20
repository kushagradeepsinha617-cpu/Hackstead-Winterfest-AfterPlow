export type Ramp = 'east' | 'west'
export type Deposit = Ramp | 'both' | 'neither'
export type Job = { start: number; ramp: Ramp }
export type Plan = readonly Job[]
export type Availability = Record<Ramp, boolean>
export const end = 40
export const plow = 15
export const duration = 10
export const slots = [0, 15, 25] as const
export const ramps: Ramp[] = ['east', 'west']
export const names = { east: 'East Ramp', west: 'West Ramp' }
export const original: Plan = [
  { start: 0, ramp: 'east' },
  { start: 15, ramp: 'west' },
  { start: 25, ramp: 'east' },
]
export const deposits: Record<Deposit, Ramp[]> = {
  east: ['east'], west: ['west'], both: ['east', 'west'], neither: [],
}

export function clock(minute: number | null) {
  return minute === null ? 'Never' : '08:' + String(Math.floor(minute)).padStart(2, '0')
}

export type Frame = {
  time: number
  road: boolean
  clear: Availability
  connected: Availability
  reblocked: Ramp[]
  message: string
}

type Link = readonly [string, string, Ramp?]
const paths: Link[] = [
  ['home', 'pine'],
  ['pine', 'east crossing', 'east'],
  ['east crossing', 'plaza'],
  ['stop', 'lake'],
  ['lake', 'west crossing', 'west'],
  ['west crossing', 'plaza'],
  ['plaza', 'shelter'],
]

// Traverse from the destination once to check all origins at this event.
function reachability(clear: Availability): Availability {
  const reachable = new Set(['shelter'])
  for (const node of reachable) {
    for (const [a, b, gate] of paths) {
      if (gate && !clear[gate]) continue
      if (a === node) reachable.add(b)
      if (b === node) reachable.add(a)
    }
  }
  return { east: reachable.has('home'), west: reachable.has('stop') }
}

function ordered(plan: Plan) {
  const jobs = [...plan].sort((a, b) => a.start - b.start)
  for (const [i, job] of jobs.entries()) {
    if (!slots.some(time => time === job.start) || !ramps.includes(job.ramp) || job.start + duration > end) {
      throw new Error('Invalid crew assignment')
    }
    if (i && jobs[i - 1].start + duration > job.start) throw new Error('Overlapping crew jobs')
  }
  return jobs
}

function journey(frames: Frame[], ramp: Ramp) {
  const openings: number[] = []
  const closures: number[] = []
  let blocked = 0
  for (const [i, frame] of frames.entries()) {
    const open = frame.connected[ramp]
    const until = frames[i + 1]?.time ?? end
    if (!open) blocked += until - frame.time
    if (open !== (frames[i - 1]?.connected[ramp] ?? false)) {
      if (open) openings.push(frame.time)
      else closures.push(frame.time)
    }
  }
  return {
    blocked,
    closures,
    first: openings[0] ?? null,
    sustained: frames.at(-1)!.connected[ramp] ? openings.at(-1)! : null,
  }
}

export function simulate(plan: Plan, deposit: Deposit = 'east') {
  const jobs = ordered(plan)
  const clear = { east: false, west: false }
  const frames: Frame[] = []
  const pending = new Set<Ramp>()
  let repeats = 0
  const times = new Set([0, plow, ...jobs.map(job => job.start + duration)])
  for (const time of [...times].sort((a, b) => a - b)) {
    const messages: string[] = []
    const reblocked: Ramp[] = []
    if (time === 0) messages.push('Both ramps start blocked by snow.')
    for (const { start, ramp } of jobs) {
      if (start + duration !== time) continue
      if (pending.delete(ramp)) repeats++
      messages.push(clear[ramp] ? names[ramp] + ' was already clear.' : 'The crew cleared ' + names[ramp] + '.')
      clear[ramp] = true
    }
    // A pass at the exact instant of a completion deposits fresh snow last.
    if (time === plow) {
      for (const ramp of deposits[deposit]) {
        if (clear[ramp]) {
          pending.add(ramp)
          reblocked.push(ramp)
        }
        clear[ramp] = false
      }
      messages.push('Main Street is clear.')
      if (reblocked.length) messages.push(reblocked.map(r => names[r]).join(' and ') + ' blocked again.')
      else if (deposit !== 'neither') messages.push('Snow lands on ' + deposits[deposit].map(r => names[r]).join(' and ') + '.')
    }
    frames.push({ time, road: time >= plow, clear: { ...clear }, connected: reachability(clear), reblocked, message: messages.join(' ') })
  }
  const routes = { east: journey(frames, 'east'), west: journey(frames, 'west') }
  const sustained = ramps.map(r => routes[r].sustained ?? Infinity)
  return {
    jobs, deposit, frames, routes, repeats,
    disconnected: routes.east.blocked + routes.west.blocked,
    available: sustained.filter(Number.isFinite).length,
    restored: Math.max(...sustained),
  }
}

export type Result = ReturnType<typeof simulate>

export function frameAt(result: Result, minute: number) {
  return result.frames.findLast(frame => frame.time <= minute) ?? result.frames[0]
}

export function crewAt(result: Result, minute: number) {
  return result.jobs.find(job => job.start <= minute && minute < job.start + duration)
}

export function recommend(deposit: Deposit = 'east') {
  const choices: Result[] = []
  function explore(i: number, jobs: Job[]) {
    if (i === slots.length) {
      choices.push(simulate(jobs, deposit))
      return
    }
    explore(i + 1, jobs)
    const start = slots[i]
    if ((jobs.at(-1)?.start ?? -duration) + duration > start || start + duration > end) return
    for (const ramp of ramps) explore(i + 1, [...jobs, { start, ramp }])
  }
  explore(0, [])
  choices.sort((a, b) =>
    a.disconnected - b.disconnected ||
    a.repeats - b.repeats ||
    a.restored - b.restored ||
    a.jobs.length - b.jobs.length)
  return { best: choices[0], count: choices.length }
}

export function explain(before: Result, after: Result) {
  const affected = deposits[after.deposit]
  const sequence = after.jobs.map(job => names[job.ramp] + ' at ' + clock(job.start))
  const instruction = sequence.length ? 'Clear ' + sequence.join(', then ') + '.' : 'The crew is idle throughout.'
  const pass = affected.length ? 'The ' + clock(plow) + ' plow pushes snow onto ' +
    affected.map(r => names[r]).join(' and ') + '.' : 'The plow leaves both ramps untouched.'
  const impact = before.disconnected - after.disconnected
  const delta = impact === 0 ? 'Both schedules have the same total disruption.' :
    Math.abs(impact) + (impact > 0 ? ' fewer' : ' more') + ' disconnected journey-minutes.'
  const maya = after.routes.east.sustained
  const access = maya === null ? 'Maya ends the scenario without a route.' :
    'Maya has lasting access from ' + clock(maya) + '.'
  return { instruction, pass, delta, access }
}
