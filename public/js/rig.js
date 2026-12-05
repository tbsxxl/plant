/* Impasto-Skizzenbuch – Figuren mit Skelett
   Jede Person besteht aus Gelenkpunkten (Fuß bei 0|0, ca. 100 Einheiten Körpergröße). Daraus entstehen
   anatomische Formen (Oberschenkel, Wade, Unterarm …), die wie gemalt schattiert werden: Licht von links oben,
   Kernschatten, Schlagschatten der Teile aufeinander, Pinselstriche entlang der Form, Stofffalten an den Gelenken,
   Hände mit Daumen, Schuhe mit Sohle, Gesicht, Ohr und Haare mit Strähnen. */
'use strict';

const LT = [-.55, -.83];
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1]], vmul = (a, k) => [a[0]*k, a[1]*k];
const vlen = a => Math.hypot(a[0], a[1]), vnrm = a => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0]/l, a[1]/l]; };
const vlerp = (a, b, t) => [a[0] + (b[0] - a[0])*t, a[1] + (b[1] - a[1])*t], vperp = a => [-a[1], a[0]], vdot = (a, b) => a[0]*b[0] + a[1]*b[1];
const vrot = (a, r) => [a[0]*Math.cos(r) - a[1]*Math.sin(r), a[0]*Math.sin(r) + a[1]*Math.cos(r)];

/* Maßstab und Lichtrichtung im aktuellen Koordinatensystem (berücksichtigt Spiegeln und Drehen) */
function xf(x) { const T = x.getTransform(), det = T.a*T.d - T.b*T.c || 1; return {sc:Math.sqrt(Math.abs(det)), L:vnrm([(T.d*LT[0] - T.c*LT[1])/det, (-T.b*LT[0] + T.a*LT[1])/det])}; }

/* weiche Kurve durch Punkte (Catmull-Rom) */
function smooth(pts, closed = true, p = new Path2D()) {
  const n = pts.length, g = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) { const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    p.bezierCurveTo(p1[0] + (p2[0] - p0[0])/6, p1[1] + (p2[1] - p0[1])/6, p2[0] - (p3[0] - p1[0])/6, p2[1] - (p3[1] - p1[1])/6, p2[0], p2[1]); }
  if (closed) p.closePath(); return p;
}
const ellP = (cx, cy, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(cx, cy, rx, ry, rot, 0, Math.PI*2); return p; };

/* Schlagschatten eines Teils auf das, was schon gemalt ist (nur auf vorhandenen Pixeln) */
function castShadow(x, p, a = .3, off = 1.1, blur = 1.6) {
  if (FIGFLAT) return; const T = x.getTransform(), {sc} = xf(x); if (sc < .2) return;
  x.save(); x.globalCompositeOperation = 'source-atop'; x.setTransform(T.a, T.b, T.c, T.d, T.e - 6000, T.f);
  x.shadowColor = `rgba(28,14,8,${a})`; x.shadowBlur = Math.max(.5, blur*sc); x.shadowOffsetX = 6000 + off*sc*.75; x.shadowOffsetY = off*sc; x.fillStyle = '#000'; x.fill(p); x.restore();
}

/* Breitenprofil: [[t, Breite], …] */
function wAt(pr, t) { if (typeof pr === 'number') return pr; if (t <= pr[0][0]) return pr[0][1];
  for (let i = 1; i < pr.length; i++) if (t <= pr[i][0]) { const [t0, w0] = pr[i - 1], [t1, w1] = pr[i], u = (t - t0)/((t1 - t0) || 1), s = (1 - Math.cos(u*Math.PI))/2; return w0 + (w1 - w0)*s; }
  return pr[pr.length - 1][1]; }

/* Körperteil als Form zwischen A und B mit Breitenprofil, optional nur Abschnitt t0..t1, of = seitliche Verschiebung */
function limb(A, B, pr, t0 = 0, t1 = 1, cap0 = true, cap1 = true, grow = 0, of = null) {
  const v = vsub(B, A), len = vlen(v) || .001, d = vnrm(v), n = vperp(d), N = 12, Lp = [], Rp = [];
  const cAt = t => vadd(vadd(A, vmul(d, len*t)), vmul(n, of ? wAt(of, t) : 0));
  for (let i = 0; i <= N; i++) { const t = t0 + (t1 - t0)*i/N, w = wAt(pr, t)/2 + grow, c = cAt(t); Lp.push(vadd(c, vmul(n, w))); Rp.push(vsub(c, vmul(n, w))); }
  const p = new Path2D(), an = Math.atan2(n[1], n[0]), cA = cAt(t0), cB = cAt(t1), wA = wAt(pr, t0)/2 + grow, wB = wAt(pr, t1)/2 + grow;
  p.moveTo(Lp[0][0], Lp[0][1]); Lp.forEach(q => p.lineTo(q[0], q[1]));
  if (cap1) p.arc(cB[0], cB[1], wB, an, an - Math.PI, true); else p.lineTo(Rp[N][0], Rp[N][1]);
  for (let i = N; i >= 0; i--) p.lineTo(Rp[i][0], Rp[i][1]);
  if (cap0) p.arc(cA[0], cA[1], wA, an + Math.PI, an, true); p.closePath();
  let wm = 0; for (let i = 0; i <= 8; i++) wm = Math.max(wm, wAt(pr, t0 + (t1 - t0)*i/8) + grow*2);
  return {p, Lp, Rp, A:cA, B:cB, d, n, len:len*(t1 - t0), w:wm, mid:vlerp(cA, cB, .5)};
}

/* Pinselstriche entlang einer Form */
function dabs(x, g, col, s, sc, seed, str = 1, u = 1) {
  const r = rng(seed), n = Math.min(160, Math.max(4, Math.round(g.len*g.w*sc*sc/(16*u*u)*str))); x.lineCap = 'round';
  for (let i = 0; i < n; i++) { const t = r(), o = (r() - .5)*.96, p = vadd(vadd(g.A, vmul(g.d, g.len*t)), vmul(g.n, o*g.w)), lit = o*s, dd = vrot(g.d, (r() - .5)*.4), L = (.8 + r()*2.6)*u;
    x.strokeStyle = shadeA(col, Math.max(-.55, Math.min(.55, lit*1.15 + (r() - .5)*.3)), .12 + r()*.2); x.lineWidth = (.22 + r()*.5)*u;
    x.beginPath(); x.moveTo(p[0] - dd[0]*L/2, p[1] - dd[1]*L/2); x.lineTo(p[0] + dd[0]*L/2, p[1] + dd[1]*L/2); x.stroke(); }
}

/* Stofffalte: dunkle Linie mit heller Kante zum Licht */
function fold(x, f, col, L, u = 1) {
  const pts = f.pts || f, w = (f.w || .55)*u, a = f.a || .55; if (pts.length < 2) return; x.lineCap = 'round'; x.lineJoin = 'round';
  const pth0 = smooth(pts, false); x.strokeStyle = shadeA(col, -.5, a); x.lineWidth = w; x.stroke(pth0);
  x.save(); x.translate(L[0]*w*.9, L[1]*w*.9); x.strokeStyle = shadeA(col, .5, a*.7); x.lineWidth = w*.55; x.stroke(pth0); x.restore();
}

/* Teil malen: Grundfarbe → Zylinder-Schattierung quer zur Form → Pinselstriche → Falten → dunkle Kante auf der Schattenseite */
function paintPart(x, g, col, o = {}) {
  if (o.cast !== false) castShadow(x, g.p, o.castA == null ? .3 : o.castA);
  x.fillStyle = col; x.fill(g.p); if (FIGFLAT) return;
  const {sc, L} = xf(x), s = vdot(g.n, L) > 0 ? 1 : -1, nl = vmul(g.n, s), w = g.w, M = g.mid, u = o.u || 1;
  const P0 = vadd(M, vmul(nl, w*.55)), P1 = vsub(M, vmul(nl, w*.55)), R = g.len/2 + w + 2, k = o.gloss ? 1.35 : 1;
  x.save(); x.clip(g.p);
  const gr = x.createLinearGradient(P0[0], P0[1], P1[0], P1[1]);
  gr.addColorStop(0, shadeA(col, .42*k, .55)); gr.addColorStop(.2, shadeA(col, .16*k, .38)); gr.addColorStop(.46, shadeA(col, 0, 0)); gr.addColorStop(.76, shadeA(col, -.3, .45)); gr.addColorStop(1, shadeA(col, -.55, .7));
  x.fillStyle = gr; x.fillRect(M[0] - R, M[1] - R, 2*R, 2*R);
  /* das Ende zum Licht hin etwas heller */
  const e = vdot(g.d, L) > 0 ? [g.B, g.A] : [g.A, g.B], g2 = x.createLinearGradient(e[0][0], e[0][1], e[1][0], e[1][1]);
  g2.addColorStop(0, shadeA(col, .2, .18)); g2.addColorStop(.6, shadeA(col, 0, 0)); g2.addColorStop(1, shadeA(col, -.2, .15)); x.fillStyle = g2; x.fillRect(M[0] - R, M[1] - R, 2*R, 2*R);
  if (sc*u > .55) dabs(x, g, col, s, sc, o.seed || 7, o.str == null ? 1 : o.str, u);
  if (o.gloss && sc > .5) { x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = Math.max(.25, w*.08); x.beginPath(); const a0 = vadd(g.A, vmul(nl, w*.28)), b0 = vadd(g.B, vmul(nl, w*.28)); const t1 = vlerp(a0, b0, .15), t2 = vlerp(a0, b0, .85); x.moveTo(t1[0], t1[1]); x.lineTo(t2[0], t2[1]); x.stroke(); }
  (o.folds || []).forEach(f => fold(x, f, col, L, u));
  if (o.after) o.after(x, g, L, sc);
  x.restore();
  const ed = s > 0 ? g.Rp : g.Lp;
  if (ed) { x.lineWidth = Math.max(.4*u, .9/sc); x.strokeStyle = shadeA(col, -.65, .45); x.lineCap = 'round'; x.beginPath(); ed.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke(); }
}

/* runde Fläche malen (Kopf, Haare, Hut …): Kugel-Schattierung */
function paintBlob(x, p, col, o = {}) {
  if (o.cast !== false) castShadow(x, p, o.castA == null ? .3 : o.castA, o.off || 1.1, o.blur || 1.6);
  x.fillStyle = col; x.fill(p); if (FIGFLAT) return;
  const {sc, L} = xf(x), c = o.c || [0, 0], R = o.R || 1, k = o.gloss ? 1.3 : 1;
  x.save(); x.clip(p);
  const hl = vadd(c, vmul(L, R*.5)), g = x.createRadialGradient(hl[0], hl[1], R*.05, c[0], c[1], R*1.3);
  g.addColorStop(0, shadeA(col, .4*k, .55)); g.addColorStop(.35, shadeA(col, .08, .18)); g.addColorStop(.72, shadeA(col, -.22, .38)); g.addColorStop(1, shadeA(col, -.52, .72));
  x.fillStyle = g; x.fillRect(c[0] - R*2.5, c[1] - R*2.5, R*5, R*5);
  if (o.strands && sc*R > 5) { const r = rng(o.seed || 3), n = Math.min(180, Math.round(sc*sc*R*R*.5)), cr = o.strands; x.lineCap = 'round';
    for (let i = 0; i < n; i++) { const q = [c[0] + (r()*2 - 1)*R*1.6, c[1] + (r()*2 - 1)*R*1.6], dd = vnrm(vsub(q, cr)), l = R*(.12 + r()*.22), lit = vdot(vsub(q, c), L)/R;
      x.strokeStyle = shadeA(col, Math.max(-.5, Math.min(.6, lit*.7 + (r() - .5)*.5)), .25 + r()*.3); x.lineWidth = R*(.025 + r()*.04);
      x.beginPath(); x.moveTo(q[0] - dd[0]*l, q[1] - dd[1]*l); x.quadraticCurveTo(q[0] + dd[1]*l*.3, q[1] - dd[0]*l*.3, q[0] + dd[0]*l, q[1] + dd[1]*l); x.stroke(); } }
  else if (o.dabs !== false && sc*R > 4) { const r = rng(o.seed || 5), n = Math.min(90, Math.round(sc*sc*R*R*.12)); x.lineCap = 'round';
    for (let i = 0; i < n; i++) { const q = [c[0] + (r()*2 - 1)*R*1.2, c[1] + (r()*2 - 1)*R*1.2], lit = vdot(vsub(q, c), L)/R, a = (o.dir == null ? r()*3 : o.dir) + (r() - .5)*.5, l = R*(.1 + r()*.2);
      x.strokeStyle = shadeA(col, Math.max(-.5, Math.min(.5, lit*.8 + (r() - .5)*.3)), .12 + r()*.18); x.lineWidth = R*(.04 + r()*.06);
      x.beginPath(); x.moveTo(q[0] - Math.cos(a)*l, q[1] - Math.sin(a)*l); x.lineTo(q[0] + Math.cos(a)*l, q[1] + Math.sin(a)*l); x.stroke(); } }
  (o.folds || []).forEach(f => fold(x, f, col, L, o.u || 1));
  if (o.after) o.after(x, L, sc);
  x.restore();
  if (o.edge !== false) { x.lineWidth = Math.max(R*.025, .8/sc); x.strokeStyle = shadeA(col, -.62, .45); x.stroke(p); }
}

