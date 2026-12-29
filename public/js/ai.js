// Ett sted for alle AI-kall. I Claude brukes Claude direkte; ellers går kallet til /api/ai.
import { judgePrompt, questionPrompt, readVerdict, readQuestion } from './prompts.js';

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
