import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '../UI';
import BreathingOrb from './BreathingOrb';
import { rhythms } from '../../lib/breathing.ts';
import type { useBreathingSession } from '../../lib/useBreathingSession';

type Session = ReturnType<typeof useBreathingSession>;

function headline(session: Session): string {
  if (session.running) return session.phase === 'in' ? 'breathe in gently.' : 'let the breath flow out.';
  return session.seconds ? 'paused. take your time.' : 'ready when you are.';
}

export default function BreathingPanel({ session }: { session: Session }) {
  const { duration, setDuration, rhythm, setRhythmId, running, setRunning, seconds, complete, phase, left, reset, finishHere } = session;

  if (complete) {
    return (
      <div className="breathing-panel glass">
        <div className="calm-complete">
          <span className="complete-spark">✧</span>
          <h2>you made a little space.</h2>
          <p>no need to measure how it felt.<br />you can stay here, or move on.</p>
          <Button onClick={reset}><RotateCcw size={16} />another quiet moment</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="breathing-panel glass">
      <BreathingOrb running={running} phase={phase} inhale={rhythm.inhale} exhale={rhythm.exhale} companion />
      <div className="breath-copy">
        <span className="eyebrow">a gentle rhythm</span>
        <h2 aria-live="polite" aria-atomic="true">{headline(session)}</h2>
        <p>follow only if it feels comfortable.<br />breathe normally or stop whenever you need.</p>
        <span className="breath-timer" aria-label={`${Math.floor(left / 60)} minutes ${left % 60} seconds remaining`}>
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </span>
        <div className="breath-options">
          <label>
            time
            <select disabled={running} value={duration} onChange={e => setDuration(+e.target.value)}>
              <option value={60}>1 minute</option>
              <option value={120}>2 minutes</option>
              <option value={300}>5 minutes</option>
            </select>
          </label>
          <label>
            rhythm
            <select disabled={running} value={rhythm.id} onChange={e => setRhythmId(e.target.value)}>
              {rhythms.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
          </label>
        </div>
        <div className="session-controls">
          <Button onClick={() => setRunning(!running)}>
            {running ? <Pause size={16} /> : <Play size={16} />} {running ? 'pause' : seconds ? 'resume' : 'begin'}
          </Button>
          <Button className="secondary" onClick={finishHere}>finish here</Button>
        </div>
        <span className="small-muted">
          {rhythm.id === 'long-exhale' ? 'a longer way out can feel settling. never hold your breath.' : 'no breath holding. no need to push.'}
        </span>
      </div>
    </div>
  );
}