/* ---------- Hände, Schuhe ---------- */
function hand(x, W, T, col, o = {}) {
  const g = limb(W, T, [[0, 3.1], [.4, 3.8], [.78, 3.4], [1, 2.3]]), side = o.thumb || 1;
  const tb = vadd(vadd(W, vmul(g.d, g.len*.28)), vmul(g.n, side*1.5)), te = vadd(tb, vadd(vmul(g.d, g.len*.32), vmul(g.n, side*1.1)));
  if (o.fist) { paintBlob(x, ellP(...vadd(W, vmul(g.d, g.len*.45)), g.len*.5, 2.1, Math.atan2(g.d[1], g.d[0])), col, {R:2.4, c:vadd(W, vmul(g.d, g.len*.45)), seed:o.seed}); return; }
  paintPart(x, g, col, {seed:o.seed || 11, str:.6, castA:.25});
  paintPart(x, limb(tb, te, [[0, 1.5], [1, 1.1]]), col, {cast:false, seed:(o.seed || 11) + 1, str:.4});
  if (!FIGFLAT && xf(x).sc > 1.6) { x.strokeStyle = shadeA(col, -.55, .5); x.lineWidth = .16; x.beginPath();
    [-.85, 0, .85].forEach(off => { const a = vadd(vadd(W, vmul(g.d, g.len*.62)), vmul(g.n, off)), b = vadd(vadd(W, vmul(g.d, g.len*.95)), vmul(g.n, off*.8)); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); }); x.stroke(); }
}
const SHOES = {sneaker:['#f1efe9', '#d9d6cf', true], boot:['#3a2c22', '#1e1712', false], leather:['#2b211b', '#16110d', false], skate:['#f4f2ee', '#c9ccd2', true], skiboot:['#2a2d33', '#16181c', false],
  football:['#1d1d22', '#e8e6e0', false], rubber:['#2f5d3a', '#1c3523', false], hiking:['#6b4a2e', '#2a1f17', true]};
function shoe(x, A, T, K, type, o = {}) {
  const v = vsub(T, A), Lf = Math.max(3.2, vlen(v)), u = vnrm(v); let n = vperp(u); if (vdot(n, vsub(K, A)) < 0) n = vmul(n, -1);
  const P = (a, b) => vadd(vadd(A, vmul(u, a)), vmul(n, b)), k = Math.min(1, Lf/11);
  if (Lf < 6.2 && type !== 'barefoot') { /* von vorn/hinten gesehen: kurzer, runder Schuh */ const [col, sole] = SHOES[type] || SHOES.sneaker, c0 = o.col || col, cc = vadd(vlerp(A, T, .55), [0, .6]), p = smooth([[cc[0] - 3.3, cc[1] - 1.6], [cc[0], cc[1] - 3.4], [cc[0] + 3.3, cc[1] - 1.6], [cc[0] + 3.4, cc[1] + 1.4], [cc[0], cc[1] + 2.4], [cc[0] - 3.4, cc[1] + 1.4]]);
    paintBlob(x, p, c0, {R:3.6, c:cc, castA:.32, gloss:type === 'leather' || type === 'skiboot', after:(x2) => { if (FIGFLAT) return; x2.fillStyle = sole; x2.fillRect(cc[0] - 4, cc[1] + 1.1, 8, 2); }}); return; }
  if (type === 'barefoot') { const skin = o.skin || SKIN, g = limb(P(-1.2*k, -.6), P(Lf, -1.3), [[0, 4.2*k + 1], [.35, 4.4*k + .8], [.8, 3.8*k + .6], [1, 2.6*k + .4]]);
    paintPart(x, g, skin, {seed:o.seed || 21, str:.5});
    if (!FIGFLAT && xf(x).sc > 1.4) { x.strokeStyle = shadeA(skin, -.5, .45); x.lineWidth = .18; x.beginPath(); [-.9, -.1, .7].forEach(b => { const a = P(Lf*.82, b - .9), e = P(Lf*.98, b - 1.1); x.moveTo(a[0], a[1]); x.lineTo(e[0], e[1]); }); x.stroke(); }
    if (o.mud) { x.save(); x.clip(g.p); x.fillStyle = 'rgba(70,52,38,.75)'; const mb = P(Lf*.4, -2.6); x.fill(ellP(mb[0], mb[1], Lf*.75, 2.2, Math.atan2(u[1], u[0]))); x.restore(); }
    return; }
  const [col, sole, laces] = SHOES[type] || SHOES.sneaker, c0 = o.col || col;
  if (type === 'skate') { x.strokeStyle = '#b9bec7'; x.lineWidth = .9; x.beginPath(); const b0 = P(-2.8, -3.6), b1 = P(Lf + 1.5, -3.4); x.moveTo(b0[0], b0[1]); x.lineTo(b1[0], b1[1]); x.stroke();
    x.lineWidth = .5; x.beginPath(); [P(-1.5, -1.8), P(Lf*.7, -1.6)].forEach(q => { x.moveTo(q[0], q[1]); x.lineTo(q[0] + n[0]*-1.8, q[1] + n[1]*-1.8); }); x.stroke(); }
  const hi = type === 'boot' || type === 'skiboot' || type === 'skate' || type === 'rubber' || type === 'hiking' ? 2.2 : 0;
  const pts = [P(-2.3*k - .3, -1.5), P(-2.6*k - .3, 1.4 + hi*.6), P(-1.8*k, 3.0 + hi), P(1.1*k, 3.2 + hi), P(Lf*.5, 1.9 + (type === 'skiboot' ? 1.5 : 0)), P(Lf*.84, 1.0), P(Lf + .35, -.3), P(Lf*.9, -1.7), P(Lf*.3, -1.85), P(-1.7*k, -1.85)];
  const p = smooth(pts), g = {p, A:P(-2*k, 0), B:P(Lf, 0), d:u, n, len:Lf + 2, w:4.6 + hi, mid:P(Lf*.4, .4), Rp:[P(-2.3*k, -1.6), P(Lf*.3, -1.9), P(Lf*.9, -1.7)], Lp:null};
  paintPart(x, g, c0, {seed:o.seed || 23, str:.5, gloss:type === 'leather' || type === 'skiboot' || type === 'rubber', castA:.32});
  if (FIGFLAT) return;
  x.save(); x.clip(p); x.fillStyle = sole; x.fill(smooth([P(-3*k, -1.1), P(Lf*.4, -1.05), P(Lf + .6, -.75), P(Lf + .6, -2.6), P(-3*k, -2.6)])); x.restore();
  const sc = xf(x).sc;
  if (laces && sc > 1.2) { x.strokeStyle = shadeA(c0, -.5, .55); x.lineWidth = .2; x.beginPath(); for (let i = 0; i < 3; i++) { const a = P(Lf*(.22 + i*.12), 2.4 - i*.35), b = P(Lf*(.28 + i*.12), 1.2 - i*.3); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); } x.stroke(); }
  if (type === 'football' && sc > 1) { x.fillStyle = '#e8e6e0'; [.15, .45, .75].forEach(t => { const q = P(Lf*t, -2.3); x.fillRect(q[0] - .3, q[1] - .3, .6, .6); }); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = .3; x.beginPath(); const a = P(Lf*.1, .6), b = P(Lf*.7, -.2); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
}

