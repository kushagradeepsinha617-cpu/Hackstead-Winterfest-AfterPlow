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
