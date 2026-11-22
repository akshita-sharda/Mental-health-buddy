import { useCallback, useEffect, useRef, useState } from 'react';
import { AmbientAudio, type Soundscape } from './audio';
import { useBuddy } from './store';

export const SLEEP_TIMER_OPTIONS = [0, 15, 30, 60] as const;
const FADE_SECONDS = 20;
const DEEP_WINDDOWN_SECONDS = 60;

/**
 * Ambient sound plus the optional sleep wind-down timer.
 * With a timer running, the sound fades out at the end and the atmosphere dims gently
 * (`data-winddown` on <html>). Without a timer, hiding the page stops the sound.
 */
export function useAmbientSound() {
  const allowed = useBuddy(s => s.sound);
  const update = useBuddy(s => s.update);
  const setMood = useBuddy(s => s.setMood);

  const audio = useRef<AmbientAudio | null>(null);
  const request = useRef(0);
  const previousMood = useRef<ReturnType<typeof useBuddy.getState>['mood'] | null>(null);
  const fading = useRef(false);

  const [playing, setPlaying] = useState<Soundscape | null>(null);
  const [volume, setVolumeState] = useState(0.3);
  const [error, setError] = useState('');
  const [sleepMinutes, setSleepMinutes] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const isPlaying = playing !== null;
  const timerActive = isPlaying && sleepMinutes > 0;

  useEffect(() => {
    audio.current = new AmbientAudio();
    return () => {
      request.current++;
      void audio.current?.stop();
    };
  }, []);

  const stop = useCallback(async () => {
    request.current++;
    fading.current = false;
    await audio.current?.stop();
    setPlaying(null);
  }, []);

  useEffect(() => {
    if (!allowed) void stop();
  }, [allowed, stop]);

  // Hiding the page stops sound, unless the person asked for a sleep timer.
  useEffect(() => {
    const hide = () => {
      if (document.hidden && !(isPlaying && sleepMinutes > 0)) void stop();
    };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, [isPlaying, sleepMinutes, stop]);

  const toggle = useCallback(async (id: Soundscape) => {
    setError('');
    const mine = ++request.current;
    if (playing === id) {
      await audio.current?.stop();
      setPlaying(null);
      return;
    }
    try {
      update({ sound: true });
      await audio.current?.play(id, volume);
      if (mine === request.current) {
        fading.current = false;
        setPlaying(id);
      }
    } catch {
      if (mine === request.current) {
        setError('sound couldn’t start on this browser. the quiet version is always here.');
        setPlaying(null);
      }
    }
  }, [playing, update, volume]);

  const setVolume = useCallback((value: number) => {
    setVolumeState(value);
    audio.current?.volume(value);
  }, []);

  // Sleep timer countdown. It starts when sound starts and survives switching soundscapes.
  useEffect(() => {
    if (!timerActive) {
      setSecondsLeft(0);
      return;
    }
    const endsAt = Date.now() + sleepMinutes * 60_000;
    setSecondsLeft(sleepMinutes * 60);
    const interval = setInterval(() => {
      const left = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left <= FADE_SECONDS && !fading.current) {
        fading.current = true;
        void audio.current?.fadeOutAndStop(Math.max(1, left)).then(() => {
          fading.current = false;
          setPlaying(null);
        });
      }
    }, 1000);
    return () => clearInterval(interval);
    // Restart only when the timer turns on/off or its length changes, not when the soundscape changes.
  }, [timerActive, sleepMinutes]);

  // Dim the atmosphere and settle the companion while winding down.
  useEffect(() => {
    const root = document.documentElement;
    if (!timerActive) {
      delete root.dataset.winddown;
      if (previousMood.current) {
        setMood(previousMood.current);
        previousMood.current = null;
      }
      return;
    }
    if (!previousMood.current) {
      previousMood.current = useBuddy.getState().mood;
      setMood('sleepy');
    }
    root.dataset.winddown = secondsLeft > 0 && secondsLeft <= DEEP_WINDDOWN_SECONDS ? 'deep' : 'on';
    return () => {
      /* cleanup handled by the next run or unmount below */
    };
  }, [timerActive, secondsLeft, setMood]);

  useEffect(() => () => {
    delete document.documentElement.dataset.winddown;
    if (previousMood.current) useBuddy.getState().setMood(previousMood.current);
  }, []);

  return {
    allowed, playing, volume, setVolume, error, toggle, stop,
    sleepMinutes, setSleepMinutes, secondsLeft, timerActive,
  };
}
