import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CloudRain, VolumeX } from 'lucide-react';
import Companion from '../components/Companion';
import type { BreathSignal } from '../lib/breathing.ts';
import { useReducedMotion } from '../lib/hooks';
import { useAmbientSound } from '../lib/useAmbientSound';

// Statements only: no questions, no prompts, nothing to answer.
const presenceLines = [
  "i'm here. you don't have to say anything.",
  'nothing to do right now.',
  'take as long as you like.',
  'you can just be.',
];
const SLOW_BREATH_SECONDS = 6;
const LINE_SECONDS = 24;

/** A quiet room: the companion breathes slowly beside you. No input, no timer, nothing saved. */
export default function Sit() {
  const reduced = useReducedMotion();
  const sound = useAmbientSound();
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  const [line, setLine] = useState(0);
  const rainOn = sound.playing === 'rain';

  useEffect(() => {
    if (reduced) return;
    const interval = setInterval(() => setPhase(p => (p === 'in' ? 'out' : 'in')), SLOW_BREATH_SECONDS * 1000);
    return () => clearInterval(interval);
  }, [reduced]);

  useEffect(() => {
    const interval = setInterval(() => setLine(l => (l + 1) % presenceLines.length), LINE_SECONDS * 1000);
    return () => clearInterval(interval);
  }, []);

  const breath: BreathSignal | null = reduced ? null : { phase, inhale: SLOW_BREATH_SECONDS, exhale: SLOW_BREATH_SECONDS };

  return (
    <section className="sit-page shell">
      <span className="eyebrow"><i /> just sitting together</span>
      <h1>no words needed.</h1>
      <div className="sit-companion">
        <Companion breath={breath} />
      </div>
      <div className="sit-line" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.p
            key={line}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 1.6 }}
          >
            {presenceLines[line]}
          </motion.p>
        </AnimatePresence>
      </div>
      <div className="sit-actions">
        <button className="text-button" aria-pressed={rainOn} onClick={() => sound.toggle('rain')}>
          {rainOn ? <VolumeX size={15} /> : <CloudRain size={15} />} {rainOn ? 'quiet again' : 'soft rain'}
        </button>
        <Link to="/space" className="text-button"><ArrowLeft size={15} />leave whenever you like</Link>
      </div>
      {sound.error && <p role="status" className="inline-notice">{sound.error}</p>}
    </section>
  );
}
