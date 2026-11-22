/**
 * A trusted person the user can reach in one tap from the help screen and the crisis card.
 * Saved only in this browser's localStorage, on this device. It is never sent to a server.
 */
export interface TrustedContact {
  name: string;
  phone: string;
}

export const CONTACT_KEY = 'universe-buddy-trusted-contact';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function defaultStore(): Store | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null; // storage can be blocked entirely (private modes, strict settings)
  }
}

/** Keeps digits and one leading "+". Returns null unless it looks like a real phone number (7 to 15 digits). */
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  const plus = trimmed.startsWith('+') ? '+' : '';
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  return plus + digits;
}

export function cleanContactName(input: string): string {
  return input.replace(/\s+/g, ' ').trim().slice(0, 40);
}

export function parseContact(raw: string | null): TrustedContact | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<TrustedContact>;
    const phone = typeof value.phone === 'string' ? normalizePhone(value.phone) : null;
    const name = typeof value.name === 'string' ? cleanContactName(value.name) : '';
    return phone && name ? { name, phone } : null;
  } catch {
    return null;
  }
}

export function readContact(store: Store | null = defaultStore()): TrustedContact | null {
  try {
    return parseContact(store?.getItem(CONTACT_KEY) ?? null);
  } catch {
    return null;
  }
}

/** Returns the saved contact, or null when the input isn't valid or the browser won't store it. */
export function saveContact(name: string, phone: string, store: Store | null = defaultStore()): TrustedContact | null {
  const clean = cleanContactName(name);
  const number = normalizePhone(phone);
  if (!clean || !number || !store) return null;
  const contact = { name: clean, phone: number };
  try {
    store.setItem(CONTACT_KEY, JSON.stringify(contact));
  } catch {
    return null;
  }
  notify();
  return contact;
}

export function clearContact(store: Store | null = defaultStore()): void {
  try {
    store?.removeItem(CONTACT_KEY);
  } catch {
    /* nothing to clear */
  }
  notify();
}

// A tiny change signal so every screen showing the contact updates together.
const listeners = new Set<() => void>();
function notify() {
  listeners.forEach(l => l());
}
export function subscribeContact(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CONTACT_KEY || e.key === null) listener();
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

export const callLink = (c: TrustedContact) => `tel:${c.phone}`;
export const messageLink = (c: TrustedContact, body: string) => `sms:${c.phone}?body=${encodeURIComponent(body)}`;
