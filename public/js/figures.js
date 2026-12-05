/* Impasto-Skizzenbuch – gemalte Figuren
   Umrisse als SVG-Pfade (Fuß bei 0|0, 100 Einheiten ≈ Figurhöhe), jede Fläche wird wie mit dem Pinsel gemalt:
   Grundfarbe → viele kurze Pinselstriche heller/dunkler je nach Licht (von links oben) → Innenschatten → feine Kontur. */
'use strict';

const P2 = {};
const hx = (h, a) => '#' + mix(h, a).map(v => v.toString(16).padStart(2, '0')).join('');
const pth = d => P2[d] || (P2[d] = new Path2D(d));

/* Eine Fläche „malen“. o: {dir: Strichrichtung in Grad, box:[x0,y0,x1,y1], seed, edge:Konturstärke, flat:true für ohne Pinsel} */
function brushFill(x, d, col, o = {}) {
  const p = pth(d); x.fillStyle = col; x.fill(p);
  if (FIGFLAT) return;
  const [x0, y0, x1, y1] = o.box || [-50, -120, 50, 0], w = x1 - x0, h = y1 - y0;
  const sc = Math.abs(x.getTransform().a) || 1, r = rng(o.seed || 1);
  x.save(); x.clip(p); x.lineCap = 'round';
  /* Licht-Verlauf */
  const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, shadeA(col, .45, .35)); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(1, shadeA(col, -.45, .45));
  x.fillStyle = g; x.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
  /* Pinselstriche */
  const n = Math.min(260, Math.max(6, Math.round(w*h*sc*sc/30))), dir = (o.dir == null ? 80 : o.dir)*Math.PI/180;
  for (let i = 0; i < n; i++) {
    const px = x0 + r()*w, py = y0 + r()*h, t = ((px - x0)/w + (py - y0)/h)/2, a = dir + (r() - .5)*.5, L = 2.5 + r()*5;
    const amt = .5 - t*1.05 + (r() - .5)*.35;
    x.strokeStyle = shadeA(col, Math.max(-.5, Math.min(.5, amt)), .18 + r()*.24); x.lineWidth = .7 + r()*1.2;
    x.beginPath(); x.moveTo(px - Math.cos(a)*L/2, py - Math.sin(a)*L/2); x.lineTo(px + Math.cos(a)*L/2, py + Math.sin(a)*L/2); x.stroke();
  }
  /* Falten / Zusatzlinien */
  (o.folds || []).forEach(f => { x.strokeStyle = shadeA(col, f[1] || -.45, .7); x.lineWidth = f[2] || 1; x.stroke(pth(f[0])); });
  /* Innenschatten rechts unten, Lichtkante links oben */
  x.translate(1.3, 1.5); x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,.2)'; x.stroke(p);
  x.translate(-2.4, -2.8); x.lineWidth = 2.4; x.strokeStyle = shadeA(col, .6, .3); x.stroke(p);
  x.restore();
  x.lineWidth = o.edge || .7; x.strokeStyle = shadeA(col, -.65, sc < 2 ? .28 : .55); x.stroke(p);
}
const ell = (cx, cy, rx, ry) => `M${cx - rx},${cy} A${rx},${ry} 0 1 0 ${cx + rx},${cy} A${rx},${ry} 0 1 0 ${cx - rx},${cy} Z`;

const SKIN = '#e2a47c', JEANS = '#3a64a8', HAIR = '#2e2018', BOOT = '#2a221d', LEATHER = '#7a4a28', HELM = '#f2b81c';

/* Pinsel (Stiel, Zwinge, Borsten) senkrecht nach unten, oben bei x|y */
function brush(x, bx, by, len) {
  brushFill(x, `M${bx - 1.1},${by} L${bx + 1.1},${by} L${bx + 1.4},${by + len} L${bx - 1.4},${by + len} Z`, '#b9804c', {box:[bx - 2, by, bx + 2, by + len], seed:3, dir:90});
  brushFill(x, `M${bx - 2.6},${by + len} L${bx + 2.6},${by + len} L${bx + 2.6},${by + len + 2.2} L${bx - 2.6},${by + len + 2.2} Z`, '#c9ccd1', {box:[bx - 3, by + len, bx + 3, by + len + 2.5], seed:4, dir:0});
  brushFill(x, `M${bx - 2.8},${by + len + 2.2} L${bx + 2.8},${by + len + 2.2} L${bx + 3.1},${by + len + 6} L${bx - 3.2},${by + len + 6} Z`, '#d9c49a', {box:[bx - 3.5, by + len + 2, bx + 3.5, by + len + 6.5], seed:5, dir:90, folds:[[`M${bx - 1.5},${by + len + 3} L${bx - 1.6},${by + len + 6}`, -.4, .5], [`M${bx + 1},${by + len + 3} L${bx + 1.2},${by + len + 6}`, -.4, .5]]});
}
/* Eimer mit Henkel; cx = Mitte, top = Oberkante, w = Breite, h = Höhe */
function pail(x, cx, top, w, h, col, seed) {
  x.lineWidth = .9; x.strokeStyle = '#8d8d8d'; x.beginPath(); x.moveTo(cx - w/2, top + 1); x.quadraticCurveTo(cx, top - h*.55, cx + w/2, top + 1); x.stroke();
  brushFill(x, `M${cx - w/2},${top} L${cx + w/2},${top} L${cx + w*.43},${top + h} Q${cx},${top + h + 2} ${cx - w*.43},${top + h} Z`, col, {box:[cx - w/2, top, cx + w/2, top + h], seed, dir:90,
    folds:[[`M${cx - w*.28},${top + 3} L${cx - w*.25},${top + h - 3}`, .75, 1.6], [`M${cx - w*.16},${top + 4} L${cx - w*.15},${top + h*.5}`, .7, .9]]});
  brushFill(x, ell(cx, top, w/2, 1.9), hx(col, .2), {box:[cx - w/2, top - 2, cx + w/2, top + 2], seed:seed + 1, dir:0});
  if (!FIGFLAT) { x.fillStyle = 'rgba(0,0,0,.25)'; x.fill(pth(ell(cx, top + .3, w/2 - 1.4, 1.1))); }
}

