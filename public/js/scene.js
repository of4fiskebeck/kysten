// Kulissene: himmel, fjell, skjær og skip. Lyset går fra dag i Bergen til mørketid i Kirkenes.
const W = 2400;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const PAL = [
  { s1:'#2f7fb5', s2:'#9fd0dd', s3:'#ffe2b8', m1:'#86adbd', m2:'#3c6d74', m3:'#244c50', w1:'#24768f', w2:'#0c3a50', night:0 },
  { s1:'#3a5f9e', s2:'#e59a8b', s3:'#ffd09a', m1:'#927fa5', m2:'#485272', m3:'#2b3552', w1:'#33668c', w2:'#122f52', night:.15 },
  { s1:'#16285c', s2:'#4a5c9b', s3:'#d98a93', m1:'#53609a', m2:'#293862', m3:'#182346', w1:'#26477f', w2:'#0c1c40', night:.6 },
  { s1:'#060d2a', s2:'#0f2d4f', s3:'#1f6a6c', m1:'#264672', m2:'#172c50', m3:'#0d1b38', w1:'#134059', w2:'#050f24', night:1 }
];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => 'rgb(' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t)).join(',') + ')';

function light(p) {
  const x = Math.min(2.999, Math.max(0, p) * 3), i = Math.floor(x), t = x - i, st = document.documentElement.style;
  for (const k in PAL[0]) st.setProperty('--' + k, k === 'night' ? PAL[i][k] + (PAL[i + 1][k] - PAL[i][k]) * t : mix(PAL[i][k], PAL[i + 1][k], t));
}

let seed = 11;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Fjellrekke som går sømløst i sløyfe: hver tind har en lys og en mørk side, og snø øverst.
function range(n, hMin, hMax, H, snow) {
  let out = '';
  const step = W / n;
  const peaks = Array.from({ length: n }, (_, i) => ({ x: i * step + R() * step * .4, h: hMin + R() * (hMax - hMin), w: step * (1.1 + R() * .5) }));
  for (const p of [...peaks].sort((a, b) => b.h - a.h)) for (const dx of [-W, 0, W]) {
    const x = p.x + dx, y = H - p.h, l = x - p.w, r = x + p.w * .9, k = x + p.w * .12;
    if (r < 0 || l > W) continue;
    out += `<path d="M${l} ${H}L${x - p.w * .45} ${y + p.h * .5}L${x} ${y}L${x + p.w * .42} ${y + p.h * .42}L${r} ${H}Z" fill="currentColor"/>`
      + `<path d="M${x} ${y}L${x + p.w * .42} ${y + p.h * .42}L${r} ${H}H${k}L${x - p.w * .06} ${y + p.h * .45}Z" fill="#04122a" opacity=".2"/>`;
    if (snow) out += `<path d="M${x} ${y}L${x + p.w * .25} ${y + p.h * .25}L${x + p.w * .13} ${y + p.h * .23}L${x + p.w * .05} ${y + p.h * .34}L${x - p.w * .07} ${y + p.h * .22}L${x - p.w * .16} ${y + p.h * .3}L${x - p.w * .24} ${y + p.h * .27}Z" fill="#fff" opacity=".82"/>`;
  }
  return out;
}

const hut = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M3 0V16M20 0V16M37 0V16" stroke="#3b2a24" stroke-width="3"/><path d="M0-24H40V2H0Z" fill="${c}"/><path d="M28-24H40V2H28Z" fill="#000" opacity=".18"/><path d="M-4-22L20-42L44-22Z" fill="#26323d"/><path d="M-4-22L20-42L24-39L2-20Z" fill="#eef4f6"/><path d="M8-16h9v9H8Z" fill="#ffd98a" stroke="#fff" stroke-width="2"/></g>`;

