import { PORTS, TIERS, TOTAL, daily, portAt } from './data.js';
import { judge, makeQuestion, needsKey, onPages, getKey, setKey } from './ai.js';
import { build, place, sail } from './scene.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const LIMIT = 25000;
const app = $('app');

// ---------- Lagring i nettleseren ----------
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('kysten:' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { v === null ? localStorage.removeItem('kysten:' + k) : localStorage.setItem('kysten:' + k, JSON.stringify(v)); } catch {} };
const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ---------- Tilstand ----------
// g er hele spillet som ren JSON, så turen kan fortsette etter at siden er lastet på nytt.
let g = null, clock = 0, run = 0;
const total = () => g ? g.log.reduce((s, x) => s + x.nm, 0) : 0;
const keep = () => save('tur', g);
window.claude?.hot?.snapshot?.(() => ({ g }));

function hud(nm = total()) {
  const i = portAt(nm + .5);
  $('hud').hidden = !g;
  $('where').textContent = PORTS[i].name;
  $('miles').textContent = `${Math.round(nm)} nm`;
  const pct = n => 3 + n / TOTAL * 94;
  $('track').innerHTML = PORTS.map((p, j) => `<i class="${j <= i ? 'on' : ''}" style="left:${pct(p.nm)}%"></i>`).join('') + `<s style="left:${pct(nm)}%"></s>`;
}
function show(html, cls = '') { app.className = cls; app.innerHTML = html; app.scrollTop = 0; }
function stop() { clearInterval(clock); clock = 0; }

// ---------- Forside ----------
function home() {
  stop(); run++; g = null; hud(0); place(0);
  const today = load('dag:' + dateKey(), null), open = load('tur', null), best = load('best', 0);
  const resume = open && open.phase !== 'done' && (open.mode === 'fri' || open.date === dateKey());
  show(`<div class="top"><span></span><button class="round" id="help" aria-label="Slik spiller du">?</button></div>
<h1>Kysten</h1>
<div class="foot"><p>Fem spørsmål. Skriv hva du vil. Jo smartere svar, jo lenger nord seiler du.</p>
${resume ? '<button class="btn" id="resume">Fortsett turen</button>' : `<button class="btn" id="daily">${today ? 'Se dagens resultat' : 'Dagens seilas'}</button>`}
<button class="btn light" id="free">Fri seilas</button>
<p class="small">${best ? `Din lengste tur: ${best} nm, til ${PORTS[portAt(best)].name}` : 'Fra Bergen til Kirkenes, 34 anløp'}</p></div>`, 'home');
  $('help').onclick = help;
  $('free').onclick = freeSetup;
  if (resume) $('resume').onclick = () => { g = open; restore(); };
  else $('daily').onclick = () => { if (today) { g = today; restore(); } else start('dag'); };
}

function dialog(html) {
  $('dlgbody').innerHTML = html;
  $('dlg').showModal();
  $('dlgbody').querySelectorAll('[data-close]').forEach(b => b.onclick = () => $('dlg').close());
}
$('dlg').onclick = e => { if (e.target === $('dlg')) $('dlg').close(); };

function help() {
  dialog(`<h2>Slik spiller du</h2>
<p>Du får fem spørsmål og har 25 sekunder på hvert. Det første godkjente svaret teller.</p>
<p>Det finnes ingen svarliste. En AI-dommer leser det du skriver, også dialekt og skrivefeil. Klokka står mens dommeren tenker.</p>
<ul class="list">${TIERS.slice(1).map(t => `<li><span><b>${t.name}</b><small>${t.text}</small></span><b>${t.nm} nm</b></li>`).join('')}</ul>
<p>Uenig med dommeren? Trykk «Protester» og forklar hvorfor svaret er riktig. Det kan du gjøre én gang per spørsmål.</p>
<p>Fem gullfangster tar deg helt til Kirkenes.</p>
<p class="small">AI-dommeren kan ta feil. Avstandene er omtrentlige. Uoffisielt spill uten tilknytning til rederiene på ruta.</p>
<div class="stack"><button class="btn" data-close>Skjønner</button>${onPages ? '<button class="btn line" id="keybtn">AI-nøkkel</button>' : ''}</div>`);
  if (onPages) $('keybtn').onclick = () => { $('dlg').close(); keySetup(); };
}