const PAINTED = {
  /* Maler am Seil, von hinten: Hemd in Figurfarbe, Jeans, Ledergürtel, zwei Eimer mit Pinseln */
  haenger(x, c) {
    /* Pinsel hinter den Eimern */
    brush(x, -29.5, -31, 15); brush(x, 36, -31, 18);
    /* Beine + Stiefel */
    brushFill(x, 'M-13,-53 L20,-53 C22,-45 21.5,-37 20.5,-29 C22.5,-22 24.5,-14 26,-7 L18.5,-6 C16,-13 13.5,-21 11.5,-29 L8.5,-37 C6.5,-28 4.5,-18 3.5,-6.5 L-4.5,-6.5 C-5.5,-18 -6.5,-30 -8.5,-38 C-11.5,-43 -13.5,-48 -13,-53 Z', JEANS,
      {box:[-14, -53, 26, -6], seed:11, dir:95, folds:[['M-6,-34 C-5,-26 -4,-18 -3.5,-10', -.4, .9], ['M14,-30 C16,-22 18,-15 20,-9', -.4, .9], ['M2,-40 L7,-37', -.45, .8], ['M-9,-45 C-7,-40 -6,-36 -5,-30', .5, 1.2]]});
    brushFill(x, 'M-6.5,-7 L4.5,-7 C5.5,-4 6,-1.5 4.5,0 L-9.5,0 C-10.5,-2.5 -8.5,-5 -6.5,-7 Z', BOOT, {box:[-10, -7, 6, 0], seed:12, dir:0, folds:[['M-9,-1 L4.5,-1', .5, .8]]});
    brushFill(x, 'M18,-8 L26.5,-9 C29.5,-7 30.5,-3.5 28.5,-1.5 L19,-1.5 C17.5,-3.5 17,-6 18,-8 Z', BOOT, {box:[17, -9, 30, -1], seed:13, dir:0, folds:[['M19,-2.5 L28.5,-2.5', .5, .8]]});
    /* Hemd: Ärmel (hängende Arme) + Rücken */
    brushFill(x, ell(-17.5, -50, 2.4, 2.8), SKIN, {box:[-20, -53, -15, -47], seed:24, dir:90});
    brushFill(x, ell(19.5, -51, 2.4, 2.8), SKIN, {box:[17, -54, 22, -48], seed:25, dir:90});
    brushFill(x, 'M-10.5,-81.5 C-16.5,-81 -19.5,-76 -20.5,-69 C-21.5,-63 -21,-57 -19.5,-52 L-15,-52 C-15.5,-58 -15,-64 -13,-70 Z', c, {box:[-21, -82, -12, -52], seed:21, dir:95, folds:[['M-18,-73 C-19,-67 -19,-61 -18,-55', -.5, .9], ['M-16,-60 L-19.5,-58', -.5, .7]]});
    brushFill(x, 'M13.5,-82 C18.5,-81.5 21.5,-77 22.5,-70 C23.5,-64 23,-58 21.5,-53.5 L17,-53.5 C17.5,-59 17,-65 15,-71 Z', c, {box:[13, -82, 23.5, -53], seed:22, dir:85, folds:[['M20,-74 C21,-68 21,-62 20,-56', -.5, .9]]});
    brushFill(x, 'M-11,-81 C-6,-84.8 6,-85.4 13.5,-82 C16,-75 16.5,-66 15.5,-58 L14.5,-52.5 C6,-51 -6,-51 -10.5,-52.5 L-11.8,-60 C-12.8,-68 -13.2,-76 -11,-81 Z', c,
      {box:[-13, -86, 16.5, -51], seed:23, dir:-25, folds:[['M-6,-79 C-4.5,-72 -4.5,-65 -5.5,-58', -.45, 1], ['M8,-80 C9.5,-74 10,-66 9,-58', -.45, 1], ['M1.5,-71 C2,-65 2,-61 1.5,-56', -.35, .8], ['M-9,-77 C-6,-74 -3,-73.5 0,-74.5', .55, 1.3], ['M-3,-84.5 C0,-83 3,-83 6,-84.6', -.5, .9]]});
    /* gelber Hüftgurt mit Schlaufen, Ledergürtel */
    x.lineWidth = 1; x.strokeStyle = '#f4f1ea'; x.beginPath(); x.moveTo(-13, -54); x.quadraticCurveTo(-16, -50, -15, -45); x.moveTo(19, -54); x.quadraticCurveTo(23, -50, 22, -46); x.stroke();
    brushFill(x, 'M-14,-56 C-4,-57.5 10,-57.5 21,-56 L21,-53 C10,-54 -4,-54 -14,-53 Z', '#f2c230', {box:[-14, -58, 21, -53], seed:31, dir:0});
    brushFill(x, 'M-17.5,-48 C-5,-51 10,-51 24.5,-49 C25.5,-45 24.5,-40 23.5,-36.5 C10,-35.5 -5,-35.5 -16.5,-36.5 C-18.5,-39.5 -18.5,-44 -17.5,-48 Z', LEATHER,
      {box:[-18, -51, 25, -36], seed:32, dir:2, folds:[['M-15,-44 C-5,-46 8,-46 22,-44.5', -.5, .9], ['M-15,-40 C-5,-41 8,-41 22,-40', .45, .8], ['M2,-43 L5,-41 L8,-43', .5, .8]]});
    /* Eimer */
    pail(x, -19.5, -34, 21, 23, '#2f9e5b', 41); pail(x, 26.5, -38, 21, 24, '#f2b31c', 43);
    /* Nacken, Haare, Helm */
    brushFill(x, 'M-3.5,-84.5 L4.5,-84.5 L5,-89.5 L-3.5,-89.5 Z', SKIN, {box:[-4, -90, 5, -84], seed:51, dir:0});
    brushFill(x, ell(1.5, -92.5, 6.6, 5.8), HAIR, {box:[-5, -99, 8, -87], seed:52, dir:100});
    brushFill(x, 'M-5.5,-95 C-5.5,-103 1,-107.5 7,-106.5 C13,-105.5 16.5,-100.5 16.5,-95 Z', HELM, {box:[-6, -108, 17, -95], seed:53, dir:-40, folds:[['M6,-106 C7,-102 7.5,-99 7.5,-95.5', -.35, 1.1]]});
    brushFill(x, 'M-9.5,-95.5 C-2,-97.5 10,-97.5 19.5,-94.5 C21,-91.5 19.5,-89 17,-89 C10,-92 0,-93.5 -8.5,-93 Z', hx(HELM, -.08), {box:[-10, -98, 21, -89], seed:54, dir:5});
    /* Karabiner */
    x.lineWidth = 1.2; x.strokeStyle = '#e8e8e8'; x.stroke(pth(ell(6.5, -111, 2.3, 3.6))); x.lineWidth = .5; x.strokeStyle = '#7d7d7d'; x.stroke(pth(ell(6.9, -110.6, 2.3, 3.6)));
  },

  /* Maler im Sitzgurt, schwingt seitlich, Rolle am langen Stiel nach rechts oben */
  maler(x, c) {
    const pole = '#4a4a4a';
    /* Stiel + Rolle */
    x.lineCap = 'round'; x.lineWidth = 1.8; x.strokeStyle = pole; x.beginPath(); x.moveTo(22, -88); x.lineTo(62, -98); x.stroke();
    if (!FIGFLAT) { x.lineWidth = .6; x.strokeStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.moveTo(24, -88.9); x.lineTo(61, -98.3); x.stroke(); }
    x.lineWidth = 1.3; x.strokeStyle = '#3aa6a0'; x.beginPath(); x.moveTo(62, -98); x.lineTo(66.5, -95); x.lineTo(66, -88); x.stroke();
    x.save(); x.translate(66, -88); x.rotate(.1); brushFill(x, 'M-3.4,-9 L3.4,-9 Q4.6,-9 4.6,-7.6 L4.6,7.6 Q4.6,9 3.4,9 L-3.4,9 Q-4.6,9 -4.6,7.6 L-4.6,-7.6 Q-4.6,-9 -3.4,-9 Z', '#f4f1ea', {box:[-5, -9, 5, 9], seed:61, dir:90}); x.restore();
    /* Seil-Schlinge mit Pinsel */
    x.lineWidth = 1.4; x.strokeStyle = '#2fb3b0'; x.beginPath(); x.moveTo(-1, -62); x.quadraticCurveTo(-12, -30, -6, -14); x.stroke(); brush(x, -6, -14, 6);
    /* Beine (nach links ausgestreckt) + Stiefel */
    brushFill(x, 'M-12,-52 C-20,-48 -32,-40 -44,-35 C-54,-31 -64,-26 -72,-23 L-70,-15 C-62,-18 -52,-22 -43,-26 C-32,-31 -20,-36 -6,-41 Z', JEANS, {box:[-72, -52, -6, -15], seed:62, dir:155, folds:[['M-40,-33 C-46,-30 -52,-27 -58,-25', -.45, .9], ['M-24,-44 L-30,-40', .5, 1.2]]});
    brushFill(x, 'M-8,-44 C-18,-38 -30,-31 -40,-25 C-50,-19 -58,-12 -64,-8 L-60,-1 C-53,-5 -45,-11 -36,-16 C-26,-22 -14,-28 -2,-33 Z', hx(JEANS, -.12), {box:[-64, -44, -2, -1], seed:63, dir:150, folds:[['M-36,-22 C-42,-18 -48,-14 -54,-10', -.45, .9]]});
    brushFill(x, 'M-72,-24 L-80,-22 C-83,-20 -83,-15 -80,-14 L-70,-15 Z', BOOT, {box:[-83, -24, -70, -14], seed:64, dir:90, folds:[['M-79,-23 L-78,-16', .5, .8]]});
    brushFill(x, 'M-64,-9 L-73,-6 C-76,-4 -75,0 -72,0.5 L-60,-1 Z', '#5a3a24', {box:[-76, -9, -60, 1], seed:65, dir:0, folds:[['M-73,-1 L-61,-2', .5, .8]]});
    /* Werkzeugtasche + Eimer an der Hüfte */
    pail(x, -40, -40, 15, 17, '#f2b31c', 66);
    brushFill(x, 'M-26,-55 L-12,-55 L-11,-30 C-15,-27 -22,-27 -26,-30 Z', LEATHER, {box:[-26, -55, -11, -27], seed:67, dir:90, folds:[['M-25,-47 L-12,-47', -.5, .9], ['M-23,-52 L-23,-31', .45, 1]]});
    /* Oberkörper (Shirt in Figurfarbe) */
    brushFill(x, 'M-16,-80 C-9,-84 4,-85 12.5,-82 C15.5,-75 14.5,-62 10.5,-51 C5,-46.5 -5,-45.5 -13,-48 C-17,-58 -18.5,-70 -16,-80 Z', c,
      {box:[-18, -85, 15, -45], seed:68, dir:-30, folds:[['M-10,-76 C-8,-68 -8,-60 -10,-52', -.45, 1], ['M6,-78 C8,-70 8,-62 6,-54', -.45, 1], ['M-16,-74 C-12,-72 -8,-72 -4,-74', .55, 1.4]]});
    /* Gurtzeug */
    x.lineCap = 'round';
    [['M-15,-81 C-8,-70 0,-60 6,-50', 2.6], ['M12,-82 C6,-70 -2,-60 -10,-50', 2.6], ['M-18,-52 C-8,-49 4,-48 14,-50', 3.2]].forEach(([d, w]) => { x.lineWidth = w; x.strokeStyle = '#f0a21c'; x.stroke(pth(d)); if (!FIGFLAT) { x.lineWidth = w*.35; x.strokeStyle = 'rgba(255,255,255,.4)'; x.stroke(pth(d)); } });
    x.lineWidth = 1.2; x.strokeStyle = '#cfcfcf'; x.stroke(pth(ell(-1, -62, 2.4, 2.4)));
    /* Arme */
    brushFill(x, 'M10,-82 C16,-84 21,-82 23,-78 L25,-88 C26,-91 29,-91 29.5,-88 L27,-75 C25,-71 20,-71 16,-74 C13,-76 11,-79 10,-82 Z', SKIN, {box:[10, -91, 30, -71], seed:69, dir:-60});
    brushFill(x, 'M10,-82 C14,-84 18,-83 20,-80 L17,-74 C14,-75 11,-78 10,-82 Z', c, {box:[10, -84, 20, -74], seed:70, dir:0});
    brushFill(x, ell(23.5, -89, 3, 2.6), '#6a6a6a', {box:[20, -92, 27, -86], seed:71, dir:0});
    brushFill(x, 'M-18,-78 C-24,-74 -27,-68 -26,-63 C-22,-60 -17,-61 -13,-64 L-14,-68 C-17,-67 -20,-67 -20,-69 C-19,-72 -16,-75 -14,-77 Z', SKIN, {box:[-27, -78, -13, -60], seed:72, dir:60});
    brushFill(x, 'M-18,-80 C-22,-78 -24,-75 -23,-72 L-17,-70 C-16,-74 -15,-77 -13,-79 Z', c, {box:[-24, -80, -13, -70], seed:73, dir:0});
    /* Kopf, Helm, Karabiner */
    brushFill(x, ell(1.5, -89.5, 6.4, 6.4), SKIN, {box:[-5, -96, 8, -83], seed:74, dir:40});
    brushFill(x, 'M-4.6,-91 C-4.2,-94 -1.5,-95.5 1,-95.2 C-1,-93 -2,-90.5 -2.4,-87.5 C-3.6,-87.6 -4.6,-89 -4.6,-91 Z', HAIR, {box:[-5, -96, 1, -87], seed:75, dir:90});
    brushFill(x, 'M-6,-92 C-6,-100 0,-104 5,-103.5 C10,-103 13,-99 13,-93 Z', HELM, {box:[-6, -104, 13, -92], seed:76, dir:-40, folds:[['M4,-103 C5,-99 5,-96 5,-92.5', -.35, 1.1]]});
    brushFill(x, 'M-9,-92.5 C-1,-94.5 9,-94.5 16,-92 C17,-90 15.5,-88.5 13.5,-89 C7,-91 -1,-91.5 -8,-90.5 Z', hx(HELM, -.08), {box:[-9, -95, 17, -88], seed:77, dir:5});
    x.lineWidth = 1.2; x.strokeStyle = '#e8e8e8'; x.stroke(pth(ell(0, -108.5, 2.2, 3.4)));
  }
};

