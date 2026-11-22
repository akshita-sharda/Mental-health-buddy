import { useMemo, useSyncExternalStore } from 'react';
import { CONTACT_KEY, parseContact, subscribeContact, type TrustedContact } from './trustedContact.ts';

function snapshot(): string | null {
  try {
    return localStorage.getItem(CONTACT_KEY);
  } catch {
    return null;
  }
}

/** The saved trusted contact, kept in sync across screens. Null when none is saved. */
export function useTrustedContact(): TrustedContact | null {
  const raw = useSyncExternalStore(subscribeContact, snapshot, () => null);
  return useMemo(() => parseContact(raw), [raw]);
}
