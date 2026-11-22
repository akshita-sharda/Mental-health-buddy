// The companion adapter. Two paths, one interface:
//  - demo: sample replies chosen on this device (no network, no history)
//  - live: the site's existing /api/companion/conversation endpoint, which holds the provider key on
//          the server and only works after the person gives consent. Only this session's messages are
//          sent, and nothing is stored by this site.
// If live mode is off or fails, replies fall back to demo so the screen never dead-ends.
// Crisis language is always answered on-device with a fixed reply; it never waits on a model.
import { crisisReply, detectLanguage, isCrisis } from './safety.ts';
import type { Language, LanguagePreference } from './safety.ts';

export interface ChatTurn {
  role: 'user' | 'buddy';
  text: string;
}

export interface ReplyOptions {
  vibe?: string;
  tone?: string;
  name?: string;
  language?: LanguagePreference;
  history?: ChatTurn[];
  live?: boolean;
  signal?: AbortSignal;
  delay?: number;
}

export interface CompanionReply {
  text: string;
  source: 'demo' | 'live';
  crisis: boolean;
  fellBack: boolean;
}

type Topic = 'overwhelm' | 'sleep' | 'good' | 'low' | 'vent' | 'people' | 'other';

// Ordered: the first match wins. Patterns cover English, Hinglish and Devanagari Hindi.
const TOPICS: [Topic, RegExp][] = [
  ['overwhelm', /overwhelm|anxious|panic|stress|tension|ghabra|pareshan|चिंता|घबरा|तनाव|परेशान/i],
  ['sleep', /sleep|tired|night|neend|thak|raat|नींद|थक|रात/i],
  ['good', /good|happy|passed|excited|proud|celebrat|khushkhabri|खुशखबरी/i],
  ['low', /\blow\b|sad|lonely|alone|cry|udaas|udas|akela|akeli|rona|dukhi|उदास|अकेला|अकेली|रोना|दुखी/i],
  ['vent', /\bvent|angry|frustrat|gussa|irritat|गुस्सा|चिढ़/i],
  ['people', /shy|friend|class|exam|school|college|dost|pariksha|दोस्त|परीक्षा|कॉलेज/i],
];

const REPLIES: Record<Language, Record<Topic, string>> = {
  en: {
    overwhelm: 'that\'s a lot to carry at once. we can slow this moment down. would you like to try a gentle breath, or put one part of it into words?',
    sleep: "you don't have to solve tomorrow tonight. we could try a quiet moment with ocean sounds, or you can tell me what's keeping your mind busy.",
    good: 'that sounds like a moment worth enjoying. what part meant the most to you?',
    low: "that sounds heavy. you don't have to make it sound smaller here. would you rather have a little quiet company, or talk through one piece of it?",
    vent: "you don't need to tidy it up. i can follow along. would you like space to say it, or help finding a next step?",
    people: "being around people can take a lot of energy. we can start small. is there one conversation or situation you'd like to practise thinking through?",
    other: "you don't have to explain it perfectly. what's one part you'd like to stay with for a moment? or we can pause together.",
  },
  hinglish: {
    overwhelm: 'ek saath bahut kuch uthana pad raha hai. chalo is pal ko thoda slow karte hain. ek halki si deep breath try karein, ya jo dil mein hai uska ek hissa bol do?',
    sleep: 'aaj raat kal ka sab solve karna zaroori nahi hai. hum thodi der ocean sounds ke saath shaant baith sakte hain, ya tum bata sakte ho ki dimaag mein kya chal raha hai.',
    good: 'yeh toh enjoy karne wala pal lag raha hai. is mein sabse zyada kya achha laga?',
    low: 'yeh kaafi bhaari lag raha hai. yahan ise chhota dikhane ki zaroorat nahi. thodi der chup-chaap saath rehna chahoge, ya ek hissa baat karke dekhein?',
    vent: 'ise sambhal ke bolne ki zaroorat nahi. main yahin hoon, jo bhi mann mein hai bolo. ya chaho toh agla chhota kadam saath dhundhein.',
    people: 'logon ke beech rehne mein bahut energy lagti hai. hum chhote se shuru kar sakte hain. koi ek baat ya situation hai jis par saath soch kar dekhein?',
    other: 'sab kuch perfectly explain karna zaroori nahi hai. koi ek hissa hai jis par thodi der rukna chahoge? ya hum bas saath mein pause le sakte hain.',
  },
  hi: {
    overwhelm: 'एक साथ बहुत कुछ उठाना पड़ रहा है। चलिए इस पल को थोड़ा धीमा करते हैं। एक हल्की गहरी साँस लें, या जो मन में है उसका एक हिस्सा शब्दों में रख दें?',
    sleep: 'आज रात कल का सब सुलझाना ज़रूरी नहीं है। हम थोड़ी देर समुद्र की आवाज़ के साथ शांत बैठ सकते हैं, या आप बता सकते हैं कि दिमाग में क्या चल रहा है।',
    good: 'यह तो आनंद लेने वाला पल लगता है। इसमें सबसे ज़्यादा क्या अच्छा लगा?',
    low: 'यह काफ़ी भारी लग रहा है। यहाँ इसे छोटा दिखाने की ज़रूरत नहीं। थोड़ी देर चुपचाप साथ रहना चाहेंगे, या एक हिस्से पर बात करें?',
    vent: 'इसे सँवारकर कहने की ज़रूरत नहीं। मैं यहीं हूँ, जो भी मन में है कह दीजिए। या चाहें तो अगला छोटा कदम साथ ढूँढ़ें।',
    people: 'लोगों के बीच रहने में बहुत ऊर्जा लगती है। हम छोटे से शुरू कर सकते हैं। कोई एक बात या स्थिति है जिस पर साथ सोचकर देखें?',
    other: 'सब कुछ ठीक से समझाना ज़रूरी नहीं है। कोई एक हिस्सा है जिस पर थोड़ी देर रुकना चाहेंगे? या हम बस साथ में थोड़ा ठहर सकते हैं।',
  },
};

