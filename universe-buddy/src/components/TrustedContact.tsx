import { useState } from 'react';
import { HeartHandshake, MessageCircle, Pencil, Phone, Trash2 } from 'lucide-react';
import { useTrustedContact } from '../lib/useTrustedContact.ts';
import { callLink, clearContact, messageLink, normalizePhone, saveContact } from '../lib/trustedContact.ts';

export const REACH_OUT_MESSAGE = "hey, i'm having a hard time and could use some company. could you stay with me or call me when you can?";

/** Help-page card: add, change or remove one trusted person. Everything stays on this device. */
export default function TrustedContact() {
  const contact = useTrustedContact();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const showForm = editing || !contact;

  function startEdit() {
    setName(contact?.name ?? '');
    setPhone(contact?.phone ?? '');
    setError('');
    setEditing(true);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError('add a name, so you know who this is at a glance.');
    if (!normalizePhone(phone)) return setError('that doesn’t look like a phone number. 7 to 15 digits, with an optional + at the start.');
    if (!saveContact(name, phone)) return setError('this browser wouldn’t save it. you may have storage turned off.');
    setError('');
    setEditing(false);
  }

  return (
    <section className="trusted-contact glass" aria-labelledby="trusted-title">
      <span className="help-heart"><HeartHandshake size={26} strokeWidth={1.3} /></span>
      <div className="trusted-body">
        <h2 id="trusted-title">someone you trust, one tap away.</h2>

        {showForm ? (
          <form onSubmit={submit} noValidate>
            <p>add a family member or friend you’d want to reach when things feel heavy.</p>
            <label className="field-label" htmlFor="trusted-name">their name
              <input id="trusted-name" value={name} maxLength={40} autoComplete="off" placeholder="maa, a friend, didi…" onChange={e => setName(e.target.value)} />
            </label>
            <label className="field-label" htmlFor="trusted-phone">their phone number
              <input id="trusted-phone" value={phone} inputMode="tel" autoComplete="off" placeholder="+91 98765 43210" onChange={e => setPhone(e.target.value)} />
            </label>
            {error && <p role="alert" className="trusted-error">{error}</p>}
            <p className="small-muted">saved only in this browser, on this device. it is never sent to any server or shared with anyone, and you can remove it any time.</p>
            <div className="trusted-actions">
              <button type="submit" className="button">save contact</button>
              {contact && <button type="button" className="button secondary" onClick={() => setEditing(false)}>cancel</button>}
            </div>
          </form>
        ) : (
          <>
            <p className="trusted-name">{contact.name}</p>
            <div className="trusted-actions">
              <a className="button" href={callLink(contact)}><Phone size={16} />call {contact.name}</a>
              <a className="button secondary" href={messageLink(contact, REACH_OUT_MESSAGE)}><MessageCircle size={16} />send a message</a>
            </div>
            <p className="small-muted">your phone or messages app opens with the number filled in. nothing is sent until you press call or send.</p>
            <div className="trusted-actions">
              <button className="text-button" onClick={startEdit}><Pencil size={14} />change</button>
              <button className="text-button" onClick={() => clearContact()}><Trash2 size={14} />remove</button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/** Compact one-tap buttons for the crisis card. Renders nothing when no contact is saved. */
export function TrustedContactQuick() {
  const contact = useTrustedContact();
  if (!contact) return null;
  return (
    <div className="trusted-quick">
      <a className="button" href={callLink(contact)}><Phone size={15} />call {contact.name}</a>
      <a className="button secondary" href={messageLink(contact, REACH_OUT_MESSAGE)}><MessageCircle size={15} />message</a>
    </div>
  );
}