/* ---------- weitere gemalte Figuren (für die Film- & Serien-Vorlagen) ---------- */
const DARKP = '#2f2f36';
Object.assign(PAINTED, {
  /* Mann im Trenchcoat mit Hut und Koffer, seitlich nach rechts */
  mantel(x, c) {
    brushFill(x, 'M-3,-30 L1.5,-30 L-3.5,-3 L-8,-3 Z', DARKP, {box:[-8, -30, 2, -3], seed:101, dir:100});
    brushFill(x, 'M2,-30 L6.5,-30 L10.5,-3 L6,-3 Z', hx(DARKP, -.15), {box:[2, -30, 11, -3], seed:102, dir:80});
    brushFill(x, ell(-7.5, -1.8, 4.2, 1.9), BOOT, {box:[-12, -4, -3, 0], seed:103, dir:0}); brushFill(x, ell(9.5, -1.8, 4.2, 1.9), BOOT, {box:[5, -4, 14, 0], seed:104, dir:0});
    brushFill(x, 'M-8,-80 C-2,-83.5 6,-83.5 9,-80 C11,-65 12,-45 15.5,-27 C8,-24 -6,-24 -12.5,-27 C-10.5,-45 -10,-65 -8,-80 Z', c,
      {box:[-13, -84, 16, -24], seed:105, dir:95, folds:[['M-2,-75 C-2,-60 -3,-45 -5,-28', -.45, 1], ['M6,-74 C7,-60 9,-45 11,-29', -.45, 1], ['M-9.5,-55 L11,-55', -.55, 1.8], ['M-7,-76 C-7,-65 -7,-50 -8,-35', .5, 1.2]]});
    brushFill(x, 'M-5,-82 L3,-82 L5,-74 L-1,-77 L-6,-74 Z', hx(c, -.15), {box:[-6, -82, 5, -74], seed:106, dir:0});
    brushFill(x, 'M5,-78 C9.5,-70 10.5,-60 8.5,-50 L4.5,-50 C5.5,-60 4.5,-70 2,-77 Z', hx(c, -.06), {box:[2, -78, 11, -50], seed:107, dir:95});
    brushFill(x, ell(6.5, -48, 2.2, 2.4), SKIN, {box:[4, -51, 9, -45], seed:108, dir:0});
    brushFill(x, 'M2,-46 L14,-46 Q15,-46 15,-45 L15,-36 Q15,-35 14,-35 L2,-35 Q1,-35 1,-36 L1,-45 Q1,-46 2,-46 Z', LEATHER, {box:[1, -46, 15, -35], seed:109, dir:0, folds:[['M1.5,-42 L14.5,-42', -.5, .8]]});
    brushFill(x, ell(1.5, -88, 5.6, 6.2), SKIN, {box:[-4, -95, 7, -82], seed:110, dir:60});
    brushFill(x, ell(1.5, -92.5, 10, 2), '#3a3a40', {box:[-9, -95, 12, -90], seed:111, dir:0});
    brushFill(x, 'M-4.5,-92.5 C-4.5,-99.5 7.5,-99.5 7.5,-92.5 Z', '#44444c', {box:[-5, -100, 8, -92], seed:112, dir:0, folds:[['M-4,-94 L7,-94', -.5, 1.2]]});
  },
  /* Gestalt im langen Umhang mit Fellkragen und Speer */
  waechter(x, c) {
    x.lineCap = 'round'; x.lineWidth = 1.6; x.strokeStyle = '#7a5a3a'; x.beginPath(); x.moveTo(13, -2); x.lineTo(13, -96); x.stroke();
    brushFill(x, 'M13,-104 L15.5,-96 L10.5,-96 Z', '#c9ccd1', {box:[10, -104, 16, -96], seed:121, dir:90});
    brushFill(x, ell(-5, -1.5, 3.5, 1.6), BOOT, {box:[-9, -3, -1, 0], seed:122, dir:0}); brushFill(x, ell(5, -1.5, 3.5, 1.6), BOOT, {box:[1, -3, 9, 0], seed:123, dir:0});
    brushFill(x, 'M-6,-82 C-12,-70 -16,-40 -18.5,-2.5 L18.5,-2.5 C16,-40 12,-70 6,-82 Z', c,
      {box:[-19, -82, 19, -2], seed:124, dir:92, folds:[['M-4,-70 C-6,-50 -8,-30 -10,-4', -.5, 1], ['M4,-70 C6,-50 8,-30 9,-4', -.5, 1], ['M-10,-60 C-12,-40 -14,-20 -15,-4', .5, 1.2], ['M0,-72 L0,-4', -.4, .8]]});
    brushFill(x, ell(14, -50, 2.2, 2.4), SKIN, {box:[11, -53, 17, -47], seed:125, dir:0});
    brushFill(x, ell(0, -81, 11, 4.4), '#6a5440', {box:[-11, -86, 11, -76], seed:126, dir:90, edge:.4});
    brushFill(x, ell(0, -88.5, 5.6, 6.2), SKIN, {box:[-6, -95, 6, -82], seed:127, dir:60});
    brushFill(x, 'M-5.6,-87 C-5.6,-84 -3,-82 0,-82 C3,-82 5.6,-84 5.6,-87 C3,-85.5 -3,-85.5 -5.6,-87 Z', '#3a2618', {box:[-6, -88, 6, -82], seed:128, dir:90});
    brushFill(x, 'M-7.2,-86 C-8,-96 8,-96 7.2,-86 C5,-92 -5,-92 -7.2,-86 Z', hx(c, -.1), {box:[-8, -96, 8, -86], seed:129, dir:0});
  },
  /* Koch in weißer Jacke mit Schürze, trägt einen Teller */
  koch(x, c) {
    brushFill(x, 'M-7,-42 L-1,-42 L-2,-3 L-7,-3 Z', DARKP, {box:[-7, -42, -1, -3], seed:131, dir:92});
    brushFill(x, 'M1,-42 L7,-42 L7,-3 L2,-3 Z', hx(DARKP, -.12), {box:[1, -42, 7, -3], seed:132, dir:88});
    brushFill(x, ell(-5, -1.6, 3.6, 1.7), BOOT, {box:[-9, -3, -1, 0], seed:133, dir:0}); brushFill(x, ell(5.5, -1.6, 3.6, 1.7), BOOT, {box:[2, -3, 10, 0], seed:134, dir:0});
    brushFill(x, 'M-11,-78 C-5,-81.5 5,-81.5 11,-78 L12.5,-41 L-12.5,-41 Z', '#f4f1ea', {box:[-13, -82, 13, -41], seed:135, dir:95, folds:[['M-3,-78 L-2,-42', -.25, .8], ['M-8,-72 C-9,-62 -9,-52 -9,-43', -.3, .9]]});
    [-3.5, 3.5].forEach(bx => [-74, -68, -62].forEach(by => { x.fillStyle = '#9a9a9a'; x.beginPath(); x.arc(bx, by, .9, 0, 7); x.fill(); }));
    brushFill(x, 'M-9.5,-58 L9.5,-58 L10.5,-24 L-10.5,-24 Z', c, {box:[-11, -58, 11, -24], seed:136, dir:90, folds:[['M-3,-55 L-4,-26', -.45, .9], ['M4,-55 L5,-26', -.45, .9]]});
    x.lineWidth = 1; x.strokeStyle = hx(c, -.3); x.beginPath(); x.moveTo(-9.5, -58); x.lineTo(-6, -76); x.moveTo(9.5, -58); x.lineTo(6, -76); x.stroke();
    brushFill(x, 'M-11,-77 C-14,-70 -15,-60 -14,-50 L-10.5,-50 C-11,-58 -10,-68 -8,-75 Z', '#f4f1ea', {box:[-15, -77, -8, -50], seed:137, dir:95});
    brushFill(x, ell(-12.3, -48.5, 2.2, 2.4), SKIN, {box:[-15, -51, -10, -46], seed:138, dir:0});
    brushFill(x, 'M10,-77 L15,-75 L22,-83 L19,-86 L13,-80 Z', '#ece8df', {box:[10, -86, 22, -75], seed:139, dir:-50});
    brushFill(x, ell(21.5, -86, 2.2, 2.2), SKIN, {box:[19, -89, 24, -84], seed:140, dir:0});
    brushFill(x, ell(24, -88.5, 9, 1.8), '#f7f4ee', {box:[15, -91, 33, -86], seed:141, dir:0}); brushFill(x, ell(24, -89.8, 4, 1.6), '#c0603a', {box:[20, -92, 28, -88], seed:142, dir:0});
    brushFill(x, ell(0, -87, 5.8, 6.4), SKIN, {box:[-6, -94, 6, -80], seed:143, dir:60});
    brushFill(x, 'M-5.8,-88 C-6.5,-95.5 6.5,-95.5 5.8,-88 C3.5,-91.5 -3.5,-91.5 -5.8,-88 Z', '#3a2618', {box:[-7, -96, 7, -88], seed:144, dir:0});
  },
  /* Besenflieger mit Umhang und gestreiftem Schal, fliegt nach rechts */
  besen(x, c) {
    brushFill(x, 'M-29,-43 L-45,-51 L-48,-41 L-46,-31 L-29,-36 Z', '#c9a45a', {box:[-48, -51, -29, -31], seed:151, dir:180, folds:[['M-30,-41 L-46,-46', -.4, .7], ['M-30,-38 L-46,-36', -.4, .7]]});
    x.lineCap = 'round'; x.lineWidth = 2.2; x.strokeStyle = '#7a5a3a'; x.beginPath(); x.moveTo(-31, -39.5); x.lineTo(34, -50); x.stroke();
    brushFill(x, 'M-12,-46 L-28,-38 L-30,-32 L-10,-40 Z', c, {box:[-30, -46, -10, -32], seed:152, dir:160});
    brushFill(x, 'M-2,-47 L7,-37 L5,-33 L-6,-42 Z', DARKP, {box:[-6, -47, 7, -33], seed:153, dir:50}); brushFill(x, ell(7, -34, 3, 1.8), BOOT, {box:[4, -36, 10, -32], seed:154, dir:0});
    brushFill(x, 'M-10,-76 C-2,-79 6,-77 8,-71 L6,-46 C0,-43 -10,-43 -14,-47 Z', c, {box:[-14, -79, 8, -43], seed:155, dir:110, folds:[['M-4,-72 L-6,-48', -.45, 1], ['M-9,-72 C-10,-62 -11,-54 -12,-48', .5, 1.2]]});
    brushFill(x, 'M4,-71 L16,-53 L13,-51 L1,-66 Z', hx(c, -.08), {box:[1, -71, 16, -51], seed:156, dir:55}); brushFill(x, ell(15, -51.5, 2.2, 2.2), SKIN, {box:[12, -54, 18, -49], seed:157, dir:0});
    brushFill(x, 'M-4,-77 L-26,-84 L-24,-78 L-4,-72 Z', '#f6c21c', {box:[-26, -84, -4, -72], seed:158, dir:160, folds:[['M-10,-78 L-11,-74', -.6, 2], ['M-17,-80 L-18,-76', -.6, 2]]});
    brushFill(x, ell(4, -82.5, 5.6, 6.2), SKIN, {box:[-2, -89, 10, -76], seed:159, dir:60});
    brushFill(x, 'M-2,-83 C-3,-90 4,-92 9,-88 C7,-87 5,-86.5 3,-87 C1,-85 -1,-84 -2,-83 Z', '#3a2618', {box:[-3, -92, 9, -83], seed:160, dir:150});
  },
  /* Fallschirmspringer: Schirm oben, Leinen, Springer hängt darunter */
  fallschirm(x, c) {
    const uni = '#5d6440';
    x.lineWidth = .5; x.strokeStyle = '#4a4a40'; x.beginPath(); [[-40,-70],[-20,-70],[-7,-71],[7,-71],[20,-70],[40,-70]].forEach(p => { x.moveTo(p[0], p[1]); x.lineTo(p[0] < 0 ? -3 : 3, -34); }); x.stroke();
    brushFill(x, 'M-41,-70 C-39,-99 39,-99 41,-70 C33,-74 24,-73 18,-70 C11,-73.5 -11,-73.5 -18,-70 C-24,-73 -33,-74 -41,-70 Z', c,
      {box:[-41, -99, 41, -69], seed:171, dir:0, folds:[['M-20,-70 C-20,-82 -14,-92 -4,-96', -.4, .9], ['M20,-70 C20,-82 14,-92 4,-96', -.4, .9], ['M0,-72 L0,-97', -.35, .8], ['M-30,-80 C-26,-90 -16,-95 -8,-96', .5, 1.3]]});
    brushFill(x, 'M-4,-34 L-9,-46 L-6.5,-47 L-2,-37 Z', uni, {box:[-9, -47, -2, -34], seed:172, dir:60}); brushFill(x, 'M4,-34 L9,-46 L6.5,-47 L2,-37 Z', uni, {box:[2, -47, 9, -34], seed:173, dir:120});
    brushFill(x, 'M-5,-34 L5,-34 L6,-16 L-6,-16 Z', uni, {box:[-6, -34, 6, -16], seed:174, dir:90, folds:[['M-5,-26 L5,-26', -.5, 1.2]]});
    brushFill(x, 'M-5.5,-16 L-1,-16 L-2,-3 L-6,-3 Z', hx(uni, -.08), {box:[-6, -16, -1, -3], seed:175, dir:92}); brushFill(x, 'M1,-16 L5.5,-16 L6,-3 L2,-3 Z', hx(uni, -.16), {box:[1, -16, 6, -3], seed:176, dir:88});
    brushFill(x, ell(-4, -1.6, 3, 1.6), BOOT, {box:[-7, -3, -1, 0], seed:177, dir:0}); brushFill(x, ell(4.5, -1.6, 3, 1.6), BOOT, {box:[1, -3, 8, 0], seed:178, dir:0});
    brushFill(x, ell(0, -37.5, 3.6, 3.8), SKIN, {box:[-4, -42, 4, -34], seed:179, dir:0});
    brushFill(x, 'M-4.6,-38 C-4.6,-44 4.6,-44 4.6,-38 Z', '#4a5230', {box:[-5, -44, 5, -38], seed:180, dir:0});
  },
  /* Retro-Rakete mit Flossen und Flamme, fliegt schräg nach rechts oben */
  rakete(x, c) {
    x.save(); x.translate(0, -48); x.rotate(-.65);
    brushFill(x, 'M-46,0 L-64,-7 L-59,0 L-64,7 Z', '#ffc61a', {box:[-64, -7, -46, 7], seed:191, dir:0}); brushFill(x, 'M-46,0 L-56,-3.5 L-53,0 L-56,3.5 Z', '#ff4d12', {box:[-56, -4, -46, 4], seed:192, dir:0});
    brushFill(x, 'M-36,-4 L-50,-20 L-24,-8 Z', hx(c, -.25), {box:[-50, -20, -24, -4], seed:193, dir:0}); brushFill(x, 'M-36,4 L-50,20 L-24,8 Z', hx(c, -.3), {box:[-50, 4, -24, 20], seed:194, dir:0});
    brushFill(x, 'M-46,0 C-40,-12 10,-15 30,-8 C40,-4 46,-1 50,0 C46,1 40,4 30,8 C10,15 -40,12 -46,0 Z', c, {box:[-46, -15, 50, 15], seed:195, dir:0, folds:[['M-30,-8 C0,-12 20,-10 36,-5', .55, 1.6], ['M-10,-12 L-12,12', -.5, 1.1]]});
    brushFill(x, ell(18, -1, 6, 6), '#c9ccd1', {box:[12, -7, 24, 5], seed:196, dir:0}); brushFill(x, ell(18, -1, 4.2, 4.2), '#9fdcef', {box:[14, -5, 22, 3], seed:197, dir:-45});
    brushFill(x, 'M-36,-4 L-24,-8 L-24,8 L-36,4 Z', hx(c, -.35), {box:[-36, -8, -24, 8], seed:198, dir:90});
    x.restore();
  },
  /* Paintball-Spieler, kniend mit Maske und Markierer */
  paintball(x, c) {
    const pants = '#3d3f4a';
    brushFill(x, 'M-6,-31 L2,-31 L-9,-13 L-15,-5 L-21,-7 L-14,-17 Z', hx(pants, -.1), {box:[-21, -31, 2, -5], seed:201, dir:120});
    brushFill(x, 'M-23,-8 L-14,-6 L-14,-2 L-24,-3 Z', BOOT, {box:[-24, -8, -14, -2], seed:202, dir:0});
    brushFill(x, 'M1,-31 L10,-31 L14.5,-14 L14.5,-3 L8.5,-3 L8.5,-14 Z', pants, {box:[1, -31, 15, -3], seed:203, dir:80});
    brushFill(x, 'M7.5,-4 L17.5,-4 C19,-2.5 18.5,-.5 17,0 L7.5,0 Z', BOOT, {box:[7, -4, 19, 0], seed:204, dir:0});
    brushFill(x, 'M-8,-62 C-2,-66.5 8,-64.5 10.5,-58 L10.5,-30 L-7,-30 Z', c, {box:[-8, -66, 11, -30], seed:205, dir:-20, folds:[['M-2,-60 L-3,-33', -.45, 1], ['M-6,-58 C-6,-50 -6,-42 -6,-34', .5, 1.2]]});
    brushFill(x, ell(-2, -46, 3, 2.6), '#ff4d12', {box:[-5, -49, 1, -43], seed:206, dir:30});
    brushFill(x, 'M12,-54.5 L35,-54.5 L35,-50.5 L12,-50.5 Z', '#2a2a2a', {box:[12, -55, 35, -50], seed:207, dir:0}); brushFill(x, ell(20, -58.5, 3.4, 3.2), '#ffc61a', {box:[16, -62, 24, -55], seed:208, dir:0});
    brushFill(x, 'M5,-59 L22,-53 L21,-49 L4,-54 Z', hx(c, -.08), {box:[4, -59, 22, -49], seed:209, dir:20}); brushFill(x, ell(22.5, -51, 2.2, 2.2), SKIN, {box:[20, -54, 25, -48], seed:210, dir:0});
    brushFill(x, ell(2, -70, 6, 6.5), SKIN, {box:[-4, -77, 8, -63], seed:211, dir:60});
    brushFill(x, 'M-4,-72 C-4,-78 6,-79 9,-74 L9.5,-64 L4,-63.5 C1,-66 -3,-67 -4,-72 Z', '#2a2a2a', {box:[-4, -79, 10, -63], seed:212, dir:0});
    brushFill(x, 'M4,-73 L9.5,-73 L9.5,-68.5 L4,-68.5 Z', '#6fc3ef', {box:[4, -73, 10, -68], seed:213, dir:-45});
  }
});