// Bare på GitHub Pages: nøkkelen lagres i denne nettleseren og sendes bare til Anthropic.
function keySetup(then) {
  dialog(`<h2>AI-nøkkel</h2><p>AI-dommeren trenger en nøkkel fra Anthropic. Den lagres bare i denne nettleseren.</p>
<p><a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">Lag en nøkkel her</a>, og sett gjerne en forbruksgrense.</p>
<form id="keyform" class="stack"><input id="key" type="password" autocomplete="off" aria-label="AI-nøkkel" placeholder="${getKey() ? 'Nøkkel er lagret. Lim inn en ny' : 'sk-ant-...'}">
<button class="btn">Lagre</button>${getKey() ? '<button class="link" type="button" id="forget">Slett nøkkelen</button>' : ''}<button class="link" type="button" data-close>Avbryt</button></form>`);
  $('keyform').onsubmit = e => { e.preventDefault(); const k = $('key').value.trim(); if (!k) return; setKey(k); $('dlg').close(); then?.(); };
  if ($('forget')) $('forget').onclick = () => { setKey(''); $('dlg').close(); };
}

function freeSetup() {
  if (needsKey()) return keySetup(freeSetup);
  dialog(`<h2>Fri seilas</h2><p>AI lager et nytt spørsmål for hver havn du kommer til. Skriv et tema hvis du vil.</p>
<form id="themeform" class="stack"><input id="theme" maxlength="80" autocomplete="off" aria-label="Tema, valgfritt" placeholder="Tema, for eksempel mat eller krigen">
<button class="btn">Kast loss</button><button class="link" type="button" data-close>Avbryt</button></form>`);
  $('themeform').onsubmit = e => { e.preventDefault(); const t = $('theme').value.trim(); $('dlg').close(); start('fri', t); };
}

// ---------- Spillet ----------
function start(mode, theme = '') {
  if (needsKey()) return keySetup(() => start(mode, theme));
  g = { mode, theme, date: dateKey(), qs: mode === 'dag' ? daily(new Date()) : [], log: [], phase: 'load' };
  place(0); hud(); next();
}
function restore() {
  place(total() / TOTAL); hud();
  if (g.phase === 'done') finish();
  else if (g.phase === 'result') result();
  else if (g.phase === 'q') question();
  else next();
}

async function next() {
  const n = g.log.length, my = ++run;
  if (n === 5) return finish();
  if (!g.qs[n]) {
    g.phase = 'load'; keep();
    const port = PORTS[portAt(total() + .5)].name;
    show(`<div class="card"><h2>Vi legger til i ${port}</h2><p class="dots">AI lager et spørsmål</p></div>`);
    try {
      const q = await makeQuestion({ port, theme: g.theme, used: g.qs.map(x => x.q) });
      if (my !== run) return;
      g.qs[n] = q;
    } catch (e) {
      if (my !== run) return;
      show(`<div class="card"><h2>Fikk ikke laget spørsmål</h2><p>${esc(problem(e))}</p><div class="stack"><button class="btn" id="again">Prøv igjen</button><button class="btn line" id="stop">Til forsiden</button></div></div>`);
      $('again').onclick = next; $('stop').onclick = home;
      return;
    }
  }
  g.left = LIMIT; g.rejected = null; g.protested = false; g.phase = 'q'; keep();
  question();
}

function question() {
  const n = g.log.length, q = g.qs[n];
  show(`<div class="card"><div class="qhead"><span>Spørsmål ${n + 1} av 5</span><span id="clock"></span></div>
<div class="bar"><b id="left"></b></div><h2>${esc(q.q)}</h2>
<form id="answer"><input id="text" maxlength="120" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="send" aria-label="Svaret ditt" placeholder="Skriv svaret ditt"><button class="btn" id="send">Svar</button></form>
<div id="msg"></div></div>`);
  $('answer').onsubmit = e => { e.preventDefault(); const t = $('text').value.trim(); if (t) send(t); };
  if (g.rejected) rejected();
  tickOn();
  $('text').focus();
}

