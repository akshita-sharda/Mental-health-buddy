import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, HeartHandshake, Moon, ShieldCheck, Sparkles, Wind, X } from 'lucide-react';
import Companion from '../components/Companion';
import ChatThread, { type Message } from '../components/chat/ChatThread';
import Composer from '../components/chat/Composer';
import CrisisCard from '../components/chat/CrisisCard';
import LiveConsent from '../components/chat/LiveConsent';
import MoodPicker from '../components/chat/MoodPicker';
import { AnimatePresence, motion } from 'framer-motion';
import { getLiveConfig, requestReply, type LiveConfig } from '../lib/companion.ts';
import { detectEmotion, SETTLE_MS } from '../lib/emotion.ts';
import { isCrisis } from '../lib/safety.ts';
import { lateNightWhisper } from '../lib/time.ts';
import { useBuddy } from '../lib/store';
import { haptic, useReducedMotion } from '../lib/hooks';
import { useDayPart } from '../lib/useDayPart';

const quickReplies = {
  en: ["i'm overwhelmed", 'just want to vent', "can't sleep", 'feeling low', 'something good happened'],
  hinglish: ['bahut overwhelmed hoon', 'bas vent karna hai', 'neend nahi aa rahi', 'thoda low lag raha hai', 'kuch achha hua'],
  hi: ['मैं बहुत परेशान हूँ', 'बस मन की बात कहनी है', 'नींद नहीं आ रही', 'मन उदास है', 'कुछ अच्छा हुआ'],
};

