import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, MoreHorizontal } from 'lucide-react';
import { moodLabels, useBuddy, type Mood } from '../../lib/store';
import { haptic, useReducedMotion } from '../../lib/hooks';

const moods: [Mood, string][] = [
  ['calm', '◡'], ['happy', '☺'], ['listening', '≋'], ['concerned', '⌢'], ['sleepy', '☾'], ['celebrating', '✦'],
];

export default function MoodPicker({ whisper }: { whisper: string }) {
  const reduced = useReducedMotion();
  const mood = useBuddy(s => s.mood);
  const setMood = useBuddy(s => s.setMood);
  const [open, setOpen] = useState(false);
  return (
    <div className="mood-area">
      <button className="mood-trigger" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="mood-dot" />set the atmosphere <MoreHorizontal size={16} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="mood-selector glass" initial={reduced ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <p>how's this moment? <span>optional. never saved.</span></p>
            <div className="mood-options" role="group" aria-label="Current mood">
              {moods.map(([id, face]) => (
                <button key={id} aria-pressed={mood === id} className={mood === id ? 'selected' : ''} onClick={() => { setMood(id); haptic(); }}>
                  <span className={`mood-orb mood-${id}`}>{face}</span>
                  <small>{moodLabels[id]}</small>
                  {mood === id && <Check size={12} />}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <span className="handwritten space-whisper">{whisper}</span>
    </div>
  );
}
