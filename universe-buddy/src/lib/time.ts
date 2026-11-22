// Time-of-day helpers for the softer late-night atmosphere. Purely local; nothing is stored.
export type DayPart = 'day' | 'evening' | 'late';

export function dayPart(hour: number): DayPart {
  if (hour >= 23 || hour < 5) return 'late';
  if (hour >= 18) return 'evening';
  return 'day';
}

export const lateNightWhisper = "still up? that's okay. i'm here.";
