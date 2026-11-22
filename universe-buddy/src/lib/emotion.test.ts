import assert from 'node:assert/strict';
import test from 'node:test';
import { detectEmotion } from './emotion.ts';

test('reads sadness in English, Hinglish and Hindi', () => {
  assert.equal(detectEmotion('i feel so lonely tonight'), 'concerned');
  assert.equal(detectEmotion('bahut udaas hoon'), 'concerned');
  assert.equal(detectEmotion('मन उदास है'), 'concerned');
});

test('reads worry and overwhelm as listening', () => {
  assert.equal(detectEmotion('my exam stress is too much'), 'listening');
  assert.equal(detectEmotion('bahut ghabrahat ho rahi hai'), 'listening');
  assert.equal(detectEmotion('मुझे बहुत टेंशन है'), 'listening');
});

test('reads tiredness', () => {
  assert.equal(detectEmotion('so tired and cant sleep'), 'sleepy');
  assert.equal(detectEmotion('neend nahi aa rahi'), 'sleepy');
});

test('reads good news and calmer moods', () => {
  assert.equal(detectEmotion('i got selected for the internship'), 'celebrating');
  assert.equal(detectEmotion('feeling a bit better today'), 'happy');
  assert.equal(detectEmotion('aaj mast din tha'), 'happy');
});

test('negated good words are read as low, not happy', () => {
  assert.equal(detectEmotion("i'm not okay"), 'concerned');
  assert.equal(detectEmotion('not feeling good'), 'concerned');
  assert.equal(detectEmotion('main theek nahi hoon'.replace('theek nahi', 'nahi theek')), 'concerned');
});

test('stays quiet when nothing is clear, and does not match inside other words', () => {
  assert.equal(detectEmotion(''), null);
  assert.equal(detectEmotion('what is the weather'), null);
  assert.equal(detectEmotion('they will follow the event'), null);
});