/* ---------- Figuren von oben und Sport (für die Vorlagen nach Art der Originale) ---------- */
const splash = (x, pts) => { if (FIGFLAT) return; pts.forEach(([cx, cy, rx, ry]) => { x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); }); };
Object.assign(PAINTED, {
  /* Kraulschwimmer von oben, schwimmt nach oben; Badekappe in Figurfarbe */
  kraul(x, c) {
    splash(x, [[0, -82, 9, 4], [7, -100, 4, 2.5], [-5, -86, 3, 2], [4, -6, 4, 3], [-3, -3, 3, 2.4], [-10, -56, 3, 2]]);
    brushFill(x, 'M-4.5,-42 L-1,-42 L-2,-4 L-4.6,-4 Z', SKIN, {box:[-5, -42, -1, -4], seed:301, dir:90}); brushFill(x, 'M1,-42 L4.5,-42 L4,-8 L1.5,-8 Z', hx(SKIN, -.08), {box:[1, -42, 5, -8], seed:302, dir:90});
    brushFill(x, 'M-5.6,-48 L5.6,-48 L5,-39 L-5,-39 Z', '#23232a', {box:[-6, -48, 6, -39], seed:303, dir:0});
    brushFill(x, 'M-6.5,-72 C-8,-62 -6.5,-53 -5.6,-47 L5.6,-47 C6.5,-53 8,-62 6.5,-72 C3,-74 -3,-74 -6.5,-72 Z', SKIN, {box:[-8, -74, 8, -47], seed:304, dir:90, folds:[['M0,-71 L0,-50', -.35, .8]]});
    brushFill(x, 'M3,-71 L5,-100 L8.4,-100 L7.4,-71 Z', SKIN, {box:[3, -100, 9, -71], seed:305, dir:90});
    brushFill(x, 'M-6,-70 L-11,-55 L-8.6,-53.5 L-3.6,-67 Z', hx(SKIN, -.1), {box:[-11, -70, -3, -53], seed:306, dir:110});
    brushFill(x, ell(0, -77.5, 4.2, 5), c, {box:[-5, -83, 5, -72], seed:307, dir:0});
    brushFill(x, 'M-3.6,-79 L3.6,-79 L3.6,-77 L-3.6,-77 Z', '#2a2a2a', {box:[-4, -79, 4, -77], seed:308, dir:0});
  },
  /* Badegast im Schwimmreifen, von oben */
  reifen(x, c) {
    splash(x, [[0, -50, 26, 25]].map(p => p));
    brushFill(x, 'M-6,-38 L-2,-38 L-4,-14 L-7.5,-14 Z', SKIN, {box:[-8, -38, -2, -14], seed:311, dir:95}); brushFill(x, 'M2,-38 L6,-38 L7.5,-16 L4,-16 Z', hx(SKIN, -.08), {box:[2, -38, 8, -16], seed:312, dir:85});
    brushFill(x, ell(0, -54, 21, 21), c, {box:[-21, -75, 21, -33], seed:313, dir:0});
    if (!FIGFLAT) { x.save(); x.clip(pth(ell(0, -54, 21, 21))); x.fillStyle = '#f7f4ee'; [0, 1, 2, 3].forEach(i => { x.save(); x.translate(0, -54); x.rotate(i*Math.PI/2 + .4); x.fillRect(-3.5, -22, 7, 22); x.restore(); }); x.restore(); }
    brushFill(x, ell(0, -54, 11, 11), '#4fb9c9', {box:[-11, -65, 11, -43], seed:314, dir:90});
    brushFill(x, ell(0, -54, 7, 7.6), SKIN, {box:[-7, -62, 7, -46], seed:315, dir:90});
    brushFill(x, 'M-6,-58 L-17,-63 L-16,-66 L-5,-61 Z', SKIN, {box:[-17, -66, -5, -58], seed:316, dir:20}); brushFill(x, 'M6,-58 L17,-63 L16,-66 L5,-61 Z', SKIN, {box:[5, -66, 17, -58], seed:317, dir:160});
    brushFill(x, ell(0, -64, 4.6, 4.6), '#3a2618', {box:[-5, -69, 5, -59], seed:318, dir:0});
  },
  /* Tennisspieler in Weiß, Schläger erhoben */
  tennis(x, c) {
    brushFill(x, 'M-6,-40 L-1,-40 L-4,-3 L-8,-3 Z', SKIN, {box:[-8, -40, -1, -3], seed:321, dir:95}); brushFill(x, 'M1,-40 L6,-40 L9,-3 L5,-3 Z', hx(SKIN, -.08), {box:[1, -40, 9, -3], seed:322, dir:85});
    brushFill(x, ell(-6, -1.6, 3.6, 1.7), '#f4f1ea', {box:[-10, -3, -2, 0], seed:323, dir:0}); brushFill(x, ell(7.5, -1.6, 3.6, 1.7), '#f4f1ea', {box:[4, -3, 11, 0], seed:324, dir:0});
    brushFill(x, 'M-8,-48 L8,-48 L9,-36 L-9,-36 Z', '#f4f1ea', {box:[-9, -48, 9, -36], seed:325, dir:0});
    brushFill(x, 'M-8,-76 C-3,-79 4,-79 8,-76 L8,-47 L-8,-47 Z', c, {box:[-8, -79, 8, -47], seed:326, dir:95, folds:[['M-2,-74 L-2,-50', -.4, .9]]});
    brushFill(x, 'M7,-75 L16,-86 L18.5,-84 L10,-72 Z', SKIN, {box:[7, -86, 19, -72], seed:327, dir:-50});
    x.lineWidth = 1.6; x.strokeStyle = '#2a2a2a'; x.beginPath(); x.moveTo(17, -85); x.lineTo(22, -94); x.stroke(); x.lineWidth = 1.2; x.stroke(pth(ell(25, -100, 4.4, 6.4)));
    brushFill(x, 'M-7,-74 L-14,-62 L-12,-60 L-5,-70 Z', SKIN, {box:[-14, -74, -5, -60], seed:328, dir:60});
    brushFill(x, ell(-30, -96, 2, 2), '#e3e64a', {box:[-32, -98, -28, -94], seed:329, dir:0});
    brushFill(x, ell(0, -85, 5.6, 6.2), SKIN, {box:[-6, -92, 6, -79], seed:330, dir:60});
    brushFill(x, 'M-5.6,-87 C-5.6,-93 5.6,-93 5.6,-87 C3,-89 -3,-89 -5.6,-87 Z', '#3a2618', {box:[-6, -93, 6, -87], seed:331, dir:0});
    brushFill(x, 'M-6,-87.5 L6,-87.5 L6,-86 L-6,-86 Z', '#f4f1ea', {box:[-6, -88, 6, -86], seed:332, dir:0});
  },
  /* Klippenspringer im Flug, Kopf voraus nach rechts unten */
  springer(x, c) {
    x.save(); x.translate(0, -50); x.rotate(.45);
    brushFill(x, 'M-46,-3 L-20,-4 L-20,0 L-46,1 Z', SKIN, {box:[-46, -4, -20, 1], seed:341, dir:0}); brushFill(x, 'M-46,2 L-20,1 L-20,5 L-45,5.5 Z', hx(SKIN, -.1), {box:[-46, 1, -20, 6], seed:342, dir:0});
    brushFill(x, 'M-22,-5 L-12,-5.5 L-12,5.5 L-22,5 Z', c, {box:[-22, -6, -12, 6], seed:343, dir:90});
    brushFill(x, 'M-13,-6 C-2,-8 8,-7 14,-5 L14,5 C8,7 -2,8 -13,6 Z', SKIN, {box:[-13, -8, 14, 8], seed:344, dir:0, folds:[['M-8,-1 L10,-1', -.3, .8]]});
    brushFill(x, 'M12,-5 L40,-3 L40,-.5 L12,-1 Z', SKIN, {box:[12, -5, 40, 0], seed:345, dir:0}); brushFill(x, 'M12,1 L40,.5 L40,3 L12,5 Z', hx(SKIN, -.1), {box:[12, 0, 40, 5], seed:346, dir:0});
    brushFill(x, ell(19, 0, 5, 4.6), SKIN, {box:[14, -5, 24, 5], seed:347, dir:0}); brushFill(x, 'M15,-4 C18,-6 22,-5 23.5,-2 C21,-3 18,-3 15,-1 Z', '#3a2618', {box:[15, -6, 24, -1], seed:348, dir:0});
    x.restore();
  }
});

