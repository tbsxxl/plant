/* Impasto-Skizzenbuch – Render-Engine: Höhenkarte mit Licht, Figuren, Beschriftung */
'use strict';

/* ---------- Spachtel-Schwünge: die ganze Leinwand mit breiten, bogenförmigen Spachtelzügen bedecken (wie die Originale) ---------- */
function swathes(d) {
  if (d.tex === 'zug') { /* lange, ruhige Züge quer über die ganze Breite, wie bei 'Love Is In The Air' */
    const r = rng((d.seed|0)*5 + 1), out = [], toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
    for (let y = -1.5; y < d.h + 2; y += 2.6 + r()*1.2) { const x0 = r() < .3 ? .5 + r()*3 : -4, tilt = (r() - .5)*.6, w = 4 + r()*1.8;
      out.push({k:'s', pts:[[x0, y], [x0 + (d.w - x0)*.5, y + tilt*.5 + (r() - .5)*.4], [d.w + 4, y + tilt]], w, color:toHex(mix(d.bg, (r() - .5)*.035)), seed:(r()*1e9)|0}); }
    return out; }
  if (d.tex !== 'schwung') return [];
  const r = rng((d.seed|0)*7 + 3), out = [], n = Math.min(150, Math.round(d.w*d.h/28)), toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
  for (let i = 0; i < n; i++) {
    const cx = -3 + r()*(d.w + 6), cy = -3 + r()*(d.h + 6), ang = -.55 + (r() - .5)*1.3, L = 6 + r()*12, w = 3 + r()*4.5, bend = (r() - .5)*.7, pts = [];
    for (let t = 0; t <= 6; t++) { const tt = t/6 - .5, al = tt*L, off = bend*L*(tt*tt - .25); pts.push([cx + Math.cos(ang)*al - Math.sin(ang)*off, cy + Math.sin(ang)*al + Math.cos(ang)*off]); }
    out.push({k:'s', pts, w, color:toHex(mix(d.bg, (r() - .5)*.09)), seed:(r()*1e9)|0});
  }
  return out;
}

