import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Moon, Wind, X } from 'lucide-react';
import BreathingOrb from './calm/BreathingOrb';
import { Button } from './UI';
import { useBreathingSession } from '../lib/useBreathingSession';

// Screens where a floating "need a minute?" button helps. Calm and Sit already are the minute.
const SHOWN_ON = ['/space', '/help', '/settings', '/privacy'];

/** A one-minute breathing overlay reachable from any of those screens without losing your place. */
export default function QuickCalm() {
  const { pathname } = useLocation();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const session = useBreathingSession(60, 'even-4');

  function show() {
    session.reset();
    session.setRunning(true);
    setOpen(true);
    dialog.current?.showModal();
  }

  function hide() {
    dialog.current?.close();
  }

  // Closing (button, Esc or route change) always resets the session.
  useEffect(() => {
    const node = dialog.current;
    const onClose = () => { setOpen(false); session.reset(); };
    node?.addEventListener('close', onClose);
    return () => node?.removeEventListener('close', onClose);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (dialog.current?.open) dialog.current.close(); }, [pathname]);

  const { running, phase, rhythm, left, complete } = session;

  return (
    <>
      {SHOWN_ON.includes(pathname) && (
        <button className="quick-calm-fab" onClick={show} aria-haspopup="dialog">
          <Wind size={16} /> need a minute?
        </button>
      )}
      <dialog ref={dialog} className="quick-calm-dialog" aria-labelledby="quick-calm-title">
        {open && (
          <div className="quick-calm-body">
            <button className="icon-button quick-calm-close" aria-label="Close" onClick={hide}><X size={16} /></button>
            <span className="eyebrow">one quiet minute</span>
            <h2 id="quick-calm-title" aria-live="polite" aria-atomic="true">
              {complete ? 'you made a little space.' : phase === 'in' ? 'breathe in gently.' : 'let the breath flow out.'}
            </h2>
            <BreathingOrb running={running} phase={phase} inhale={rhythm.inhale} exhale={rhythm.exhale} />
            {!complete && (
              <span className="breath-timer" aria-label={`${left} seconds remaining`}>0:{String(left).padStart(2, '0')}</span>
            )}
            <p className="small-muted">follow only if it feels comfortable. stop whenever you need.</p>
            <div className="session-controls">
              <Button onClick={hide}>{complete ? 'back to what i was doing' : 'i’m okay, close'}</Button>
              <Link className="button secondary" to="/calm" onClick={hide}><Wind size={15} />more in calm corner</Link>
              <Link className="button secondary" to="/sit" onClick={hide}><Moon size={15} />just sit with me</Link>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