/* ---------- Kopf ---------- */
const FACE = {
  r:[[-.92, .05], [-.8, -.62], [-.2, -.98], [.45, -.86], [.78, -.5], [.86, -.15], [.9, .02], [1.07, .25], [.9, .34], [.93, .47], [.86, .57], [.82, .73], [.55, .93], [.1, .87], [-.35, .74], [-.78, .48]],
  f:[[0, -1], [.62, -.86], [.84, -.3], [.8, .25], [.6, .7], [.28, .95], [0, 1.0], [-.28, .95], [-.6, .7], [-.8, .25], [-.84, -.3], [-.62, -.86]],
  top:[[0, -.98], [.6, -.72], [.82, 0], [.66, .66], [0, .92], [-.66, .66], [-.82, 0], [-.6, -.72]]
};
FACE.b = FACE.f;
const HAIRS = {
  short:{r:[[.62, -.6], [.35, -.97], [-.25, -1.1], [-.82, -.8], [-1.0, -.2], [-.9, .4], [-.62, .54], [-.42, .14], [-.18, -.1], [0, -.16], [.12, .12], [.22, .08], [.32, -.38]],
    f:[[-.86, .05], [-.92, -.5], [-.56, -1.0], [0, -1.13], [.56, -1.0], [.92, -.5], [.86, .05], [.74, -.22], [.56, -.56], [.2, -.62], [-.2, -.64], [-.56, -.56], [-.74, -.22]],
    b:[[-.88, .15], [-.93, -.5], [-.56, -1.0], [0, -1.13], [.56, -1.0], [.93, -.5], [.88, .15], [.7, .56], [.3, .64], [0, .6], [-.3, .64], [-.7, .56]],
    top:[[0, -.72], [.62, -.56], [.86, .1], [.62, .82], [0, 1.0], [-.62, .82], [-.86, .1], [-.62, -.56]]},
  fall:{r:[[-.6, -.7], [-1.02, -.1], [-1.12, .9], [-.98, 1.6], [-.5, 1.55], [-.38, .95], [-.3, .35]],
    b:[[-.92, -.4], [-1.02, .7], [-.9, 1.6], [0, 1.68], [.9, 1.6], [1.02, .7], [.92, -.4]],
    f:[[-.9, -.4], [-1.05, .7], [-.95, 1.5], [-.66, 1.45], [-.72, .5], [-.8, -.1], [.8, -.1], [.72, .5], [.66, 1.45], [.95, 1.5], [1.05, .7], [.9, -.4]], top:null}
};
function head(x, P) {
  const H = P.head, c = H.c, r = H.r || 6.4, look = H.look || 'f', lk = look === 'l' ? 'r' : look, skin = P.skin || SKIN, hair = P.hair || {}, hat = P.hat || {};
  x.save(); x.translate(c[0], c[1]); x.rotate(H.tilt || 0); x.scale(look === 'l' ? -r : r, r);
  const hc = hair.col || HAIR_C, seed = P.seed || 1, crown = lk === 'r' ? [-.3, -.7] : lk === 'top' ? [0, .1] : [0, -.85];
  /* lange Haare hinter dem Kopf */
  if ((hair.style === 'long') && HAIRS.fall[lk]) paintBlob(x, smooth(HAIRS.fall[lk]), hx(hc, -.08), {R:1.2, c:[0, .4], strands:[0, -.6], seed:seed + 40, castA:.25});
  if (hair.style === 'pony' && lk !== 'f') { const a = lk === 'r' ? [-.85, -.3] : [0, .1], b = lk === 'r' ? [-1.3, 1.0] : [.05, 1.45];
    paintPart(x, limb(a, b, [[0, .5], [.4, .42], [1, .14]]), hx(hc, -.05), {u:1/r, seed:seed + 41, cast:false}); }
  /* Ohren */
  const ears = lk === 'r' ? [[-.1, .1]] : lk === 'top' ? [[-.82, .05], [.82, .05]] : [[-.86, .1], [.86, .1]];
  ears.forEach(([ex, ey], i) => paintBlob(x, ellP(ex, ey, lk === 'r' ? .2 : .15, lk === 'top' ? .2 : .28), hx(skin, -.06), {R:.3, c:[ex, ey], cast:false, dabs:false, seed:seed + 5 + i,
    after:(x2) => { if (!FIGFLAT) { x2.strokeStyle = shadeA(skin, -.5, .5); x2.lineWidth = .04; x2.beginPath(); x2.arc(ex + (lk === 'r' ? .02 : 0), ey, .1, -1.2, 1.6); x2.stroke(); } }}));
  /* Gesicht / Schädel */
  const fp = smooth(FACE[lk] || FACE.f);
  paintBlob(x, fp, skin, {R:1.05, c:lk === 'r' ? [.05, -.05] : [0, -.05], seed:seed + 7, castA:.3, off:1.4/r, blur:1.4/r,
    after:(x2, L) => { if (lk === 'r' || lk === 'f') { const ck = x2.createRadialGradient(lk === 'r' ? .5 : .45, .3, 0, lk === 'r' ? .5 : .45, .3, .32); ck.addColorStop(0, 'rgba(214,92,82,.28)'); ck.addColorStop(1, 'rgba(214,92,82,0)'); x2.fillStyle = ck; x2.fillRect(-1.5, -1.5, 3, 3);
      if (lk === 'f') { const c2 = x2.createRadialGradient(-.45, .3, 0, -.45, .3, .32); c2.addColorStop(0, 'rgba(214,92,82,.28)'); c2.addColorStop(1, 'rgba(214,92,82,0)'); x2.fillStyle = c2; x2.fillRect(-1.5, -1.5, 3, 3); } }
      if (lk === 'b' || lk === 'top') { x2.fillStyle = 'rgba(60,30,20,.18)'; x2.fillRect(-1.2, .45, 2.4, .8); } }});
  /* Gesichtszüge */
  if (!H.hideFace) { const dk = '#2a1c16'; x.lineCap = 'round';
    if (lk === 'r') { x.fillStyle = dk; x.fill(ellP(.62, -.06, .075, .06)); x.strokeStyle = shadeA(hc, -.1, .9); x.lineWidth = .07; x.beginPath(); x.moveTo(.43, -.27); x.quadraticCurveTo(.62, -.34, .8, -.24); x.stroke();
      x.strokeStyle = shadeA(skin, -.55, .7); x.lineWidth = .04; x.beginPath(); x.moveTo(.52, -.13); x.quadraticCurveTo(.62, -.17, .7, -.12); x.stroke();
      x.fillStyle = shadeA(skin, -.6, .7); x.fill(ellP(.92, .28, .05, .03)); x.strokeStyle = H.mouth === 'open' ? 'transparent' : '#8a4a3e'; x.lineWidth = .05; x.beginPath(); x.moveTo(.8, .5); x.lineTo(.92, .49); x.stroke();
      if (H.mouth === 'open') { x.fillStyle = '#5a2620'; x.fill(ellP(.86, .5, .07, .08)); } }
    else if (lk === 'f') { [-1, 1].forEach(sg => { x.fillStyle = '#f4efe8'; x.fill(ellP(sg*.32, -.02, .12, .065)); x.fillStyle = dk; x.fill(ellP(sg*.32, -.02, .065, .065));
      x.strokeStyle = shadeA(hc, -.1, .9); x.lineWidth = .07; x.beginPath(); x.moveTo(sg*.16, -.22); x.quadraticCurveTo(sg*.33, -.3, sg*.5, -.2); x.stroke(); });
      x.strokeStyle = shadeA(skin, -.45, .55); x.lineWidth = .05; x.beginPath(); x.moveTo(.06, -.02); x.quadraticCurveTo(.12, .25, .02, .34); x.quadraticCurveTo(-.06, .37, -.1, .33); x.stroke();
      if (H.mouth === 'open') { x.fillStyle = '#5a2620'; x.fill(ellP(0, .6, .14, .12)); x.fillStyle = '#f4efe8'; x.fillRect(-.09, .5, .18, .04); }
      else { x.strokeStyle = '#8a4a3e'; x.lineWidth = .06; x.beginPath(); x.moveTo(-.18, .58); x.quadraticCurveTo(0, .64, .18, .58); x.stroke(); } } }
  /* Haare */
  const hs = hair.style;
  if (hs && hs !== 'none' && hs !== 'bald' && !(hat.type && hat.full)) { const shape = HAIRS.short[lk] || HAIRS.short.f;
    paintBlob(x, smooth(shape), hc, {R:1.15, c:lk === 'r' ? [-.3, -.4] : [0, -.4], strands:crown, seed:seed + 9, castA:.28, off:.9/r, blur:1.2/r});
    if (hs === 'bun') { const bc = lk === 'r' ? [-.8, -.72] : lk === 'top' ? [0, .55] : [0, -1.08]; paintBlob(x, ellP(bc[0], bc[1], .38, .34), hx(hc, -.04), {R:.4, c:bc, strands:bc, seed:seed + 10, castA:.3, off:.7/r}); }
    if (hs === 'pony' && lk === 'r') paintBlob(x, ellP(-.88, -.32, .17, .15), shadeA(hc, -.3, 1), {R:.2, c:[-.88, -.32], cast:false, dabs:false});
    if (hs === 'beard' && lk !== 'b') { const bp = lk === 'r' ? smooth([[.15, .2], [.5, .45], [.82, .62], [.7, .92], [.25, .9], [-.1, .7], [-.15, .35]]) : smooth([[-.72, .3], [-.5, .8], [0, 1.05], [.5, .8], [.72, .3], [.4, .62], [0, .7], [-.4, .62]]);
      paintBlob(x, bp, hx(hc, .05), {R:.6, c:[0, .7], strands:[0, .2], seed:seed + 12, cast:false}); } }
  /* Kopfbedeckung */
  if (hat.type) hatDraw(x, hat, lk, seed, r);
  x.restore();
}
const HAIR_C = '#3b2a1e';
function hatDraw(x, hat, lk, seed, r) {
  const c = hat.col || '#d6332a', o = {seed:seed + 20, castA:.3, off:1/r, blur:1.4/r};
  if (hat.type === 'cap') {
    if (lk === 'r') { paintBlob(x, smooth([[-.96, -.08], [-.88, -.72], [-.25, -1.14], [.45, -1.02], [.82, -.62], [.86, -.32], [.2, -.3], [-.5, -.2]]), c, {...o, R:1.1, c:[-.1, -.6], folds:[{pts:[[-.15, -1.1], [.05, -.7], [.1, -.35]], w:.05}]});
      paintBlob(x, smooth([[.55, -.4], [1.0, -.46], [1.6, -.36], [1.56, -.22], [1.0, -.2], [.55, -.24]]), hx(c, -.12), {...o, R:.6, c:[1.0, -.32], castA:.4});
      paintBlob(x, ellP(-.15, -1.12, .1, .06), hx(c, -.2), {R:.12, cast:false, dabs:false}); }
    else if (lk === 'top') { paintBlob(x, smooth([[0, -.95], [.68, -.62], [.82, .2], [.5, .78], [-.5, .78], [-.82, .2], [-.68, -.62]]), c, {...o, R:1, c:[0, 0]});
      paintBlob(x, smooth([[-.55, -.75], [0, -1.55], [.55, -.75], [0, -.9]]), hx(c, -.12), {...o, R:.6, c:[0, -1.1]}); }
    else { paintBlob(x, smooth([[-.92, -.22], [-.84, -.82], [0, -1.17], [.84, -.82], [.92, -.22], [0, -.34]]), c, {...o, R:1.1, c:[0, -.6], folds:lk === 'f' ? [{pts:[[0, -1.15], [0, -.4]], w:.05}] : []});
      if (lk === 'f') paintBlob(x, smooth([[-.96, -.3], [-.5, -.06], [0, .0], [.5, -.06], [.96, -.3], [0, -.42]]), hx(c, -.14), {...o, R:.9, c:[0, -.2], castA:.45});
      else { x.fillStyle = shadeA(c, -.5, .9); x.fillRect(-.3, -.38, .6, .14); } }
  }
  else if (hat.type === 'helmet') {
    const dome = lk === 'top' ? ellP(0, 0, .98, 1.05) : smooth([[-1.02, -.18], [-.92, -.88], [-.2, -1.3], [.3, -1.3], [.92, -.9], [1.02, -.2]]);
    paintBlob(x, dome, c, {...o, R:1.2, c:[0, -.7], gloss:true, folds:lk === 'top' ? [{pts:[[0, -.9], [0, .9]], w:.12}] : [{pts:[[-.15, -1.28], [-.1, -.3]], w:.12}]});
    if (lk !== 'top') paintBlob(x, ellP(lk === 'r' ? .1 : 0, -.2, 1.25, .15), hx(c, -.08), {...o, R:1.2, c:[0, -.2], castA:.45, gloss:true});
  }
  else if (hat.type === 'beanie') {
    const dome = lk === 'top' ? ellP(0, 0, .9, 1.0) : smooth([[-.96, -.05], [-.92, -.72], [-.3, -1.2], [.35, -1.17], [.92, -.72], [.96, -.05]]);
    paintBlob(x, dome, c, {...o, R:1.1, c:[0, -.6], dir:1.57});
    if (lk !== 'top') { paintBlob(x, smooth([[-1.0, -.32], [0, -.42], [1.0, -.32], [1.0, .02], [0, -.06], [-1.0, .02]]), hx(c, .12), {...o, R:1, c:[0, -.15], castA:.25, dir:1.57});
      if (hat.pom) paintBlob(x, ellP(lk === 'r' ? -.25 : 0, -1.28, .3, .26), hat.pom, {R:.3, c:[0, -1.28], strands:[0, -1.28], seed:seed + 25}); }
  }
  else if (hat.type === 'swim') {
    const shape = lk === 'top' ? smooth([[0, -.82], [.66, -.55], [.86, .2], [.55, .78], [-.55, .78], [-.86, .2], [-.66, -.55]]) : lk === 'r' ? smooth([[.6, -.58], [.35, -1.0], [-.3, -1.08], [-.88, -.72], [-1.0, -.1], [-.82, .36], [-.42, .26], [-.1, -.2], [.3, -.3]]) : smooth(HAIRS.short.b);
    paintBlob(x, shape, c, {...o, R:1.1, c:[0, -.3], gloss:true, dabs:false});
    if (lk === 'r') { x.strokeStyle = '#1d2430'; x.lineWidth = .1; x.beginPath(); x.moveTo(-.05, -.18); x.lineTo(.75, -.12); x.stroke(); paintBlob(x, ellP(.72, -.1, .16, .1), '#3a7fb0', {R:.2, cast:false, gloss:true, dabs:false}); }
  }
  else if (hat.type === 'chef') {
    paintBlob(x, smooth([[-.72, -.55], [-.78, -1.65], [.78, -1.65], [.72, -.55], [0, -.45]]), '#f6f4f0', {...o, R:1.4, c:[0, -1.1], folds:[{pts:[[-.35, -1.6], [-.3, -.6]], w:.06}, {pts:[[.3, -1.6], [.32, -.6]], w:.06}]});
    paintBlob(x, smooth([[-.95, -1.6], [-1.05, -2.05], [-.55, -2.45], [0, -2.55], [.55, -2.45], [1.05, -2.05], [.95, -1.6], [0, -1.55]]), '#fbfaf7', {...o, R:1.2, c:[0, -2.0]});
  }
  else if (hat.type === 'fedora') {
    paintBlob(x, ellP(lk === 'r' ? .1 : 0, -.55, 1.4, .24), hx(c, -.1), {...o, R:1.4, c:[0, -.55], castA:.5});
    paintBlob(x, smooth([[-.78, -.58], [-.74, -1.3], [-.2, -1.48], [0, -1.36], [.2, -1.48], [.74, -1.3], [.78, -.58]]), c, {...o, R:1.1, c:[0, -1.0]});
    x.fillStyle = shadeA(c, -.6, .9); x.fillRect(-.78, -.82, 1.56, .2);
  }
  else if (hat.type === 'hood') {
    const shp = lk === 'r' ? [[1.0, -.6], [.6, -1.28], [-.4, -1.35], [-1.22, -.6], [-1.4, .6], [-1.05, 1.35], [.2, 1.25], [.72, .95], [.55, .1]] : [[-1.25, 1.25], [-1.32, -.2], [-.96, -1.18], [0, -1.42], [.96, -1.18], [1.32, -.2], [1.25, 1.25], [.72, 1.02], [.74, -.2], [.42, -.74], [0, -.84], [-.42, -.74], [-.74, -.2], [-.72, 1.02]];
    if (lk !== 'b') { x.fillStyle = 'rgba(15,8,6,.62)'; x.fill(smooth(FACE[lk] || FACE.f)); }
    paintBlob(x, smooth(lk === 'b' ? [[-1.25, 1.25], [-1.32, -.2], [-.96, -1.18], [0, -1.42], [.96, -1.18], [1.32, -.2], [1.25, 1.25]] : shp), c, {...o, R:1.4, c:[0, -.2], folds:[{pts:[[-.6, -1.0], [-.9, .2], [-.85, 1.1]], w:.07}, {pts:[[.3, -1.2], [.7, -.2]], w:.06}]});
  }
  else if (hat.type === 'mask') {
    if (lk === 'r') { x.strokeStyle = '#1b1b1f'; x.lineWidth = .16; x.beginPath(); x.moveTo(.3, -.3); x.lineTo(-.95, -.22); x.stroke();
      paintBlob(x, smooth([[.25, -.55], [.98, -.5], [1.14, 0], [1.08, .58], [.75, .9], [.35, .74], [.2, .1]]), '#24262c', {...o, R:.9, c:[.7, .1], gloss:true, castA:.35});
      paintBlob(x, smooth([[.42, -.42], [1.0, -.38], [1.03, .05], [.45, .05]]), '#5a8fb0', {R:.5, c:[.7, -.2], gloss:true, cast:false, dabs:false}); }
    else { paintBlob(x, smooth([[-.88, -.5], [.88, -.5], [.95, .5], [.5, .95], [-.5, .95], [-.95, .5]]), '#24262c', {...o, R:1, c:[0, .2], gloss:true}); paintBlob(x, smooth([[-.72, -.38], [.72, -.38], [.72, .05], [-.72, .05]]), '#5a8fb0', {R:.7, gloss:true, cast:false, dabs:false}); }
  }
  else if (hat.type === 'goggles') {
    if (lk === 'r') { x.strokeStyle = '#1b1b1f'; x.lineWidth = .14; x.beginPath(); x.moveTo(.4, -.3); x.lineTo(-.96, -.3); x.stroke(); paintBlob(x, smooth([[.45, -.5], [.98, -.44], [1.02, .02], [.48, .02]]), '#f08a24', {...o, R:.5, c:[.75, -.25], gloss:true, castA:.3}); }
    else if (lk === 'f') paintBlob(x, smooth([[-.9, -.5], [.9, -.5], [.9, .02], [.1, .02], [0, -.1], [-.1, .02], [-.9, .02]]), '#f08a24', {...o, R:.9, c:[0, -.25], gloss:true});
  }
}

