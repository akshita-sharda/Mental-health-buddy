import { useEffect, useState } from 'react';
import { dayPart, type DayPart } from './time.ts';

/** The part of the day on this device, refreshed every few minutes. Nothing is stored or sent. */
export function useDayPart(): DayPart {
  const [part, setPart] = useState<DayPart>(() => dayPart(new Date().getHours()));
  useEffect(() => {
    const interval = setInterval(() => setPart(dayPart(new Date().getHours())), 5 * 60_000);
    return () => clearInterval(interval);
  }, []);
  return part;
}
