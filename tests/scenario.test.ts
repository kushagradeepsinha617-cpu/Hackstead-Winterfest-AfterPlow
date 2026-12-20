import test from 'node:test'
import assert from 'node:assert/strict'
import { crewAt, deposits, explain, frameAt, original, recommend, simulate } from '../src/simulation.ts'
import type { Deposit, Job } from '../src/simulation.ts'

test('the original plan restores access twice for Maya', () => {
  const a = simulate(original)
  assert.deepEqual(a.routes.east, { blocked: 30, first: 10, closures: [15], sustained: 35 })
  assert.equal(a.routes.west.first, 25)
  assert.equal(a.disconnected, 55)
  assert.equal(a.repeats, 1)
  assert.equal(a.available, 2)
  assert.deepEqual(frameAt(a, 15).reblocked, ['east'])
})

test('the optimal plan trades a brief early opening for sustained access', () => {
  const { best, count } = recommend()
  assert.equal(count, 27)
  assert.deepEqual(best.jobs, [{ start: 0, ramp: 'west' }, { start: 15, ramp: 'east' }])
  assert.equal(best.disconnected, 35)
  assert.equal(best.repeats, 0)
  assert.equal(best.available, 2)
  assert.equal(best.routes.east.sustained, 25)
  assert.equal(best.routes.west.first, 10)
  assert.match(explain(simulate(original), best).delta, /20 fewer/)
})

test('plow changes the road and crossing together, scrubbing is reversible', () => {
  const a = simulate(original)
  assert.equal(frameAt(a, 15).road, true)
  assert.equal(frameAt(a, 15).connected.east, false)
  assert.equal(frameAt(a, 14.9).connected.east, true)
  assert.equal(frameAt(a, 0).road, false)
  assert.equal(crewAt(a, 10), undefined)
  assert.equal(crewAt(a, 25)?.ramp, 'east')
})

test('repeated work counts only after a successful ramp is buried again', () => {
  assert.equal(simulate([{ start: 0, ramp: 'west' }, { start: 15, ramp: 'west' }]).repeats, 0)
  assert.equal(simulate([]).disconnected, 80)
  assert.equal(simulate([]).available, 0)
  assert.equal(simulate([original[0]]).routes.east.sustained, null)
})

test('crew slots cannot overlap or run outside the simulation', () => {
  assert.throws(() => simulate([original[0], original[0]]), /Overlapping/)
  assert.throws(() => simulate([{ start: 40, ramp: 'east' }]), /Invalid/)
  assert.throws(() => simulate([{ start: 0, ramp: 'north' } as unknown as Job]), /Invalid/)
})

test('all snow placements adapt both the plan and its explanation', () => {
  for (const target of Object.keys(deposits) as Deposit[]) {
    const { best } = recommend(target)
    const before = simulate(original, target)
    assert.equal(best.available, 2)
    assert.ok(best.disconnected <= before.disconnected)
    assert.equal(best.disconnected, target === 'both' ? 55 : 35)
    assert.ok(explain(before, best).instruction.includes(best.jobs[0].ramp === 'east' ? 'East Ramp' : 'West Ramp'))
  }
  assert.equal(recommend('west').best.jobs[0].ramp, 'east')
  assert.match(explain(simulate(original, 'west'), recommend('west').best).pass, /West Ramp/)
})

// Reference model for the Northfield fixture. Derive each minute directly
// from the job list, independent of event replay and graph traversal.
const snowCases = [
  ['east', ['east'], 1],
  ['west', ['west'], 1],
  ['both', ['east', 'west'], 4],
  ['neither', [], 2],
] as const
const options = [null, 'east', 'west'] as const

for (const [placement, affected, expectedTies] of snowCases) {
  test('all 27 schedules match the minute-by-minute reference when snow lands on ' + placement, () => {
    const scores: number[][] = []
    for (const first of options) for (const second of options) for (const third of options) {
      const jobs: Job[] = []
      if (first) jobs.push({ ramp: first, start: 0 })
      if (second) jobs.push({ ramp: second, start: 15 })
      if (third) jobs.push({ ramp: third, start: 25 })

      const result = simulate(jobs, placement)
      const context = JSON.stringify(jobs)
      const minutes = Array.from({ length: 41 }, (_, i) => i)
      let total = 0
      let repeats = 0
      let restored = 0
      let available = 0
      for (const ramp of ['east', 'west'] as const) {
        const buried = affected.some(side => side === ramp)
        const work = jobs.filter(job => job.ramp === ramp)
        const open = minutes.map(t => work.some(job =>
          job.start + 10 <= t && (!buried || t < 15 || job.start >= 15)))
        const blocked = open.slice(0, 40).filter(value => !value).length
        const closes = minutes.filter(t => t > 0 && open[t - 1] && !open[t])
        const sustained = open[40] ? open.lastIndexOf(false) + 1 : null
        assert.deepEqual(result.routes[ramp], {
          first: open.includes(true) ? open.indexOf(true) : null,
          closures: closes, sustained, blocked,
        }, context)
        if (open[40]) available++
        if (closes.length && open[40]) repeats++
        total += blocked
        restored = Math.max(restored, sustained ?? Infinity)
        for (const t of minutes) {
          const frame = frameAt(result, t)
          assert.equal(frame.connected[ramp], open[t], context + ' at minute ' + t)
          assert.equal(frame.clear[ramp], open[t], context)
        }
      }
      for (const t of minutes) {
        assert.equal(frameAt(result, t).road, t >= 15, context)
        assert.deepEqual(crewAt(result, t), jobs.find(j => t >= j.start && t < j.start + 10), context)
      }
      assert.deepEqual([result.disconnected, result.repeats, result.restored, result.available],
        [total, repeats, restored, available], context)
      scores.push([total, repeats, restored, jobs.length])
    }
    const { best, count } = recommend(placement)
    assert.equal(scores.length, 27)
    assert.equal(count, scores.length)
    // Apply each tie-break separately so this also checks the production comparator.
    let winners = scores
    for (let i = 0; i < 4; i++) {
      const minimum = Math.min(...winners.map(score => score[i]))
      winners = winners.filter(score => score[i] === minimum)
    }
    assert.equal(winners.length, expectedTies)
    assert.deepEqual([best.disconnected, best.repeats, best.restored, best.jobs.length], winners[0])
  })
}
