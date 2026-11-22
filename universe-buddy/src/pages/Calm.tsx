import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Feather, Headphones, Leaf, PersonStanding, Wind } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { PageHeading } from '../components/UI';
import BreathingPanel from '../components/calm/BreathingPanel';
import StepGuide from '../components/calm/StepGuide';
import SoundPanel from '../components/calm/SoundPanel';
import ReleasePanel from '../components/calm/ReleasePanel';
import { bodyScanSteps, groundingSteps } from '../components/calm/guides';
import { useBreathingSession } from '../lib/useBreathingSession';
import { useAmbientSound } from '../lib/useAmbientSound';
import { useReducedMotion } from '../lib/hooks';

type TabId = 'breathe' | 'ground' | 'body' | 'release' | 'sound';

const tabs: { id: TabId; label: string; Icon: LucideIcon }[] = [
  { id: 'breathe', label: 'breathe', Icon: Wind },
  { id: 'ground', label: 'ground yourself', Icon: Leaf },
  { id: 'body', label: 'body scan', Icon: PersonStanding },
  { id: 'release', label: 'put it down', Icon: Feather },
  { id: 'sound', label: 'soundscapes', Icon: Headphones },
];

export default function Calm() {
  const reduced = useReducedMotion();
  const [tab, setTab] = useState<TabId>('breathe');
  const breathing = useBreathingSession();
  const sound = useAmbientSound();

  function choose(id: TabId) {
    setTab(id);
    breathing.setRunning(false);
  }

  function onTabKey(e: React.KeyboardEvent) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const at = tabs.findIndex(t => t.id === tab);
    const next = tabs[(at + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].id;
    choose(next);
    setTimeout(() => document.getElementById('tab-' + next)?.focus(), 0);
  }

  return (
    <section className="calm-page shell">
      <PageHeading eyebrow="calm corner" title="a little room to exhale." description="nothing to achieve. just a few ways to come back to this moment." />

      <div className="calm-tabs" role="tablist" aria-label="Calming activities">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            id={`tab-${id}`}
            role="tab"
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onKeyDown={onTabKey}
            onClick={() => choose(id)}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          id={`panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`tab-${tab}`}
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
        >
          {tab === 'breathe' && <BreathingPanel session={breathing} />}
          {tab === 'ground' && (
            <StepGuide
              kind="ground"
              steps={groundingSteps}
              doneTitle="back in this moment."
              doneCopy="you can stop here. that was enough."
              footnote="you don't need to type or share anything."
            />
          )}
          {tab === 'body' && (
            <StepGuide
              kind="body"
              steps={bodyScanSteps}
              doneTitle="you checked in with your body."
              doneCopy="nothing to fix. you can stay here a little longer, or move on."
              footnote="skip anything that feels uncomfortable. there’s no right way to feel."
            />
          )}
          {tab === 'release' && <ReleasePanel />}
          {tab === 'sound' && <SoundPanel sound={sound} />}
        </motion.div>
      </AnimatePresence>

      <p className="calm-footer">if anything feels uncomfortable, stop. choose what works for you, or simply rest.</p>
    </section>
  );
}
