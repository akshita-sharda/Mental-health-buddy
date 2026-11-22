import { Button } from '../UI';

interface Props {
  host: string | null;
  onAccept: () => void;
  onDecline: () => void;
}

/** Asked once per visit, before any message is sent to an AI service. Demo mode stays available. */
export default function LiveConsent({ host, onAccept, onDecline }: Props) {
  return (
    <div className="voice-consent live-consent" role="group" aria-label="Live companion and privacy">
      <p>
        <strong>want a live ai companion?</strong> this site can connect to an ai service{host ? ` (${host})` : ''}. if you
        say yes, the messages you send during this visit are sent to it so it can reply. this site doesn’t save them,
        but the service has its own data policy. it’s an ai, not a person and not professional help. you can also stay in demo mode.
      </p>
      <div className="session-controls">
        <Button onClick={onAccept}>yes, use the live companion</Button>
        <Button className="secondary" onClick={onDecline}>stay in demo mode</Button>
      </div>
    </div>
  );
}