/* ---------- Farbrelief: Höhenkarte + Licht ---------- */
function paint(d, M, excl, vp) {
  /* vp = [ox, oy, w, h]: nur dieser Ausschnitt (in Pixeln des ganzen Bildes) – für scharfen Zoom */
  const k = M / d.w, FW = Math.max(2, Math.round(M)), FH = Math.max(2, Math.round(d.h * k)), ox = vp ? vp[0] : 0, oy = vp ? vp[1] : 0, W = vp ? vp[2] : FW, H = vp ? vp[3] : FH, N = W * H;
  const h = new Float32Array(N), R = new Float32Array(N), G = new Float32Array(N), B = new Float32Array(N);
  const r = rng(d.seed), bands = [], RI = d.tex === 'rillen' || d.tex === 'schwung' || d.tex === 'zug'; let x0 = -2;
  /* RI = „Feine Rillen“: wenige breite, flache Bahnen mit Kante, dazu feine senkrechte Spachtelrillen */
  while (x0 < d.w + 3) { const bw = RI ? 6 + r()*8 : 2.6 + r()*3.6; bands.push({x0, x1:x0+bw, col:mix(d.bg,(r()-.5)*(RI ? .05 : .1)), fr:[.35+r()*.5,1.1+r()*1.2,2.6+r()*1.6], am:RI ? [.012+r()*.01,.006+r()*.006,.003] : [.05+r()*.05,.02+r()*.02,.008+r()*.008], ph:[r()*6,r()*6,r()*6,r()*6], dome:RI ? .03+r()*.05 : .12+r()*.22}); x0 += bw; }
  const w1 = r()*6, w2 = r()*6, edge = RI ? .17 : .09, wob = RI ? .35 : 1;
  for (let y = 0; y < H; y++) { const yc = (y + oy)/k, off = (Math.sin(yc*.21+w1)*.35 + Math.sin(yc*.07+w2)*.6)*wob; let bi = 0;
    for (let x = 0; x < W; x++) { const xc = (x + ox)/k + off; while (bi < bands.length-1 && xc > bands[bi].x1) bi++; const b = bands[bi], lx = xc - b.x0, u = lx/(b.x1-b.x0);
      let hc = .3 + b.dome*Math.sin(Math.PI*Math.min(1,Math.max(0,u))) + edge*gs((1-u)/.1);
      if (d.tex === 'rillen') hc += .013*Math.sin(xc*15.7 + Math.sin(yc*.9+b.ph[3])*1.6) + .006*Math.sin(xc*39 + b.ph[2] + yc*.15);
      hc += b.am[0]*Math.sin(lx*b.fr[0]*6.283+b.ph[0]+yc*.05) + b.am[1]*Math.sin(lx*b.fr[1]*6.283+b.ph[1]) + b.am[2]*Math.sin(lx*b.fr[2]*6.283+b.ph[2]+Math.sin(yc*.8)*.5) + .03*Math.sin(yc*1.7+b.ph[3]);
      const i = y*W + x, v = 1 + (u-.5)*.03; h[i] = hc*k; R[i] = b.col[0]*v; G[i] = b.col[1]*v; B[i] = b.col[2]*v; } }
  const SQ = d.tex === 'schwung', ZG = d.tex === 'zug'; /* bei Spachtel-Schwüngen auch die Motivstriche gerade abgesetzt, wie bei den Originalen */
  const stroke = (st, base) => { if (st.pts.length < 2) return;
    const P = st.pts.map(p => [p[0]*k - ox, p[1]*k - oy]), hw = st.w*k/2, rim = base ? 0 : Math.max(3, (.35 + st.w*.05)*k), pad = hw*1.25 + rim + 2, cum = [0]; for (let j = 1; j < P.length; j++) cum.push(cum[j-1] + Math.hypot(P[j][0]-P[j-1][0], P[j][1]-P[j-1][1]));
    const L = cum[cum.length-1] || 1; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; P.forEach(p => { bx0 = Math.min(bx0,p[0]); by0 = Math.min(by0,p[1]); bx1 = Math.max(bx1,p[0]); by1 = Math.max(by1,p[1]); });
    bx0 = Math.max(0, Math.floor(bx0-pad)); by0 = Math.max(0, Math.floor(by0-pad)); bx1 = Math.min(W-1, Math.ceil(bx1+pad)); by1 = Math.min(H-1, Math.ceil(by1+pad)); if (bx1 < bx0 || by1 < by0) return;
    const bw = bx1-bx0+1, bh = by1-by0+1, dist = new Float32Array(bw*bh).fill(1e9), sA = new Float32Array(bw*bh), uS = new Int8Array(bw*bh), cA = new Uint8Array(bw*bh);
    for (let j = 0; j < P.length-1; j++) { const a = P[j], b = P[j+1], dx = b[0]-a[0], dy = b[1]-a[1], l2 = dx*dx + dy*dy || 1e-6, sl = Math.sqrt(l2);
      const sx0 = Math.max(bx0, Math.floor(Math.min(a[0],b[0])-pad)), sx1 = Math.min(bx1, Math.ceil(Math.max(a[0],b[0])+pad)), sy0 = Math.max(by0, Math.floor(Math.min(a[1],b[1])-pad)), sy1 = Math.min(by1, Math.ceil(Math.max(a[1],b[1])+pad));
      for (let y = sy0; y <= sy1; y++) for (let x = sx0; x <= sx1; x++) { let t = ((x-a[0])*dx + (y-a[1])*dy)/l2; const cp = (j === 0 && t < 0) || (j === P.length-2 && t > 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const dd = Math.hypot(x-a[0]-t*dx, y-a[1]-t*dy), q = (y-by0)*bw + x-bx0;
        if (dd < dist[q]) { dist[q] = dd; sA[q] = cum[j] + t*sl; cA[q] = cp ? 1 : 0; uS[q] = (dx*(y-a[1]) - dy*(x-a[0])) >= 0 ? 1 : -1; } } }
    const rr = rng(st.seed || 7), p1 = rr()*6, p2 = rr()*6, p3 = rr()*6, T = (base ? (ZG ? .2 : .32) : .42)*k*Math.sqrt(st.w/4), T0 = T, c = rgb(st.color);
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) { const q = (y-by0)*bw + x-bx0, dd = dist[q], s = sA[q];
      /* raue Kante: die Breite schwankt entlang des Strichs wie bei echter Paste */
      const am = Math.min(hw, .9*k)*(ZG && base ? .3 : 1), hwL = hw + am*(.09*Math.sin(s/k*1.1+p1) + .06*Math.sin(s/k*2.9+p2) + .035*Math.sin(s/k*7.3+p3) + .02*Math.sin(s/k*17+p1));
      if (dd > hwL+rim) continue;
      /* Grundschwünge: gerade abgesetzte Enden statt runder Kappen, wie beim Abheben der Klinge */
      if (cA[q] && (base || (SQ && L > 3*hw))) continue;
      /* Wulst: beim Ziehen wird die Grundschicht seitlich hochgedrückt */
      if (dd > hwL) { if (rim) h[y*W + x] += .75*T0*gs((dd-hwL-rim*.32)/(rim*.4)); if (dd > hwL+1) continue; }
      const a = Math.min(1, Math.max(0, hwL-dd+.5)), u = uS[q]*Math.min(1, dd/hwL), sn = s/L;
      const zb = ZG && base, core = zb ? .75 + .25*Math.pow(Math.max(0, 1-u*u), .5) : Math.pow(Math.max(0, 1-u*u), .3), ridge = (zb ? .18 : .5)*gs((Math.abs(u)-.86)/(zb ? .12 : .07)), along = .55 + .45*Math.min(1, sn*4), lip = .7*gs((L-s)/(hw*.9));
      const uc = u*hw/k, stri = .05*Math.sin(u*9+p1) + .022*Math.sin(u*19+p2) + .03*Math.sin(s/k*.7+p3) + (ZG && base ? .022*Math.sin(uc*38+p1+.4*Math.sin(s/k*.9)) + .014*Math.sin(uc*15+p2) - .04*Math.sin(u*9+p1) : 0), sh = T*(along*(core+ridge) + lip*core + stri);
      const i = y*W + x, v = .975 + .025*Math.sin(u*9+p2); h[i] = h[i]*(1-(zb ? 1 : .9)*a) + (.3*k+sh)*a; R[i] += (c[0]*v-R[i])*a; G[i] += (c[1]*v-G[i])*a; B[i] += (c[2]*v-B[i])*a; } };
  swathes(d).forEach(st => stroke(st, true));
  d.items.forEach((st, si) => { if (st.k === 's' && si !== excl) stroke(st, false); });
  if (ZG) { /* dicker Pastenrand an den Leinwandkanten */ const rb = 1.6*k, rr2 = rng((d.seed|0) + 99), q1 = rr2()*6, q2 = rr2()*6;
    const xa = Math.max(0, Math.min(W, Math.ceil(rb - ox))), xb = Math.max(0, Math.min(W, Math.floor(FW - 1 - rb - ox)));
    for (let y = 0; y < H; y++) { const gy = y + oy, mid = gy >= rb && gy < FH - rb; /* in der Bildmitte nur die Randstreifen links und rechts */
      for (let x = 0; x < W; x++) { if (mid && x === xa && xb > xa) x = xb; const gx = x + ox, e = Math.min(gx, gy, FW-1-gx, FH-1-gy); if (e >= rb) continue;
      const t = 1 - e/rb, along = (gx + gy)/k, j = .7 + .22*Math.sin(along*.45+q1) + .12*Math.sin(along*1.3+q2); h[y*W + x] += k*.7*t*t*j; } } }
  const img = new ImageData(W, H), o = img.data;
  const Lx = -.5, Ly = -.62, Lz = .6, ll = Math.hypot(Lx,Ly,Lz), lx = Lx/ll, ly = Ly/ll, lz = Lz/ll, hx = lx, hy = ly, hz = lz+1, hl = Math.hypot(hx,hy,hz), ax = .63, ay = .78, ref = k*.22;
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const i = y*W + xx, xl = xx > 0 ? i-1 : i, xr = xx < W-1 ? i+1 : i, yu = y > 0 ? i-W : i, yd = y < H-1 ? i+W : i;
    const dx = (h[xr]-h[xl])*.45, dy = (h[yd]-h[yu])*.45, nl = Math.hypot(dx,dy,1), nx = -dx/nl, ny = -dy/nl, nz = 1/nl;
    const diff = Math.max(0, nx*lx + ny*ly + nz*lz), sp = Math.pow(Math.max(0, (nx*hx + ny*hy + nz*hz)/hl), 48)*.5;
    let occ = 0; for (let s = 2; s <= 14; s += 3) { const xs = xx - Math.round(s*ax), ys = y - Math.round(s*ay); if (xs < 0 || ys < 0) break; const dh = h[ys*W+xs] - h[i] - s*.55; if (dh > occ) occ = dh; }
    const lit = (.5 + .6*diff)*(1 - Math.min(.3, occ/ref*.3)), j = i*4;
    o[j] = R[i]*lit + sp*255; o[j+1] = G[i]*lit + sp*255; o[j+2] = B[i]*lit + sp*255; o[j+3] = 255; }
  if (typeof document === 'undefined') return img; /* im Web Worker: nur die Pixel zurückgeben */
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').putImageData(img, 0, 0); return cv;
}
let pc = {key:'', c:null};
let pcV = {key:'', c:null};
/* Scharfer Zoom-Ausschnitt im Hintergrund (Web Worker), damit die Seite beim Zoomen nicht einfriert. Fertig → PAINT_DONE() */
let PW = null, PWbusy = '', PAINT_DONE = null;
function paintJob(key, job) {
  if (typeof Worker === 'undefined' || typeof document === 'undefined' || PW === false) return false;
  if (PWbusy === key) return true;
  try {
    if (PW && PWbusy) { PW.terminate(); PW = null; } /* veralteten Auftrag abbrechen */
    if (!PW) { PW = new Worker('js/paintworker.js');
      PW.onmessage = e => { const m = e.data; if (m.key !== PWbusy) return; PWbusy = '';
        const c = document.createElement('canvas'); c.width = m.w; c.height = m.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(m.buf), m.w, m.h), 0, 0);
        pcV = {key:m.key, c}; if (PAINT_DONE) PAINT_DONE(); };
      PW.onerror = () => { PW = false; PWbusy = ''; if (PAINT_DONE) PAINT_DONE(); }; }
    PWbusy = key; PW.postMessage({key, ...job}); return true;
  } catch (e) { PW = false; return false; }
}
function paintFor(d, W, excl, cache, cap, vp, compute) {
  if (vp) { /* scharfer Ausschnitt beim Zoomen: nur berechnen, wenn compute (Leerlauf), sonst nur aus dem Speicher */
    const key = JSON.stringify([d.bg, d.seed, d.tex, d.w, d.h, Math.round(W), vp, excl, d.items.filter(i => i.k === 's')]);
    if (pcV.key === key) return pcV.c; if (!compute) return null;
    if (paintJob(key, {d:{w:d.w, h:d.h, bg:d.bg, seed:d.seed, tex:d.tex, items:d.items.map(i => i.k === 's' ? i : {k:'f'})}, W, excl, vp})) return null;
    pcV = {key, c:paint(d, W, excl, vp)}; return pcV.c; }
  const M = Math.min(W, cap || 1000); if (!cache) return paint(d, M, excl);
  const key = JSON.stringify([d.bg, d.seed, d.tex, d.w, d.h, Math.round(M), excl, d.items.filter(i => i.k === 's')]);
  if (pc.key !== key) pc = {key, c:paint(d, M, excl)}; return pc.c;
}