export default function Space() {
  const { name, vibe, tone, language, lateNight, setMood, setTyping, setThinking } = useBuddy();
  const reduced = useReducedMotion();
  const part = useDayPart();

  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [vent, setVent] = useState(false);
  const [dissolve, setDissolve] = useState(false);
  const [notice, setNotice] = useState('');
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [config, setConfig] = useState<LiveConfig>({ available: false, host: null });
  const [consented, setConsented] = useState(false); // this visit only; never stored
  const [declined, setDeclined] = useState(false);
  const [crisis, setCrisis] = useState(false);

  const bottom = useRef<HTMLDivElement>(null);
  const controller = useRef<AbortController | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const counter = useRef(0);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Ask the site once whether a live companion is configured; any failure means demo mode.
  useEffect(() => {
    const probe = new AbortController();
    getLiveConfig(probe.signal).then(setConfig).catch(() => {});
    return () => probe.abort();
  }, []);

  // A softer start late at night, only if the person hasn't turned that off and hasn't chosen yet.
  useEffect(() => {
    if (lateNight && part === 'late' && useBuddy.getState().mood === 'calm') setMood('sleepy');
    // Only on arrival: never override a mood the person picks afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => {
    controller.current?.abort();
    clearTimeout(noticeTimer.current);
    clearTimeout(settleTimer.current);
    setTyping(false);
    setThinking(false);
  }, [setTyping, setThinking]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'nearest' });
  }, [messages, busy, reduced]);

  useEffect(() => {
    setTyping(draft.trim().length > 0);
    return () => setTyping(false);
  }, [draft, setTyping]);

  function notify(text: string) {
    clearTimeout(noticeTimer.current);
    setNotice(text);
    noticeTimer.current = setTimeout(() => { setNotice(''); setDissolve(false); }, 3500);
  }

  function changeMode() {
    controller.current?.abort();
    setBusy(false);
    setThinking(false);
    setTyping(false);
    setMessages([]);
    setDraft('');
    setVent(v => !v);
    notify('previous messages cleared from this screen.');
  }

  // The creature's face follows the feeling in what was just written, then eases back to neutral.
  // This reads the words on this device only, and it can be wrong, so it never overreacts or lingers.
  function reactTo(text: string, urgent: boolean) {
    const felt = urgent ? 'concerned' : detectEmotion(text);
    if (!felt) return;
    setMood(felt);
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      if (useBuddy.getState().mood === felt) setMood('calm');
    }, SETTLE_MS);
  }

  async function send(text = draft) {
    const clean = text.trim().slice(0, 3000);
    if (!clean || busy) return;
    haptic();
    setDraft('');
    setTyping(false);

    const urgent = isCrisis(clean);
    if (urgent) setCrisis(true);
    reactTo(clean, urgent);

    if (vent) {
      setDissolve(true);
      notify(urgent ? 'you deserve human support right now. use the human support link below.' : 'released. your words are no longer on this screen.');
      return;
    }

    const history = messages.map(({ role, text: body }) => ({ role, text: body }));
    setMessages(m => [...m, { id: ++counter.current, role: 'user', text: clean }]);
    setBusy(true);
    setThinking(true);
    controller.current = new AbortController();
    try {
      const reply = await requestReply(clean, { vibe, tone, name, language, live, history, signal: controller.current.signal });
      setMessages(m => [...m, { id: ++counter.current, role: 'buddy', text: reply.text }]);
      if (reply.fellBack) {
        setConfig({ available: false, host: null });
        notify('live replies aren’t available right now, so that one was a sample reply.');
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') notify('that reply didn’t arrive. you can try again.');
    } finally {
      setBusy(false);
      setThinking(false);
    }
  }

  const live = config.available && consented;
  const asking = config.available && !consented && !declined && !vent;
  const starters = quickReplies[language === 'auto' ? 'en' : language];
  const whisper = lateNight && part === 'late' ? lateNightWhisper : 'no pressure. take your time.';

  return (
    <section className="space-page shell">
      <div className="space-top">
        <div>
          <span className="eyebrow"><i /> your own little universe</span>
          <h1>hey, you. <em>come as you are.</em></h1>
        </div>
        <span className="session-badge"><span /> this session only</span>
      </div>

      <div className="space-layout">
        <div className="space-buddy">
          <div className="space-floating-label"><Sparkles size={14} />{vibe}</div>
          <Companion bubble />
          <MoodPicker whisper={whisper} />
        </div>

        <div className={`chat-panel glass ${vent ? 'vent-active' : ''}`}>
          <header className="chat-header">
            <div className="chat-identity">
              <span className="mini-buddy"><i /><i /></span>
              <div>
                <h2>{name.toLowerCase()}</h2>
                <span>{vent ? 'a place to let it go' : live ? 'live companion' : 'here, in demo mode'}</span>
              </div>
            </div>
            <div className="chat-header-controls">
              <button className={`vent-toggle ${vent ? 'selected' : ''}`} aria-pressed={vent} onClick={changeMode}><Flame size={14} />vent mode</button>
              <button className="icon-button" aria-label="Session privacy details" aria-expanded={privacyOpen} onClick={() => setPrivacyOpen(!privacyOpen)}><ShieldCheck size={17} /></button>
            </div>
          </header>

          {privacyOpen && (
            <div className="chat-privacy">
              <ShieldCheck size={16} />
              <p>
                {live
                  ? 'you agreed to a live ai companion. your messages from this visit are sent to the ai service so it can reply. this site doesn’t store them, and they clear when you leave this screen. '
                  : 'sample replies run on this device. chat is held in memory and cleared when you leave this screen. this is not a live AI service. '}
                <Link to="/privacy">privacy details</Link>
              </p>
              <button className="icon-button" aria-label="Close privacy details" onClick={() => setPrivacyOpen(false)}><X size={14} /></button>
            </div>
          )}

          <ChatThread messages={messages} vent={vent} busy={busy} dissolve={dissolve} live={live} name={name} reduced={reduced} bottom={bottom} />

          {!messages.length && !vent && (
            <div className="quick-replies" aria-label="Ways to start">
              {starters.map(q => (
                <motion.button key={q} disabled={busy} whileTap={reduced ? undefined : { scale: 0.94 }} onClick={() => send(q)}>{q}</motion.button>
              ))}
            </div>
          )}

          {crisis && <CrisisCard onDismiss={() => setCrisis(false)} />}

          {asking && (
            <LiveConsent host={config.host} onAccept={() => setConsented(true)} onDecline={() => setDeclined(true)} />
          )}

          <Composer vent={vent} live={live} busy={busy} draft={draft} language={language} setDraft={setDraft} onSend={() => send()} onNotice={notify} />

          <AnimatePresence>
            {notice && (
              <motion.div className="chat-notice" role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{notice}</motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="space-bottom">
        <Link to="/calm"><Wind size={15} />need a little breathing room?</Link>
        <Link to="/sit"><Moon size={15} />just sit with me.</Link>
        <Link to="/help"><HeartHandshake size={15} />a human can help, too.</Link>
      </div>
    </section>
  );
}
