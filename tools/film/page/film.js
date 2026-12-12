// Impasto-Skizzenbuch – Werbefilm (33 s). Opuscar-Seitenvertrag: window.render(t), window.DUR, window.READY, window.TEXTS(t).
// Szenen: 1 Titel (Impasto-Engine) · 2 App: Strich + Figur · 3 Manim-Erklärung · 4 Blender-Relief · 5 ShotCraft "steep-tilt-glide" · 6 Abspann (Impasto)
import { Impasto, POST_DEFAULT } from './engine/impasto.js';
import { Ref, paintRef } from './engine/plate.js';
const BEATS = await (await fetch('beats.json')).json();
const C = BEATS.cuts.map(c => c.use);                       // Schnitte auf den von librosa gefundenen Bass-Einsätzen
const DUR = 33.0, W = 1920, H = 1080;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const $ = s => document.querySelector(s);

// ---------- Impasto-Platten
const lin = (x0, y0, x1, y1, st) => c => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
const pool = c => { c.moveTo(-60, 700); c.bezierCurveTo(600, 640, 1200, 470, 1980, 330); c.lineTo(1980, 560); c.bezierCurveTo(1250, 700, 640, 860, -60, 930); c.closePath(); };
const rim = c => { c.moveTo(-60, 930); c.bezierCurveTo(640, 860, 1250, 700, 1980, 560); c.lineTo(1980, 600); c.bezierCurveTo(1250, 740, 640, 900, -60, 972); c.closePath(); };
const swimmers = [[520, 790, -.32], [980, 660, -.28], [1430, 548, -.22]];
function buildBg() {
  const R = new Ref(W, H, 1);
  R.fill(c => c.rect(0, 0, W, H), lin(0, 0, W, H, [[0, '#f0642a'], [.55, '#e5501d'], [1, '#c9411a']]), { dir: -24, fallback: -24, group: 'g', maxR: 42, detail: 1.6 });
  R.fill(pool, lin(0, 400, 0, 900, [[0, '#2fc4bf'], [1, '#1d9e9e']]), { dir: -12, fallback: -12, group: 'p', maxR: 30, detail: 1.4 });
  R.fill(rim, '#f6f1e7', { dir: -12, fallback: -12, group: 'r', maxR: 9 });
  for (const [x, y, a] of swimmers) {
    R.fill(c => c.ellipse(x, y, 30, 9, a, 0, 7), '#3a2a22', { group: 's' + x, maxR: 4 });
    R.fill(c => c.arc(x + 32 * Math.cos(a), y + 32 * Math.sin(a), 8, 0, 7), '#ffd23a', { group: 'h' + x, maxR: 3 });
  }
  const hit = (p, x, y) => { const c = R.ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); p(c); const r = c.isPointInPath(x, y); c.restore(); return r; };
  const app = (x, y) => {
    for (const [sx, sy] of swimmers) if (Math.hypot(x - sx, y - sy) < 46) return BEAT * 3 + (sx / W) * .3;
    if (hit(rim, x, y)) return BEAT * 2 + (x / W) * .45;
    if (hit(pool, x, y)) return BEAT * 1 + (x / W) * .5;
    return (x / W) * .5 + (y / H) * .06;
  };
  return { strokes: paintRef(R, { R: [42, 21, 10, 5, 2.5], T: 12, seed: 5, app }), ref: R };
}
function buildTitle(w = 1760, h = 250) {
  const R = new Ref(w, h, 1);
  R.text('Impasto-Skizzenbuch', w / 2, 175, '800 138px Inter', lin(0, 40, 0, 200, [[0, '#fff8ec'], [1, '#f6dcc0']]), { dir: 'edge', fallback: 12, maxR: 6, group: 't' });
  return { strokes: paintRef(R, { R: [7, 3.5, 2], T: 10, seed: 21, app: x => x / w * .9 }), ref: R, w, h };
}
const BEAT = 60 / BEATS.bpm;