/* ---------- Figuren (Koordinaten: Fuß bei 0/0, 100 Einheiten = Figurhöhe) ---------- */
let FIGFLAT = false; /* true = nur flache Farbflächen, ohne Licht und Schatten (Mal-Stufe 3) */
function paintFig(x, type, c) {
  if (typeof PAINTED !== 'undefined' && PAINTED[type]) { PAINTED[type](x, c); return; }
  const skin = '#e9b48f', dark = '#2a2420', helm = '#f6c21c', white = '#f4f1ea', pants = '#33343d';
  const lin = (a,b,cc,d2,col) => { if (FIGFLAT) return col; const g = x.createLinearGradient(a,b,cc,d2); g.addColorStop(0,shade(col,.3)); g.addColorStop(.45,col); g.addColorStop(1,shade(col,-.35)); return g; };
  const path = (pts,ox,oy) => { x.beginPath(); pts.forEach((p,i) => i ? x.lineTo(p[0]+ox,p[1]+oy) : x.moveTo(p[0]+ox,p[1]+oy)); };
  const L = (w,col,pts) => { x.lineCap = 'round'; x.lineJoin = 'round'; path(pts,0,0); x.lineWidth = w; x.strokeStyle = col; x.stroke();
    if (FIGFLAT) return; path(pts,w*.2,w*.18); x.lineWidth = w*.45; x.strokeStyle = 'rgba(0,0,0,.24)'; x.stroke(); path(pts,-w*.17,-w*.2); x.lineWidth = w*.26; x.strokeStyle = 'rgba(255,255,255,.34)'; x.stroke(); };
  const R = (a,b,w,h,col,rad=3) => { x.fillStyle = lin(a,b,a+w,b+h,col); x.beginPath(); x.roundRect ? x.roundRect(a,b,w,h,rad) : x.rect(a,b,w,h); x.fill(); };
  const G = (col,pts) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); x.fillStyle = lin(Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys),col); path(pts,0,0); x.closePath(); x.fill(); };
  const C = (cx,cy,r,col) => { if (FIGFLAT) { x.fillStyle = col; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill(); return; } const g = x.createRadialGradient(cx-r*.35,cy-r*.4,r*.1,cx,cy,r*1.05); g.addColorStop(0,shade(col,.35)); g.addColorStop(.55,col); g.addColorStop(1,shade(col,-.3)); x.fillStyle = g; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill(); };
  const ln = (w,col,pts) => { if (FIGFLAT && /^rgba/.test(col)) return; x.lineWidth = w; x.strokeStyle = col; x.lineCap = 'round'; x.lineJoin = 'round'; path(pts,0,0); x.stroke(); };
  const bucket = (bx, col, brush) => { /* Eimer am Gürtel, bx = Mitte */
    ln(1.3, '#9a9a9a', [[bx-7,-37],[bx-4,-46],[bx+4,-46],[bx+7,-37]]);
    if (brush) { L(2.6,'#c8955a',[[bx+2,-34],[bx+6,-52]]); G('#e9dcc0',[[bx+3.5,-52],[bx+9,-51],[bx+9.5,-58],[bx+4.5,-59]]); }
    G(col,[[bx-9,-37],[bx+9,-37],[bx+7,-15],[bx-7,-15]]); R(bx-10,-39,20,3.2,shade(col,.25),1.2);
    if (!FIGFLAT) { x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(bx-6,-35,2,17); }
    G(shade(col,-.2),[[bx-7,-17],[bx+7,-17],[bx+6.5,-15],[bx-6.5,-15]]); };
  const head = (hx,hy,hat) => { C(hx,hy,8,skin); if (hat) { x.fillStyle = lin(hx-9,hy-10,hx+9,hy,hat); x.beginPath(); x.arc(hx,hy-1.5,9.2,Math.PI,0); x.fill(); R(hx-12,hy-3,24,3.6,hat,1.5); } };
  if (type === 'maler') { const jeans = '#3561b0', strap = '#f2b31c', belt = '#5b3a22', vest = c, line = (w,col,pts) => { x.lineWidth = w; x.strokeStyle = col; x.lineCap = 'round'; x.lineJoin = 'round'; path(pts,0,0); x.stroke(); };
    L(11,jeans,[[-5,-47],[-8,-26],[-7,-8]]); line(1.2,shade(jeans,-.35),[[-9,-40],[-7,-30]]); line(1.2,shade(jeans,-.35),[[-6,-22],[-9,-14]]);
    G(dark,[[-14,-9],[-1,-9],[0,-3],[-15,-2]]); line(1.6,white,[[-15,-2.5],[0,-3]]);
    L(11,jeans,[[5,-47],[16,-32],[27,-23]]); line(1.2,shade(jeans,-.35),[[9,-40],[15,-34]]); line(1.2,shade(jeans,-.35),[[18,-30],[24,-25]]);
    G(dark,[[24,-29],[38,-24],[37,-18],[23,-20]]); line(1.6,white,[[23,-19.5],[37,-18.5]]); line(.8,white,[[29,-26],[33,-24]]);
    line(1.2,dark,[[-19,-49],[-14,-55],[-8,-49]]); G('#f2b31c',[[-22,-46],[-5,-46],[-7,-26],[-20,-26]]); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(-18,-44,2,15); R(-23,-48,19,3,'#f6c64a',1);
    R(-15,-54,31,6,belt,2); G(shade(belt,-.1),[[-13,-49],[-3,-49],[-4,-38],[-12,-40]]); G(shade(belt,-.15),[[3,-49],[13,-49],[12,-40],[4,-39]]);
    L(9,white,[[-12,-76],[-20,-66]]); L(6.5,skin,[[-20,-66],[-14,-56]]);
    L(9,white,[[12,-76],[22,-71]]); L(6.5,skin,[[22,-71],[34,-64]]); C(35,-64,3.2,skin);
    line(2.2,'#c9ccd1',[[35,-64],[66,-70]]); line(.8,'rgba(255,255,255,.7)',[[38,-65],[64,-70.5]]); line(2,'#3aa6a0',[[66,-70],[70,-80],[67,-82]]);
    x.save(); x.translate(66,-89); x.rotate(.12); R(-4.5,-11,9,22,white,4); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(1.5,-10,2.5,20); x.restore();
    G(white,[[-15,-82],[15,-82],[13,-60],[-13,-60]]); G(vest,[[-12,-81],[12,-81],[14,-54],[-14,-54]]);
    line(1,shade(vest,-.4),[[0,-80],[0,-56]]); line(1,shade(vest,-.3),[[-8,-70],[-10,-58]]);
    line(4,strap,[[-11,-80],[12,-55]]); line(4,strap,[[11,-80],[-12,-55]]); line(1,shade(strap,-.35),[[-10,-78],[12,-53]]);
    R(-3,-71,6,5,'#9aa0a6',1); line(1.6,'#d9d9d9',[[0,-71],[0,-92]]);
    x.fillStyle = 'rgba(255,255,255,.85)'; [[-6,-64],[7,-74],[4,-58]].forEach(p => { x.beginPath(); x.arc(p[0],p[1],1,0,7); x.fill(); });
    L(6,skin,[[0,-82],[0,-86]]); C(0,-91,7.6,skin); x.fillStyle = lin(-10,-104,10,-90,helm); x.beginPath(); x.arc(0,-93,10,Math.PI,0); x.fill();
    R(-12,-94,24,3.6,helm,1.5); line(1.2,shade(helm,-.3),[[0,-103],[0,-94]]);
    x.lineWidth = 1.6; x.strokeStyle = '#cfcfcf'; x.beginPath(); x.ellipse(0,-106,2.6,3.6,0,0,7); x.stroke(); }
  else if (type === 'haenger') { /* Maler am Seil, von hinten – mit Gurtzeug, Werkzeuggürtel und zwei Eimern */
    const jeans = '#2f5fa8', belt = '#6b4226', strap = '#4a3020', boot = '#2a2420';
    L(12,jeans,[[-6,-47],[-8,-27],[-9,-10]]); L(12,jeans,[[6,-47],[8,-27],[10,-10]]);
    ln(1.1,shade(jeans,-.35),[[-10,-40],[-8,-31]]); ln(1.1,shade(jeans,-.35),[[-7,-22],[-10,-15]]); ln(1.1,shade(jeans,-.35),[[9,-38],[7,-30]]); ln(1.1,shade(jeans,.3),[[-4,-44],[-5,-30]]);
    G(boot,[[-16,-11],[-3,-11],[-2,-1],[-17,0]]); G(boot,[[3,-11],[16,-11],[17,0],[2,-1]]); ln(1.4,'#5a4a3a',[[-16,-1.5],[-2,-1.5]]); ln(1.4,'#5a4a3a',[[3,-1.5],[17,-1.5]]);
    bucket(-22,'#2f9e5b',true); bucket(22,'#f2b31c',true);
    R(-19,-54,38,7,belt,2); G(shade(belt,-.15),[[-15,-48],[-6,-48],[-7,-38],[-14,-39]]); G(shade(belt,-.12),[[6,-48],[15,-48],[14,-39],[7,-38]]); R(-2.5,-53,5,5,'#cfcfcf',1);
    G(c,[[-17,-85],[17,-85],[15,-52],[-15,-52]]);
    ln(1,shade(c,-.35),[[-6,-80],[-8,-57]]); ln(1,shade(c,-.35),[[7,-78],[9,-58]]); ln(1,shade(c,-.3),[[-1,-70],[1,-55]]); ln(1.4,shade(c,.35),[[-13,-83],[-12,-62]]);
    ln(3.2,strap,[[-9,-85],[-7,-54]]); ln(3.2,strap,[[9,-85],[7,-54]]); ln(3.2,strap,[[-8,-68],[8,-68]]); R(-3,-71,6,6,'#b9b9b9',1);
    L(9,c,[[-16,-83],[-21,-67]]); L(7,skin,[[-21,-67],[-20,-56]]); C(-20,-55,3.6,skin);
    L(9,c,[[16,-83],[21,-67]]); L(7,skin,[[21,-67],[20,-56]]); C(20,-55,3.6,skin);
    L(6.5,skin,[[0,-85],[0,-89]]); C(-7.6,-92,2.4,skin); C(7.6,-92,2.4,skin); C(0,-93,7.6,'#3a2618'); if (!FIGFLAT) { x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.arc(-2.5,-95,4,0,7); x.fill(); }
    x.fillStyle = lin(-10,-107,10,-93,helm); x.beginPath(); x.arc(0,-96,10.2,Math.PI,0); x.fill(); R(-12.5,-97,25,3.8,helm,1.5); ln(1.2,shade(helm,-.3),[[0,-106],[0,-97]]);
    ln(1.8,'#c9c9c9',[[0,-106],[0,-111]]); x.lineWidth = 1.9; x.strokeStyle = '#d8d8d8'; x.beginPath(); x.ellipse(0,-115,2.8,4.2,0,0,7); x.stroke(); }
  else if (type === 'kletterer') { /* von hinten an der Wand, ein Arm hoch, ein Bein angezogen */
    const pants = '#3d3f4a', harn = '#d6332a';
    L(9,pants,[[-5,-45],[-13,-31],[-12,-13]]); G(dark,[[-17,-14],[-7,-14],[-7,-8],[-18,-8]]);
    L(9,pants,[[5,-45],[17,-49],[20,-35]]); G(dark,[[15,-37],[26,-37],[26,-31],[14,-31]]);
    C(-12,-6,2.6,'#1fb5a8'); C(21,-29,2.6,'#ff8fb1');
    R(-11,-51,22,5,harn,2); ln(2.6,harn,[[-6,-47],[-3,-41]]); ln(2.6,harn,[[6,-47],[3,-41]]); C(0,-44,3.6,'#f4f1ea');
    G(c,[[-12,-79],[12,-79],[11,-51],[-11,-51]]); ln(1,shade(c,-.35),[[-4,-75],[-5,-55]]); ln(1.3,shade(c,.3),[[-9,-77],[-8,-60]]);
    L(7,c,[[-11,-77],[-17,-89]]); L(6,skin,[[-17,-89],[-20,-101]]); C(-20,-102,3.2,skin); C(-21,-105,2.8,'#ffc61a');
    L(7,c,[[11,-77],[16,-83]]); L(6,skin,[[16,-83],[23,-91]]); C(24,-92,3.2,skin); C(26,-94,2.8,'#1fb5a8');
    L(5,skin,[[0,-79],[0,-83]]); C(-7,-88,2.2,skin); C(7,-88,2.2,skin); C(0,-88,7.2,'#4a3324'); x.fillStyle = lin(-9,-99,9,-88,'#f4f1ea'); x.beginPath(); x.arc(0,-90,9,Math.PI,0); x.fill(); R(-10,-91,20,2.8,'#f4f1ea',1.2); }
  else if (type === 'eislauf') { /* seitlich, gleitet nach rechts */
    const pants = '#2a2c36';
    L(8,pants,[[-2,-43],[-18,-31],[-33,-27]]); G(white,[[-41,-31],[-30,-28],[-30,-23],[-41,-26]]); ln(1.5,'#c9ccd1',[[-44,-24],[-27,-20]]);
    L(9,pants,[[2,-43],[10,-25],[4,-9]]); G(white,[[-1,-12],[12,-10],[12,-3],[-2,-4]]); ln(1.8,'#c9ccd1',[[-5,-1],[17,-1]]);
    G(c,[[-6,-73],[10,-77],[15,-46],[-5,-42]]); ln(1,shade(c,-.35),[[2,-70],[5,-48]]);
    L(6,c,[[9,-73],[24,-65]]); C(25,-64,3,skin); L(6,c,[[-3,-71],[-16,-61]]); C(-17,-60,3,skin);
    L(4.2,'#f4f1ea',[[11,-76],[-2,-73],[-14,-78]]); L(3.2,'#d6332a',[[-14,-78],[-22,-74]]);
    C(14,-84,7.4,skin); x.fillStyle = lin(6,-95,22,-84,'#d6332a'); x.beginPath(); x.arc(14,-86,8,Math.PI*1.02,Math.PI*1.98); x.fill(); C(14,-95.5,2.6,'#f4f1ea'); }
  else if (type === 'wanderer') { /* seitlich mit großem Rucksack und Stock */
    const pants = '#5a4a3a';
    L(8,pants,[[-2,-45],[-8,-25],[-12,-7]]); G(dark,[[-18,-9],[-6,-9],[-6,-1],[-19,-1]]);
    L(8,pants,[[2,-45],[9,-26],[12,-7]]); G(dark,[[7,-9],[21,-8],[21,-1],[6,-1]]);
    R(-22,-84,16,34,'#e3a81c',5); R(-22,-90,17,6.5,'#2f9e5b',3); ln(1.2,shade('#e3a81c',-.35),[[-14,-80],[-14,-54]]);
    G(c,[[-9,-81],[8,-81],[9,-45],[-8,-45]]); ln(2.6,dark,[[-6,-81],[2,-60]]); ln(1,shade(c,-.35),[[3,-76],[4,-50]]);
    L(6,c,[[4,-77],[14,-61]]); C(15,-59,3,skin); ln(2,'#8a6a45',[[15,-62],[23,-1]]);
    head(1,-90,'#4a3324'); }
  else if (type === 'schirm') { /* Sonnenschirm mit Handtuch und Person */
    R(-40,-6,48,6,'#f4f1ea',2); for (let i = 0; i < 4; i++) R(-38+i*12,-6,5,6,'#1fb5a8',0);
    L(9,skin,[[-31,-10],[-6,-10]]); L(7,skin,[[-6,-10],[6,-8]]); R(-21,-14,10,8,'#d6332a',3); C(-35,-11,6.2,skin); x.fillStyle = FIGFLAT ? '#3a2618' : lin(-41,-18,-29,-6,'#3a2618'); x.beginPath(); x.arc(-36,-12,6.2,Math.PI*.6,Math.PI*1.4); x.fill();
    ln(2.6,'#d9d4c8',[[18,0],[10,-90]]);
    const ax = 10, ay = -100, n = 8, x0 = -32, x1 = 52, yb = -76;
    for (let i = 0; i < n; i++) { const a = x0 + (x1-x0)*i/n, b = x0 + (x1-x0)*(i+1)/n; G(i % 2 ? white : c, [[ax,ay],[a,yb + Math.abs(i-n/2)*.6],[b,yb + Math.abs(i+1-n/2)*.6]]); }
    C(ax,ay,2.4,shade(c,-.2)); }
  else if (type === 'ski') { L(4,dark,[[-46,-1],[46,-13]]); L(9,pants,[[-4,-40],[8,-25],[-4,-9]]); L(9,pants,[[5,-40],[17,-27],[8,-11]]);
    L(18,c,[[1,-42],[11,-64]]); x.lineWidth = 2; x.strokeStyle = dark; path([[-2,-56],[-30,-5]],0,0); x.stroke(); L(6,c,[[8,-60],[-2,-52]]); L(6,c,[[12,-60],[26,-48]]); path([[26,-48],[2,-6]],0,0); x.lineWidth = 2; x.stroke(); head(15,-76,'#d6332a'); }
  else if (type === 'surf') { x.fillStyle = lin(-47,-10,47,2,white); x.beginPath(); x.ellipse(0,-4,47,6,0,0,7); x.fill(); L(8,skin,[[-13,-7],[-6,-32]]); L(8,skin,[[13,-7],[6,-32]]);
    R(-11,-44,22,14,c,4); L(15,skin,[[0,-43],[2,-64]]); L(6,skin,[[-4,-60],[-30,-52]]); L(6,skin,[[6,-60],[31,-67]]); head(3,-76,'#4a3324'); }
  else if (type === 'schwimmer') { x.lineCap = 'round'; path([[-34,-4],[-14,-7],[6,-4],[30,-7]],0,0); x.lineWidth = 2.5; x.strokeStyle = 'rgba(255,255,255,.75)'; x.stroke();
    L(14,skin,[[-28,-14],[20,-14]]); L(7,skin,[[-28,-14],[-48,-9]]); L(7,skin,[[-28,-14],[-46,-20]]); L(6,skin,[[10,-15],[24,-36],[42,-24]]); C(28,-14,8,skin); x.fillStyle = lin(20,-24,38,-12,c); x.beginPath(); x.arc(29,-15,8.6,Math.PI*1.05,Math.PI*2.1); x.fill(); }
  else if (type === 'watt') { L(8,c,[[-3,-40],[-10,-15]]); L(8,c,[[3,-40],[11,-15]]); L(6,skin,[[-10,-15],[-13,-3]]); L(6,skin,[[11,-15],[15,-3]]);
    R(-12,-75,24,38,helm,6); L(6,helm,[[9,-70],[17,-48]]); L(6,helm,[[-9,-70],[-15,-50]]); G('#9aa0a6',[[12,-46],[24,-46],[22,-34],[14,-34]]); head(0,-85,helm); }
  else if (type === 'kutter') { x.lineWidth = 2.5; x.strokeStyle = dark; path([[-20,-20],[-20,-98]],0,0); x.stroke(); x.lineWidth = 1.2; path([[-20,-96],[44,-24]],0,0); x.stroke(); path([[-20,-82],[-46,-22]],0,0); x.stroke();
    G(c,[[-48,-20],[48,-24],[38,0],[-40,0]]); R(-44,-14,82,3,white,1); R(-4,-44,22,22,white,2); R(0,-40,6,6,'#6fc3ef',1); R(9,-40,6,6,'#6fc3ef',1); G('#f6c21c',[[-20,-98],[-6,-94],[-20,-90]]); }
  else if (type === 'kicker') { L(8,skin,[[-3,-44],[-6,-24]]); L(8,c,[[-6,-24],[-6,-7]]); G(dark,[[-12,-7],[1,-7],[2,-2],[-13,-1]]);
    L(8,skin,[[4,-44],[17,-32]]); L(8,c,[[17,-32],[29,-24]]); G(dark,[[27,-29],[38,-24],[37,-19],[26,-21]]); R(-10,-55,21,13,white,3);
    G(c,[[-11,-80],[11,-80],[10,-52],[-10,-52]]); x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(-11,-80,22,2);
    L(6,c,[[-10,-76],[-21,-66]]); L(5,skin,[[-21,-66],[-28,-56]]); L(6,c,[[10,-76],[20,-82]]); L(5,skin,[[20,-82],[29,-86]]);
    L(5,skin,[[0,-80],[0,-84]]); C(1,-89,7.5,skin); x.fillStyle = lin(-8,-98,9,-89,'#3a2618'); x.beginPath(); x.arc(1,-90,8,Math.PI*1.05,Math.PI*1.95); x.fill(); }
  else if (type === 'torwart') { x.save(); x.translate(-45,-14); x.rotate(1.15);
    L(8,pants,[[-4,-40],[-6,-6]]); L(8,pants,[[4,-40],[7,-6]]); G(dark,[[-11,-6],[0,-6],[0,0],[-12,0]]); G(dark,[[2,-6],[13,-6],[13,0],[1,0]]);
    R(-10,-50,20,12,pants,3); G(c,[[-11,-78],[11,-78],[10,-48],[-10,-48]]); L(6,c,[[-9,-75],[-15,-96]]); L(6,c,[[9,-75],[15,-96]]); C(-16,-100,5.5,white); C(16,-100,5.5,white);
    C(0,-86,7.5,skin); x.fillStyle = lin(-8,-95,8,-86,'#3a2618'); x.beginPath(); x.arc(0,-87,8,Math.PI,0); x.fill(); x.restore(); }
  else if (type === 'ball') { C(0,-50,50,white); x.save(); x.beginPath(); x.arc(0,-50,50,0,7); x.clip(); x.fillStyle = dark;
    const pg = (cx,cy,r,rot) => { x.beginPath(); for (let i = 0; i < 5; i++) { const a = rot + i*1.2566; x.lineTo(cx+Math.cos(a)*r, cy+Math.sin(a)*r); } x.closePath(); x.fill(); };
    pg(0,-50,14,-1.57); pg(-38,-64,12,0); pg(36,-66,12,.5); pg(-24,-14,12,.9); pg(26,-12,12,1.4); pg(2,-96,11,1.57);
    const g = x.createRadialGradient(-18,-70,5,0,-50,52); g.addColorStop(0,'rgba(255,255,255,.35)'); g.addColorStop(.6,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,.35)'); x.fillStyle = g; x.fillRect(-50,-100,100,100); x.restore(); }
  else if (type === 'tor') { x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = .8; for (let i = -54; i <= 54; i += 6) { path([[i,-38],[i*.92,-4]],0,0); x.stroke(); } for (let j = -36; j <= -4; j += 5) { path([[-54,j],[54,j]],0,0); x.stroke(); }
    L(4,white,[[-56,0],[-56,-40],[56,-40],[56,0]]); }
  else if (type === 'fan') { L(8,pants,[[-4,-40],[-6,-4]]); L(8,pants,[[4,-40],[7,-4]]); G(dark,[[-11,-5],[-1,-5],[-1,0],[-12,0]]); G(dark,[[2,-5],[12,-5],[12,0],[1,0]]);
    G(c,[[-11,-74],[11,-74],[10,-38],[-10,-38]]); L(6,c,[[-10,-71],[-17,-88]]); L(6,c,[[10,-71],[17,-88]]);
    for (let i = 0; i < 8; i++) R(-22+i*5.5,-100,5.6,7,i%2 ? white : '#d6332a',0); R(-24,-100,3,12,'#d6332a',1); R(21,-100,3,12,white,1); C(-17,-93,3.5,skin); C(17,-93,3.5,skin);
    L(5,skin,[[0,-74],[0,-78]]); C(0,-83,7.5,skin); x.fillStyle = lin(-8,-92,8,-83,'#3a2618'); x.beginPath(); x.arc(0,-84,8,Math.PI,0); x.fill(); }
  else if (type === 'leuchtturm') { for (let i = 0; i < 4; i++) { const y0 = -i*20, y1 = y0-20, w0 = 16-i*2.2, w1 = 16-(i+1)*2.2; G(i%2 ? '#f6c21c' : c,[[-w0,y0],[w0,y0],[w1,y1],[-w1,y1]]); }
    R(-12,-83,24,3,dark,1); R(-7,-93,14,10,'#fff2a8',2); x.fillStyle = 'rgba(255,236,140,.35)'; x.beginPath(); x.arc(0,-88,15,0,7); x.fill(); G('#b02a22',[[-9,-93],[9,-93],[0,-101]]); R(-3.5,-24,7,10,dark,3.5); }
  else { L(8,pants,[[-4,-40],[-8,-4]]); L(8,pants,[[4,-40],[9,-4]]); R(-12,-74,24,36,c,6); L(6,c,[[-8,-68],[14,-50]]); L(6,c,[[8,-68],[14,-50]]);
    x.lineWidth = 2; x.strokeStyle = dark; path([[14,-50],[30,-3]],0,0); x.stroke(); L(4,dark,[[27,-2],[37,-2]]); C(43,-2.5,2.4,white); head(0,-84,white); }
}
const FIGC_CACHE = new Map(); let FIGC_PX = 0;
function figCanvas(f, s) {
  const key = [f.type, f.color, !!f.flip, Math.round(s*200)/200, FIGFLAT, PAINTERLY].join('|'); if (FIGC_CACHE.has(key)) return FIGC_CACHE.get(key);
  const W = Math.ceil(200*s) + 6, H = Math.ceil(145*s) + 6, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  c.ox = W/2; c.oy = H - (10*s + 3); x.translate(c.ox, c.oy); x.scale(f.flip ? -s : s, s); paintFig(x, f.type, f.color);
  if (!FIGFLAT && s > .12 && !(typeof PAINTED !== 'undefined' && PAINTED[f.type])) texture(x, s, f.type);
  if (!FIGFLAT && PAINTERLY && s >= 1.1) { x.setTransform(1, 0, 0, 1, 0, 0); repaint(c, s, f.type.length*131 + 7); }
  if (s > 7) return c; /* sehr große Figuren (Zoom) nicht im Speicher halten */
  FIGC_PX += W*H; while (FIGC_CACHE.size && (FIGC_CACHE.size > 260 || FIGC_PX > 4e7)) { const k0 = FIGC_CACHE.keys().next().value, c0 = FIGC_CACHE.get(k0); FIGC_PX -= c0.width*c0.height; FIGC_CACHE.delete(k0); } /* höchstens ca. 160 MB */
  FIGC_CACHE.set(key, c);
  return c;
}
/* Nachmalen mit Pinselstrichen (Painterly Rendering nach A. Hertzmann, 1998):
   das fertig schattierte Bild wird in mehreren Lagen mit gebogenen Strichen übermalt – erst grob, dann fein.
   Jeder Strich nimmt die Farbe am Startpunkt, läuft quer zum Helligkeitsgefälle (also entlang der Form)
   und endet, sobald die Farbe darunter zu stark abweicht. Feine Details (Augen, Schläger) bleiben so erhalten. */