function skerries() {
  let o = '';
  const isle = (x, w, h) => `<path d="M${x} 120Q${x + w * .12} ${120 - h * .7} ${x + w * .35} ${120 - h}T${x + w * .72} ${120 - h * .6}T${x + w} 120Z" fill="currentColor"/><path d="M${x + w * .3} ${121 - h}Q${x + w * .5} ${125 - h} ${x + w * .72} ${121 - h * .6}L${x + w * .5} ${128 - h * .7}Z" fill="#fff" opacity=".16"/>`;
  o += isle(40, 420, 46) + isle(760, 300, 30) + isle(1240, 520, 54) + isle(2010, 260, 34);
  [[130, 96, 1.1, '#c8321f'], [190, 92, 1.25, '#c8321f'], [258, 96, 1, '#d99a2b'], [1360, 88, 1.2, '#c8321f'], [1424, 84, 1.3, '#f1ece0'], [1496, 88, 1.1, '#c8321f'], [1556, 94, 1, '#c8321f'], [2080, 98, 1.1, '#c8321f']].forEach(a => o += hut(...a));
  o += `<g transform="translate(890 92)"><path d="M-11 0L-7-70H7L11 0Z" fill="#f6f3ea"/><path d="M-10-18L-9-34H9L10-18ZM-8-50L-7-64H7L8-50Z" fill="#c8321f"/><path d="M2-70H7L11 0H3Z" fill="#000" opacity=".15"/><path d="M-9-70H9V-74H-9ZM-6-88H6L0-97Z" fill="#26323d"/><path d="M-5-87H5V-74H-5Z" fill="#ffe9a8"/><circle class="lamp" cy="-80" r="26" fill="#ffe9a8" opacity=".28"/></g>`;
  // fiskehjell
  o += `<g transform="translate(1640 104)" stroke="#5b4434" stroke-width="3" fill="none"><path d="M0 0L18-38L36 0M50 0L68-38L86 0M18-38H68M9-20H77"/><path d="M26-37v10M34-37v10M42-37v10M50-37v10M58-37v10" stroke="#e7d7b1" stroke-width="4"/></g>`;
  return o;
}

const SHIP = `<svg id="ship" viewBox="0 0 330 150" aria-hidden="true">
<path d="M214 20V52M206 28H222M210 36H218" stroke="#e8edf0" stroke-width="3"/>
<path d="M112 34L118 12H146L142 34Z" fill="#c8321f"/><path d="M116 20L118 12H146L144.5 20Z" fill="#14202c"/><path d="M134 34L137 12H146L142 34Z" fill="#000" opacity=".2"/>
<path d="M84 34H236L248 52H84Z" fill="#fff"/><path d="M218 34H236L246 49H220Z" fill="#23415a"/>
<path d="M56 52H258L268 72H56Z" fill="#f4f6f6"/><path d="M36 72H282L290 92H36Z" fill="#fff"/>
<path d="M56 68H266L268 72H56ZM84 49H246L248 52H84Z" fill="#b9c8d0"/>
<g fill="var(--win)">${Array.from({ length: 13 }, (_, i) => `<path d="M${68 + i * 14} 57h7v7h-7z"/>`).join('')}${Array.from({ length: 16 }, (_, i) => `<path d="M${48 + i * 14} 78h7v7h-7z"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<path d="M${94 + i * 14} 39h7v6h-7z"/>`).join('')}</g>
<path d="M78 48h30l-3 8H81ZM116 48h30l-3 8h-24Z" fill="#ef7a1a"/>
<path d="M14 90H316Q304 116 284 134H34Q18 116 14 90Z" fill="#14202c"/><path d="M14 90H316L313 96H15Z" fill="#c8321f"/>
<path d="M26 122H296Q290 129 284 134H34Q30 129 26 122Z" fill="#8f2315"/>
<path d="M26 90V72M20 74l14 2v9l-14-2z" stroke="#e8edf0" stroke-width="2" fill="#ba0c2f"/>
<g fill="#5f7482">${Array.from({ length: 14 }, (_, i) => `<circle cx="${50 + i * 17}" cy="107" r="2.6"/>`).join('')}</g></svg>`;