const SIBLING_PREFIX: Record<Language, string> = {
  en: 'one thing at a time. ',
  hinglish: 'ek baar mein ek cheez. ',
  hi: 'एक बार में एक चीज़। ',
};
const HYPE_PREFIX: Record<Language, string> = {
  en: 'hey, that matters! ',
  hinglish: 'arre waah, yeh matter karta hai! ',
  hi: 'अरे वाह, यह मायने रखता है! ',
};

function topicOf(message: string): Topic {
  return TOPICS.find(([, pattern]) => pattern.test(message))?.[0] ?? 'other';
}

function shorten(reply: string): string {
  const sentences = reply.split(/(?<=[.।!?])\s+/);
  return sentences.length > 2 ? sentences.slice(0, 2).join(' ') : reply;
}

export function sampleReply(message: string, options: ReplyOptions = {}): string {
  const language = detectLanguage(message, options.language);
  if (isCrisis(message)) return crisisReply(language);

  const topic = topicOf(message);
  let reply = REPLIES[language][topic];
  if (options.vibe === 'gentle big sibling') reply = SIBLING_PREFIX[language] + reply;
  if (options.vibe === 'hype buddy' && topic === 'good') reply = HYPE_PREFIX[language] + reply;
  if (options.tone === 'keep it brief') reply = shorten(reply);
  return reply;
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(new DOMException('Cancelled', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', abort, { once: true });
  });
}

// ---- live mode ------------------------------------------------------------------------------

export interface LiveConfig {
  available: boolean;
  host: string | null;
}

const CONFIG_TTL_MS = 5 * 60 * 1000;
const UNAVAILABLE: LiveConfig = { available: false, host: null };
let cachedConfig: { value: LiveConfig; at: number } | null = null;

/** Asks the site whether a live conversation service is configured. Any error means "no": demo mode. */
export async function getLiveConfig(signal?: AbortSignal): Promise<LiveConfig> {
  if (typeof fetch === 'undefined') return UNAVAILABLE;
  if (cachedConfig && Date.now() - cachedConfig.at < CONFIG_TTL_MS) return cachedConfig.value;
  try {
    const response = await fetch('/api/companion/config', { credentials: 'same-origin', signal });
    const body = response.ok ? await response.json() : null;
    const value: LiveConfig = body?.conversation_available === true
      ? { available: true, host: typeof body.provider_host === 'string' ? body.provider_host : null }
      : UNAVAILABLE;
    cachedConfig = { value, at: Date.now() };
  } catch {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    cachedConfig = { value: UNAVAILABLE, at: Date.now() };
  }
  return cachedConfig.value;
}

export function resetLiveConfigCache(): void {
  cachedConfig = null;
}

// The server accepts at most 12 messages per request (including the new one).
const MAX_HISTORY_TURNS = 11;

function intentFor(tone?: string): 'listen' | 'think' {
  return tone === 'let me explore' ? 'think' : 'listen';
}

async function liveReply(message: string, options: ReplyOptions, language: Language): Promise<string> {
  const history = (options.history ?? []).slice(-MAX_HISTORY_TURNS);
  const response = await fetch('/api/companion/conversation', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    signal: options.signal,
    body: JSON.stringify({
      consent: true, // callers only pass live: true after the person has agreed
      intent: intentFor(options.tone),
      language,
      vibe: options.vibe ?? 'chill friend',
      name: options.name ?? 'Nova',
      messages: [
        ...history.map(turn => ({ role: turn.role === 'buddy' ? 'assistant' : 'user', content: turn.text })),
        { role: 'user', content: message },
      ],
    }),
  });
  if (!response.ok) throw new Error(`companion ${response.status}`);
  const body = await response.json();
  if (typeof body?.reply !== 'string' || !body.reply.trim()) throw new Error('empty reply');
  return body.reply;
}

export async function requestReply(message: string, options: ReplyOptions = {}): Promise<CompanionReply> {
  if (options.signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
  const language = detectLanguage(message, options.language);
  const crisis = isCrisis(message);
  const started = Date.now();
  const delay = options.delay ?? 1100 + Math.random() * 650;

  if (options.live && !crisis) {
    try {
      const text = await liveReply(message, options, language);
      // Keep the typing indicator from flashing: a reply should never feel instantaneous.
      const remaining = Math.min(600, Math.max(0, delay - (Date.now() - started)));
      if (remaining) await wait(remaining, options.signal);
      return { text, source: 'live', crisis: false, fellBack: false };
    } catch (error) {
      if ((error as Error).name === 'AbortError') throw error;
      resetLiveConfigCache();
      await wait(Math.max(0, delay - (Date.now() - started)), options.signal);
      return { text: sampleReply(message, options), source: 'demo', crisis: false, fellBack: true };
    }
  }

  await wait(delay, options.signal);
  return { text: sampleReply(message, options), source: 'demo', crisis, fellBack: false };
}

export async function sendMessageToCompanion(message: string, options: ReplyOptions = {}): Promise<string> {
  return (await requestReply(message, options)).text;
}
