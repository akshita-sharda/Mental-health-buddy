// Language detection and crisis detection shared by the chat, vent mode and companion replies.
// Crisis handling is deliberately deterministic and runs before any model is involved.

export type Language = 'en' | 'hinglish' | 'hi';
export type LanguagePreference = 'auto' | Language;

const DEVANAGARI = /[ऀ-ॿ]/;

// Roman-script Hindi words that are unlikely to appear in ordinary English.
const HINGLISH_WORDS =
  /\b(mujhe|mujhko|mera|meri|mere|nahi|nahin|bahut|bohot|boht|kya|kyun|kyu|yaar|pareshan|udaas|udas|akela|akeli|thak|thaka|thaki|ghabra|ghabrahat|neend|dukhi|dukh|accha|achha|theek|thik|samajh|zindagi|rona|rone|chahta|chahti|lagta|lagti|hoon|hun|raha|rahi)\b/i;

const CRISIS_PATTERNS: RegExp[] = [
  // English
  /suicid|kill myself|end my life|hurt myself|self.?harm|want to die|take my own life|no reason to live|better off (dead|without me)|don'?t want to (live|be here)/i,
  // Hinglish (Roman script)
  /mar\s*jaana|mar\s*jana|marna\s*chah|mar\s*jau|jeena\s*nahi|jina\s*nahi|jeene\s*ka\s*man(n)?\s*nahi|jeene\s*ki\s*(iccha|ichha)\s*nahi|khud\s*ko\s*(khatam|nuksan|hurt|maar)|apni\s*jaan|zindagi\s*khatam|aatm?ahatya|atm?ahatya/i,
  // Hindi (Devanagari)
  /आत्महत्या|मर\s*जा(ना|ऊँ|ऊं)|मरना\s*चाह|जीना\s*नहीं|जीने\s*का\s*मन\s*नहीं|खुद\s*को\s*(खत्म|नुकसान|मार)|अपनी\s*जान|(ज़िंदगी|जिंदगी)\s*खत्म/,
];

export function isCrisis(text: string): boolean {
  return CRISIS_PATTERNS.some(pattern => pattern.test(text));
}

export function detectLanguage(text: string, preference: LanguagePreference = 'auto'): Language {
  if (preference !== 'auto') return preference;
  if (DEVANAGARI.test(text)) return 'hi';
  if (HINGLISH_WORDS.test(text)) return 'hinglish';
  return 'en';
}

const CRISIS_REPLIES: Record<Language, string> = {
  en:
    "i'm glad you said something. if you might act on this or you're in immediate danger, contact your local emergency service now, and reach out to a trusted person who can stay with you. the human support page can help you take that next step. this app can't provide emergency support.",
  hinglish:
    "achha kiya jo tumne bataya. agar tum khud ko nuksan pahuncha sakte ho ya abhi khatre mein ho, toh turant apni local emergency service ko call karo aur kisi trusted insaan ko apne paas bulao. bharat mein 112 (emergency) ya tele-manas 14416 (free, 24x7) par baat kar sakte ho. human support page par aur options hain. yeh app emergency support nahi de sakta.",
  hi:
    "आपने बताया, यह अच्छा किया। अगर आप खुद को नुकसान पहुँचा सकते हैं या अभी खतरे में हैं, तो तुरंत अपनी local emergency service को call करें और किसी भरोसेमंद इंसान को अपने पास बुला लें। भारत में 112 (emergency) या Tele-MANAS 14416 (free, 24x7) पर बात कर सकते हैं। human support page पर और विकल्प हैं। यह app emergency support नहीं दे सकता।",
};

export function crisisReply(language: Language = 'en'): string {
  return CRISIS_REPLIES[language];
}