let E, P = {};
const imgs = new Map();
function img(src) {
  if (imgs.has(src)) return imgs.get(src);
  const p = new Promise((ok, no) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => no(new Error('missing ' + src)); i.src = src; });
  imgs.set(src, p); if (imgs.size > 24) imgs.delete(imgs.keys().next().value);
  return p;
}
const pad = (n, k = 3) => String(n).padStart(k, '0');

// ---------- ShotCraft „steep-tilt-glide“: Kamera fest, Seite steht 60° schräg und gleitet durch ihre eigene Ebene
const SHOTS = ['design', 'anleitung', 'malmodus', 'figuren'];
const strips = [];
function buildTour() {
  const host = $('#tourIn');
  for (let g = 0; g < 4; g++) {   // 0 = Hauptebene, 1–3 = Geschwindigkeits-Nachbilder
    const s = document.createElement('div'); s.className = 'strip';
    for (const n of SHOTS) { const i = document.createElement('img'); i.src = `assets/app-${n}.jpg`; s.append(i); }
    host.prepend(s); strips.push(s);
  }
}
// cubic-bezier(.3,.12,.72,.9) – weicher Start, Ende ohne Stillstand (Karte)
function bez(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t;
  return x => { let t = x; for (let i = 0; i < 8; i++) { const d = (3 * ax * t + 2 * bx) * t + cx; if (Math.abs(d) < 1e-6) break; t -= (X(t) - x) / d; } return Y(clamp(t)); };
}
const glide = bez(.3, .12, .72, .9), X0 = 60, X1 = -4400;
const tourX = u => lerp(X0, X1, glide(clamp(u)));
function tour(tl, len) {
  const u = tl / len, f = 1 / 24;
  strips.forEach((s, g) => {
    const lag = [0, 1.6, 3.2, 4.8][g] * f, x = tourX((tl - lag) / len);
    const v = Math.abs(tourX(u) - tourX(u - f / len)) / 60;           // px pro Bild → Deckkraft der Nachbilder
    s.style.transform = `rotateY(-60deg) rotateZ(-2deg) translateX(${x}px)`;
    s.style.opacity = g === 0 ? 1 : String(clamp(v) * [0, .32, .2, .1][g]);
  });
  $('#dim').style.opacity = String(.7 * (1 - ss(seg(tl, 0, 1.4))));
}

// ---------- Szenen
const SCENES = [];
function show(id) { for (const k of ['#c', '#v', '#tour']) $(k).style.display = k === id ? 'block' : 'none'; }
function caps(on) { document.querySelectorAll('.cap').forEach(e => { const o = on[e.id]; e.style.opacity = o === undefined ? 0 : String(o); }); }
const V = () => $('#v').getContext('2d');

