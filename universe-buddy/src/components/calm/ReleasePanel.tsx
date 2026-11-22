import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Feather, RotateCcw } from 'lucide-react';
import { Button } from '../UI';
import { isCrisis } from '../../lib/safety.ts';
import { haptic, useReducedMotion } from '../../lib/hooks';

const DRAG_RELEASE_DISTANCE = 90;

/**
 * "put it down": write a thought, then let it drift away. The text lives in this component's
 * state only. It is cleared the moment it is released and is never stored or sent anywhere.
 */
export default function ReleasePanel() {
  const reduced = useReducedMotion();
  const [text, setText] = useState('');
  const [released, setReleased] = useState(false);
  const [needsHuman, setNeedsHuman] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);

  function release() {
    const clean = text.trim();
    if (!clean) return;
    haptic(20);
    setNeedsHuman(isCrisis(clean));
    setText('');
    setReleased(true);
  }

  function again() {
    setReleased(false);
    setNeedsHuman(false);
    setTimeout(() => field.current?.focus(), 0);
  }

  return (
    <div className="release-panel glass">
      <span className="eyebrow">set it down for a moment</span>
      <h2>what are you carrying right now?</h2>
      <p>write it as it is. then let it drift away. it isn’t saved or sent anywhere, and it’s gone when you release it.</p>

      <AnimatePresence mode="wait">
        {released ? (
          <motion.div key="done" className="release-done" role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <span className="complete-spark" aria-hidden="true">✧</span>
            <h3>set down.</h3>
            <p>it doesn’t have to be carried right now. you can pick it up later, or not at all.</p>
            {needsHuman && (
              <p className="release-human">
                if any of that felt too heavy to hold alone, a real person can help. <Link to="/help">find human support →</Link>
              </p>
            )}
            <Button onClick={again}><RotateCcw size={16} />put something else down</Button>
          </motion.div>
        ) : (
          <motion.div key="write" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <label htmlFor="release-text" className="sr-only">What you want to put down</label>
            <textarea
              id="release-text"
              ref={field}
              className="release-text"
              rows={4}
              maxLength={500}
              placeholder="whatever’s heavy. it won’t stay here."
              value={text}
              onChange={e => setText(e.target.value)}
            />
            {text.trim() && (
              <motion.div
                className="release-thought"
                drag={reduced ? false : 'y'}
                dragConstraints={{ top: -160, bottom: 0 }}
                dragElastic={0.2}
                onDragEnd={(_, info) => { if (info.offset.y < -DRAG_RELEASE_DISTANCE) release(); }}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Feather size={15} aria-hidden="true" />
                <span>{text.trim().length > 90 ? text.trim().slice(0, 90) + '…' : text.trim()}</span>
                {!reduced && <small>drag up to let it go</small>}
              </motion.div>
            )}
            <div className="session-controls">
              <Button disabled={!text.trim()} onClick={release}>put it down</Button>
            </div>
            <span className="small-muted">only you can see this, and nothing is kept.</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
