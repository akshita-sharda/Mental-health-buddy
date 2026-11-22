import { test } from 'node:test';
import assert from 'node:assert/strict';
import { elapsedSeconds, breathingPhase } from './breathing.ts';

test('delayed timer callbacks catch up to elapsed real time', () => {
  assert.equal(elapsedSeconds(12, 1000, 6500, 120), 17);
});

test('resuming preserves previous progress without counting paused time', () => {
  assert.equal(elapsedSeconds(34, 50000, 52000, 120), 36);
});

test('completion clamps exactly at the selected duration', () => {
  assert.equal(elapsedSeconds(58, 0, 4000, 60), 60);
});

test('subsecond callbacks and a backwards clock never remove progress', () => {
  assert.equal(elapsedSeconds(8, 1000, 1600, 120), 8);
  assert.equal(elapsedSeconds(8, 1000, 900, 120), 8);
});

test('breathing changes phase at the selected comfortable pace', () => {
  assert.equal(breathingPhase(0, 4), 'in');
  assert.equal(breathingPhase(3, 4), 'in');
  assert.equal(breathingPhase(4, 4), 'out');
  assert.equal(breathingPhase(8, 4), 'in');
  assert.equal(breathingPhase(5, 5), 'out');
});

test('rhythms: even breathing matches the original phase logic', async () => {
  const { rhythmPhase, findRhythm } = await import('./breathing.ts');
  const even = findRhythm('even-4');
  for (let s = 0; s < 40; s++) assert.equal(rhythmPhase(s, even).phase, breathingPhase(s, 4));
});

test('rhythms: a longer exhale lengthens only the way out, never a hold', async () => {
  const { rhythmPhase, findRhythm } = await import('./breathing.ts');
  const long = findRhythm('long-exhale');
  assert.deepEqual([long.inhale, long.exhale], [4, 6]);
  assert.deepEqual(rhythmPhase(0, long), { phase: 'in', remaining: 4 });
  assert.deepEqual(rhythmPhase(3, long), { phase: 'in', remaining: 1 });
  assert.deepEqual(rhythmPhase(4, long), { phase: 'out', remaining: 6 });
  assert.deepEqual(rhythmPhase(9, long), { phase: 'out', remaining: 1 });
  assert.deepEqual(rhythmPhase(10, long), { phase: 'in', remaining: 4 });
});

test('rhythms: unknown ids fall back to a comfortable default', async () => {
  const { findRhythm } = await import('./breathing.ts');
  assert.equal(findRhythm('nope').id, 'even-4');
});
