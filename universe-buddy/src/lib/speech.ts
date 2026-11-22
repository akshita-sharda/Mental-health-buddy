// Optional dictation using the browser's own speech recognition (Web Speech API).
// Honest caveat: in several browsers the audio is processed by the browser vendor's online speech
// service, not on this device. The UI asks for a clear yes before the first use, and this module
// never starts without an explicit call from a tap.
import type { LanguagePreference } from './safety.ts';

interface RecognitionResultItem {
  isFinal: boolean;
  0: { transcript: string };
}
interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResultItem>;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type RecognitionConstructor = new () => Recognition;

function constructor_(): RecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function speechSupported(): boolean {
  return constructor_() !== null;
}

/** Hindi dictation for Hindi; Indian English for English and Hinglish, which it handles best. */
export function speechLanguageTag(language: LanguagePreference): string {
  return language === 'hi' ? 'hi-IN' : 'en-IN';
}

export interface Dictation {
  stop(): void;
}

export function startDictation(handlers: {
  language: LanguagePreference;
  onFinal: (text: string) => void;
  onInterim?: (text: string) => void;
  onEnd: (reason?: string) => void;
}): Dictation | null {
  const Ctor = constructor_();
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.lang = speechLanguageTag(handlers.language);
  recognition.continuous = false;
  recognition.interimResults = true;
  let failure: string | undefined;
  recognition.onresult = event => {
    let finalText = '';
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const piece = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalText += piece;
      else interim += piece;
    }
    if (interim) handlers.onInterim?.(interim.trim());
    if (finalText.trim()) handlers.onFinal(finalText.trim());
  };
  recognition.onerror = event => {
    failure = event.error;
  };
  recognition.onend = () => handlers.onEnd(failure);
  try {
    recognition.start();
  } catch {
    return null;
  }
  return { stop: () => recognition.stop() };
}
