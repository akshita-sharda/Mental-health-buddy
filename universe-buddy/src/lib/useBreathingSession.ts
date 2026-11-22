import { useCallback, useEffect, useState } from 'react';
import { elapsedSeconds, findRhythm, rhythmPhase } from './breathing.ts';
import { haptic } from './hooks';

/** One breathing session: a monotonic-clock timer, a rhythm, and pause/finish handling. */
export function useBreathingSession(initialDuration = 120, initialRhythm = 'even-4') {
  const [duration, setDurationState] = useState(initialDuration);
  const [rhythmId, setRhythmId] = useState(initialRhythm);
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [complete, setComplete] = useState(false);

  const rhythm = findRhythm(rhythmId);
  const { phase } = rhythmPhase(seconds, rhythm);

  useEffect(() => {
    if (!running) return;
    const startedAt = performance.now();
    const previous = seconds;
    const interval = setInterval(() => {
      const elapsed = elapsedSeconds(previous, startedAt, performance.now(), duration);
      setSeconds(elapsed);
      if (elapsed >= duration) {
        clearInterval(interval);
        setRunning(false);
        setComplete(true);
        haptic(25);
      }
    }, 250);
    return () => clearInterval(interval);
    // `seconds` is intentionally read once per run: progress is resumed from where it was paused.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, duration]);

  // Pause when the page is hidden so time never runs unseen.
  useEffect(() => {
    const pause = () => {
      if (document.hidden) setRunning(false);
    };
    document.addEventListener('visibilitychange', pause);
    return () => document.removeEventListener('visibilitychange', pause);
  }, []);

  const reset = useCallback(() => {
    setRunning(false);
    setSeconds(0);
    setComplete(false);
  }, []);

  const setDuration = useCallback((value: number) => {
    setDurationState(value);
    reset();
  }, [reset]);

  const finishHere = useCallback(() => {
    setRunning(false);
    setComplete(true);
  }, []);

  return {
    duration, setDuration, rhythm, setRhythmId, running, setRunning,
    seconds, complete, phase, left: duration - seconds, reset, finishHere,
  };
}