/* ---------- Kleidung und Körper ---------- */
const TORSO = {m:[[0, 13.8], [.17, 14.6], [.42, 12.6], [.68, 15.4], [.86, 17.4], [.95, 15], [1, 9.5]], f:[[0, 15.2], [.2, 15.8], [.45, 11.0], [.68, 12.8], [.86, 14.2], [.95, 12], [1, 8]]};
const UA = [[0, 6.3], [.22, 6.1], [.6, 5.0], [1, 4.3]], FA = [[0, 4.5], [.25, 4.9], [.7, 3.8], [1, 3.2]], TH = [[0, 9.6], [.3, 9.1], [.75, 7.0], [1, 6.2]], CA = [[0, 6.2], [.25, 6.9], [.7, 4.4], [1, 3.7]];
const UAf = [[0, 5.4], [.22, 5.2], [.6, 4.3], [1, 3.7]], FAf = [[0, 3.9], [.25, 4.2], [.7, 3.3], [1, 2.8]], THf = [[0, 10.2], [.3, 9.4], [.75, 6.8], [1, 5.6]], CAf = [[0, 5.6], [.25, 6.3], [.7, 3.9], [1, 3.2]];
function joints(P) {
  const N = P.N, Pv = P.Pv, ud = vnrm(vsub(N, Pv)), pp = vperp(ud), tw = P.tw == null ? 1 : P.tw, dn = vmul(ud, -1), f = P.build === 'f', sh = (f ? 5.4 : 6.3), hp = (f ? 4.7 : 4.3), lw = P.lw == null ? tw : P.lw;
  const so = tw < .8 ? tw*.4 : tw, ho = P.lw == null ? (tw < .8 ? tw*.35 : tw) : lw, S = {L:vadd(vadd(N, vmul(dn, 2.6)), vmul(pp, -sh*so)), R:vadd(vadd(N, vmul(dn, 2.6)), vmul(pp, sh*so))}, H = {L:vadd(Pv, vmul(pp, -hp*ho)), R:vadd(Pv, vmul(pp, hp*ho))};
  if (P.S) Object.assign(S, P.S); if (P.H) Object.assign(H, P.H);
  const J = {N, Pv, ud, pp, tw, dn, S, H, f, q:(a, b) => vadd(vadd(Pv, vmul(ud, a)), vmul(pp, b)), Nt:vadd(N, vmul(ud, .4)), Pb:vadd(Pv, vmul(dn, 4))};
  ['L', 'R'].forEach(s => { const a = (P.arms || {})[s], l = (P.legs || {})[s]; if (a) { J['E' + s] = a[0]; J['W' + s] = a[1]; J['T' + s] = a[2]; } if (l) { J['K' + s] = l[0]; J['A' + s] = l[1]; J['F' + s] = l[2]; } });
  return J;
}
const CLOTH_ARM = {tshirt:.55, polo:.48, dress:.3, long:2, jacket:2, coat:2, chef:2, wetsuit:2, raincoat:2, uniform:2, keeper:2, cloak:2, tank:0, vest:0, none:0};
function drawArm(x, P, J, s) {
  const S = J.S[s], E = J['E' + s], W = J['W' + s], T = J['T' + s]; if (!E) return;
  const far = P.far === s, top = P.top || {}, sk = far ? hx(P.skin || SKIN, -.1) : (P.skin || SKIN), cl = top.col ? (far ? hx(top.col, -.12) : top.col) : null, sl = CLOTH_ARM[top.type || 'none'] || 0, seed = (P.seed || 1)*31 + (s === 'L' ? 0 : 9);
  const ua = J.f ? UAf : UA, fa = J.f ? FAf : FA, bend = (() => { const a = vnrm(vsub(E, S)), b = vnrm(vsub(W, E)); return a[0]*b[1] - a[1]*b[0]; })();
  const ang = Math.acos(Math.max(-1, Math.min(1, vdot(vnrm(vsub(E, S)), vnrm(vsub(W, E))))));
  const sleeveFolds = (g, A2, B2, t0, t1, n2) => { const out = [], r = rng(seed + 3); for (let i = 0; i < n2; i++) { const o = (r() - .5)*.7, a = r()*.4 + t0, b = Math.min(t1, a + .25 + r()*.35), d = vnrm(vsub(B2, A2)), nn = vperp(d), L2 = vlen(vsub(B2, A2));
    out.push({pts:[vadd(vadd(A2, vmul(d, L2*a)), vmul(nn, o*4)), vadd(vadd(A2, vmul(d, L2*(a + b)/2)), vmul(nn, o*4 + (r() - .5)*1.2)), vadd(vadd(A2, vmul(d, L2*b)), vmul(nn, o*3.5))], w:.4, a:.45}); } return out; };
  const crease = (C, side) => { if (ang < .35) return []; const d1 = vnrm(vsub(S, E)), d2 = vnrm(vsub(W, E)), mid = vnrm(vadd(d1, d2)), out = []; for (let i = 0; i < 3; i++) { const c0 = vadd(C, vmul(mid, 1.2 + i*.9)), tg = vperp(mid); out.push({pts:[vadd(c0, vmul(tg, -1.6)), vadd(c0, vmul(mid, .5)), vadd(c0, vmul(tg, 1.6))], w:.42, a:.5}); } return out; };
  if (P.gloves) { /* Handschuhe */ }
  if (sl < 2) { paintPart(x, limb(S, E, ua), sk, {seed:seed + 1}); paintPart(x, limb(E, W, fa), sk, {seed:seed + 2, castA:.28}); }
  else { paintPart(x, limb(E, W, fa, 0, .93, true, false, .75), cl, {seed:seed + 2, castA:.28, folds:sleeveFolds(null, E, W, .1, .8, 2)});
    paintPart(x, limb(E, W, fa, .84, .95, false, false, .95), hx(cl, top.type === 'jacket' || top.type === 'raincoat' ? -.15 : .06), {cast:false, seed:seed + 4, str:.3}); }
  hand(x, W, T, P.gloves ? (far ? hx(P.gloves, -.1) : P.gloves) : sk, {seed:seed + 5, thumb:(s === 'R' ? 1 : -1)*(P.thumb || 1)*(bend < 0 ? -1 : 1), fist:P.fist && P.fist[s]});
  if (sl >= 2) paintPart(x, limb(S, E, ua, 0, 1, true, true, .9), cl, {seed:seed + 6, folds:[...sleeveFolds(null, S, E, .15, .8, 2), ...crease(E)]});
  else if (sl > 0) paintPart(x, limb(S, E, ua, 0, sl, true, false, 1.0), cl, {seed:seed + 6, folds:sleeveFolds(null, S, E, .05, sl*.9, 1),
    after:(x2, g) => { x2.strokeStyle = shadeA(cl, -.4, .6); x2.lineWidth = .45; const a = g.Lp[g.Lp.length - 1], b = g.Rp[g.Rp.length - 1]; x2.beginPath(); x2.moveTo(a[0], a[1]); x2.lineTo(b[0], b[1]); x2.stroke(); }});
  if (P.watch && P.watch === s && !FIGFLAT) { const g = limb(E, W, fa, .82, .9, false, false, .4); x.fillStyle = '#2a2a2e'; x.fill(g.p); }
}
const COVER = {pants:2, uniform:2, rolled:1.55, shorts:.55, trunks:.2, briefs:.14, wetsuit:2, none:0, skirt:0};
function drawLeg(x, P, J, s) {
  const H = J.H[s], K = J['K' + s], A = J['A' + s], F = J['F' + s]; if (!K) return;
  const far = P.far === s, bot = P.bottom || {}, sk = far ? hx(P.skin || SKIN, -.1) : (P.skin || SKIN), cl = bot.col ? (far ? hx(bot.col, -.12) : bot.col) : null, cv = COVER[bot.type || 'none'] || 0, seed = (P.seed || 1)*17 + (s === 'L' ? 0 : 7);
  const th = J.f ? THf : TH, ca = J.f ? CAf : CA, shoeT = P.shoes || 'sneaker';
  const ang = Math.acos(Math.max(-1, Math.min(1, vdot(vnrm(vsub(K, H)), vnrm(vsub(A, K))))));
  const kneeCrease = () => { if (ang < .3) return []; const d1 = vnrm(vsub(H, K)), d2 = vnrm(vsub(A, K)), mid = vnrm(vadd(d1, d2)), tg = vperp(mid), out = []; for (let i = 0; i < 3; i++) { const c0 = vadd(K, vmul(mid, 1.4 + i*1.1)); out.push({pts:[vadd(c0, vmul(tg, -2.2)), vadd(c0, vmul(mid, .7)), vadd(c0, vmul(tg, 2.2))], w:.5, a:.5}); } return out; };
  const along = (A2, B2, n2, sd) => { const r = rng(sd), d = vnrm(vsub(B2, A2)), nn = vperp(d), L2 = vlen(vsub(B2, A2)), out = []; for (let i = 0; i < n2; i++) { const o = (r() - .5)*4.5, a = .08 + r()*.4, b = a + .3 + r()*.35;
    out.push({pts:[vadd(vadd(A2, vmul(d, L2*a)), vmul(nn, o)), vadd(vadd(A2, vmul(d, L2*(a + b)/2)), vmul(nn, o + (r() - .5)*1.6)), vadd(vadd(A2, vmul(d, L2*Math.min(.98, b))), vmul(nn, o*.8))], w:.45, a:.42}); } return out; };
  if (cv < 2) { paintPart(x, limb(K, A, ca), sk, {seed:seed + 1, castA:.26});
    if (P.socks) paintPart(x, limb(K, A, ca, P.socksHi ? .1 : .7, 1, false, false, .35), far ? hx(P.socks, -.1) : P.socks, {cast:false, seed:seed + 8, folds:P.socksHi ? [] : [{pts:[vlerp(K, A, .72), vlerp(K, A, .74)], w:.3}]}); }
  shoe(x, A, F, K, shoeT, {seed:seed + 2, skin:sk, mud:P.mud, col:P.shoeCol});
  if (cv >= 2) { paintPart(x, limb(K, A, ca, 0, .985, true, false, 1.5), cl, {seed:seed + 3, castA:.26, folds:along(K, A, 2, seed + 4),
      after:(x2, g) => { x2.strokeStyle = shadeA(cl, -.45, .55); x2.lineWidth = .5; const a = g.Lp[g.Lp.length - 1], b = g.Rp[g.Rp.length - 1]; x2.beginPath(); x2.moveTo(a[0], a[1]); x2.lineTo(b[0], b[1]); x2.stroke(); }});
    paintPart(x, limb(H, K, th, 0, 1, true, true, 1.3), cl, {seed:seed + 5, folds:[...along(H, K, 2, seed + 6), ...kneeCrease()]}); }
  else { paintPart(x, limb(H, K, th), sk, {seed:seed + 5});
    if (cv > 1) paintPart(x, limb(K, A, ca, 0, cv - 1, true, false, 1.6), cl, {seed:seed + 3, folds:[{pts:[vlerp(K, A, cv - 1.05), vlerp(K, A, cv - 1.02)], w:.6}]});
    if (cv > 0) paintPart(x, limb(H, K, th, 0, Math.min(1, cv), true, cv > 1, 1.25), cl, {seed:seed + 7, folds:cv > 1 ? [...along(H, K, 2, seed + 6), ...kneeCrease()] : along(H, K, 1, seed + 6),
      after:(x2, g) => { if (cv <= 1) { x2.strokeStyle = shadeA(cl, -.45, .6); x2.lineWidth = .5; const a = g.Lp[g.Lp.length - 1], b = g.Rp[g.Rp.length - 1]; x2.beginPath(); x2.moveTo(a[0], a[1]); x2.lineTo(b[0], b[1]); x2.stroke(); } }}); }
}
function pelvis(x, P, J) {
  const bot = P.bottom || {}; if (!bot.col || !COVER[bot.type]) return;
  const tw = J.tw, w = 4.3*tw + 4.4*(.62 + .38*tw), up = bot.type === 'trunks' || bot.type === 'briefs' ? 3.5 : 6.5;
  const p = smooth([J.q(up, -(J.f ? 6.2 : 6.6)*Math.max(tw, .55)), J.q(up + .3, 0), J.q(up, (J.f ? 6.2 : 6.6)*Math.max(tw, .55)), J.q(0, w), J.q(-4.2, w*.75), J.q(-5.6, 0), J.q(-4.2, -w*.75), J.q(0, -w)]);
  paintPart(x, {p, A:J.q(-5, 0), B:J.q(up, 0), d:J.ud, n:J.pp, len:up + 5, w:w*2, mid:J.q(1, 0), Lp:null, Rp:null}, bot.col, {seed:(P.seed || 1) + 61,
    folds:[{pts:[J.q(-3.6, -1.5), J.q(-1.5, -.6), J.q(.5, -.2)], w:.4, a:.4}], castA:.22});
  if (P.belt && !FIGFLAT) { paintPart(x, limb(J.q(up - .3, -7*Math.max(tw, .55)), J.q(up - .3, 7*Math.max(tw, .55)), 1.6), P.belt, {cast:false, seed:(P.seed || 1) + 62, str:.3}); }
}
function torso(x, P, J) {
  const top = P.top || {}, t = top.type || 'none', pr = (J.f ? TORSO.f : TORSO.m).map(([a, w]) => [a, w*Math.max(J.tw, .58)]), seed = (P.seed || 1)*13;
  const face = P.head && (P.head.look === 'r' ? 1 : P.head.look === 'l' ? -1 : 0), of = face ? [[0, -1.5*face], [.25, -.5*face], [.5, .1*face], [.75, 1.3*face], [1, .4*face]] : null;
  if (t === 'none' || t === 'vest' || t === 'tank' || t === 'dress' || t === 'wetsuit' || t === 'trunksOnly') {
    if (t !== 'wetsuit') paintPart(x, limb(J.Pb, J.Nt, pr, .15, 1, false, false, 0, of), P.skin || SKIN, {seed:seed + 1, castA:.25,
      folds:t === 'none' && J.tw > .7 && !P.hideBody ? [{pts:[J.q(16, -4), J.q(15, 0), J.q(16, 4)], w:.35, a:.3}, {pts:[J.q(9, 0), J.q(4, .2)], w:.3, a:.3}] : []}); }
  const cl = top.col;
  const shirt = (t0, grow, folds, extra) => paintPart(x, limb(J.Pb, J.Nt, pr, t0, 1, false, false, grow, of), cl, {seed:seed + 2, castA:.25, folds, after:extra});
  const r = rng(seed + 5), ff = () => [{pts:[J.q(22, -5.5*J.tw), J.q(15, -2.5*J.tw), J.q(9, .5*J.tw)], w:.45, a:.42}, {pts:[J.q(21, 5*J.tw), J.q(14, 3.2*J.tw)], w:.4, a:.4}, {pts:[J.q(4, -5*J.tw), J.q(2.2, -1*J.tw), J.q(3.4, 3.5*J.tw)], w:.4, a:.4}, {pts:[J.q(10 + r()*3, 4.5*J.tw), J.q(6, 2*J.tw)], w:.35, a:.35}];
  if (t === 'tshirt' || t === 'polo' || t === 'long' || t === 'uniform' || t === 'keeper') shirt(.08, .9, ff(), (x2, g, L) => {
    if (P.head && P.head.look === 'f' && !FIGFLAT) { x2.strokeStyle = shadeA(cl, -.5, .6); x2.lineWidth = .5; x2.beginPath(); const a = J.q(29.5, -2.6), b = J.q(26.8, 0), c2 = J.q(29.5, 2.6); x2.moveTo(a[0], a[1]); x2.quadraticCurveTo(b[0], b[1], c2[0], c2[1]); x2.stroke(); }
    if (t === 'polo' && P.head && P.head.look !== 'b') { x2.fillStyle = shadeA(cl, .25, .9); x2.fill(smooth([J.q(30.5, -3), J.q(27.5, -1.2), J.q(30, 0), J.q(27.5, 1.2), J.q(30.5, 3), J.q(31.5, 0)])); }
    if (top.num && P.head && P.head.look === 'b' && !FIGFLAT) { x2.fillStyle = top.num; x2.font = 'bold 9px sans-serif'; x2.textAlign = 'center'; const q = J.q(17, 0); x2.save(); x2.translate(q[0], q[1]); x2.scale(J.tw, 1); x2.fillText(top.numTxt || '7', 0, 3); x2.restore(); }
    if (top.stripe && !FIGFLAT) { x2.fillStyle = top.stripe; [[-4.5, -3.2], [3.2, 4.5]].forEach(([a, b]) => { x2.beginPath(); const p0 = J.q(0, a*J.tw), p1 = J.q(31, a*J.tw), p2 = J.q(31, b*J.tw), p3 = J.q(0, b*J.tw); x2.moveTo(p0[0], p0[1]); x2.lineTo(p1[0], p1[1]); x2.lineTo(p2[0], p2[1]); x2.lineTo(p3[0], p3[1]); x2.fill(); }); } });
  if (t === 'tank' || t === 'vest') shirt(.1, .6, ff().slice(2), (x2) => { if (t === 'vest' && !FIGFLAT) { x2.fillStyle = shadeA(cl, -.25, .9); [5, 11, 17].forEach(a => { x2.fillRect(...J.q(a, -6*J.tw), 1, 1); }); } });
  if (t === 'jacket' || t === 'raincoat' || t === 'chef' || t === 'uniform2') {
    paintPart(x, limb(vadd(J.Pb, vmul(J.dn, 4)), J.Nt, pr.map(([a, w]) => [a, a < .3 ? w + 1.5 : w]), 0, 1, false, false, 1.2, of), cl, {seed:seed + 3, castA:.25, folds:ff(),
      after:(x2) => { if (FIGFLAT) return; x2.lineCap = 'round';
        if (P.head && P.head.look !== 'b') { x2.strokeStyle = shadeA(cl, -.55, .7); x2.lineWidth = .45; x2.beginPath(); const zx = face ? 3.5*face : 0, a = J.q(30, zx), b = J.q(-8, zx); x2.moveTo(a[0], a[1]); x2.lineTo(b[0], b[1]); x2.stroke();
          if (t === 'chef') { x2.fillStyle = '#c9c4bb'; [[24, -3], [18, -3], [12, -3], [24, 3], [18, 3], [12, 3]].forEach(([a2, b2]) => { const q = J.q(a2, b2*J.tw + zx); x2.beginPath(); x2.arc(q[0], q[1], .7, 0, 7); x2.fill(); }); }
          else { x2.strokeStyle = shadeA(cl, -.45, .6); x2.lineWidth = .4; [[5, -7], [5, 7]].forEach(([a2, b2]) => { if (face && Math.sign(b2) !== face) return; const q = J.q(a2, b2*J.tw*.8); x2.beginPath(); x2.moveTo(q[0] - 2, q[1]); x2.lineTo(q[0] + 2, q[1]); x2.stroke(); }); } }
        if (t === 'raincoat' || t === 'jacket') { const c2 = J.q(30.5, 0); x2.fillStyle = shadeA(cl, -.25, .9); x2.fill(ellP(c2[0], c2[1], 4.5*Math.max(J.tw, .6), 1.6)); } }}); }
  if (t === 'coat' || t === 'raincoatLong') {
    const w0 = Math.max(J.tw, .6), p = smooth([J.q(31, -7.5*w0), J.q(24, -9*w0), J.q(10, -8*w0), J.q(-4, -9.5*w0), J.q(-22, -12*w0), J.q(-27, -11*w0), J.q(-28, 0), J.q(-27, 11*w0), J.q(-22, 12*w0), J.q(-4, 9.5*w0), J.q(10, 8*w0), J.q(24, 9*w0), J.q(31, 7.5*w0), J.q(32, 0)]);
    paintPart(x, {p, A:J.q(-28, 0), B:J.q(32, 0), d:J.ud, n:J.pp, len:60, w:20*w0, mid:J.q(2, 0), Lp:null, Rp:null}, cl, {seed:seed + 4, castA:.25,
      folds:[{pts:[J.q(-6, -6*w0), J.q(-16, -7.5*w0), J.q(-26, -8*w0)], w:.55}, {pts:[J.q(-8, 3*w0), J.q(-18, 4*w0), J.q(-26, 5*w0)], w:.55}, {pts:[J.q(-10, -1*w0), J.q(-25, -1.5*w0)], w:.5}, ...ff()],
      after:(x2) => { if (FIGFLAT) return; x2.fillStyle = shadeA(cl, -.45, .85); const b1 = J.q(5.5, -9*w0), b2 = J.q(5.5, 9*w0); x2.save(); x2.lineWidth = 2; x2.strokeStyle = shadeA(cl, -.3, .95); x2.beginPath(); x2.moveTo(b1[0], b1[1]); x2.lineTo(b2[0], b2[1]); x2.stroke(); x2.restore();
        if (P.head && P.head.look !== 'b') { x2.strokeStyle = shadeA(cl, -.55, .7); x2.lineWidth = .5; x2.beginPath(); const a = J.q(30, 0), m = J.q(18, -3.5*w0), m2 = J.q(18, 3.5*w0), z = J.q(-27, 1.2*w0); x2.moveTo(a[0], a[1]); x2.lineTo(m[0], m[1]); x2.moveTo(a[0], a[1]); x2.lineTo(m2[0], m2[1]); x2.moveTo(J.q(12, 1)[0], J.q(12, 1)[1]); x2.lineTo(z[0], z[1]); x2.stroke();
          x2.fillStyle = shadeA(cl, -.5, .9); [[14, -3.5], [8, -3.5], [-2, -3.5], [14, 3.5], [8, 3.5]].forEach(([a2, b2]) => { const q = J.q(a2, b2*w0); x2.beginPath(); x2.arc(q[0], q[1], .55, 0, 7); x2.fill(); }); } }}); }
  if (t === 'dress') { shirt(.24, .5, ff().slice(0, 2));
    const w0 = Math.max(J.tw, .6), sp = smooth([J.q(8, -5.6*w0), J.q(8.5, 0), J.q(8, 5.6*w0), J.q(-2, 8.5*w0), J.q(-12, 11.5*w0), J.q(-14.5, 6*w0), J.q(-15, 0), J.q(-14.5, -6*w0), J.q(-12, -11.5*w0), J.q(-2, -8.5*w0)]);
    paintPart(x, {p:sp, A:J.q(-15, 0), B:J.q(8, 0), d:J.ud, n:J.pp, len:23, w:22*w0, mid:J.q(-3, 0), Lp:null, Rp:null}, top.skirt || cl, {seed:seed + 6, castA:.28,
      folds:[-7, -3.5, 0, 3.5, 7].map((b, i) => ({pts:[J.q(6.5, b*.6*w0), J.q(-4, b*.85*w0), J.q(-13.5, b*w0 + (i - 2)*.4)], w:.5, a:.45}))}); }
  if (t === 'wetsuit') paintPart(x, limb(J.Pb, J.Nt, pr, 0, 1, false, false, .5, of), cl, {seed:seed + 7, gloss:true, folds:ff().slice(0, 2)});
}
function neck(x, P, J) {
  if (!P.head) return; const hc = P.head.c, a = vadd(J.N, vmul(J.dn, 1.2)), b = vlerp(J.N, hc, .62);
  paintPart(x, limb(a, b, [[0, 5.6], [1, 4.7]]), hx(P.skin || SKIN, -.06), {seed:(P.seed || 1) + 71, castA:.2, str:.5});
  const top = P.top || {}; if (['tshirt', 'polo', 'long', 'uniform', 'keeper', 'jacket', 'raincoat', 'chef'].includes(top.type) && P.collar !== false) { const g = limb(a, vlerp(a, b, .2), [[0, 6.4], [1, 6.0]], 0, 1, false, false); paintPart(x, g, top.type === 'chef' ? '#f2efe9' : hx(top.col, top.type === 'jacket' || top.type === 'raincoat' ? -.08 : .05), {cast:false, seed:(P.seed || 1) + 72, str:.3}); }
}
/* Person zeichnen. Reihenfolge: Requisiten hinten → Beine → Becken → Arme hinten → Rumpf → Hals/Kopf → Arme vorn → Requisiten vorn */
function person(x, P) {
  const J = joints(P); x.lineJoin = 'round';
  if (P.pre) P.pre(x, J);
  const legOrder = P.far === 'R' ? ['R', 'L'] : ['L', 'R'];
  (P.legOrder || legOrder).forEach(s => drawLeg(x, P, J, s));
  if (P.mid) P.mid(x, J);
  pelvis(x, P, J);
  const back = P.back || (P.far ? [P.far] : []);
  back.forEach(s => drawArm(x, P, J, s));
  if (P.beforeTorso) P.beforeTorso(x, J);
  torso(x, P, J);
  if (P.onTorso) P.onTorso(x, J);
  if (!P.headLast) { neck(x, P, J); if (P.head) head(x, P); }
  ['L', 'R'].filter(s => !back.includes(s)).forEach(s => drawArm(x, P, J, s));
  if (P.headLast) { neck(x, P, J); if (P.head) head(x, P); }
  if (P.post) P.post(x, J);
  return J;
}

