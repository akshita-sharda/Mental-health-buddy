import { test } from 'node:test';
import assert from 'node:assert/strict';
import { speechLanguageTag, speechSupported, startDictation } from './speech.ts';

test('dictation language follows the language preference', () => {
  assert.equal(speechLanguageTag('hi'), 'hi-IN');
  for (const language of ['auto', 'en', 'hinglish'] as const) assert.equal(speechLanguageTag(language), 'en-IN');
});

test('without browser support dictation never starts and the control can hide', () => {
  assert.equal(speechSupported(), false);
  assert.equal(startDictation({ language: 'en', onFinal() {}, onEnd() {} }), null);
});
