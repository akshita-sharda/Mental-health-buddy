import assert from 'node:assert/strict';
import test from 'node:test';
import { callLink, clearContact, messageLink, normalizePhone, readContact, saveContact } from './trustedContact.ts';

function memory() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    map,
  };
}

test('normalizes phone numbers and rejects things that are not numbers', () => {
  assert.equal(normalizePhone('98765 43210'), '9876543210');
  assert.equal(normalizePhone('+91 (98765) 43-210'), '+919876543210');
  assert.equal(normalizePhone('12345'), null);
  assert.equal(normalizePhone('call mom'), null);
  assert.equal(normalizePhone('1'.repeat(16)), null);
});

test('saves, reads and clears a contact on the device store only', () => {
  const store = memory();
  assert.equal(readContact(store), null);
  assert.deepEqual(saveContact('  Maa  ', '98765 43210', store), { name: 'Maa', phone: '9876543210' });
  assert.deepEqual(readContact(store), { name: 'Maa', phone: '9876543210' });
  clearContact(store);
  assert.equal(readContact(store), null);
  assert.equal(store.map.size, 0);
});

test('refuses invalid input and unreadable stored values', () => {
  const store = memory();
  assert.equal(saveContact('', '9876543210', store), null);
  assert.equal(saveContact('Maa', 'abc', store), null);
  assert.equal(saveContact('Maa', '9876543210', null), null);
  store.setItem('universe-buddy-trusted-contact', '{not json');
  assert.equal(readContact(store), null);
});

test('builds call and message links', () => {
  const c = { name: 'Maa', phone: '+919876543210' };
  assert.equal(callLink(c), 'tel:+919876543210');
  assert.match(messageLink(c, "i'm having a hard time"), /^sms:\+919876543210\?body=i'm%20having%20a%20hard%20time$/);
});