function painted(t, end) {
  E.begin([.84, .8, .72]);   // rohe Leinwand
  E.under(P.bg.tex, W, H, { t, M: [1, 0, 0, 1, 0, 0], alpha: end ? 1 : ss(seg(t, BEAT * 3.2, BEAT * 4.2)) });   // dünne Untermalung erst, wenn alle Striche liegen
  E.draw(P.bg.b, { t, appear: end ? -1e6 : C[0], appDur: .16, grey: 0 });
  const t0 = end ? C[5] + BEAT * .5 : C[0] + BEAT * 4;   // Titel: Takt 2, Schlag 1 – im Abspann einen halben Schlag nach dem Schnitt
  E.draw(P.title.b, { t, M: [1, 0, 0, 1, (W - P.title.w) / 2, 400], appear: t0, appDur: 1.0, grey: 0 });
  const post = { ...POST_DEFAULT, expo: 1.03, sat: 1.05, vig: .26 };
  if (end) {   // streifendes Licht am Ende: die Grate leuchten auf, dann setzt es sich
    const k = seg(t, C[5], C[5] + 2.6);
    post.light = [lerp(-.95, -.55, ss(k)), lerp(-.18, -.6, ss(k)), lerp(.22, .7, ss(k))]; post.norm = lerp(7, 3.4, ss(k)); post.lightCol = [1, .9, .76];
  }
  E.finish(post);
}
async function frame(t) {
  const i = C.reduce((a, c, k) => t >= c - 1e-6 ? k : a, 0), tl = t - C[i], len = (C[i + 1] ?? DUR) - C[i];
  if (i === 0) { show('#c'); painted(t, false); caps({}); return; }
  if (i === 5) { show('#c'); painted(t, true); caps({ sub: ss(seg(tl, 1.2, 1.6)), url: ss(seg(tl, 1.8, 2.3)), cred: ss(seg(tl, 2.6, 3.1)) }); return; }
  if (i === 4) { show('#tour'); tour(tl, len); caps({ tcap: ss(seg(tl, .3, .7)) }); return; }
  show('#v'); const x = V();
  // Texte zuerst setzen (readcheck ruft render(t) ohne await auf)
  if (i === 1) caps({ draw: ss(seg(tl, .15, .55)) }); else if (i === 2) caps({ expl: ss(seg(tl, .9, 1.3)) }); else caps({ b1: ss(seg(tl, .3, .6)) * (1 - ss(seg(tl, 3.4, 3.6))), b2: ss(seg(tl, 3.8, 4.1)) });
  if (i === 1) {   // echte Aufnahme der App: Strich ziehen, dann Figur setzen (mit Staubwolke)
    const k = tl < .25 ? 0 : tl < 2.05 ? 1 + Math.floor((tl - .25) / 1.8 * 22) : tl < BEAT * 4 ? 23 + Math.min(3, Math.floor((tl - 2.05) / .1)) : tl < BEAT * 4 + 1.0 ? 27 + Math.floor((tl - BEAT * 4) / 1.0 * 12) : 39;
    const im = await img(`assets/draw/${pad(Math.min(39, k))}.jpg`);
    x.fillStyle = '#f3eee6'; x.fillRect(0, 0, W, H);
    const s = 1 + .05 * ss(tl / len), h = 940 * s, w = im.width / im.height * h, cx = 1390, cy = 540;
    x.save(); x.shadowColor = 'rgba(40,25,10,.28)'; x.shadowBlur = 60; x.shadowOffsetY = 24; x.fillStyle = '#fff'; x.fillRect(cx - w / 2, cy - h / 2, w, h); x.restore();
    x.drawImage(im, cx - w / 2, cy - h / 2, w, h);
    return;
  }
  if (i === 2) { const im = await img(`assets/manim/${pad(Math.min(115, Math.floor(tl * 24 + 1e-6)))}.jpg`); x.drawImage(im, 0, 0, W, H); return; }
  if (i === 3) { const im = await img(`assets/blender/${pad(Math.min(173, 1 + Math.floor(tl * 24 + 1e-6)), 4)}.jpg`); x.drawImage(im, 0, 0, W, H); return; }
}

// Lesezeit-Prüfung (readcheck): sichtbare Texte mit Box
window.TEXTS = t => { const out = []; document.querySelectorAll('.cap').forEach(e => { if (+e.style.opacity > .5) { const r = e.getBoundingClientRect(); out.push({ id: e.id, text: e.textContent.trim(), x0: r.left, y0: r.top, x1: r.right, y1: r.bottom, ...(e.id === 'cred' ? { pass: true } : {}) }); } }); return out; };

await document.fonts.load('800 138px Inter');
E = new Impasto($('#c'));
const up = b => ({ b: E.batch(b.strokes.data()), tex: E.texture(b.ref.ctx.canvas), w: b.w, h: b.h });
P.bg = up(buildBg()); P.title = up(buildTitle());
$('#v').width = W; $('#v').height = H;
buildTour();
await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
window.DUR = DUR;
window.render = frame;
await frame(0);
window.READY = true;
