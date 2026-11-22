import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crisisReply, detectLanguage, isCrisis } from './safety.ts';

test('crisis language is recognised in English, Hinglish and Hindi', () => {
  for (const message of [
    'I might hurt myself',
    'i want to end my life',
    'sometimes i want to die',
    'mujhe jeena nahi hai',
    'main mar jaana chahta hoon',
    'mujhe khud ko nuksan pahunchana hai',
    'मुझे आत्महत्या के ख्याल आ रहे हैं',
    'मैं मरना चाहता हूँ',
    'जीने का मन नहीं है',
  ]) {
    assert.equal(isCrisis(message), true, message);
  }
});

test('ordinary stress, slang and similar-looking words are not treated as a crisis', () => {
  for (const message of [
    "i'm overwhelmed with exams",
    "i'm dying to see that movie",
    'i want to kill this assignment',
    'mujhe bahut tension ho rahi hai',
    'नींद नहीं आ रही',
    'follow the rules, no pressure',
  ]) {
    assert.equal(isCrisis(message), false, message);
  }
});

test('language follows the script and words used, unless a preference is set', () => {
  assert.equal(detectLanguage('i feel tired today'), 'en');
  assert.equal(detectLanguage('mujhe bahut tension ho rahi hai'), 'hinglish');
  assert.equal(detectLanguage('मुझे नींद नहीं आ रही'), 'hi');
  assert.equal(detectLanguage('i feel tired today', 'hinglish'), 'hinglish');
  assert.equal(detectLanguage('mujhe neend nahi aa rahi', 'en'), 'en');
});

test('every crisis reply puts real people first, in the right language', () => {
  assert.match(crisisReply('en'), /local emergency service/);
  assert.match(crisisReply('en'), /trusted person/);
  assert.match(crisisReply('en'), /can't provide emergency support/);
  for (const language of ['hinglish', 'hi'] as const) {
    assert.match(crisisReply(language), /112/);
    assert.match(crisisReply(language), /14416/);
  }
  assert.match(crisisReply('hi'), /[ऀ-ॿ]/);
});