function paint() {
  const low = g.left < 6000;
  $('clock').textContent = Math.ceil(g.left / 1000);
  $('left').style.transform = `scaleX(${Math.max(0, g.left / LIMIT)})`;
  $('clock').className = $('left').className = low ? 'low' : '';
}
function tickOn() {
  stop(); paint();
  let last = performance.now(), saved = last;
  clock = setInterval(() => {
    const t = performance.now();
    g.left -= t - last; last = t;
    if (t - saved > 1000) { saved = t; keep(); }
    if (g.left > 0) return paint();
    g.left = 0; paint(); stop(); keep();
    const typed = $('text').value.trim(); // det du rakk å skrive, teller
    if (typed) send(typed); else timeUp();
  }, 100);
}
const busy = on => { $('text').disabled = $('send').disabled = on; };
function problem(e) {
  if (e?.code === 'rate_limited') return 'Du har brukt opp AI-kvoten for en stund. Prøv igjen litt senere.';
  if (e?.code === 'not_granted') return 'Spillet trenger lov til å spørre Claude for å kunne dømme svarene.';
  if (e?.name === 'AbortError') return 'Det tok for lang tid.';
  return /^(AI|Litt)/.test(e?.message || '') ? e.message + '.' : 'Får ikke kontakt med AI-dommeren.';
}

async function send(answer, protest) {
  stop(); busy(true);
  const my = run, q = g.qs[g.log.length];
  $('msg').innerHTML = `<div class="note wait dots">${protest ? 'Dommeren vurderer protesten' : `Dommeren vurderer «${esc(answer)}»`}</div>`;
  let v;
  try { v = await judge({ ...q, answer, protest }); }
  catch (e) {
    if (my !== run) return;
    $('msg').innerHTML = `<div class="note"><b>Svaret ble ikke vurdert</b>${esc(problem(e))} Klokka står.<div class="stack"><button class="btn" id="again">Prøv igjen</button><button class="btn line" id="skip">Hopp over spørsmålet</button></div></div>`;
    $('again').onclick = () => send(answer, protest);
    $('skip').onclick = () => settle({ answer: '', tier: 0, comment: 'Hoppet over.' });
    return;
  }
  if (my !== run) return;
  if (protest) g.protested = true;
  if (v.ok) return settle(v);
  g.rejected = { answer, comment: v.comment }; keep();
  if (g.left <= 0) return timeUp();
  busy(false); $('text').value = ''; rejected(); tickOn(); $('text').focus();
}

function rejected() {
  const r = g.rejected;
  $('msg').innerHTML = `<div class="note"><b>«${esc(r.answer)}» ble ikke godkjent</b>${esc(r.comment)}${g.protested ? '' : '<br><button class="link" id="protest">Protester</button>'}</div>`;
  if (!g.protested) $('protest').onclick = protestForm;
}
function protestForm() {
  stop(); busy(true);
  $('msg').innerHTML = `<div class="note wait"><b>Hvorfor er «${esc(g.rejected.answer)}» riktig?</b><form id="pform" class="stack"><input id="why" maxlength="300" autocomplete="off" aria-label="Forklaring til dommeren" placeholder="Forklar det for dommeren"><button class="btn">Send protest</button><button class="link" type="button" id="drop">Avbryt</button></form></div>`;
  $('why').focus();
  $('pform').onsubmit = e => { e.preventDefault(); const t = $('why').value.trim(); if (t) send(g.rejected.answer, t); };
  $('drop').onclick = () => { if (g.left <= 0) return timeUp(); busy(false); rejected(); tickOn(); $('text').focus(); };
}
function timeUp() {
  busy(true);
  const none = { answer: '', tier: 0, comment: 'Tida gikk ut.' };
  if (!g.rejected || g.protested) return settle(none);
  rejected();
  $('msg').insertAdjacentHTML('beforeend', '<div class="stack"><p>Tida er ute.</p><button class="btn" id="go">Gå videre</button></div>');
  $('go').onclick = () => settle(none);
}

function settle(v) {
  stop();
  const q = g.qs[g.log.length];
  g.log.push({ q: q.q, gold: q.gold, answer: v.answer, tier: v.tier, nm: v.tier ? TIERS[v.tier].nm : 0, comment: v.comment });
  g.phase = 'result'; keep(); result(true);
}

async function result(fresh) {
  const x = g.log.at(-1), last = g.log.length === 5, nm = total();
  show(`<div class="card t${x.tier}"><div class="score"><strong>+${x.nm} nm</strong><b>${x.tier ? TIERS[x.tier].name : 'Ingen fart'}</b></div>
${x.answer ? `<h2>${esc(x.answer)}</h2>` : ''}<p>${esc(x.comment)}</p>
<p class="gold">${x.tier === 5 ? 'Dette var gullsvaret.' : `Gullsvaret var <b>${esc(x.gold)}</b>.`}</p>
<button class="btn" id="on">${last ? 'Se hvor langt du kom' : 'Seil videre'}</button></div>`);
  $('on').onclick = next;
  if (fresh) {
    const my = run;
    await sail(nm / TOTAL, p => { if (g && my === run) hud(p * TOTAL); });
    if (my !== run) { place(total() / TOTAL); if (g) hud(); }
  }
}

