import type { RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export interface Message {
  id: number;
  role: 'user' | 'buddy';
  text: string;
}

interface Props {
  messages: Message[];
  vent: boolean;
  busy: boolean;
  dissolve: boolean;
  live: boolean;
  name: string;
  reduced: boolean;
  bottom: RefObject<HTMLDivElement | null>;
}

export default function ChatThread({ messages, vent, busy, dissolve, live, name, reduced, bottom }: Props) {
  const who = name.toLowerCase();
  return (
    <div
      className="chat-messages"
      role="log"
      aria-label={vent ? 'Vent mode status' : 'Conversation with your companion'}
      aria-live="polite"
      aria-relevant="additions text"
    >
      {!messages.length && !vent && (
        <div className="chat-welcome">
          <span className="welcome-star">✧</span>
          <h3>you don't have to<br />find the perfect words.</h3>
          <p>start anywhere. or just sit here for a bit.<br />there's nothing to get right.</p>
          <span className="demo-label">
            {live ? 'live ai companion · not a person, not professional help' : 'interactive demo · sample replies, not a live AI'}
          </span>
        </div>
      )}
      {vent && (
        <div className="vent-welcome">
          <span className="vent-symbol">✦</span>
          <h3>let it out.<br /><em>then let it go.</em></h3>
          <p>your words disappear from this screen when you send. they aren't saved or sent to an AI.</p>
          <span className="demo-label">no reply is generated in vent mode.</span>
        </div>
      )}
      <AnimatePresence initial={false}>
        {messages.map(m => (
          <motion.div
            key={m.id}
            className={`message message-${m.role}`}
            initial={reduced ? false : { opacity: 0, y: 9, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
          >
            <span>{m.role === 'user' ? 'you' : who}</span>
            <p>{m.text}</p>
          </motion.div>
        ))}
      </AnimatePresence>
      {busy && (
        <div className="thinking-message" role="status">
          <span className="thinking-dots"><i /><i /><i /></span>
          <span>{who} is finding the words…</span>
        </div>
      )}
      {dissolve && (
        <div className="vent-particles" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <motion.i
              key={i}
              initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
              animate={reduced ? { opacity: 0 } : { x: Math.cos(i * 2.4) * 120, y: -60 - Math.sin(i * 1.7) * 110, opacity: 0, scale: 0.1 }}
              transition={{ duration: 1.8, delay: i * 0.015 }}
            />
          ))}
        </div>
      )}
      <div ref={bottom} />
    </div>
  );
}
