import type { Mood } from './store.ts';

/**
 * Reads the feeling in a message so the companion's face can follow it.
 * It only looks at the words, on this device, and it can be wrong, so it returns null
 * when nothing clear is there and the companion simply stays as it is.
 * Covers English, Hinglish (Roman script) and Hindi (Devanagari).
 */

// Latin-script patterns use word boundaries; Devanagari has no word boundaries in JS, so those are plain substrings.
const latin = (words: string[]) => new RegExp(`\\b(?:${words.join('|')})\\b`, 'i');

const sad = {
  latin: latin([
    'sad', 'cry', 'crying', 'cried', 'lonely', 'alone', 'hurt', 'hurts', 'hurting', 'hopeless', 'worthless', 'empty', 'numb',
    'miss', 'missing', 'heartbroken', 'depressed', 'low', 'down', 'upset', 'broke up', 'lost',
    'udaas', 'dukhi', 'rona', 'ro raha', 'ro rahi', 'akela', 'akeli', 'tanha', 'dard', 'toot gaya', 'toot gayi', 'bura lag',
    'low lag', 'achha nahi lag', 'accha nahi lag',
  ]),
  deva: ['उदास', 'दुखी', 'रो ', 'रोना', 'अकेला', 'अकेली', 'दर्द', 'टूट', 'बुरा लग', 'मन भारी', 'अच्छा नहीं लग'],
};

const anxious = {
  latin: latin([
    'anxious', 'anxiety', 'stressed', 'stress', 'overwhelmed', 'panic', 'panicking', 'worried', 'worry', 'scared', 'afraid',
    'nervous', 'pressure', 'too much', 'cant cope', "can't cope", 'overthinking', 'exam', 'exams', 'deadline',
    'tension', 'ghabrahat', 'darr', 'dar lag', 'pareshan', 'pareshaan', 'overwhelmed hoon', 'bahut zyada', 'dimaag',
  ]),
  deva: ['घबराहट', 'डर', 'परेशान', 'तनाव', 'टेंशन', 'चिंता', 'दबाव', 'ज़्यादा सोच', 'ज्यादा सोच'],
};

const tired = {
  latin: latin([
    'tired', 'exhausted', 'sleepy', 'drained', 'burnt out', 'burned out', 'cant sleep', "can't sleep", 'insomnia', 'no sleep',
    'thak', 'thaka', 'thaki', 'thakan', 'neend', 'neend nahi',
  ]),
  deva: ['थक', 'नींद', 'थकान'],
};

const big = {
  latin: latin([
    'got the job', 'got selected', 'selected', 'passed', 'promotion', 'promoted', 'won', 'best day', 'cleared', 'got in',
    'results are out', 'topped', 'engaged', 'finally did it', 'so proud', 'select ho gaya', 'select ho gayi', 'pass ho gaya', 'pass ho gayi',
    'jeet', 'jeet gaya', 'jeet gayi',
  ]),
  deva: ['सेलेक्ट', 'पास हो', 'जीत', 'प्रमोशन', 'बहुत खुश'],
};

const glad = {
  latin: latin([
    'happy', 'glad', 'good', 'great', 'better', 'relieved', 'excited', 'grateful', 'thankful', 'thanks', 'thank you', 'fine',
    'okay', 'ok', 'love', 'loved', 'nice', 'smile', 'smiling', 'laugh', 'laughed',
    'khush', 'achha', 'accha', 'badhiya', 'mast', 'maza', 'shukriya', 'dhanyavad', 'acha',
  ]),
  deva: ['खुश', 'अच्छा', 'बढ़िया', 'मज़ा', 'मजा', 'शुक्रिया', 'धन्यवाद', 'राहत'],
};

// "not happy", "nahi achha", "not okay" mean the opposite, so they are read as low.
const negatedGood = {
  latin: /\b(?:not|never|no|isn't|isnt|nahi|nahin|na|nhi)\s+(?:\w+\s+){0,1}(?:happy|good|fine|okay|ok|great|better|well|achha|accha|acha|theek|thik)\b/i,
  deva: /(?:नहीं|ना)\s+(?:\S+\s+)?(?:खुश|अच्छा|ठीक|बेहतर)|(?:खुश|अच्छा|ठीक)\s+नहीं/,
};

const hits = (set: { latin: RegExp; deva: string[] }, text: string) =>
  set.latin.test(text) || set.deva.some(w => text.includes(w));

/** Returns the mood that best matches the message, or null when nothing clear is there. */
export function detectEmotion(text: string): Mood | null {
  const t = text.trim().toLowerCase();
  if (!t) return null;

  if (negatedGood.latin.test(t) || negatedGood.deva.test(t)) return 'concerned';
  if (hits(sad, t)) return 'concerned';
  if (hits(anxious, t)) return 'listening';
  if (hits(tired, t)) return 'sleepy';
  if (hits(big, t)) return 'celebrating';
  if (hits(glad, t)) return 'happy';
  return null;
}

/** How long a read feeling is held before the face eases back to neutral. */
export const SETTLE_MS = 30_000;
