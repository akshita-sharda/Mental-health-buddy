import { motion } from 'framer-motion';
import Companion from '../Companion';
import type { BreathSignal } from '../../lib/breathing.ts';
import { useReducedMotion } from '../../lib/hooks';

interface Props {
  running: boolean;
  phase: 'in' | 'out';
  inhale: number;
  exhale: number;
  /** When true (and motion is allowed) the 3D companion is the guide instead of the plain orb. */
  companion?: boolean;
}

export default function BreathingOrb({ running, phase, inhale, exhale, companion = false }: Props) {
  const reduced = useReducedMotion();
  const duration = running ? (phase === 'in' ? inhale : exhale) : 1;
  const signal: BreathSignal | null = running ? { phase, inhale, exhale } : null;

  return (
    <div className="breath-visual">
      <div className="breath-track" />
      <motion.div
        className="breath-aura"
        animate={reduced ? {} : {
          scale: running ? (phase === 'in' ? 1.28 : 0.8) : 1,
          opacity: running ? (phase === 'in' ? 0.7 : 0.35) : 0.4,
        }}
        transition={{ duration, ease: 'easeInOut' }}
      />
      {companion && !reduced ? (
        <div className="breath-companion">
          <Companion className="is-breath" breath={signal} />
        </div>
      ) : (
        <motion.div
          className="breath-orb"
          animate={reduced ? {} : { scale: running ? (phase === 'in' ? 1.22 : 0.82) : 1 }}
          transition={{ duration, ease: 'easeInOut' }}
        >
          <span>◡</span>
        </motion.div>
      )}
      <span className="breath-orbit-dot" />
    </div>
  );
}