/* ---------- Tennis im Flug und Reisende (nach Art von 'Love Is In The Air' / 'High Road') ---------- */
Object.assign(PAINTED, {
  /* Hechtsprung nach rechts, waagerecht in der Luft; Figurfarbe = Shirt */
  hecht(x, c) {
    const SH = '#6b2230';
    brushFill(x, 'M-12,-55 L-36,-59 L-36,-53 L-12,-47 Z', SKIN, {box:[-36, -59, -12, -47], seed:351, dir:0}); brushFill(x, 'M-36,-59 L-56,-63 L-56,-58 L-36,-53 Z', hx(SKIN, -.06), {box:[-56, -63, -36, -53], seed:352, dir:0});
    brushFill(x, ell(-59, -61, 4.4, 3), '#f4f1ea', {box:[-63, -64, -55, -58], seed:353, dir:0});
    brushFill(x, 'M-10,-48 L-22,-30 L-17,-27 L-4,-44 Z', hx(SKIN, -.12), {box:[-22, -48, -4, -27], seed:354, dir:60}); brushFill(x, 'M-22,-30 L-28,-12 L-23,-11 L-17,-27 Z', hx(SKIN, -.16), {box:[-28, -30, -17, -11], seed:355, dir:75});
    brushFill(x, ell(-25.5, -9, 3.2, 4.6), '#e9e6df', {box:[-29, -14, -22, -4], seed:356, dir:90});
    brushFill(x, 'M-17,-57 C-8,-60 2,-58 4,-52 L2,-42 C-6,-40 -14,-43 -18,-47 Z', SH, {box:[-18, -60, 4, -40], seed:357, dir:0, folds:[['M-12,-52 L0,-48', -.35, .8]]});
    brushFill(x, 'M2,-58 C10,-63 20,-62 26,-56 L24,-46 C16,-43 8,-42 1,-45 Z', c, {box:[1, -63, 26, -42], seed:358, dir:10, folds:[['M6,-55 L20,-50', -.3, .9]]});
    brushFill(x, 'M8,-46 L14,-36 L18,-37 L13,-47 Z', hx(SKIN, -.1), {box:[8, -47, 18, -36], seed:359, dir:60});
    brushFill(x, 'M22,-57 L46,-54 L46,-50 L22,-51 Z', SKIN, {box:[22, -57, 46, -50], seed:360, dir:0}); brushFill(x, 'M39,-55 L43,-54.5 L43,-50.5 L39,-51 Z', '#f4f1ea', {box:[39, -55, 43, -50], seed:361, dir:0});
    brushFill(x, ell(28, -62, 5, 5.6), SKIN, {box:[23, -68, 33, -56], seed:362, dir:0});
    brushFill(x, 'M23,-63 C23,-70 32,-71 33.5,-65 L38,-64 L37.5,-62 L24,-62 Z', SH, {box:[23, -71, 38, -62], seed:363, dir:0});
    x.lineCap = 'round'; x.strokeStyle = '#26262c'; x.lineWidth = 2; x.beginPath(); x.moveTo(46, -52); x.lineTo(54, -52.5); x.stroke(); x.lineWidth = 1.5; x.stroke(pth(ell(62, -53, 8, 5.4)));
    if (!FIGFLAT) { x.lineWidth = .4; x.strokeStyle = 'rgba(40,40,46,.5)'; x.beginPath(); for (let i = -6; i <= 6; i += 3) { x.moveTo(62 + i, -57.5); x.lineTo(62 + i, -48.5); } for (let j = -3; j <= 3; j += 3) { x.moveTo(55, -53 + j); x.lineTo(69, -53 + j); } x.stroke(); }
    brushFill(x, ell(78, -44, 2.2, 2.2), '#d8d83c', {box:[75, -47, 81, -41], seed:364, dir:0});
  },
  /* Aufschlag im Sprung, von hinten; Figurfarbe = Kleid */
  aufschlag(x, c) {
    brushFill(x, 'M-5,-42 L-1,-42 L-8,-5 L-11,-6 Z', SKIN, {box:[-11, -42, -1, -5], seed:371, dir:100}); brushFill(x, 'M1,-42 L5,-42 L10,-6 L7,-5 Z', hx(SKIN, -.1), {box:[1, -42, 10, -5], seed:372, dir:80});
    brushFill(x, ell(-10, -3.5, 2.2, 3), '#eef0f2', {box:[-12, -7, -8, 0], seed:373, dir:90}); brushFill(x, ell(9, -3.5, 2.2, 3), '#eef0f2', {box:[7, -7, 11, 0], seed:374, dir:90});
    brushFill(x, 'M-8,-51 L8,-51 L11.5,-38 L-11.5,-38 Z', c, {box:[-12, -51, 12, -38], seed:375, dir:90, folds:[['M-3,-50 L-5,-39', -.3, .8], ['M4,-50 L6,-39', -.3, .8]]});
    brushFill(x, 'M-7,-68 C-3,-70 3,-70 7,-68 L8,-50 L-8,-50 Z', hx(c, .12), {box:[-8, -70, 8, -50], seed:376, dir:95});
    brushFill(x, 'M-6,-67 L-11,-56 L-8,-55 L-4,-65 Z', SKIN, {box:[-11, -67, -4, -55], seed:377, dir:60});
    brushFill(x, 'M4,-68 L9,-91 L12,-90 L7,-67 Z', SKIN, {box:[4, -91, 12, -67], seed:378, dir:80});
    brushFill(x, ell(0, -75, 4.5, 5.2), '#d9b77a', {box:[-5, -80, 5, -70], seed:379, dir:90}); brushFill(x, ell(-1.5, -80.5, 2.6, 2.4), hx('#d9b77a', -.12), {box:[-4, -83, 1, -78], seed:380, dir:0});
    x.lineCap = 'round'; x.strokeStyle = '#26262c'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(11, -91); x.lineTo(11.6, -97); x.stroke(); x.lineWidth = 1.2; x.stroke(pth(ell(12, -103, 3.8, 6)));
  },
  /* Reisende mit Rollkoffer, läuft nach rechts; Figurfarbe = Jacke */
  koffer(x, c) {
    const PA = '#2b2f3a';
    x.lineCap = 'round'; x.strokeStyle = '#3a3d44'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-14.5, -51); x.lineTo(-21, -41); x.stroke();
    brushFill(x, 'M-31,-41 C-31,-43 -14,-43 -14,-41 L-14,-6 C-14,-4 -31,-4 -31,-6 Z', '#b9bcc2', {box:[-31, -43, -14, -4], seed:381, dir:90, folds:[['M-26,-40 L-26,-7', -.25, .8], ['M-19,-40 L-19,-7', -.25, .8]]});
    brushFill(x, ell(-28, -2.6, 1.8, 1.8), '#222', {box:[-30, -5, -26, -1], seed:382, dir:0}); brushFill(x, ell(-17, -2.6, 1.8, 1.8), '#222', {box:[-19, -5, -15, -1], seed:383, dir:0});
    brushFill(x, 'M-3,-45 L2,-45 L-6,-3 L-10,-3 Z', hx(PA, -.1), {box:[-10, -45, 2, -3], seed:384, dir:100}); brushFill(x, 'M-1,-45 L4,-45 L11,-3 L7,-3 Z', PA, {box:[-1, -45, 11, -3], seed:385, dir:80});
    brushFill(x, 'M-11,-3 L-5,-3 L-5,-.5 L-12,-.5 Z', '#1d1d22', {box:[-12, -3, -5, 0], seed:386, dir:0}); brushFill(x, 'M6,-3 L13,-3 L13,-.5 L6,-.5 Z', '#1d1d22', {box:[6, -3, 13, 0], seed:387, dir:0});
    brushFill(x, 'M-7,-72 C-2,-75 5,-74 7,-70 L8,-44 L-7,-44 Z', c, {box:[-7, -75, 8, -44], seed:388, dir:95, folds:[['M0,-72 L1,-46', -.3, .8]]});
    brushFill(x, 'M-4,-69 L-16,-52 L-13,-50 L-1,-64 Z', hx(c, -.1), {box:[-16, -69, -1, -50], seed:389, dir:50});
    brushFill(x, ell(1, -80, 5, 5.8), SKIN, {box:[-4, -86, 6, -74], seed:390, dir:90});
    brushFill(x, 'M-4.6,-81 C-4.6,-88 6,-88 6,-82 C3,-84 -1,-84 -4.6,-81 Z', '#2a1d14', {box:[-5, -88, 6, -81], seed:391, dir:0}); brushFill(x, ell(-5.5, -79, 2, 3.2), '#2a1d14', {box:[-8, -83, -3, -76], seed:392, dir:90});
  }
});
