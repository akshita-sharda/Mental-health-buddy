import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { LanguagePreference } from './safety.ts';
import { clearContact } from './trustedContact.ts';

export type Mood = 'calm' | 'happy' | 'listening' | 'concerned' | 'sleepy' | 'celebrating';
export type ColorTheme = 'lavender' | 'ocean' | 'peach' | 'mint';

// Warm, candle-lit colours. The keys stay the same so saved preferences keep working.
export const palettes = {
  lavender: ['#d6a5d8', '#f4b97f'], // orchid and amber
  ocean: ['#9ccfc0', '#e8c88a'], // sage and honey
  peach: ['#ffb08f', '#e58fb0'], // apricot and rose
  mint: ['#c9dc9f', '#f0cf8a'], // fern and butter
} as const;

export function scenePalette(mood: Mood, color: ColorTheme) {
  if (mood === 'happy' || mood === 'celebrating') return palettes.peach;
  if (mood === 'concerned' || mood === 'listening') return palettes.ocean;
  if (mood === 'sleepy') return palettes.lavender;
  return palettes[color];
}

export const moodLabels: Record<Mood, string> = {
  calm: 'steady',
  happy: 'good',
  listening: 'a lot on my mind',
  concerned: 'feeling low',
  sleepy: 'tired',
  celebrating: 'something good',
};

// Only these light preferences are ever written to localStorage. Mood, chat and typing state never are.
interface Preferences {
  name: string;
  vibe: string;
  tone: string;
  color: ColorTheme;
  theme: 'dark' | 'light';
  reduceMotion: boolean;
  sound: boolean;
  onboarded: boolean;
  language: LanguagePreference;
  lateNight: boolean;
}

interface BuddyStore extends Preferences {
  mood: Mood;
  typing: boolean;
  thinking: boolean;
  resetKey: number;
  update: (p: Partial<Preferences>) => void;
  setMood: (m: Mood) => void;
  setTyping: (v: boolean) => void;
  setThinking: (v: boolean) => void;
  clear: () => void;
}

const defaults: Preferences = {
  name: 'Nova',
  vibe: 'chill friend',
  tone: 'soft & simple',
  color: 'lavender',
  theme: 'dark',
  reduceMotion: false,
  sound: false,
  onboarded: false,
  language: 'auto',
  lateNight: true,
};

export const useBuddy = create<BuddyStore>()(
  persist(
    set => ({
      ...defaults,
      mood: 'calm',
      typing: false,
      thinking: false,
      resetKey: 0,
      update: p => set(p),
      setMood: mood => set({ mood }),
      setTyping: typing => set({ typing }),
      setThinking: thinking => set({ thinking }),
      clear: () => {
        clearContact();
        set(s => ({ ...defaults, mood: 'calm', typing: false, thinking: false, resetKey: s.resetKey + 1 }));
      },
    }),
    {
      name: 'universe-buddy-preferences',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ name, vibe, tone, color, theme, reduceMotion, sound, onboarded, language, lateNight }) => ({
        name, vibe, tone, color, theme, reduceMotion, sound, onboarded, language, lateNight,
      }),
    },
  ),
);
