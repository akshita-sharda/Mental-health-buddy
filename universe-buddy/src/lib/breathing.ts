/** Time is derived from a monotonic clock, rather than counting timer callbacks. */
export function elapsedSeconds(previous: number, startedAt: number, now: number, duration: number): number {
  return Math.min(duration, Math.max(0, previous + Math.floor(Math.max(0, now - startedAt) / 1000)));
}

export function breathingPhase(seconds: number, pace: number): 'in' | 'out' {
  return Math.floor(seconds / Math.max(1, pace)) % 2 === 0 ? 'in' : 'out';
}

export interface BreathingRhythm {
  id: string;
  label: string;
  inhale: number;
  exhale: number;
}

// No breath holding, by design. The longer-exhale rhythm only lengthens the way out.
export const rhythms: BreathingRhythm[] = [
  { id: 'even-3', label: '3 seconds each way', inhale: 3, exhale: 3 },
  { id: 'even-4', label: '4 seconds each way', inhale: 4, exhale: 4 },
  { id: 'even-5', label: '5 seconds each way', inhale: 5, exhale: 5 },
  { id: 'long-exhale', label: 'longer exhale · 4 in, 6 out', inhale: 4, exhale: 6 },
];

export function findRhythm(id: string): BreathingRhythm {
  return rhythms.find(r => r.id === id) ?? rhythms[1];
}

export function rhythmPhase(
  seconds: number,
  rhythm: Pick<BreathingRhythm, 'inhale' | 'exhale'>,
): { phase: 'in' | 'out'; remaining: number } {
  const inhale = Math.max(1, rhythm.inhale);
  const exhale = Math.max(1, rhythm.exhale);
  const cycle = inhale + exhale;
  const position = Math.max(0, Math.floor(seconds)) % cycle;
  return position < inhale
    ? { phase: 'in', remaining: inhale - position }
    : { phase: 'out', remaining: cycle - position };
}

/** What the companion needs to breathe along with the guide. */
export interface BreathSignal {
  phase: 'in' | 'out';
  inhale: number;
  exhale: number;
}
