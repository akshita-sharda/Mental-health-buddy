// Dependency-aware render smoke tests. These do not replace browser/WebGL QA.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

const storage = new Map();
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
};
globalThis.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const results = [];
try {
  for (const [page, route, heading, module = page] of [
    ['Landing', '/', 'a universe'],
    ['Onboarding', '/meet', 'every universe needs a name'],
    ['Space', '/space', 'come as you are'],
    ['Calm', '/calm', 'a little room to exhale'],
    ['Sit', '/sit', 'no words needed'],
    ['Settings', '/settings', 'your universe. your rules'],
    ['Privacy', '/privacy', 'honest boundaries'],
    ['Help', '/help', 'people in your corner'],
    ['Help contact card', '/help', 'someone you trust, one tap away', 'Help'],
    ['Help 181', '/help', 'Women Helpline 181', 'Help'],
    ['Help 1098', '/help', 'Child Helpline 1098', 'Help'],
  ]) {
    const { default: Page } = await server.ssrLoadModule(`/src/pages/${module}.tsx`);
    const html = renderToString(React.createElement(MemoryRouter, { initialEntries: [route] }, React.createElement(Page)));
    assert.ok(html.includes(heading), `${page}: expected heading missing`);
    assert.ok(html.includes('<h1'), `${page}: accessible main heading missing`);
    results.push({ page, route, passed: true, htmlBytes: Buffer.byteLength(html) });
    console.log(`PASS ${route} (${page})`);
  }

  // The floating one-minute breathing button appears on chat/support screens, not on the calm screens.
  const { default: QuickCalm } = await server.ssrLoadModule('/src/components/QuickCalm.tsx');
  const quick = path => renderToString(React.createElement(MemoryRouter, { initialEntries: [path] }, React.createElement(QuickCalm)));
  assert.ok(quick('/space').includes('need a minute?'), 'quick calm should appear on /space');
  assert.ok(!quick('/calm').includes('need a minute?'), 'quick calm should not appear on /calm');
  assert.ok(!quick('/sit').includes('need a minute?'), 'quick calm should not appear on /sit');
  console.log('PASS quick calm visibility');

  const { useBuddy } = await server.ssrLoadModule('/src/lib/store.ts');
  useBuddy.getState().update({ name: 'Smoke test', color: 'mint' });
  useBuddy.getState().setMood('concerned');
  useBuddy.getState().setTyping(true);
  useBuddy.getState().setThinking(true);
  const saved = JSON.parse(storage.get('universe-buddy-preferences')).state;
  assert.equal(saved.name, 'Smoke test');
  assert.equal(saved.language, 'auto');
  assert.equal(saved.lateNight, true);
  for (const transient of ['mood', 'typing', 'thinking', 'messages', 'chat', 'resetKey']) {
    assert.equal(Object.hasOwn(saved, transient), false, `${transient} must not persist`);
  }
  const contacts = await server.ssrLoadModule('/src/lib/trustedContact.ts');
  assert.ok(contacts.saveContact('Maa', '98765 43210'), 'a valid trusted contact should save');
  assert.equal(contacts.readContact()?.phone, '9876543210');
  assert.equal(storage.has('universe-buddy-preferences'), true);
  useBuddy.getState().clear();
  useBuddy.persist.clearStorage();
  assert.equal(contacts.readContact(), null, 'clearing everything also removes the trusted contact');
  assert.equal(storage.has('universe-buddy-preferences'), false);
  console.log('PASS preferences-only persistence and clearing');
  await writeFile('render-results.json', JSON.stringify({ screens: results, preferencesOnly: true, browserVerified: false }, null, 2));
} finally {
  await server.close();
}
