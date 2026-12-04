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
