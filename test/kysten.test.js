import test from 'node:test';
import assert from 'node:assert/strict';
import { PORTS, BANK, TIERS, TOTAL, daily, portAt } from '../public/js/data.js';
import { readVerdict, parseJson, judgePrompt } from '../public/js/prompts.js';
import handler from '../api/ai.js';

test('34 havner i stigende avstand, fem gull når Kirkenes', () => {
  assert.equal(PORTS.length, 34);
  PORTS.slice(1).forEach((p, i) => assert.ok(p.nm > PORTS[i].nm, p.name));
  assert.equal(TIERS[5].nm * 5, TOTAL);
  assert.equal(PORTS[portAt(TOTAL)].name, 'Kirkenes');
});

test('dagens spørsmål er like for samme dag, og ingen gjentas i en runde', () => {
  const rounds = BANK.length / 5, day0 = Math.ceil(20500 / rounds) * rounds, seen = new Set();
  for (let i = 0; i < rounds; i++) {
    const d = new Date(1970, 0, 1 + day0 + i);
    assert.deepEqual(daily(d), daily(d));
    daily(d).forEach(q => seen.add(q.q));
  }
  assert.equal(seen.size, BANK.length);
});

test('svaret fra AI kontrolleres', () => {
  assert.equal(readVerdict({ godkjent: true, niva: 99, svar: 'Torsk' }).tier, 5);
  assert.equal(readVerdict({ godkjent: false, niva: 4 }, 'x').tier, 0);
  assert.throws(() => readVerdict({}));
  assert.deepEqual(parseJson('```json\n{"a":1}\n```'), { a: 1 });
  assert.ok(judgePrompt({ q: 'q', gold: 'g', answer: 'x'.repeat(9999) }).length < 4000);
});

test('API-et avviser fremmede kall og manglende nøkkel', async () => {
  const call = async (method, headers, body) => { let out = {}; const res = { status(c) { out.code = c; return this; }, json(o) { out.body = o; return out; } }; await handler({ method, headers, body }, res); return out.code; };
  delete process.env.ANTHROPIC_API_KEY;
  assert.equal(await call('GET', {}), 405);
  assert.equal(await call('POST', { host: 'a.no' }), 403);
  assert.equal(await call('POST', { host: 'a.no', origin: 'https://b.no' }), 403);
  assert.equal(await call('POST', { host: 'a.no', origin: 'https://a.no' }), 503);
  process.env.ANTHROPIC_API_KEY = 'test';
  assert.equal(await call('POST', { host: 'a.no', origin: 'https://a.no' }, { type: 'annet' }), 400);
});