let layers = [], pos = 0, frame = 0, tween = null, shown = 0;

export function build(el) {
  const strip = (cls, h, body) => `<svg class="${cls} strip" width="${W * 2}" height="${h}" viewBox="0 0 ${W * 2} ${h}" aria-hidden="true"><g id="${cls}">${body}</g><use href="#${cls}" x="${W}"/></svg>`;
  const stars = Array.from({ length: 70 }, () => `<circle cx="${(R() * 100).toFixed(1)}%" cy="${(R() * 92).toFixed(1)}%" r="${(R() * 1.2 + .5).toFixed(1)}"/>`).join('');
  let waves = '';
  for (let i = 0; i < 46; i++) { const x = R() * (W - 140), y = 12 + R() ** 1.4 * 330, w = 26 + y * .22 + R() * 50; waves += `<path d="M${x | 0} ${y | 0}q${w / 4 | 0}-${3 + y / 90 | 0} ${w / 2 | 0} 0t${w / 2 | 0} 0" stroke-width="${(1.2 + y / 160).toFixed(1)}"/>`; }
  el.innerHTML = `<svg class="stars" width="100%" height="60%" fill="#fff" aria-hidden="true">${stars}</svg>
<svg class="aurora" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="au" x2="0" y2="1"><stop stop-color="#7a5cff" stop-opacity="0"/><stop offset=".45" stop-color="#35e0a1" stop-opacity=".5"/><stop offset="1" stop-color="#5cf2c0" stop-opacity="0"/></linearGradient></defs><path d="M0 120Q180 20 360 110T700 90T1000 40V230Q820 300 640 230T300 260T0 300Z" fill="url(#au)"/><path d="M200 60Q420 130 600 50T1000 130V280Q800 190 620 250T200 200Z" fill="url(#au)"/></svg>
<div class="sun"></div>
<div class="hz">${strip('far', 300, range(9, 130, 290, 300, true))}${strip('mid', 210, range(12, 60, 190, 210, true))}${strip('near', 120, skerries())}</div>
<div class="sea">${strip('wav', 360, `<g fill="none" stroke="#fff" stroke-opacity=".3" stroke-linecap="round">${waves}</g>`)}</div>
<div class="boat"><div class="wake"></div>${SHIP}</div>`;
  layers = [['.far', .12], ['.mid', .3], ['.near', .75], ['.wav', 1.3]].map(([s, k]) => [el.querySelector(s), k]);
  move();
  if (!calm) { let last = performance.now(); const tick = t => { const dt = Math.min(50, t - last); last = t; pos += dt * .012; if (tween) tween(t); move(); frame = requestAnimationFrame(tick); }; frame = requestAnimationFrame(tick); }
}
function move() { for (const [e, k] of layers) e.style.transform = `translate3d(${-(pos * k % W).toFixed(1)}px,0,0)`; }

export function place(p) { shown = p; light(p); }
// Seil fram til ny posisjon (0–1). onStep får andelen underveis, til telleren.
export function sail(to, onStep) {
  const from = shown;
  if (calm || to === from) { place(to); onStep?.(to); return Promise.resolve(); }
  return new Promise(done => {
    const t0 = performance.now(), ms = 1400 + (to - from) * 6000, p0 = pos, len = 300 + (to - from) * 5000;
    let ended = false;
    const end = () => { if (ended) return; ended = true; tween = null; place(to); onStep?.(to); done(); };
    tween = t => {
      const x = Math.min(1, Math.max(0, (t - t0) / ms)), e = x * x * (3 - 2 * x), at = from + (to - from) * e;
      pos = p0 + len * e; shown = at; light(at); onStep?.(at);
      if (x === 1) end();
    };
    setTimeout(end, ms + 600); // hvis fanen ligger i bakgrunnen
  });
}
