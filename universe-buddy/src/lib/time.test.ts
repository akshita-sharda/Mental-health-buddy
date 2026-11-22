import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayPart } from './time.ts';

test('late night runs from 11pm until 5am', () => {
  for (const hour of [23, 0, 1, 4]) assert.equal(dayPart(hour), 'late', String(hour));
  for (const hour of [5, 9, 12, 17]) assert.equal(dayPart(hour), 'day', String(hour));
  for (const hour of [18, 21, 22]) assert.equal(dayPart(hour), 'evening', String(hour));
});
