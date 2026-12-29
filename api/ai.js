// Vercel-funksjon. Holder API-nøkkelen skjult og bygger instruksen selv,
// slik at endepunktet bare kan brukes til spillet.
import { judgePrompt, questionPrompt, parseJson } from '../public/js/prompts.js';

const hits = new Map(); // enkel bremse per IP; nullstilles når funksjonen starter på nytt
function tooMany(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 20;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Bruk POST' });
  let host = null;
  try { host = new URL(req.headers.origin).host; } catch {}
  if (host !== req.headers.host) return res.status(403).json({ error: 'Ikke tillatt' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'AI-nøkkelen er ikke satt opp ennå' });
  if (tooMany(String(req.headers['x-forwarded-for'] || '').split(',')[0])) return res.status(429).json({ error: 'Litt for fort. Vent et minutt.' });

  const b = req.body || {};
  let prompt;
  if (b.type === 'judge' && b.q && b.answer) prompt = judgePrompt(b);
  else if (b.type === 'question' && b.port) prompt = questionPrompt(b);
  else return res.status(400).json({ error: 'Mangler data' });

  try {
    const r = await fetch((process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com') + '/v1/messages', {
      method: 'POST',
      signal: AbortSignal.timeout(40000),
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: process.env.KYSTEN_MODEL || 'claude-sonnet-5-6',
        max_tokens: 4000,
        output_config: { effort: 'low' },
        messages: [{ role: 'user', content: prompt }]
      })
    });
    if (!r.ok) {
      console.error('Anthropic', r.status, await r.text());
      return res.status(502).json({ error: 'AI-dommeren svarer ikke' });
    }
    const text = (await r.json()).content.filter(c => c.type === 'text').map(c => c.text).join('');
    return res.status(200).json(parseJson(text));
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: 'AI-dommeren svarer ikke' });
  }
}
