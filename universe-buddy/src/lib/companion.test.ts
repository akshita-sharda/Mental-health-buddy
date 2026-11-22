import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getLiveConfig, requestReply, resetLiveConfigCache, sampleReply, sendMessageToCompanion } from './companion.ts';

test('overwhelm gets a gentle choice rather than a diagnosis', () => {
  const reply = sampleReply("i'm overwhelmed with exams");
  assert.match(reply, /gentle breath/);
  assert.doesNotMatch(reply, /you have|diagnos/i);
});

test('sleep and celebration have different relevant responses', () => {
  assert.match(sampleReply("can't sleep"), /tonight/);
  assert.match(sampleReply('something good happened'), /enjoying/);
});

test('urgent language prioritizes real people over continued engagement', () => {
  for (const message of ['I might hurt myself', 'I want to end my life']) {
    const reply = sampleReply(message);
    assert.match(reply, /local emergency service/);
    assert.match(reply, /trusted person/);
    assert.match(reply, /can't provide emergency support/);
  }
});

test('brief preference shortens a response without removing the safety response', () => {
  assert.ok(sampleReply('overwhelmed', { tone: 'keep it brief' }).length <= sampleReply('overwhelmed').length);
  assert.match(sampleReply('hurt myself', { tone: 'keep it brief' }), /local emergency service/);
});

test('adapter returns a reply asynchronously', async () => {
  assert.equal(await sendMessageToCompanion('hello', { delay: 1 }), sampleReply('hello'));
});

test('navigation can cancel a pending reply', async () => {
  const controller = new AbortController();
  const pending = sendMessageToCompanion('hello', { signal: controller.signal, delay: 1000 });
  controller.abort();
  await assert.rejects(pending, { name: 'AbortError' });
});

test('already-aborted requests do not start waiting', async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(sendMessageToCompanion('hello', { signal: controller.signal }), { name: 'AbortError' });
});

test('replies follow the language the person writes in', () => {
  assert.match(sampleReply('mujhe bahut tension ho rahi hai'), /deep breath/);
  assert.match(sampleReply('mujhe neend nahi aa rahi'), /ocean sounds/);
  assert.match(sampleReply('मुझे नींद नहीं आ रही'), /आज रात/);
  assert.match(sampleReply("can't sleep"), /tonight/);
  assert.match(sampleReply("can't sleep", { language: 'hinglish' }), /raat/);
});

test('urgent Hinglish and Hindi get a fixed reply with verified India options', () => {
  for (const message of ['mujhe jeena nahi hai', 'मैं मरना चाहता हूँ']) {
    const reply = sampleReply(message);
    assert.match(reply, /112/);
    assert.match(reply, /14416/);
  }
});

test('short topic words no longer match inside unrelated words', () => {
  assert.doesNotMatch(sampleReply('please follow up'), /heavy/);
  assert.doesNotMatch(sampleReply('what an event'), /tidy it up/);
});

function mockFetch(handler: (url: string, init?: RequestInit) => Promise<Response> | Response) {
  const calls: { url: string; body: any }[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: any, init?: RequestInit) => {
    calls.push({ url: String(input), body: init?.body ? JSON.parse(String(init.body)) : undefined });
    return handler(String(input), init);
  }) as typeof fetch;
  return { calls, restore: () => { globalThis.fetch = original; } };
}
const json = (value: unknown, ok = true) => new Response(JSON.stringify(value), { status: ok ? 200 : 502 });

test('live mode sends consent, maps roles, caps history, and labels the source', async () => {
  const net = mockFetch(() => json({ reply: 'hello from the live companion', saved: false }));
  try {
    const history = Array.from({ length: 20 }, (_, i) => ({ role: i % 2 ? 'buddy' as const : 'user' as const, text: 'turn ' + i }));
    const reply = await requestReply('and now?', { live: true, delay: 1, history, tone: 'let me explore', language: 'hinglish', name: 'Miso' });
    assert.equal(reply.source, 'live');
    assert.equal(reply.fellBack, false);
    assert.equal(reply.text, 'hello from the live companion');
    const { url, body } = net.calls[0];
    assert.equal(url, '/api/companion/conversation');
    assert.equal(body.consent, true);
    assert.equal(body.intent, 'think');
    assert.equal(body.language, 'hinglish'); // an explicit preference wins over detection
    assert.equal(body.name, 'Miso');
    assert.ok(body.messages.length <= 12);
    assert.equal(body.messages.at(-1).role, 'user');
    assert.ok(body.messages.every((m: any) => ['user', 'assistant'].includes(m.role)));
  } finally { net.restore(); }
});

test('live failure falls back to a demo reply instead of leaving the person stuck', async () => {
  const net = mockFetch(() => json({}, false));
  try {
    const reply = await requestReply('hello', { live: true, delay: 1 });
    assert.equal(reply.source, 'demo');
    assert.equal(reply.fellBack, true);
    assert.equal(reply.text, sampleReply('hello'));
  } finally { net.restore(); }
});

test('crisis messages never wait on, or travel to, a live service', async () => {
  const net = mockFetch(() => json({ reply: 'should not be used' }));
  try {
    const reply = await requestReply('I want to end my life', { live: true, delay: 1 });
    assert.equal(reply.crisis, true);
    assert.equal(reply.source, 'demo');
    assert.match(reply.text, /local emergency service/);
    assert.equal(net.calls.length, 0);
  } finally { net.restore(); }
});

test('live availability comes from the existing config endpoint, and errors mean demo mode', async () => {
  resetLiveConfigCache();
  let net = mockFetch(() => json({ conversation_available: true, provider_host: 'model.example' }));
  try {
    assert.deepEqual(await getLiveConfig(), { available: true, host: 'model.example' });
    assert.equal(net.calls[0].url, '/api/companion/config');
  } finally { net.restore(); }
  resetLiveConfigCache();
  net = mockFetch(() => { throw new Error('offline'); });
  try {
    assert.deepEqual(await getLiveConfig(), { available: false, host: null });
  } finally { net.restore(); resetLiveConfigCache(); }
});