/* ---------- Requisiten ---------- */
function racket(x, hand0, dir, o = {}) {
  const L = o.len || 26, n = vperp(dir), hc = vadd(hand0, vmul(dir, L*.7)), col = o.col || '#24262c';
  paintPart(x, limb(vsub(hand0, vmul(dir, 2.4)), vadd(hand0, vmul(dir, L*.32)), [[0, 1.6], [1, 1.25]]), '#2b2b31', {cast:false, seed:91, str:.3});
  x.strokeStyle = col; x.lineWidth = .95; x.lineCap = 'round'; x.beginPath(); const t0 = vadd(hand0, vmul(dir, L*.32)), e1 = vadd(hc, vadd(vmul(dir, -L*.2), vmul(n, 3.4))), e2 = vadd(hc, vadd(vmul(dir, -L*.2), vmul(n, -3.4)));
  x.moveTo(t0[0], t0[1]); x.lineTo(e1[0], e1[1]); x.moveTo(t0[0], t0[1]); x.lineTo(e2[0], e2[1]); x.stroke();
  x.save(); x.translate(hc[0], hc[1]); x.rotate(Math.atan2(dir[1], dir[0])); const rx = L*.28, ry = L*.21, ep = ellP(0, 0, rx, ry);
  if (!FIGFLAT) { x.save(); x.clip(ep); x.strokeStyle = 'rgba(235,235,228,.75)'; x.lineWidth = .14; x.beginPath(); for (let i = -rx; i <= rx; i += 1.05) { x.moveTo(i, -ry); x.lineTo(i, ry); } for (let j = -ry; j <= ry; j += 1.05) { x.moveTo(-rx, j); x.lineTo(rx, j); } x.stroke(); x.restore(); }
  x.lineWidth = 1.3; x.strokeStyle = col; x.stroke(ep); if (!FIGFLAT) { x.lineWidth = .4; x.strokeStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 3.4, 4.9); x.stroke(); }
  x.restore();
}
function tball(x, c, r = 2.2, col = '#d8e04a') { paintBlob(x, ellP(c[0], c[1], r, r), col, {R:r, c, castA:.3, dabs:false}); if (!FIGFLAT) { x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = r*.16; x.beginPath(); x.arc(c[0] - r*1.1, c[1], r*.95, -.9, .9); x.stroke(); } }
function stick(x, a, b, w, col, seed = 3, o = {}) { paintPart(x, limb(a, b, typeof w === 'number' ? [[0, w], [1, w*.85]] : w), col, {seed, str:.4, castA:o.castA == null ? .25 : o.castA, gloss:o.gloss, cast:o.cast}); }
function waterTint(x, y0, y1, a = .42) { if (FIGFLAT) return; x.save(); x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(90,185,222,0)'); g.addColorStop(1, `rgba(70,170,215,${a})`); x.fillStyle = g; x.fillRect(-120, Math.min(y0, y1), 240, Math.abs(y1 - y0) + 60); x.restore(); }
function foam(x, pts, seed = 1) { if (FIGFLAT) return; const r = rng(seed); pts.forEach(([cx, cy, rx, ry]) => { for (let i = 0; i < 9; i++) { const a = r()*6.28, d = r(); x.fillStyle = `rgba(255,255,255,${.35 + r()*.5})`; x.beginPath(); x.ellipse(cx + Math.cos(a)*rx*d, cy + Math.sin(a)*ry*d, rx*(.2 + r()*.35), ry*(.2 + r()*.35), r()*3, 0, 7); x.fill(); } }); }

/* ---------- die Figuren ---------- */
const SK = ['#e8b08c', '#d99a74', '#b97a55', '#8a5a3c', '#f0c3a0'];
const RIG = {
  tennis(x, c) {
    person(x, {seed:3, skin:SK[0], N:[0, -82], Pv:[0, -52], head:{c:[.4, -90.6], look:'f'}, hair:{style:'short', col:'#4a3020'}, hat:{type:'cap', col:'#f4f2ec'},
      top:{type:'polo', col:c}, bottom:{type:'shorts', col:'#f4f2ec'}, shoes:'sneaker', socks:'#f6f4ef', watch:'L',
      legs:{L:[[-5.4, -29], [-6.6, -5.2], [-9.5, -1.8]], R:[[5.6, -29], [7.4, -5.2], [10.4, -1.8]]},
      arms:{L:[[-11.5, -64], [-8.5, -50], [-7.2, -44]], R:[[15.5, -86], [19, -99], [20.5, -104]]},
      post:(x2, J) => { racket(x2, [20.2, -101.5], vnrm([.25, -1]), {len:28}); tball(x2, [-22, -108], 2.1); }});
  },
  hecht(x, c) {
    person(x, {seed:5, skin:SK[1], N:[17, -57.5], Pv:[-5, -51], tw:.62, far:'L', head:{c:[26.5, -62.5], look:'r', tilt:-.15}, hair:{style:'short', col:'#3a2416'}, hat:{type:'cap', col:'#6b2230'},
      top:{type:'tshirt', col:c}, bottom:{type:'shorts', col:'#6b2230'}, shoes:'sneaker', socks:'#f6f4ef',
      legs:{L:[[-15, -33], [-23.5, -16], [-21, -9]], R:[[-27, -55.5], [-49, -60.5], [-58.5, -58]]},
      arms:{L:[[10, -44], [14.5, -35], [16, -31]], R:[[29, -56], [42, -54.5], [47.5, -54]]},
      S:{L:[13.5, -53], R:[15.8, -57]},
      post:(x2) => { racket(x2, [46.5, -54.2], vnrm([1, .03]), {len:27}); tball(x2, [80, -45], 2.1); }});
  },
  aufschlag(x, c) {
    person(x, {seed:7, build:'f', skin:SK[4], N:[.4, -82.5], Pv:[0, -52], head:{c:[.6, -91], look:'b', tilt:.05}, hair:{style:'bun', col:'#d4ad6a'},
      top:{type:'dress', col:hx(c, .12), skirt:c}, shoes:'sneaker', socks:'#f6f4ef',
      legs:{L:[[-4.6, -28.5], [-6.2, -6.5], [-7, -1]], R:[[4.6, -28.5], [6.2, -6.5], [7.2, -1]]},
      arms:{L:[[-11, -68], [-10.5, -56], [-9.6, -51]], R:[[10, -94], [11.6, -105], [12, -110.5]]},
      post:(x2) => racket(x2, [12, -109], vnrm([.08, -1]), {len:25})});
  },
  koffer(x, c) {
    person(x, {seed:9, build:'f', skin:SK[1], N:[1.6, -82.5], Pv:[0, -52], tw:.55, far:'L', head:{c:[3.2, -90.8], look:'r', tilt:.06}, hair:{style:'pony', col:'#2a1d14'},
      top:{type:'jacket', col:c}, bottom:{type:'pants', col:'#2b2f3a'}, shoes:'sneaker',
      legs:{L:[[-5, -28.5], [-10.5, -7.5], [-6, -1.6]], R:[[5.2, -28.6], [8.6, -5.4], [16, -3]]},
      arms:{L:[[-6, -66], [-12.5, -56], [-15.5, -53]], R:[[5, -64.5], [10.5, -56], [13, -52]]},
      pre:(x2) => { x2.strokeStyle = '#3a3d44'; x2.lineWidth = 1.2; x2.lineCap = 'round'; x2.beginPath(); x2.moveTo(-15.5, -53); x2.lineTo(-20.5, -41); x2.stroke();
        const cp = smooth([[-31.5, -41], [-14, -41.5], [-13.5, -6], [-31, -5.5]]); paintBlob(x2, cp, '#b9bcc2', {R:20, c:[-22, -24], gloss:true, folds:[{pts:[[-26.5, -40], [-26.5, -7]], w:.6}, {pts:[[-19, -40], [-19, -7]], w:.6}]});
        [[-28.5, -3], [-17, -3]].forEach(([wx, wy]) => paintBlob(x2, ellP(wx, wy, 2, 2), '#222', {R:2, c:[wx, wy], dabs:false})); }});
  },
  kraul(x, c) {
    person(x, {seed:11, skin:SK[0], N:[0, -62], Pv:[0, -33], head:{c:[1.5, -69.5], look:'top', tilt:.28}, hat:{type:'swim', col:c, full:true},
      bottom:{type:'trunks', col:'#23232a'}, shoes:'barefoot', hideBody:true,
      legs:{L:[[-4.4, -14], [-4, 3], [-4, 8]], R:[[4.6, -15], [5.4, 1], [5.6, 6.5]]},
      arms:{L:[[-13, -50], [-11, -37], [-10, -31]], R:[[8.5, -76], [9.4, -90], [9.6, -97]]},
      post:(x2) => { waterTint(x2, -48, -10, .45); foam(x2, [[9.6, -99, 6, 3.4], [-4, 6, 5, 3], [5.5, 4, 4, 2.6], [8, -64, 3, 6], [-10, -30, 3, 2]], 7); }});
  },
  reifen(x, c) {
    person(x, {seed:13, skin:SK[2], N:[0, -60], Pv:[0, -47], head:{c:[0, -64], look:'top', r:6}, hair:{style:'short', col:'#1f1510'},
      top:{type:'none'}, bottom:{type:'trunks', col:'#23407a'}, shoes:'barefoot', hideBody:true, back:[],
      legs:{L:[[-4.5, -36], [-4.8, -24.5], [-5, -21]], R:[[4.5, -36], [4.8, -24.5], [5, -21]]},
      arms:{L:[[-15, -59], [-21, -62.5], [-24.5, -64]], R:[[15, -59], [21, -62.5], [24.5, -64]]},
      mid:(x2) => { waterTint(x2, -40, -20, .55);
        const ring = new Path2D(); ring.ellipse(0, -55, 22, 22, 0, 0, Math.PI*2); ring.ellipse(0, -55, 11, 11, 0, 0, Math.PI*2, true);
        paintBlob(x2, ring, c, {R:22, c:[0, -55], gloss:true, dabs:false, castA:.35, after:(x3) => { if (FIGFLAT) return; x3.fillStyle = '#f7f4ee'; for (let i = 0; i < 4; i++) { x3.save(); x3.translate(0, -55); x3.rotate(i*Math.PI/2 + .4); x3.fillRect(-3.8, -23, 7.6, 13); x3.restore(); }
          const g = x3.createRadialGradient(-6, -62, 2, 0, -55, 23); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.3)'); x3.fillStyle = g; x3.fillRect(-25, -80, 50, 50); }});
        x2.fillStyle = 'rgba(80,185,215,.55)'; x2.fill(ellP(0, -55, 11, 11)); }});
  },
  springer(x, c) {
    x.save(); x.translate(-2, -52); x.rotate(.42); x.translate(0, 52);
    person(x, {seed:15, skin:SK[1], N:[16, -52], Pv:[-8, -52], tw:.58, far:'L', head:{c:[24, -51.5], look:'r', tilt:Math.PI/2 - .05}, hair:{style:'short', col:'#2a1a12'},
      top:{type:'none'}, bottom:{type:'trunks', col:c}, shoes:'barefoot',
      legs:{L:[[-30, -50.8], [-50, -50.5], [-58, -51]], R:[[-30, -53], [-50, -53.2], [-58, -54]]},
      arms:{L:[[27, -47.6], [38, -50], [44, -51]], R:[[28, -55], [39, -53.5], [45, -53]]}, S:{L:[15, -49], R:[15, -55]}});
    x.restore();
  },
  mantel(x, c) {
    person(x, {seed:17, skin:SK[0], N:[0, -82], Pv:[0, -52], head:{c:[.3, -90.4], look:'f'}, hair:{style:'short', col:'#2a1d14'}, hat:{type:'fedora', col:'#3a332c'},
      top:{type:'coat', col:c}, bottom:{type:'pants', col:'#2f2f36'}, shoes:'leather',
      legs:{L:[[-4.6, -28.5], [-5, -5], [-7.5, -1.4]], R:[[4.6, -28.5], [5.2, -5], [7.8, -1.4]]},
      arms:{L:[[-11.5, -64], [-11.8, -48], [-11.6, -41]], R:[[11.5, -64], [12.6, -47], [13, -40]]},
      post:(x2) => { const bp = smooth([[9, -40], [21, -40], [21.5, -26], [8.5, -26]]); paintBlob(x2, bp, '#6a4428', {R:9, c:[15, -33], castA:.35, folds:[{pts:[[9.5, -36], [21, -36]], w:.4}]});
        x2.strokeStyle = '#3a2414'; x2.lineWidth = .9; x2.beginPath(); x2.moveTo(12, -40); x2.quadraticCurveTo(15, -44, 18, -40); x2.stroke(); }});
  },
  waechter(x, c) {
    person(x, {seed:19, skin:SK[0], N:[0, -82], Pv:[0, -52], head:{c:[.3, -90.5], look:'f'}, hat:{type:'hood', col:c}, hair:{style:'beard', col:'#3a2a1e'},
      top:{type:'long', col:'#3a3530'}, bottom:{type:'pants', col:'#2b2724'}, shoes:'boot',
      legs:{L:[[-4.4, -28.5], [-4.8, -5], [-7, -1.4]], R:[[4.4, -28.5], [5, -5], [7.4, -1.4]]},
      arms:{L:[[-10.5, -63], [-9, -49], [-6, -44]], R:[[13, -66], [16, -55], [17, -49]]}, headLast:true,
      pre:(x2) => stick(x2, [17, -2], [17.6, -122], 1.5, '#6b4a2c', 4),
      post:(x2, J) => { const w0 = 1, cp = smooth([[-7, -86], [-14, -78], [-17, -50], [-21, -20], [-22, -1.5], [-8, -.5], [0, -2], [8, -.5], [20, -1.5], [19, -22], [16.5, -48], [14, -76], [7, -86], [0, -84]]);
        paintBlob(x2, cp, c, {R:40, c:[-4, -45], castA:.3, folds:[{pts:[[-9, -72], [-12, -40], [-15, -6]], w:.8}, {pts:[[-2, -66], [-3.5, -30], [-4, -4]], w:.8}, {pts:[[6, -68], [7.5, -34], [9, -4]], w:.8}, {pts:[[12, -60], [13, -30], [15, -6]], w:.7}, {pts:[[-14, -62], [-17.5, -28]], w:.6}]});
        hand(x2, [16, -55], [17.4, -49], SK[0], {seed:5, fist:true});
        paintBlob(x2, smooth([[16.2, -126], [19, -118], [17.6, -114], [16.8, -114], [15.6, -118]]), '#b9bec7', {R:6, c:[17.2, -120], gloss:true}); }});
  },
  koch(x, c) {
    person(x, {seed:21, skin:SK[3], N:[0, -82], Pv:[0, -52], head:{c:[.3, -90.4], look:'f', mouth:'open'}, hair:{style:'beard', col:'#1d1612'}, hat:{type:'chef'},
      top:{type:'chef', col:'#f2efe9'}, bottom:{type:'pants', col:'#2b2b31'}, shoes:'leather',
      legs:{L:[[-4.6, -28.5], [-5, -5], [-7.5, -1.4]], R:[[4.6, -28.5], [5.2, -5], [7.8, -1.4]]},
      arms:{L:[[-12, -64], [-12.5, -48], [-12, -41]], R:[[16, -72], [25, -80], [28.5, -83]]},
      onTorso:(x2, J) => { const ap = smooth([[-8.5, -62], [8.5, -62], [10, -40], [9, -24], [-9, -24], [-10, -40]]); paintBlob(x2, ap, c, {R:20, c:[0, -44], castA:.25, folds:[{pts:[[-4, -58], [-5, -28]], w:.5}, {pts:[[4, -56], [4.5, -28]], w:.5}]}); },
      post:(x2) => { paintBlob(x2, ellP(31, -84.5, 9, 2.4), '#f6f4f0', {R:9, c:[31, -84.5], castA:.35});
        paintBlob(x2, smooth([[25, -86], [27, -91], [33, -92.5], [37, -89], [36, -86]]), '#c0662f', {R:6, c:[31, -89], dir:0}); }});
  },
  besen(x, c) {
    person(x, {seed:23, skin:SK[4], N:[7, -66.5], Pv:[-1, -42], tw:.6, far:'L', head:{c:[11.2, -74], look:'r', tilt:.18}, hair:{style:'short', col:'#1d1410'},
      top:{type:'long', col:'#33343c'}, bottom:{type:'pants', col:'#2b2b31'}, shoes:'leather',
      legs:{L:[[12, -36], [8, -21], [12.5, -17.5]], R:[[13, -38], [10.5, -22.5], [15, -19.5]]},
      arms:{L:[[13, -52], [21.5, -46], [25, -45.5]], R:[[15, -53.5], [24, -48], [27.5, -47.5]]},
      pre:(x2) => { const cp = smooth([[2, -66], [-12, -64], [-30, -58], [-40, -52], [-34, -49.5], [-38, -45], [-24, -46], [-8, -48], [0, -52]]);
          paintBlob(x2, cp, c, {R:24, c:[-15, -55], castA:.25, folds:[{pts:[[-4, -62], [-18, -57], [-32, -52]], w:.6}, {pts:[[-6, -55], [-22, -51]], w:.6}]});
          const br = smooth([[-31, -40], [-48, -46], [-52, -40], [-48, -33], [-31, -37]]); paintBlob(x2, br, '#c99a52', {R:12, c:[-41, -39], strands:[-28, -38.5], seed:9});
          x2.strokeStyle = '#6b4a2c'; x2.lineWidth = .9; x2.beginPath(); x2.moveTo(-31, -40.5); x2.lineTo(-31, -36.5); x2.stroke();
          stick(x2, [-31, -38.5], [42, -49], 2.1, '#7a5230', 5); }});
  },
  fallschirm(x, c) {
    const can = smooth([[-34, -100], [-26, -116], [0, -124], [26, -116], [34, -100], [22, -103], [11, -101], [0, -103], [-11, -101], [-22, -103]]);
    x.strokeStyle = 'rgba(60,50,40,.7)'; x.lineWidth = .35; x.beginPath(); [[-34, -100], [-22, -103], [-11, -101], [0, -103], [11, -101], [22, -103], [34, -100]].forEach(([a, b]) => { x.moveTo(a, b); x.lineTo(a < 0 ? -6 : 6, -76); }); x.stroke();
    paintBlob(x, can, c, {R:34, c:[0, -112], castA:.25, folds:[-22, -11, 0, 11, 22].map(a => ({pts:[[a*.25, -123], [a*.8, -112], [a, -102]], w:.6, a:.55}))});
    x.save(); x.translate(0, -2); x.scale(.66, .66);
    person(x, {seed:25, skin:SK[0], N:[0, -82], Pv:[0, -52], head:{c:[0, -90.5], look:'f'}, hat:{type:'helmet', col:'#55603e'},
      top:{type:'jacket', col:'#5d6a44'}, bottom:{type:'pants', col:'#56623f'}, shoes:'boot', belt:'#3a3326',
      legs:{L:[[-3.8, -28.5], [-3.4, -6], [-4.2, -.5]], R:[[3.8, -28.5], [3.6, -6], [4.4, -.5]]},
      arms:{L:[[-13, -96], [-9.5, -108], [-9, -113]], R:[[13, -96], [9.5, -108], [9, -113]]},
      post:(x2) => { x2.strokeStyle = '#4b4334'; x2.lineWidth = 1; x2.beginPath(); x2.moveTo(-9, -110); x2.lineTo(-7, -78); x2.moveTo(9, -110); x2.lineTo(7, -78); x2.stroke(); }});
    x.restore();
  },
  paintball(x, c) {
    person(x, {seed:27, skin:SK[1], N:[2, -80], Pv:[-1, -50.5], tw:.6, far:'L', head:{c:[4.5, -88.5], look:'r', tilt:.1}, hair:{style:'short', col:'#2a1d14'}, hat:{type:'mask'},
      top:{type:'long', col:'#3b3f46'}, bottom:{type:'pants', col:'#3b3f46'}, shoes:'boot', gloves:'#1f2126',
      legs:{L:[[-8, -28], [-15.5, -6], [-11, -1.5]], R:[[8.5, -29], [11, -5.5], [18, -2.5]]},
      arms:{L:[[10, -68], [19, -71], [23, -71.5]], R:[[9, -66], [17, -64], [21, -64.5]]},
      onTorso:(x2, J) => { const vp = smooth([J.q(29, -5), J.q(29, 5.5), J.q(2, 6.5), J.q(1, -6)]); paintBlob(x2, vp, c, {R:16, c:J.q(14, 0), castA:.25, folds:[{pts:[J.q(20, 4), J.q(6, 4.5)], w:.5}]}); },
      post:(x2) => { paintPart(x2, limb([14, -67], [38, -69.5], [[0, 3.2], [.6, 3], [1, 1.8]]), '#2a2c31', {seed:4, gloss:true});
        paintBlob(x2, smooth([[19, -70], [27, -70.5], [27, -78], [19.5, -77.5]]), '#2a2c31', {R:6, c:[23, -74], gloss:true}); paintBlob(x2, ellP(23.2, -79.5, 3.6, 2.6), '#f2b81c', {R:3.6, c:[23.2, -79.5], gloss:true}); }});
  },
  watt(x, c) {
    person(x, {seed:29, skin:SK[0], N:[1, -82], Pv:[0, -52], tw:.58, far:'L', head:{c:[2.5, -90.5], look:'r', tilt:.05}, hair:{style:'short', col:'#6a4a2a'}, hat:{type:'beanie', col:'#f2b81c'},
      top:{type:'raincoat', col:c}, bottom:{type:'rolled', col:'#3b4d6b'}, shoes:'barefoot', mud:true,
      legs:{L:[[-5, -28.5], [-10.8, -7], [-6.2, -2]], R:[[5, -28.6], [8.4, -5.6], [15.6, -2.8]]},
      arms:{L:[[-5, -66], [-9, -53], [-10, -47]], R:[[6, -65], [11.5, -55], [13, -50]]},
      pre:(x2) => { x2.strokeStyle = '#7d7d7d'; x2.lineWidth = .8; x2.beginPath(); x2.moveTo(-15, -38); x2.quadraticCurveTo(-10, -50, -5, -38); x2.stroke(); pail(x2, -10, -38, 12, 12, '#c9ccd1', 7); },
      post:(x2) => { if (FIGFLAT) return; x2.fillStyle = 'rgba(92,70,52,.55)'; x2.fill(ellP(-8, -1, 6, 1.4)); x2.fill(ellP(12, -1, 7, 1.5)); }});
  },
  surf(x, c) {
    paintBlob(x, smooth([[-42, -3], [-20, -7.5], [20, -7.5], [44, -4.5], [46, -2.2], [20, 1.4], [-20, 1.4], [-43, -.5]]), '#f4f1ea', {R:44, c:[0, -3], gloss:true, castA:.35, folds:[{pts:[[-40, -2.5], [44, -3.5]], w:.5, a:.4}]});
    if (!FIGFLAT) { x.fillStyle = c; x.fillRect(-4, -7.4, 3, 8.6); }
    person(x, {seed:31, skin:SK[1], N:[0, -71], Pv:[-1, -43], head:{c:[1.5, -79.5], look:'f', tilt:.08}, hair:{style:'short', col:'#c79a5a'},
      top:{type:'none'}, bottom:{type:'shorts', col:c}, shoes:'barefoot',
      legs:{L:[[-13, -26], [-14, -9], [-19, -6]], R:[[9, -26], [14.5, -9], [19.5, -6]]},
      arms:{L:[[-17, -66], [-28, -60], [-34, -58.5]], R:[[16, -70], [26, -75], [31.5, -76]]},
      post:(x2) => foam(x2, [[-38, -1, 8, 2], [40, -2, 6, 1.6]], 3)});
  },
  schwimmer(x, c) {
    person(x, {seed:33, skin:SK[0], N:[14, -11], Pv:[-10, -9], tw:.6, far:'L', head:{c:[22, -12.5], look:'r', tilt:-.25}, hat:{type:'swim', col:c, full:true},
      top:{type:'none'}, bottom:{type:'trunks', col:'#23232a'}, shoes:'barefoot', S:{L:[12, -7.6], R:[12.5, -13.5]},
      legs:{L:[[-32, -6], [-51, -4], [-58, -3.5]], R:[[-32, -11], [-50, -14.5], [-57, -15.5]]},
      arms:{L:[[24, -6], [35, -4.4], [41, -3.8]], R:[[17, -27], [27, -28], [33, -23]]},
      post:(x2) => { waterTint(x2, -10, -2, .55); foam(x2, [[34, -21, 4, 3], [-57, -9, 6, 4], [22, -6, 6, 2], [-20, -4, 10, 1.6]], 5); }});
  },
  ski(x, c) {
    const sk = [vnrm([1, .2])], d = sk[0];
    person(x, {seed:35, skin:SK[0], N:[2.5, -70], Pv:[-6, -45], tw:.6, far:'L', head:{c:[6.5, -77.5], look:'r', tilt:.15}, hair:{style:'short', col:'#4a3020'}, hat:{type:'helmet', col:'#f4f2ec'},
      top:{type:'jacket', col:c}, bottom:{type:'pants', col:'#26282e'}, shoes:'skiboot', gloves:'#1f2126',
      legs:{L:[[3, -27], [-5, -9], [1, -6.5]], R:[[6, -29], [-1, -11.5], [5, -9]]},
      arms:{L:[[-2, -55], [6, -48], [9, -47]], R:[[9, -58], [17, -53], [20, -52]]},
      pre:(x2) => { [[-14, -6.5, 1.0], [-10, -9, 1.0]].forEach(([a, b], i) => { const p0 = [a, b], p1 = vadd(p0, vmul(d, 40)); paintPart(x2, limb(p0, p1, [[0, 1.4], [1, 1.4]]), i ? '#d6332a' : '#23407a', {seed:6 + i, gloss:true, castA:.35}); });
        stick(x2, [8, -47], [-14, -2], .7, '#8d939b', 4); },
      post:(x2) => { stick(x2, [19, -52], [-2, -6], .7, '#aeb4bc', 5); }});
    if (!FIGFLAT) { /* Schutzbrille */ }
  },
  golfer(x, c) {
    person(x, {seed:37, skin:SK[0], N:[9, -76], Pv:[-1, -51], tw:.62, far:'L', head:{c:[14.5, -82.5], look:'r', tilt:.55}, hair:{style:'short', col:'#6b6b6b'}, hat:{type:'cap', col:'#f4f2ec'},
      top:{type:'polo', col:c}, bottom:{type:'pants', col:'#e8dfc8'}, shoes:'sneaker', gloves:'#f4f2ec', belt:'#2b2b31',
      legs:{L:[[2, -27.5], [-1.5, -5], [5.5, -2]], R:[[4, -28], [3, -5.2], [10.5, -2.5]]},
      arms:{L:[[10.5, -59], [12.5, -45], [13.5, -40.5]], R:[[13.5, -60], [14, -46], [14.5, -41]]},
      post:(x2) => { stick(x2, [14, -42], [24, -2.5], .8, '#a8adb5', 6, {gloss:true}); paintBlob(x2, smooth([[22.5, -3.4], [27.5, -2.6], [27.8, -.4], [22.6, -.8]]), '#3a3d44', {R:3, c:[25, -2], gloss:true}); tball(x2, [30.5, -1.6], 1.4, '#f6f6f2'); }});
  },
  kicker(x, c) {
    person(x, {seed:39, skin:SK[2], N:[-2.5, -81], Pv:[0, -51.5], tw:.62, far:'L', head:{c:[-1.2, -89.5], look:'r', tilt:.05}, hair:{style:'short', col:'#16100c'},
      top:{type:'tshirt', col:c}, bottom:{type:'shorts', col:'#f4f2ec'}, shoes:'football', socks:c, socksHi:true,
      legs:{L:[[-2.5, -27.5], [-5, -5], [2.5, -1.6]], R:[[11, -33], [24, -18], [30, -14.5]]},
      arms:{L:[[8, -73], [15, -80], [18, -83]], R:[[-11, -70], [-19, -62], [-22.5, -60]]}, S:{L:[-1, -76], R:[-4, -78.5]}});
  },
  torwart(x, c) {
    x.save(); x.translate(0, -24); x.rotate(Math.PI/2 - .2); x.translate(0, 52);
    person(x, {seed:41, skin:SK[0], N:[0, -82], Pv:[0, -52], head:{c:[.6, -90.4], look:'f', tilt:.06}, hair:{style:'short', col:'#2a1d14'},
      top:{type:'keeper', col:c}, bottom:{type:'shorts', col:'#26282e'}, shoes:'football', socks:c, socksHi:true, gloves:'#f4f2ec',
      legs:{L:[[-7, -28.5], [-10, -6], [-13, -2]], R:[[5.4, -28.5], [7, -5.5], [10, -2]]},
      arms:{L:[[-13, -96], [-15.5, -109], [-16.5, -115]], R:[[13.5, -96], [16, -109], [17, -115]]}});
    x.restore();
  },
  fan(x, c) {
    person(x, {seed:43, skin:SK[0], N:[0, -82], Pv:[0, -52], head:{c:[.3, -90.4], look:'f', mouth:'open'}, hair:{style:'short', col:'#2a1d14'},
      top:{type:'tshirt', col:c}, bottom:{type:'pants', col:'#2f3a52'}, shoes:'sneaker',
      legs:{L:[[-4.8, -28.5], [-5.4, -5], [-8, -1.4]], R:[[4.8, -28.5], [5.6, -5], [8.2, -1.4]]},
      arms:{L:[[-15, -92], [-14.5, -105], [-14, -111]], R:[[15, -92], [14.5, -105], [14, -111]]},
      pre:(x2) => { const sp = smooth([[-22, -112.5], [0, -114], [22, -112.5], [22, -106.5], [0, -108], [-22, -106.5]]);
        paintBlob(x2, sp, c, {R:22, c:[0, -110], castA:.25, after:(x3) => { if (FIGFLAT) return; x3.fillStyle = '#f4f2ec'; [-16, -8, 0, 8, 16].forEach(a => x3.fillRect(a - 2, -116, 4, 12)); }});
        if (!FIGFLAT) { x2.strokeStyle = '#f4f2ec'; x2.lineWidth = .6; [[-22, -112], [22, -112]].forEach(([a, b]) => { for (let i = 0; i < 5; i++) { x2.beginPath(); x2.moveTo(a, b + i*1.3); x2.lineTo(a + Math.sign(a)*2.6, b + i*1.3 + .4); x2.stroke(); } }); } }});
  },
  eislauf(x, c) {
    person(x, {seed:45, build:'f', skin:SK[4], N:[6, -71], Pv:[-2, -47], tw:.6, far:'L', head:{c:[10, -78.5], look:'r', tilt:.2}, hair:{style:'long', col:'#7a4a28'}, hat:{type:'beanie', col:c, pom:'#f4f2ec'},
      top:{type:'jacket', col:'#f4f2ec'}, bottom:{type:'pants', col:'#26282e'}, shoes:'skate', gloves:c,
      legs:{L:[[-14, -40], [-32, -32], [-37, -28.5]], R:[[4, -26], [-1, -8], [5.5, -5.5]]},
      arms:{L:[[-8, -60], [-14, -50], [-16, -46]], R:[[14, -62], [22, -60], [26, -59]]},
      onTorso:(x2, J) => { const sp = smooth([[1, -71], [9, -72.5], [10.5, -68], [2, -67]]); paintBlob(x2, sp, c, {R:5, c:[5.5, -70], castA:.25});
        paintBlob(x2, smooth([[2, -71], [-4, -73.5], [-10, -71.5], [-16, -74.5], [-19, -72], [-14, -70], [-9, -68.8], [-4, -70], [2, -67.5]]), c, {R:10, c:[-8, -71], castA:.25, folds:[{pts:[[-3, -71.2], [-9, -70.6], [-15, -72.4]], w:.4}]}); }});
  },
  wanderer(x, c) {
    person(x, {seed:47, skin:SK[1], N:[3, -82], Pv:[0, -52], tw:.58, far:'L', head:{c:[5, -90.5], look:'r', tilt:.08}, hair:{style:'beard', col:'#5a3a22'}, hat:{type:'fedora', col:'#6b4a2c'},
      top:{type:'long', col:c}, bottom:{type:'pants', col:'#6a6152'}, shoes:'hiking',
      legs:{L:[[-5, -28.5], [-10.5, -7], [-5.5, -1.8]], R:[[5.4, -28.6], [9.4, -5.8], [16.5, -3]]},
      arms:{L:[[-3, -65], [-1, -52], [1, -47]], R:[[9.5, -66], [16.5, -58], [19, -55]]},
      pre:(x2) => { stick(x2, [19.5, -64], [25, -1], 1.1, '#7a5230', 8); },
      beforeTorso:(x2, J) => { const bp = smooth([[-3, -84], [-14, -84], [-19, -72], [-19, -52], [-15, -46], [-3, -48]]); paintBlob(x2, bp, '#3f6b3a', {R:18, c:[-11, -66], castA:.3, folds:[{pts:[[-16, -70], [-6, -70]], w:.6}, {pts:[[-18, -60], [-6, -60]], w:.5}]});
        paintBlob(x2, smooth([[-15, -86.5], [-6, -87], [-4, -82], [-15, -81]]), '#f2b81c', {R:6, c:[-10, -84], castA:.3}); x2.strokeStyle = '#2b2b31'; x2.lineWidth = 1.2; x2.beginPath(); x2.moveTo(-2, -80); x2.lineTo(1, -60); x2.stroke(); }});
  },
  kletterer(x, c) {
    const holds = [[-12, -117, '#f2b81c'], [13, -94, '#1fb5a8'], [-14, -24, '#d6332a'], [9, -2, '#7a3fa0']];
    holds.forEach(([a, b, col], i) => paintBlob(x, smooth([[a - 3, b + 1], [a - 1, b - 2.5], [a + 3, b - 1.5], [a + 2.5, b + 2], [a - 1, b + 2.5]]), col, {R:3.4, c:[a, b], castA:.4, seed:i}));
    person(x, {seed:49, skin:SK[0], N:[0, -82], Pv:[0, -52], head:{c:[-1.2, -90.5], look:'b', tilt:-.1}, hair:{style:'short', col:'#3a2416'}, hat:{type:'helmet', col:'#f4f2ec'},
      top:{type:'tank', col:c}, bottom:{type:'pants', col:'#3b4f6b'}, shoes:'sneaker', shoeCol:'#e26a2a',
      legs:{L:[[-11.5, -38], [-14, -26], [-11, -22.5]], R:[[5.5, -28.5], [8, -5], [9.5, -1]]},
      arms:{L:[[-11, -96], [-12, -110], [-12.3, -116]], R:[[13.5, -76], [13.6, -88], [13.2, -94]]},
      post:(x2, J) => { if (FIGFLAT) return; ['#e26a2a'].forEach(col => { paintPart(x2, limb(J.q(-1, -8), J.q(-1, 8), 2.2), col, {cast:false, seed:3}); paintPart(x2, limb(J.q(-2, -3), [-6, -43], 1.6), col, {cast:false, seed:4}); paintPart(x2, limb(J.q(-2, 3), [6, -43], 1.6), col, {cast:false, seed:5}); });
        paintBlob(x2, smooth([[-2.5, -48], [2.5, -48], [3, -42], [-3, -42]]), '#2b2b31', {R:3, c:[0, -45], cast:false}); x2.strokeStyle = '#b9bec7'; x2.lineWidth = .8; x2.beginPath(); x2.arc(0, -54, 1.6, 0, 7); x2.stroke(); }});
  },
  haenger(x, c) {
    person(x, {seed:51, skin:SK[0], N:[0, -82], Pv:[0, -54], head:{c:[.4, -90.6], look:'b', tilt:.04}, hair:{style:'short', col:'#3a2416'}, hat:{type:'helmet', col:HELM},
      top:{type:'tshirt', col:c}, bottom:{type:'pants', col:JEANS}, shoes:'boot', belt:LEATHER,
      legs:{L:[[-6, -31], [-6.5, -8], [-6.8, -1.5]], R:[[6, -31], [6.8, -8], [7.2, -1.5]]},
      arms:{L:[[-15, -66], [-17.5, -55], [-18, -49]], R:[[15, -66], [17.5, -55], [18, -49]]},
      pre:(x2) => { brush(x2, -30, -33, 15); brush(x2, 35, -33, 18); },
      post:(x2, J) => { x2.strokeStyle = '#7d7d7d'; x2.lineWidth = .8; [[-18, -49, -24], [18, -49, 24]].forEach(([a, b, cx]) => { x2.beginPath(); x2.moveTo(cx - 6, -37); x2.quadraticCurveTo(a, b - 4, cx + 6, -37); x2.stroke(); });
        pail(x2, -24, -38, 13, 15, '#2f9e5b', 11); pail(x2, 24, -38, 13, 15, '#f2b81c', 13);
        if (!FIGFLAT) { ['#e26a2a'].forEach(col => { paintPart(x2, limb([-7, -80], [6.5, -58], 2.4), col, {cast:false, seed:3}); paintPart(x2, limb([7, -80], [-6.5, -58], 2.4), col, {cast:false, seed:4}); paintPart(x2, limb(J.q(1.5, -8.5), J.q(1.5, 8.5), 2.6), col, {cast:false, seed:5}); });
          x2.strokeStyle = '#9aa0a8'; x2.lineWidth = 1; x2.beginPath(); x2.arc(0, -101, 2, 0, 7); x2.stroke(); x2.strokeStyle = '#c9a46a'; x2.lineWidth = .9; x2.beginPath(); x2.moveTo(-1.5, -99.5); x2.lineTo(-6.5, -80); x2.moveTo(1.5, -99.5); x2.lineTo(6.5, -80); x2.stroke(); } }});
  },
  maler(x, c) {
    person(x, {seed:53, skin:SK[0], N:[8, -76], Pv:[-1, -48], tw:.62, far:'L', head:{c:[12.5, -84], look:'r', tilt:.1}, hair:{style:'short', col:'#3a2416'}, hat:{type:'helmet', col:HELM},
      top:{type:'tshirt', col:c}, bottom:{type:'pants', col:JEANS}, shoes:'boot', belt:LEATHER,
      legs:{L:[[-14, -30], [-24.5, -12], [-21, -6.5]], R:[[-12, -33], [-25, -18], [-22, -12]]},
      arms:{L:[[22, -71], [32, -76], [35.5, -77.5]], R:[[23, -64], [33, -71], [36, -73]]},
      pre:(x2) => { x2.strokeStyle = '#7d7d7d'; x2.lineWidth = .8; x2.beginPath(); x2.moveTo(-6, -30); x2.quadraticCurveTo(-1, -41, 4, -30); x2.stroke(); pail(x2, -1, -30, 12, 13, '#2f9e5b', 21); },
      post:(x2, J) => { stick(x2, [30, -73], [61, -90], 1.5, '#b08a5a', 7);
        x2.strokeStyle = '#8d939b'; x2.lineWidth = 1; x2.beginPath(); x2.moveTo(61, -90); x2.lineTo(66, -88); x2.lineTo(66, -84); x2.stroke();
        paintBlob(x2, smooth([[62.5, -98], [69.5, -98], [69.5, -76], [62.5, -76]]), '#f4f2ee', {R:12, c:[66, -87], strands:[66, -110], seed:4, castA:.35});
        if (!FIGFLAT) { ['#e26a2a'].forEach(col => { paintPart(x2, limb(J.q(1, -7), J.q(1, 7), 2.4), col, {cast:false, seed:3}); paintPart(x2, limb(J.q(26, -2), J.q(2, -4), 2.2), col, {cast:false, seed:4}); });
          x2.strokeStyle = '#9aa0a8'; x2.lineWidth = 1; x2.beginPath(); x2.arc(9, -96.5, 1.8, 0, 7); x2.stroke(); x2.strokeStyle = '#c9a46a'; x2.lineWidth = .9; x2.beginPath(); x2.moveTo(8.5, -95); x2.lineTo(2, -52); x2.stroke(); } }});
  }
};
Object.assign(PAINTED, RIG);
