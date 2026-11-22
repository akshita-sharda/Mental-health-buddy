import { useState, type CSSProperties } from 'react';
import { Check, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { Button } from '../UI';
import type { GuideStep } from './guides';

interface Props {
  kind: 'ground' | 'body';
  steps: GuideStep[];
  doneTitle: string;
  doneCopy: string;
  footnote: string;
}

function GroundingVisual({ step }: { step: GuideStep }) {
  return (
    <div className="grounding-visual" aria-hidden="true">
      <span className="ground-number">{step.n}</span>
      {Array.from({ length: step.n }, (_, i) => (
        <i key={i} style={{ '--i': i, '--total': step.n } as CSSProperties} />
      ))}
      <span className="handwritten">right here. right now.</span>
    </div>
  );
}

function BodyVisual({ step, count }: { step: GuideStep; count: number }) {
  return (
    <div className="grounding-visual body-scan-visual" aria-hidden="true">
      <div className="body-track">
        {Array.from({ length: count }, (_, i) => (
          <i key={i} className={i === step.n ? 'lit' : i < step.n ? 'passed' : ''} />
        ))}
      </div>
      <span className="handwritten">slowly. no rush.</span>
    </div>
  );
}

/** A paced, skippable walk-through with no typing and nothing saved. */
export default function StepGuide({ kind, steps, doneTitle, doneCopy, footnote }: Props) {
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  const last = index === steps.length - 1;
  const step = steps[index];
  const advance = () => (last ? setDone(true) : setIndex(i => i + 1));

  if (done) {
    return (
      <div className="grounding-panel glass">
        <div className="calm-complete">
          <span className="complete-spark">✦</span>
          <h2>{doneTitle}</h2>
          <p>{doneCopy}</p>
          <Button onClick={() => { setIndex(0); setDone(false); }}><RotateCcw size={16} />begin again</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grounding-panel glass">
      {kind === 'ground' ? <GroundingVisual step={step} /> : <BodyVisual step={step} count={steps.length} />}
      <div className="grounding-copy">
        <span className="eyebrow">{index + 1} / {steps.length} · {step.sense}</span>
        <h2>{step.title}</h2>
        <p>{step.copy}</p>
        <div className="ground-dots" aria-label={`Step ${index + 1} of ${steps.length}`}>
          {steps.map((_, i) => <span key={i} className={i <= index ? 'filled' : ''} />)}
        </div>
        <div className="session-controls">
          <Button className="secondary icon-only" aria-label="Previous step" disabled={index === 0} onClick={() => setIndex(i => i - 1)}>
            <ChevronLeft size={19} />
          </Button>
          <Button onClick={advance}>
            {last ? 'finish here' : 'i’m ready'} {last ? <Check size={16} /> : <ChevronRight size={16} />}
          </Button>
          <button className="text-button" onClick={advance}>skip this step</button>
        </div>
        <span className="small-muted">{footnote}</span>
      </div>
    </div>
  );
}