let PAINTERLY = true;
function repaint(c, s, seed) {
  const W = c.width, H = c.height, x = c.getContext('2d'), d = x.getImageData(0, 0, W, H).data, L = new Float32Array(W*H);
  for (let i = 0, j = 0; i < W*H; i++, j += 4) L[i] = (d[j]*.3 + d[j+1]*.59 + d[j+2]*.11)*d[j+3]/255;
  const grad = (px, py) => { const X = Math.max(1, Math.min(W - 2, px|0)), Y = Math.max(1, Math.min(H - 2, py|0)), i = Y*W + X;
    const gx = L[i-W+1] + 2*L[i+1] + L[i+W+1] - L[i-W-1] - 2*L[i-1] - L[i+W-1], gy = L[i+W-1] + 2*L[i+W] + L[i+W+1] - L[i-W-1] - 2*L[i-W] - L[i-W+1]; return [gx, gy]; };
  const col = (px, py) => { const j = ((py|0)*W + (px|0))*4; return [d[j], d[j+1], d[j+2], d[j+3]]; };
  const r = rng(seed); x.save(); x.globalCompositeOperation = 'source-atop'; x.lineCap = 'round'; x.lineJoin = 'round';
  [[1.5, 70, 5, .55], [.85, 140, 4, .6], [.48, 1e9, 3, .5]].forEach(([u, gmax, maxL, al]) => { const R = u*s; if (R < 1.1) return;
    const step = Math.max(1.6, R*1.15), st = [];
    for (let gy = 0; gy < H; gy += step) for (let gx = 0; gx < W; gx += step) { const px = Math.min(W - 2, gx + r()*step), py = Math.min(H - 2, gy + r()*step), cc = col(px, py); if (cc[3] < 230) continue;
      const g = grad(px, py); if (Math.hypot(g[0], g[1]) > gmax) continue; st.push([px, py, cc]); }
    for (let i = st.length - 1; i > 0; i--) { const k = (r()*(i + 1))|0; [st[i], st[k]] = [st[k], st[i]]; }
    st.forEach(([px, py, cc]) => { const pts = [[px, py]]; let dx = 0, dy = 0, X = px, Y = py;
      for (let k = 0; k < maxL; k++) { const g = grad(X, Y), m = Math.hypot(g[0], g[1]); let nx, ny; if (m < 6) { if (!k) { const a = r()*6.28; nx = Math.cos(a); ny = Math.sin(a); } else { nx = dx; ny = dy; } } else { nx = -g[1]/m; ny = g[0]/m; }
        if (k && nx*dx + ny*dy < 0) { nx = -nx; ny = -ny; } if (k) { nx = nx*.6 + dx*.4; ny = ny*.6 + dy*.4; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; }
        X += nx*R; Y += ny*R; if (X < 1 || Y < 1 || X > W - 2 || Y > H - 2) break; const c2 = col(X, Y); if (c2[3] < 200 || Math.abs(c2[0] - cc[0]) + Math.abs(c2[1] - cc[1]) + Math.abs(c2[2] - cc[2]) > 46) break;
        pts.push([X, Y]); dx = nx; dy = ny; }
      const j = (r() - .5)*14, cs = `rgba(${Math.max(0, Math.min(255, cc[0] + j))|0},${Math.max(0, Math.min(255, cc[1] + j))|0},${Math.max(0, Math.min(255, cc[2] + j))|0},${al})`;
      x.strokeStyle = cs; x.lineWidth = R*(.8 + r()*.5); x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
      if (pts.length === 1) x.lineTo(pts[0][0] + .3, pts[0][1] + .3); else for (let k = 1; k < pts.length; k++) { const m0 = pts[k - 1], m1 = pts[k]; x.quadraticCurveTo(m0[0], m0[1], (m0[0] + m1[0])/2, (m0[1] + m1[1])/2); }
      x.stroke(); }); });
  x.restore();
}
/* Pinselstruktur über eine fertige Figur legen (nur auf den Figurflächen) */
function texture(x, s, type) {
  const r = rng(type.length*977 + 13), n = Math.min(420, Math.round(170*120*s*s/40)); x.save(); x.globalCompositeOperation = 'source-atop'; x.lineCap = 'round';
  for (let i = 0; i < n; i++) { const px = -85 + r()*170, py = -115 + r()*120, a = 1.3 + (r() - .5)*.8, L = 2 + r()*4, t = ((px + 85)/170 + (py + 115)/120)/2;
    x.strokeStyle = (r() < .75 - t*.5) ? `rgba(255,255,255,${.08 + r()*.12})` : `rgba(0,0,0,${.07 + r()*.12})`; x.lineWidth = .7 + r()*1.1;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a)*L, py + Math.sin(a)*L); x.stroke(); }
  x.restore();
}
const ROPE = {maler:[9, .965], haenger:[0, 1.01], kletterer:[0, .54]};
let FIGMAX = Infinity, FIGQ = false; /* beim Zoomen: höchste Auflösung einer Figur; FIGQ = grobe Stufen während einer Geste (schnell, aus dem Speicher) */
function drawFig(x, f, k, noShadow) {
  const s = f.h*k/100; let sF = Math.min(s, FIGMAX); if (FIGQ && sF > .5) sF = Math.pow(1.25, Math.floor(Math.log(sF)/Math.log(1.25))); const up = s/sF;
  if (f.rope) { const rp = ROPE[f.type] || [0, .95], ax = (f.x + (f.flip ? -1 : 1)*rp[0]*f.h/100)*k, ay = (f.y - f.h*rp[1])*k, lw = Math.max(1, k*.16, s*2.4); x.save(); x.lineCap = 'round'; x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = s*3; x.shadowOffsetX = s*4; x.shadowOffsetY = s*3;
    x.strokeStyle = '#c9a46a'; x.lineWidth = lw; x.beginPath(); x.moveTo(ax,0); x.lineTo(ax,ay); x.stroke(); x.shadowColor = 'transparent';
    if (lw > 2.2) { x.lineWidth = Math.max(.6, lw*.28); x.strokeStyle = '#7d5a2c'; x.beginPath(); for (let y = 0; y < ay; y += lw*1.15) { x.moveTo(ax - lw*.45, y); x.lineTo(ax + lw*.45, y + lw*.8); } x.stroke();
      x.strokeStyle = 'rgba(255,240,210,.5)'; x.lineWidth = Math.max(.5, lw*.18); x.beginPath(); for (let y = lw*.5; y < ay; y += lw*1.15) { x.moveTo(ax - lw*.4, y); x.lineTo(ax, y + lw*.4); } x.stroke(); }
    else { x.setLineDash([lw*1.2, lw*1.2]); x.strokeStyle = '#7d5a2c'; x.lineWidth = lw*.5; x.stroke(); }
    x.restore(); }
  if (f.air > 0 && !noShadow) { /* schwebende Figur: abgesetzter, flacher Schatten auf dem Boden */
    const rx = s*(f.type === 'hecht' ? 52 : 20), gy = (f.y + f.air)*k, gx = f.x*k + (f.flip ? -1 : 1)*s*(f.type === 'hecht' ? 4 : 2);
    x.save(); x.filter = `blur(${Math.max(.5, s*1.6)}px)`; x.fillStyle = 'rgba(28,52,82,.55)'; x.beginPath(); x.ellipse(gx, gy, rx, Math.max(.6, s*1.8), 0, 0, 7); x.fill(); x.restore(); }
  const c = figCanvas(f, sF); x.save(); if (!noShadow && f.air > 0) { x.shadowColor = 'rgba(0,0,0,.12)'; x.shadowBlur = Math.max(1, s*3); x.shadowOffsetX = s*3; x.shadowOffsetY = s*3; }
  else if (!noShadow) { x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = Math.max(1, s*3); x.shadowOffsetX = Math.max(1, s*11); x.shadowOffsetY = Math.max(1, s*9); } x.drawImage(c, f.x*k - c.ox*up, f.y*k - c.oy*up, c.width*up, c.height*up); x.restore();
}
function strokePath(x, P, off) { x.beginPath(); P.forEach((p,i) => { const a = P[Math.max(0,i-1)], b = P[Math.min(P.length-1,i+1)], dx = b[0]-a[0], dy = b[1]-a[1], l = Math.hypot(dx,dy) || 1, X = p[0]-dy/l*off, Y = p[1]+dx/l*off; i ? x.lineTo(X,Y) : x.moveTo(X,Y); }); }
function quickStroke(x, st, k) {
  const P = st.pts.map(p => [p[0]*k, p[1]*k]); if (P.length < 2) return; const w = st.w*k; x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
  x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = w*.25; x.shadowOffsetX = w*.06; x.shadowOffsetY = w*.12; strokePath(x,P,0); x.lineWidth = w; x.strokeStyle = st.color; x.stroke(); x.shadowColor = 'transparent';
  for (let i = 0; i < 6; i++) { strokePath(x, P, (i/5-.5)*w*.8); x.lineWidth = Math.max(1, w*.04); x.strokeStyle = i%2 ? shadeA(st.color,-.35,.4) : shadeA(st.color,.6,.5); x.stroke(); } x.restore();
}
function bbox(it) {
  if (it.k === 'f' && it.type === 'schirm') return [it.x-it.h*.45, it.y-it.h*1.02, it.h*.95, it.h*1.04];
  if (it.k === 'f' && it.type === 'haenger') return [it.x-it.h*(it.flip ? .4 : .34), it.y-it.h*1.16, it.h*.74, it.h*1.18];
  if (it.k === 'f' && it.type === 'maler') return [it.x-it.h*(it.flip ? .72 : .84), it.y-it.h*1.14, it.h*1.56, it.h*1.16];
  if (it.k === 'f') return it.type === 'tor' ? [it.x-it.h*.6, it.y-it.h*.44, it.h*1.2, it.h*.46] : it.type === 'maler' ? [it.x-it.h*(it.flip?.8:.3), it.y-it.h*1.1, it.h*1.1, it.h*1.12] : [it.x-it.h*.6, it.y-it.h*1.02, it.h*1.2, it.h*1.1];
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; it.pts.forEach(p => { a = Math.min(a,p[0]); b = Math.min(b,p[1]); c = Math.max(c,p[0]); d = Math.max(d,p[1]); }); const h = it.w*.6; return [a-h, b-h, c-a+2*h, d-b+2*h];
}