// ---------- Resultat ----------
function map(nm) {
  const X = lon => (lon - 3.6) * 16.2, Y = lat => (72.2 - lat) * 39, at = portAt(nm);
  const pt = p => `${X(p.lon).toFixed(1)} ${Y(p.lat).toFixed(1)}`;
  const label = (i, dx, dy, a) => `<text x="${X(PORTS[i].lon) + dx}" y="${Y(PORTS[i].lat) + dy}" text-anchor="${a}">${PORTS[i].name}</text>`;
  const p = PORTS[at], ends = at > 0 && at < 33;
  return `<svg id="map" viewBox="0 0 470 480" role="img" aria-label="Kart over ruta. Du kom til ${p.name}.">
<style>#map text{font:650 20px Archivo,sans-serif;fill:#14202c}</style>
<path d="M${PORTS.map(pt).join('L')}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>
<path d="M${PORTS.slice(0, at + 1).map(pt).join('L')}" fill="none" stroke="#c8321f" stroke-width="4" stroke-linejoin="round"/>
${PORTS.map((q, i) => `<circle cx="${X(q.lon)}" cy="${Y(q.lat)}" r="4" fill="${i <= at ? '#c8321f' : '#7c98a3'}"/>`).join('')}
<circle cx="${X(p.lon)}" cy="${Y(p.lat)}" r="9" fill="#c8321f" stroke="#fff" stroke-width="3"/>
${at > 1 || at === 0 ? label(0, 14, 6, 'start') : ''}${at < 28 || at === 33 ? label(33, 14, 30, 'end') : ''}${ends ? (p.lon > 29 ? label(at, 18, -36, 'end') : p.lon > 22 ? label(at, 0, -16, 'middle') : label(at, 16, 8, 'start')) : ''}</svg>`;
}

function finish() {
  g.phase = 'done'; keep();
  const nm = total(), at = portAt(nm), p = PORTS[at], left = PORTS[at + 1];
  if (nm > load('best', 0)) save('best', nm);
  if (g.mode === 'dag' && g.date === dateKey()) save('dag:' + g.date, g);
  place(nm / TOTAL); hud();
  const title = at === 33 ? 'Du nådde Kirkenes!' : at === 0 ? 'Du ble liggende i Bergen' : `Du kom til ${p.name}`;
  show(`<div class="card"><h2>${title}</h2><p>${nm} av ${TOTAL} nautiske mil.${left ? ` ${left.nm - nm} til før ${left.name}.` : ' Hele kysten er seilt.'}</p>${map(nm)}
<ul class="list">${g.log.map(x => `<li><span>${x.answer ? esc(x.answer) : 'Ikke noe svar'}<small>${esc(x.q)}. Gull: ${esc(x.gold)}</small></span><b>${x.nm} nm</b></li>`).join('')}</ul>
<div class="stack"><button class="btn" id="share">Kopier resultatet</button><button class="btn line" id="free">Ny fri seilas</button><button class="link" id="back">Til forsiden</button></div></div>`);
  $('share').onclick = async e => {
    const bar = g.log.map(x => ['⬜', '🟦', '🟩', '🟪', '🟥', '🟨'][x.tier]).join('');
    const d = new Date(g.date + 'T12:00').toLocaleDateString('nb-NO', { day: 'numeric', month: 'long' });
    const text = `Kysten, ${g.mode === 'dag' ? d : 'fri seilas'}\n${bar}\n${nm} nm, til ${p.name}` + (window.claude?.use ? '' : `\n${location.origin + location.pathname}`);
    try { await navigator.clipboard.writeText(text); e.target.textContent = 'Kopiert'; } catch { dialog(`<h2>Kopier teksten</h2><p style="white-space:pre-line;user-select:all">${esc(text)}</p>`); }
  };
  $('free').onclick = freeSetup; $('back').onclick = home;
}

$('quit').onclick = () => {
  if (g?.phase === 'done') return home();
  dialog(`<h2>Gå i land?</h2><p>Turen blir lagret, så du kan fortsette fra forsiden.</p><div class="stack"><button class="btn" id="leave">Gå i land</button><button class="btn line" data-close>Bli om bord</button></div>`);
  $('leave').onclick = () => { $('dlg').close(); keep(); home(); };
};

build($('scene'));
const boot = d => { if (d?.g) { g = d.g; restore(); } else home(); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
