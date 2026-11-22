import { Link } from 'react-router-dom';
import { HeartHandshake, X } from 'lucide-react';
import { TrustedContactQuick } from '../TrustedContact';

/** Stays visible until dismissed. Never blocks the chat, and never asks the person to explain. */
export default function CrisisCard({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div className="crisis-card" role="alert">
      <HeartHandshake size={20} aria-hidden="true" />
      <div>
        <p>
          <strong>you matter more than this moment.</strong> if you might act on these thoughts, or you’re in danger,
          please reach a real person now: your local emergency service, or someone you trust who can be with you.
        </p>
        <TrustedContactQuick />
        <Link to="/help" className="text-link">find human support, including verified helplines →</Link>
      </div>
      <button className="icon-button" aria-label="Dismiss this message" onClick={onDismiss}><X size={14} /></button>
    </div>
  );
}