/* Bezeichnungen S1, S2 … für Striche, F1, F2 … für Figuren – gleiche Nummern wie in der Anleitung */
function labels(d) {
  let s = 0, f = 0; return d.items.map(it => it.k === 's' ? 'S' + (++s) : 'F' + (++f));
}
function drawLabels(x, d, k, u) {
  const lab = labels(d), r = 11*u; x.save(); x.font = `800 ${11*u}px Archivo,Inter,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  d.items.forEach((it, i) => { let px, py;
    if (it.k === 's') { const a = it.pts[0], b = it.pts[Math.min(it.pts.length-1, 4)]; px = a[0]*k; py = a[1]*k;
      const ang = Math.atan2(b[1]-a[1], b[0]-a[0]); x.strokeStyle = '#111'; x.lineWidth = 3*u; x.beginPath(); x.moveTo(px,py); x.lineTo(px+Math.cos(ang)*r*2.6, py+Math.sin(ang)*r*2.6); x.stroke();
      x.strokeStyle = '#fff'; x.lineWidth = 1.5*u; x.stroke();
      const ex = px+Math.cos(ang)*r*2.6, ey = py+Math.sin(ang)*r*2.6; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(ex+Math.cos(ang)*5*u, ey+Math.sin(ang)*5*u); x.lineTo(ex+Math.cos(ang+2.4)*6*u, ey+Math.sin(ang+2.4)*6*u); x.lineTo(ex+Math.cos(ang-2.4)*6*u, ey+Math.sin(ang-2.4)*6*u); x.closePath(); x.fill(); x.strokeStyle = '#111'; x.lineWidth = 1*u; x.stroke(); }
    else { px = it.x*k; py = it.y*k + r*1.3; x.fillStyle = '#fff'; x.strokeStyle = '#111'; x.lineWidth = 1.5*u; x.beginPath(); x.arc(it.x*k, it.y*k, 2.5*u, 0, 7); x.fill(); x.stroke(); }
    x.fillStyle = it.k === 's' ? '#ff4d12' : '#111'; x.strokeStyle = '#fff'; x.lineWidth = 2*u; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.fillText(lab[i], px, py + .5*u); });
  x.restore();
}
function drawGrid(x, d, k, u, step) {
  const W = d.w*k, H = d.h*k; x.save(); x.strokeStyle = 'rgba(255,255,255,.65)'; x.fillStyle = 'rgba(255,255,255,.95)'; x.lineWidth = u; x.setLineDash([4*u,4*u]); x.font = `600 ${11*u}px Inter,sans-serif`;
  x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 2*u;
  for (let c = step; c < d.w; c += step) { x.beginPath(); x.moveTo(c*k,0); x.lineTo(c*k,H); x.stroke(); x.fillText(c, c*k+3*u, 12*u); }
  for (let c = step; c < d.h; c += step) { x.beginPath(); x.moveTo(0,c*k); x.lineTo(W,c*k); x.stroke(); x.fillText(c, 3*u, c*k-3*u); }
  x.restore();
}
function render(x, d, W, o = {}) {
  const k = W/d.w, P = paintFor(d, o.vp ? (o.base || Math.max(W, o.cap || 1000)) : W, o.excl, o.cache, o.cap); /* beim Zoomen feste Grundauflösung (base = ungezoomt), damit nicht jedes Bild neu gerechnet wird */ x.imageSmoothingQuality = 'high'; x.drawImage(P, 0, 0, W, d.h*k);
  if (o.vp && W > Math.min(o.base || 1e9, o.cap || 1000)*1.05) { const R = paintFor(d, W, o.excl, true, o.cap, o.vp, o.hi); if (R) x.drawImage(R, o.vp[0], o.vp[1]); }
  const vis = it => { if (!o.vp) return true; const b = bbox(it), m = 2 + (it.h || 0)*.15 + (it.air || 0); /* Rand für Schlagschatten und Schwebe-Schatten; Seile reichen bis zur Oberkante */
    return (b[0] + b[2] + m)*k > o.vp[0] && (b[0] - m)*k < o.vp[0] + o.vp[2] && (b[1] + b[3] + m)*k > o.vp[1] && (it.rope || (b[1] - m)*k < o.vp[1] + o.vp[3]); };
  if (o.excl != null && d.items[o.excl]) quickStroke(x, d.items[o.excl], k);
  const fm = FIGMAX; if (o.vp) { FIGMAX = 6.5; FIGQ = !o.hi; }
  d.items.forEach(it => { if (it.k === 'f' && vis(it)) drawFig(x, it, k); });
  FIGMAX = fm; FIGQ = false;
  if (o.live) quickStroke(x, o.live, k);
  const u = o.u || 1;
  if (o.grid) drawGrid(x, d, k, u, o.gridStep || 10);
  if (o.labels) drawLabels(x, d, k, u);
  if (o.sel != null && d.items[o.sel]) { const b = bbox(d.items[o.sel]); x.save(); x.setLineDash([6*u,4*u]); x.lineWidth = 2*u; x.strokeStyle = '#fff'; x.strokeRect(b[0]*k,b[1]*k,b[2]*k,b[3]*k); x.strokeStyle = '#111'; x.lineDashOffset = 5*u; x.strokeRect(b[0]*k,b[1]*k,b[2]*k,b[3]*k); x.restore(); }
}
