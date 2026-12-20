import test from 'node:test';
import assert from 'node:assert/strict';
import { frameAt, original, recommend, simulate } from './simulation.js';

test('the original plan opens Maya’s route, reblocks it, then restores it', () => {
  const result = simulate(original);
  assert.equal(result.disconnected, 55);
  assert.equal(result.repeats, 1);
  assert.equal(result.available, 2);
  assert.deepEqual(result.journeys[0], { disconnected: 30, firstOpen: 10, lastOpen: 35, interruptions: [15] });
  assert.equal(result.journeys[1].firstOpen, 25);
  assert.equal(frameAt(result, 14).routes[0], true);
  assert.equal(frameAt(result, 15).road, true);
  assert.equal(frameAt(result, 15).routes[0], false);
});

test('the recommendation clears West and then East with no repeat work', () => {
  const { jobs, result } = recommend();
  assert.deepEqual(jobs, [{ start: 0, ramp: 'west' }, { start: 15, ramp: 'east' }]);
  assert.equal(result.disconnected, 35);
  assert.equal(result.repeats, 0);
  assert.equal(result.available, 2);
  assert.equal(result.journeys[0].lastOpen, 25);
  assert.equal(result.journeys[1].lastOpen, 10);
});

test('empty plans and invalid or overlapping crew jobs are handled', () => {
  assert.equal(simulate([]).disconnected, 80);
  assert.equal(simulate([]).available, 0);
  assert.throws(() => simulate([{ start: 0, ramp: 'east' }, { start: 0, ramp: 'west' }]), /only one job/);
  assert.throws(() => simulate([{ start: 40, ramp: 'east' }]), /Invalid/);
  assert.throws(() => simulate([{ start: 0, ramp: 'constructor' }]), /Invalid/);
});

test('revisiting an already clear ramp does not count as clearing reblocked snow', () => {
  assert.equal(simulate([{ start: 0, ramp: 'west' }, { start: 15, ramp: 'west' }]).repeats, 0);
  assert.deepEqual(simulate(original), simulate(original));
});
