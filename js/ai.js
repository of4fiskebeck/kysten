// Ett sted for alle AI-kall:
// 1. Åpnet i Claude: Claude brukes direkte.
// 2. Egen nøkkel lagret i nettleseren (GitHub Pages): kallet går rett til Anthropic.
// 3. Ellers: /api/ai på samme server (Vercel).
import { judgePrompt, questionPrompt, readVerdict, readQuestion, parseJson, claudeBody, claudeText } from './prompts.js';

const KEY = 'kysten:nokkel';
export const getKey = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export const setKey = k => { try { k ? localStorage.setItem(KEY, k) : localStorage.removeItem(KEY); } catch {} };
export const onPages = location.hostname.endsWith('.github.io');
export const needsKey = () => onPages && !getKey();

let sampler;
async function ask(type, data) {
  const ctl = new AbortController();
  const stop = setTimeout(() => ctl.abort(), 45000);
  try {
    if (window.claude?.use) {
      sampler ??= await window.claude.use('sample');
      if (!sampler) throw new Error('AI er ikke tilgjengelig i denne visningen');
      const prompt = type === 'judge' ? judgePrompt(data) : questionPrompt(data);
      return await sampler.json(prompt, { signal: ctl.signal, cache: false, modelTier: 'default' });
    }
    if (getKey()) {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST', signal: ctl.signal,
        headers: { 'content-type': 'application/json', 'x-api-key': getKey(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: claudeBody(type === 'judge' ? judgePrompt(data) : questionPrompt(data))
      });
      if (r.status === 401) throw new Error('AI-nøkkelen er ikke gyldig');
      if (!r.ok) throw new Error('AI-tjenesten avviste kallet. Sjekk at kontoen har penger igjen');
      return parseJson(claudeText(await r.json()));
    }
    if (onPages) throw new Error('AI-nøkkelen mangler');
    const r = await fetch('/api/ai', {
      method: 'POST', signal: ctl.signal,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type, ...data })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'AI-dommeren svarer ikke');
    return j;
  } finally { clearTimeout(stop); }
}
export const judge = async d => readVerdict(await ask('judge', d), d.answer);
export const makeQuestion = async d => readQuestion(await ask('question', d));
