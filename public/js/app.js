/* Impasto-Skizzenbuch – Bedienung, Speichern, Ansichten */
'use strict';
{
let drafts = [], cur = null, tool = 'strich', figType = 'haenger', figSize = 5, figColor = '#23407a', strokeColor = W8, strokeW = 4;
let sel = null, hist = [], future = [], grid = false, showLab = false, sliding = false, drag = null, live = null, saveT = 0, delArm = 0, raf = 0, view = 'design';

function blank() { return {id:uid(), name:'Entwurf ' + (drafts.length + 1), notes:'', w:cur ? cur.w : 50, h:cur ? cur.h : 70, bg:cur ? cur.bg : '#ff4d12', seed:rnd(), thick:3, items:[], done:{}}; }
function load() {
  try { drafts = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { drafts = []; } if (!Array.isArray(drafts)) drafts = [];
  let v = 0; try { v = +localStorage.getItem(EXKEY) || 0; } catch (e) {}
  let id = null; try { id = localStorage.getItem(KEY + '-cur'); } catch (e) {}
  if (v < 4) { const ex = examples(), now = Date.now(); ex.forEach((d, i) => { const o = drafts.find(x => x.id === d.id); if (!o) { d.t = now - i*1000; drafts.push(d); } else o.t = now - i*1000; }); id = id || 'ex-union'; try { localStorage.setItem(EXKEY, '6'); } catch (e) {} }
  if (v < 6) { /* Beispiele auf den Look der Originale umstellen: Spachtel-Schwünge, 4 mm Paste */
    const ids = examples().map(d => d.id); drafts.forEach(o => { if (ids.includes(o.id)) { o.tex = 'schwung'; if ((o.thick|0) <= 3) o.thick = 4; o.thumb = ''; } });
    try { localStorage.setItem(EXKEY, '6'); } catch (e) {} }
  if (!drafts.length) drafts = examples();
  drafts.forEach(d => { d.done = d.done || {}; d.items = Array.isArray(d.items) ? d.items : []; });
  cur = drafts.find(d => d.id === id) || drafts[0];
}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(drafts)); localStorage.setItem(KEY + '-cur', cur.id); } catch (e) { toast('Speichern nicht möglich – Speicher voll?'); } }
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2200); }

/* ---------- Leinwand ---------- */
const cv = $('#cv'), DPR = () => Math.min(2.5, devicePixelRatio || 1); let dpr = 1;
/* Zoom: Z = Vergrößerung (1 = ganze Leinwand), OX/OY = Ausschnitt in Gerätepixeln des vergrößerten Bildes */
let Z = 1, OX = 0, OY = 0, hiT = 0, pinch = null, pan = null, space = false; const ptrs = new Map(), ZMAX = 8;
function clampV() { OX = Math.round(Math.max(0, Math.min(cv.width*(Z - 1), OX))); OY = Math.round(Math.max(0, Math.min(cv.height*(Z - 1), OY))); }
function zoomAt(nz, px, py) { /* px/py: Gerätepixel im Canvas, der Punkt bleibt beim Zoomen stehen */
  nz = Math.max(1, Math.min(ZMAX, nz)); if (Math.abs(nz - Z) < 1e-3) return;
  if (px == null) { px = cv.width/2; py = cv.height/2; }
  OX = (px + OX)/Z*nz - px; OY = (py + OY)/Z*nz - py; Z = nz < 1.02 ? 1 : nz; if (Z === 1) { OX = 0; OY = 0; } clampV(); zoomUI(); drawSoon(); }
function zoomUI() { const b = $('#zLab'); if (b) b.textContent = Math.round(Z*100) + ' %'; $('#zOut') && ($('#zOut').disabled = Z <= 1); $('#zIn') && ($('#zIn').disabled = Z >= ZMAX); cv.classList.toggle('zoomed', Z > 1); const h = $('#hint'); if (h && typeof tool !== 'undefined') h.textContent = Z > 1 && tool !== 'wahl' ? HINTS.zoom : HINTS[tool]; }
function zoomReset() { Z = 1; OX = 0; OY = 0; space = false; cv.classList.remove('space'); zoomUI(); }
function pinchStart() { const [a, b] = [...ptrs.values()]; pinch = {d:Math.hypot(a[0]-b[0], a[1]-b[1]) || 1, z:Z, m:[(a[0]+b[0])/2, (a[1]+b[1])/2]}; }
const devPt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left)/r.width*cv.width, (e.clientY - r.top)/r.height*cv.height]; };
function fit() {
  if (view !== 'design') return;
  const wrap = $('#wrap'), maxW = wrap.clientWidth, maxH = Math.max(320, innerHeight*.68); let w = maxW, h = w*cur.h/cur.w; if (h > maxH) { h = maxH; w = h*cur.w/cur.h; }
  dpr = DPR(); cv.style.width = w + 'px'; cv.style.height = h + 'px'; const nw = Math.round(w*dpr), nh = Math.round(h*dpr); if (cv.width !== nw || cv.height !== nh) { if (cv.width) { OX *= nw/cv.width; OY *= nh/cv.height; } cv.width = nw; cv.height = nh; } draw();
}
function draw(hi) { cancelAnimationFrame(raf); raf = 0; const x = cv.getContext('2d'); x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,cv.width,cv.height);
  const o = {cache:true, excl:drag && drag.excl != null ? drag.excl : null, live, u:dpr, grid, labels:showLab, sel, coarse:sliding};
  if (Z > 1.001) { clampV(); x.setTransform(1,0,0,1,-OX,-OY); o.vp = [OX, OY, cv.width, cv.height]; o.base = cv.width; o.hi = hi === true && !drag && !pinch;
    render(x, cur, cv.width*Z, o); x.setTransform(1,0,0,1,0,0);
    clearTimeout(hiT); if (!o.hi) hiT = setTimeout(() => { if (view === 'design') draw(true); }, 240); }
  else render(x, cur, cv.width, o); }
const drawSoon = () => { if (!raf) raf = requestAnimationFrame(draw); };
function thumb(d) { const c = document.createElement('canvas'), W = 150; c.width = W; c.height = Math.round(W*d.h/d.w); render(c.getContext('2d'), d, W, {}); try { return c.toDataURL('image/jpeg', .75); } catch (e) { return ''; } }
function pushHist() { hist.push(JSON.stringify(cur.items)); if (hist.length > 80) hist.shift(); future = []; undoState(); }
function undoState() { $('#undo').disabled = !hist.length; $('#redo').disabled = !future.length; }
function saveSoon() { clearTimeout(saveT); saveT = setTimeout(() => { cur.thumb = thumb(cur); cur.t = Date.now(); persist(); list(); }, 500); }
function changed(p) { drawSoon(); if (p !== false) panel(); mat(); saveSoon(); undoState(); }

/* ---------- Seitenleiste ---------- */
function sw(l, active, act) { return l.map(([n, c]) => `<button class="sw ${c === active ? 'on' : ''}" style="--c:${c}" data-act="${act}" data-v="${c}" aria-label="${n}" title="${n}"></button>`).join(''); }
const PAL = new Map(); /* Vorschaubilder der Figurenauswahl, je Typ und Farbe nur einmal malen */
function palPrev(t, col) { const key = t + col; let c = PAL.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 112; const x = c.getContext('2d'), sm = t === 'maler' ? .6 : .82; x.translate(t === 'maler' ? 62 : 56, 106); x.scale(sm, sm); paintFig(x, t, col);
  if (PAL.size > 200) PAL.clear(); PAL.set(key, c); return c; }
function panel() {
  const it = sel != null ? cur.items[sel] : null, lab = labels(cur); let h = '';
  if (it && it.k === 'f') { const nm = typeName(it.type);
    h = `<h2>${lab[sel]} · ${nm}</h2><canvas id="fprev" class="fprev" aria-label="Figur in groß"></canvas><p>So groß malst du sie später auf der echten Leinwand. Fuß bei ${f1(half(it.x))} | ${f1(half(it.y))} cm.</p>
    <div class="lab">Höhe <span id="vv">${f1(it.h)} cm</span></div><input type="range" min="1" max="25" step="0.1" value="${it.h}" data-k="h">
    <div class="lab">Farbe</div><div class="row">${sw(FIGC, it.color, 'fc')}</div>
    <div class="lab">Schweben <span id="va">${f1(it.air || 0)} cm</span></div><input type="range" min="0" max="15" step="0.5" value="${it.air || 0}" data-k="air" aria-label="Wie hoch die Figur über ihrem Schatten schwebt">
    <label class="chk"><input type="checkbox" data-act="rope" ${it.rope ? 'checked' : ''}> Seil bis zur Oberkante</label>
    <div class="row"><button class="act" data-act="flip">Spiegeln</button><button class="act" data-act="detail">Im Detail</button><button class="act" data-act="copy">Kopieren</button><button class="act" data-act="front">Nach vorn</button><button class="act warn" data-act="rm">Entfernen</button></div>`; }
  else if (it) { h = `<h2>${lab[sel]} · Spachtelstrich</h2><div class="stat"><span>Länge <b>${f1(len(it.pts))} cm</b></span><span>Paste <b>ca. ${Math.round(strokeMl(it))} ml</b></span></div><p>Diesen Strich ziehst du später in einem Zug.</p>
    <div class="lab">Breite <span id="vv">${f1(it.w)} cm</span></div><input type="range" min="1" max="14" step="0.5" value="${it.w}" data-k="w">
    <div class="lab">Farbe</div><div class="row">${sw(PAINT, it.color, 'pc')}<input type="color" data-act="pcc" value="${esc(it.color)}" aria-label="Eigene Strichfarbe"></div>
    <div class="row"><button class="act" data-act="rev">Richtung umkehren</button><button class="act" data-act="copy">Kopieren</button><button class="act" data-act="front">Nach vorn</button><button class="act warn" data-act="rm">Entfernen</button></div>`; }
  else if (tool === 'strich') { h = `<h2>Spachtelstrich ziehen</h2><p>Zieh über die Leinwand. Nach dem Loslassen bekommt der Strich Relief, Grate und Licht. Wo du anfängst, ist später der Startpunkt mit dem Spachtel.</p>
    <div class="lab">Spachtelbreite <span id="vv">${f1(strokeW)} cm</span></div><input type="range" min="1" max="14" step="0.5" value="${strokeW}" data-k="sw">
    <div class="lab">Farbe</div><div class="row">${sw(PAINT, strokeColor, 'pc')}<input type="color" data-act="pcc" value="${esc(strokeColor)}" aria-label="Eigene Strichfarbe"></div>`; }
  else if (tool === 'figur') { h = `<h2>Figur setzen</h2><p>Figur wählen und auf die Leinwand tippen. Der Punkt, auf den du tippst, ist ihr Fuß.</p>
    <div class="figs">${TYPES.map(([t, n]) => `<button class="fb ${t === figType ? 'on' : ''}" data-act="ft" data-v="${t}"><canvas data-prev="${t}" width="112" height="112"></canvas>${n}</button>`).join('')}</div>
    <button class="act wide" data-act="detail">Gewählte Figur im Detail ansehen →</button>
    <div class="lab">Höhe neuer Figuren <span id="vv">${f1(figSize)} cm</span></div><input type="range" min="1" max="25" step="0.5" value="${figSize}" data-k="fs">
    <div class="lab">Farbe</div><div class="row">${sw(FIGC, figColor, 'fc')}</div>`; }
  else h = `<h2>Auswählen</h2><p>Tippe einen Strich oder eine Figur an, um sie zu verschieben, umzufärben, zu kopieren oder zu entfernen. Pfeiltasten schieben das Gewählte um 0,5 cm.</p>`;
  const el = $('#ctx'); el.innerHTML = h;
  const fp = $('#fprev'); if (fp && it) { const W = fp.clientWidth || 300, Hh = Math.round(W*.75), r2 = DPR(); fp.width = W*r2; fp.height = Hh*r2; const x = fp.getContext('2d'); x.fillStyle = cur.bg; x.fillRect(0,0,fp.width,fp.height);
    const k2 = Hh*r2*(it.type === 'maler' ? .62 : .78)/1.12, f2 = {...it, x:0, y:0, h:1, rope:false}; x.save(); x.translate(fp.width*(it.type === 'maler' ? (it.flip ? .45 : .55) : .5), Hh*r2*.92); drawFig(x, f2, k2); x.restore(); }
  el.querySelectorAll('canvas[data-prev]').forEach(c => c.getContext('2d').drawImage(palPrev(c.dataset.prev, figColor), 0, 0));
}
function mat() {
  const A = amounts(cur), figs = cur.items.filter(i => i.k === 'f');
  $('#th').value = A.th; $('#thv').textContent = A.th + ' mm';
  const hs = figs.map(f => f.h), fr = hs.length ? `${f1(Math.min(...hs))} bis ${f1(Math.max(...hs))} cm hoch` : 'noch keine';
  $('#mat').innerHTML = `<div><span class="num">${f1(A.tot/1000)} l</span><small>Paste gesamt, etwa ${f1(A.tot/1000*1.6)} kg – kaufen: ${ml(A.buy)}</small></div>
  <div><span class="num">${Math.round(A.base)} ml</span><small>Grundschicht in ${esc(colorName(cur.bg))}</small></div>
  <div><span class="num">${Math.round(A.sml)} ml</span><small>für ${A.strokes.length} Spachtelstrich${A.strokes.length === 1 ? '' : 'e'}</small></div>
  <div><span class="num">${figs.length}</span><small>Figuren, ${fr}</small></div>`;
}
function side() {
  $('#fmts').innerHTML = FMTS.map(([w, h], i) => `<button class="chip ${w === cur.w && h === cur.h ? 'on' : ''}" data-i="${i}">${w} × ${h}</button>`).join('');
  $('#cw').value = cur.w; $('#ch').value = cur.h;
  $('#bgs').innerHTML = sw(BGS, cur.bg, 'bg') + `<input type="color" id="bgc" value="${esc(cur.bg)}" aria-label="Eigene Grundfarbe">`;
  $('#nm').value = cur.name; $('#nt').value = cur.notes || '';
  document.querySelectorAll('[data-tex]').forEach(b => b.classList.toggle('on', (cur.tex || 'bahnen') === b.dataset.tex));
}
function list() {
  $('#list').innerHTML = [...drafts].sort((a, b) => (b.t || 0) - (a.t || 0)).map(d => `<button class="di ${d.id === cur.id ? 'on' : ''}" data-id="${esc(d.id)}"><span class="th">${d.thumb ? `<img src="${d.thumb}" alt="">` : ''}</span><b>${esc(d.name || 'Ohne Namen')}</b><small>${d.w} × ${d.h} cm</small></button>`).join('');
}
function setTool(t) { tool = t; sel = null; document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t)); cv.classList.toggle('move', t === 'wahl'); zoomUI(); drawSoon(); panel(); }
function openDraft(d) { cur = d; sel = null; zoomReset(); hist = []; future = []; undoState(); side(); fit(); panel(); mat(); list(); persist(); if (view === 'guide') guide(); }
function resize(w, h) {
  w = Math.max(10, Math.min(200, Math.round(+w || cur.w))); h = Math.max(10, Math.min(200, Math.round(+h || cur.h)));
  const sx = w/cur.w, sy = h/cur.h, sc = Math.sqrt(sx*sy);
  cur.items.forEach(it => { if (it.k === 'f') { it.x *= sx; it.y *= sy; it.h *= sc; } else { it.pts = it.pts.map(p => [p[0]*sx, p[1]*sy]); it.w *= sc; } });
  cur.w = w; cur.h = h; zoomReset(); hist = []; future = []; undoState(); side(); fit(); panel(); mat(); saveSoon();
}

/* ---------- Ansichten ---------- */
const VIEWS = ['design', 'guide', 'figs'];
function setView(v) {
  const was = view; view = v; $('#view-design').hidden = v !== 'design'; $('#view-guide').hidden = v !== 'guide'; $('#view-figs').hidden = v !== 'figs';
  document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-selected', b.dataset.view === v));
  if (v === 'guide') guide(); else if (v === 'figs') figsView(); else fit();
  scrollTo({top:0});
  if (was !== v && typeof SHOT !== 'undefined') SHOT.whip($('#view-' + v), VIEWS.indexOf(v) > VIEWS.indexOf(was) ? 1 : -1); /* Kamera schwenkt zur neuen Ansicht */
  try { history.replaceState(null, '', v === 'guide' ? '#anleitung' : v === 'figs' ? '#figuren' : '#'); } catch (e) {}
}
function guide() {
  const el = $('#guide'); el.innerHTML = guideHTML(cur, cur.done || (cur.done = {})); vidWatch(el);
  const pc = $('#gplan'), W = Math.min(1100, Math.round((el.clientWidth || 900)*1.4)); pc.width = W; pc.height = Math.round(W*cur.h/cur.w);
  render(pc.getContext('2d'), cur, W, {grid:true, labels:true, u:W/700, cap:1100, cache:true});
  pc.style.width = '100%'; pc.style.maxWidth = Math.round(560*cur.w/Math.max(cur.w, cur.h)) + 'px';
  const figs = cur.items.filter(i => i.k === 'f');
  el.querySelectorAll('canvas[data-life]').forEach(c => { const f = figs[+c.dataset.life], s = 3, fc = figCanvas({...f, x:0, y:0}, s);
    c.width = fc.width; c.height = fc.height; c.getContext('2d').drawImage(fc, 0, 0);
    const cm = f.h/(100*s); c.style.width = (fc.width*cm) + 'cm'; c.style.height = (fc.height*cm) + 'cm'; });
}
function progress() {
  const boxes = [...document.querySelectorAll('#guide [data-step]')], ok = boxes.filter(b => b.checked).length;
  $('#gpct').textContent = `${ok} von ${boxes.length} Schritten erledigt`; $('.g-bar i').style.width = (boxes.length ? Math.round(ok/boxes.length*100) : 0) + '%';
  if (ok === boxes.length && boxes.length) { toast('Fertig! Glückwunsch zum Bild 🎉'); FX.party(); }
}

/* ---------- Ereignisse: Werkzeugleiste ---------- */
document.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
$('#undo').addEventListener('click', () => { if (!hist.length) return; future.push(JSON.stringify(cur.items)); cur.items = JSON.parse(hist.pop()); sel = null; changed(); });
$('#redo').addEventListener('click', () => { if (!future.length) return; hist.push(JSON.stringify(cur.items)); cur.items = JSON.parse(future.pop()); sel = null; changed(); });
$('#t-grid').addEventListener('click', e => { grid = !grid; e.currentTarget.setAttribute('aria-pressed', grid); drawSoon(); });
$('#t-lab').addEventListener('click', e => { showLab = !showLab; e.currentTarget.setAttribute('aria-pressed', showLab); drawSoon(); });
$('#show').addEventListener('click', () => { const c = document.createElement('canvas'), W = 1600; c.width = W; c.height = Math.round(W*cur.h/cur.w); render(c.getContext('2d'), cur, W, {cap:1600});
  try { const url = c.toDataURL('image/jpeg', .92); $('#ovimg').src = url; $('#ovdl').href = url; $('#ovdl').download = (cur.name || 'impasto-entwurf').replace(/[^\wäöüÄÖÜß -]+/g, '').trim().replace(/\s+/g, '-') + '.jpg'; } catch (e) {}
  $('#ov').classList.add('open'); $('#ovx').focus(); });
$('#ovx').addEventListener('click', () => $('#ov').classList.remove('open'));
/* 3D-Ansicht: Bündel (React Three Fiber, ca. 1 MB) erst beim ersten Öffnen laden */
let r3d = null;
const load3d = () => window.Relief3D ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/vendor/relief3d.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
function close3d() { if (r3d) { r3d.unmount(); r3d = null; } $('#ov3d').classList.remove('open'); }
$('#show3d').addEventListener('click', async () => {
  $('#ov3d').classList.add('open'); $('#r3dX').focus(); $('#r3dMsg').textContent = '3D wird vorbereitet …'; $('#r3dMsg').hidden = false;
  await new Promise(r => setTimeout(r, 30));
  const W = 1400, c = document.createElement('canvas'); c.width = W; c.height = Math.round(W*cur.h/cur.w); paint.flat = true; try { render(c.getContext('2d'), cur, W, {cap:W}); } finally { paint.flat = false; }
  paint.keepH = true; let p; try { p = paint(cur, W); } finally { paint.keepH = false; }
  try { await load3d(); } catch (e) { $('#r3dMsg').textContent = '3D konnte nicht geladen werden – bist du offline?'; return; }
  if (!$('#ov3d').classList.contains('open')) return;
  if (r3d) r3d.unmount();
  r3d = Relief3D.mount($('#r3d'), {color:c, height:p.hmap, W:p.width, H:p.height, k:p.width/cur.w, wcm:cur.w, hcm:cur.h, lift:1.6, bg:'#1b1714', light:{az:+$('#r3dAz').value, el:+$('#r3dEl').value}});
  $('#r3dMsg').hidden = true;
});
const light3d = () => r3d && r3d.light({az:+$('#r3dAz').value, el:+$('#r3dEl').value});
$('#r3dAz').addEventListener('input', light3d); $('#r3dEl').addEventListener('input', light3d);
$('#r3dGraze').addEventListener('click', () => { $('#r3dEl').value = 8; light3d(); });
$('#r3dX').addEventListener('click', close3d);
$('#ov').addEventListener('click', e => { if (e.target.id === 'ov') $('#ov').classList.remove('open'); });
$('#theme').addEventListener('click', () => { const r = document.documentElement, dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  r.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('impasto-theme', r.dataset.theme); } catch (e) {} });

/* ---------- Ereignisse: Zeichnen ---------- */
function placeFig(p) { pushHist(); cur.items.push(F(figType, p[0], p[1], figSize, figColor, ['maler','haenger'].includes(figType))); setTool('wahl'); sel = cur.items.length - 1; changed(); FX.place(); }
const moveItem = (it, dx, dy) => { if (it.k === 'f') { it.x += dx; it.y += dy; } else it.pts = it.pts.map(q => [q[0]+dx, q[1]+dy]); };
const toCm = e => { const p = devPt(e); return [(p[0] + OX)/(cv.width*Z)*cur.w, (p[1] + OY)/(cv.height*Z)*cur.h]; };
function hit(p) {
  for (let i = cur.items.length - 1; i >= 0; i--) { const it = cur.items[i];
    if (it.k === 'f') { const b = bbox(it); if (p[0] >= b[0] && p[0] <= b[0]+b[2] && p[1] >= b[1] && p[1] <= b[1]+b[3]) return i; }
    else for (let j = 1; j < it.pts.length; j++) { const a = it.pts[j-1], b = it.pts[j], dx = b[0]-a[0], dy = b[1]-a[1], l2 = dx*dx + dy*dy || 1, t = Math.max(0, Math.min(1, ((p[0]-a[0])*dx + (p[1]-a[1])*dy)/l2)); if (Math.hypot(p[0]-a[0]-t*dx, p[1]-a[1]-t*dy) < it.w/2 + .6) return i; } }
  return null;
}
cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {} ptrs.set(e.pointerId, devPt(e));
  if (ptrs.size === 2) { /* zweiter Finger: Strich verwerfen, Zoomen und Schieben mit zwei Fingern */
    if (drag && drag.mode === 'move' && drag.moved) { const h = hist.pop(); if (h) cur.items = JSON.parse(h); future = drag.fut || []; undoState(); }
    live = null; drag = null; cv.classList.remove('panning'); pinchStart(); pan = null; drawSoon(); return; }
  if (ptrs.size > 2 || pinch) return;
  if (e.button === 1 || space || (Z > 1 && tool === 'wahl' && hit(toCm(e)) == null)) { pan = {p:devPt(e), ox:OX, oy:OY}; cv.classList.add('panning'); if (tool === 'wahl' && sel != null) { sel = null; panel(); } drawSoon(); return; }
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  const p = toCm(e);
  if (tool === 'strich') { live = {k:'s', pts:[p], w:strokeW, color:strokeColor, seed:rnd()}; sel = null; drag = {mode:'draw'}; }
  else if (tool === 'figur' && e.pointerType === 'touch') drag = {mode:'place', p}; /* am Handy erst beim Loslassen setzen – zwei Finger sollen nur zoomen */
  else if (tool === 'figur') placeFig(p);
  else { sel = hit(p); drag = sel != null ? {mode:'move', last:p, moved:false, excl:null} : null; drawSoon(); panel(); } });
cv.addEventListener('pointermove', e => { if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, devPt(e));
  if (pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0]-b[0], a[1]-b[1]) || 1, m = [(a[0]+b[0])/2, (a[1]+b[1])/2];
    OX -= m[0] - pinch.m[0]; OY -= m[1] - pinch.m[1]; pinch.m = m; zoomAt(pinch.z*d/pinch.d, m[0], m[1]); clampV(); drawSoon(); return; }
  if (pan) { const p = devPt(e); OX = pan.ox - (p[0] - pan.p[0]); OY = pan.oy - (p[1] - pan.p[1]); clampV(); drawSoon(); return; }
  if (!drag || drag.mode === 'place') return; const p = toCm(e);
  if (drag.mode === 'draw') { const l = live.pts[live.pts.length - 1]; if (Math.hypot(p[0]-l[0], p[1]-l[1]) > .4) { live.pts.push(p); drawSoon(); } }
  else { const dx = p[0]-drag.last[0], dy = p[1]-drag.last[1], it = cur.items[sel]; if (!drag.moved) { drag.fut = future.slice(); pushHist(); drag.moved = true; if (it.k === 's') drag.excl = sel; }
    moveItem(it, dx, dy); drag.last = p; drawSoon(); } });
const end = e => { ptrs.delete(e.pointerId); if (pinch) { if (ptrs.size < 2) { pinch = null; drawSoon(); } else pinchStart(); /* anderes Fingerpaar: neu ansetzen, sonst springt der Zoom */ return; }
  if (pan) { pan = null; cv.classList.remove('panning'); drawSoon(); return; }
  if (!drag) return; const dg = drag; drag = null;
  if (dg.mode === 'place') { placeFig(dg.p); return; }
  if (dg.mode === 'draw') { if (live && live.pts.length > 1 && len(live.pts) > .8) { pushHist(); live.pts = chaikin(chaikin(live.pts)); cur.items.push(live); live = null; changed(); } else { live = null; drawSoon(); } }
  else if (dg.moved) changed(); else drawSoon(); };
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
cv.addEventListener('wheel', e => { /* Strg/Cmd + Mausrad oder Trackpad-Spreizen: zoomen; sonst bei Zoom verschieben */
  if (e.ctrlKey || e.metaKey) { e.preventDefault(); const p = devPt(e); zoomAt(Z*Math.exp(-e.deltaY*(e.deltaMode ? .05 : .0022)), p[0], p[1]); return; }
  if (Z <= 1) return; e.preventDefault(); const f = e.deltaMode ? 30 : 1; OX += (e.deltaX || (e.shiftKey ? e.deltaY : 0))*f*dpr; OY += (e.shiftKey ? 0 : e.deltaY)*f*dpr; clampV(); drawSoon(); }, {passive:false});
cv.addEventListener('dblclick', e => { if (tool !== 'wahl' || hit(toCm(e)) != null) return; const p = devPt(e); zoomAt(Z > 1 ? 1 : 2.5, p[0], p[1]); });
$('#zIn').addEventListener('click', () => zoomAt(Z*1.5)); $('#zOut').addEventListener('click', () => zoomAt(Z/1.5)); $('#zLab').addEventListener('click', () => { zoomReset(); drawSoon(); });
addEventListener('keyup', e => { if (e.key === ' ') { space = false; cv.classList.remove('space'); } });
addEventListener('blur', () => { space = false; cv.classList.remove('space'); });

/* ---------- Ereignisse: Kontext-Karte ---------- */
const ctx = $('#ctx');
ctx.addEventListener('input', e => { const t = e.target, k = t.dataset.k, it = sel != null ? cur.items[sel] : null;
  if (t.dataset.act === 'pcc') { if (it) { if (!sliding) { pushHist(); sliding = true; } it.color = t.value; } else strokeColor = t.value; changed(false); return; }
  if (!k) return; const v = +t.value;
  if (k === 'sw') strokeW = v; else if (k === 'fs') figSize = v; else if (it) { if (!sliding) { pushHist(); sliding = true; } it[k] = v; }
  const vv = $(k === 'air' ? '#va' : '#vv'); if (vv) vv.textContent = f1(v) + ' cm'; changed(false); });
ctx.addEventListener('change', e => { if (e.target.dataset.k || e.target.dataset.act === 'pcc') { sliding = false; panel(); drawSoon(); } });
ctx.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.dataset.act === 'pcc') return; const a = b.dataset.act, v = b.dataset.v, it = sel != null ? cur.items[sel] : null;
  if (a === 'ft') { figType = v; ctx.querySelectorAll('[data-act=ft]').forEach(f => f.classList.toggle('on', f.dataset.v === v)); return; }
  if (a === 'detail') { fgType = it && it.k === 'f' ? it.type : figType; fgColor = it && it.k === 'f' ? it.color : figColor; fgStage = 4; setView('figs'); return; }
  if (a === 'pc') { if (it) { pushHist(); it.color = v; } else strokeColor = v; }
  else if (a === 'fc') { if (it) { pushHist(); it.color = v; } else { figColor = v; } }
  else if (!it) return;
  else if (a === 'rope') { pushHist(); it.rope = b.checked; }
  else if (a === 'flip') { pushHist(); it.flip = !it.flip; }
  else if (a === 'rev') { pushHist(); it.pts = it.pts.slice().reverse(); toast('Zugrichtung umgekehrt'); }
  else if (a === 'copy') { pushHist(); const c = JSON.parse(JSON.stringify(it)); moveItem(c, 2, 2); if (c.k === 's') c.seed = rnd(); cur.items.push(c); sel = cur.items.length - 1; }
  else if (a === 'front') { pushHist(); cur.items.splice(sel, 1); cur.items.push(it); sel = cur.items.length - 1; }
  else if (a === 'rm') { pushHist(); cur.items.splice(sel, 1); sel = null; FX.remove(); }
  changed(); });

/* ---------- Ereignisse: Leinwand, Material, Notizen ---------- */
$('#fmts').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; const [w, h] = FMTS[+b.dataset.i]; resize(w, h); });
$('#cset').addEventListener('click', () => resize($('#cw').value, $('#ch').value));
$('#bgs').addEventListener('click', e => { const b = e.target.closest('[data-act=bg]'); if (!b) return; cur.bg = b.dataset.v; side(); changed(); });
$('#bgs').addEventListener('input', e => { if (e.target.id !== 'bgc') return; cur.bg = e.target.value; changed(false); });
$('#bgs').addEventListener('change', e => { if (e.target.id === 'bgc') side(); });
$('#texs').addEventListener('click', e => { const b = e.target.closest('[data-tex]'); if (!b) return; cur.tex = b.dataset.tex; side(); changed(false); });
$('#seed').addEventListener('click', () => { cur.seed = rnd(); changed(false); });
$('#nm').addEventListener('input', e => { cur.name = e.target.value; saveSoon(); });
$('#nt').addEventListener('input', e => { cur.notes = e.target.value; saveSoon(); });
$('#th').addEventListener('input', e => { cur.thick = +e.target.value; mat(); saveSoon(); });
$('#toGuide').addEventListener('click', () => setView('guide'));

/* ---------- Ereignisse: Entwürfe ---------- */
$('#list').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b) return; const d = drafts.find(x => x.id === b.dataset.id); if (d && d !== cur) openDraft(d); });
$('#new').addEventListener('click', () => { const d = blank(); drafts.push(d); openDraft(d); saveSoon(); toast('Neuer Entwurf angelegt'); });
$('#dup').addEventListener('click', () => { const d = JSON.parse(JSON.stringify(cur)); d.id = uid(); d.name = (cur.name || 'Entwurf') + ' (Kopie)'; d.t = Date.now(); d.done = {}; drafts.push(d); openDraft(d); saveSoon(); toast('Entwurf dupliziert'); });
$('#del').addEventListener('click', e => { const b = e.currentTarget; if (Date.now() - delArm > 3000) { delArm = Date.now(); b.textContent = 'Wirklich löschen?'; setTimeout(() => { b.textContent = 'Löschen'; }, 3000); return; }
  delArm = 0; b.textContent = 'Löschen'; drafts = drafts.filter(d => d.id !== cur.id); if (!drafts.length) drafts = [blank()]; openDraft(drafts[0]); persist(); toast('Entwurf gelöscht'); });
$('#exp').addEventListener('click', () => { const data = JSON.stringify({app:'impasto-skizzenbuch', v:1, drafts:drafts.map(d => ({...d, thumb:undefined}))}, null, 1);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], {type:'application/json'})); a.download = 'impasto-entwuerfe-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('Datei gespeichert'); });
$('#imp').addEventListener('click', () => $('#impf').click());
$('#impf').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const j = JSON.parse(await f.text()), arr = Array.isArray(j) ? j : j.drafts; if (!Array.isArray(arr)) throw 0; let n = 0;
    arr.forEach(d => { if (!d || !Array.isArray(d.items) || !(d.w > 0) || !(d.h > 0)) return; d.done = d.done || {}; const i = drafts.findIndex(x => x.id === d.id); if (i >= 0) drafts[i] = d; else drafts.push(d); d.thumb = thumb(d); n++; });
    persist(); list(); toast(n + ' Entwürfe geladen'); } catch (_) { toast('Die Datei konnte nicht gelesen werden'); } });

/* ---------- Ereignisse: Anleitung ---------- */
$('#back').addEventListener('click', () => setView('design'));
$('#print').addEventListener('click', () => print());
$('#greset').addEventListener('click', () => { cur.done = {}; persist(); guide(); toast('Häkchen zurückgesetzt'); });
$('#guide').addEventListener('change', e => { const id = e.target.dataset.step; if (!id) return; cur.done[id] = e.target.checked; if (!e.target.checked) delete cur.done[id]; persist(); progress(); });

/* ---------- Vorlagen ---------- */
const TPLS = templates(), FTPLS = filmTemplates(), ALLT = [...TPLS, ...FTPLS];
function tplList() {
  const card = t => `<button class="di" data-tpl="${t.id}"><span class="th"><img alt="" data-tplimg="${t.id}"></span><b>${esc(t.name)}</b><small>${t.from ? 'inspiriert von ' + esc(t.from) + ' · ' : ''}${t.w} × ${t.h} cm</small><span class="use">Als Entwurf übernehmen →</span></button>`;
  $('#tpls').innerHTML = TPLS.map(card).join(''); $('#ftpls').innerHTML = FTPLS.map(card).join('');
  /* Vorschaubilder erst malen, wenn sie ins Bild scrollen – und nur in Leerlaufzeit, damit der Start flüssig bleibt */
  const idle = window.requestIdleCallback || (f => setTimeout(f, 30)), todo = [], run = () => { const im = todo.shift(); if (!im) return; const t = ALLT.find(x => x.id === im.dataset.tplimg); if (t && !im.src) im.src = thumb(t); if (todo.length) idle(run); };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); if (!todo.length) idle(run); todo.push(e.target); } }), {rootMargin:'300px'}) : null;
  document.querySelectorAll('[data-tplimg]').forEach(im => io ? io.observe(im) : (todo.push(im), todo.length === 1 && idle(run)));
}
document.querySelectorAll('#tpls,#ftpls').forEach(el => el.addEventListener('click', e => { const b = e.target.closest('[data-tpl]'); if (!b) return; const t = ALLT.find(x => x.id === b.dataset.tpl);
  const d = JSON.parse(JSON.stringify(t)); d.id = uid(); d.t = Date.now(); d.done = {}; delete d.from; drafts.push(d); openDraft(d); saveSoon(); scrollTo({top:0, behavior:'smooth'}); toast('Vorlage „' + t.name + '“ übernommen'); }));

/* ---------- Figuren im Detail: vier Mal-Stufen ---------- */
const STAGES = {
  1: '<b>Umriss vorzeichnen:</b> mit weichem Bleistift oder Pastellkreide ganz leicht, oder mit der Pause aus der Anleitung übertragen. Erst die Proportionen prüfen – der Kopf ist etwa ein Siebtel der Höhe.',
  2: '<b>Silhouette füllen:</b> die ganze Figur einmal deckend in der Hauptfarbe ausmalen. Auf dunklem oder knalligem Grund vorher weiß unterlegen, dann leuchten die Farben.',
  3: '<b>Farbflächen:</b> Haut, Hose, Schuhe, Helm, Eimer … jede Fläche flach und deckend setzen. Erst die großen, dann die kleinen Flächen, dünne Linien zuletzt mit dem Liner.',
  4: '<b>Licht &amp; Schatten:</b> Licht kommt von links oben. Links und oben eine hellere Kante (Farbe + Weiß), rechts und unten dunkler (Farbe + etwas Braun). Zum Schluss der Schlagschatten rechts unten auf die Paste und winzige weiße Glanzpunkte.'
};
let fgType = 'haenger', fgStage = 4, fgFlip = false, fgColor = '#1fb5a8', fgZ = 1;
const bgPatch = {};
function patch(W) { W = Math.min(W, 1100); const key = cur.bg + (cur.tex || '') + W; if (!bgPatch[key]) bgPatch[key] = paint({w:12, h:12, bg:cur.bg, seed:7, items:[], tex:cur.tex}, W); return bgPatch[key]; }
function drawStage(cv, type, color, flip, stage, W) {
  const x = cv.getContext('2d'); cv.width = W; cv.height = W; x.drawImage(patch(W), 0, 0, W, W);
  const k = W*(type === 'maler' ? .0052 : .0062), f = {type, color, flip, rope:['haenger','maler','kletterer'].includes(type), h:100, x:W/2/k + (type === 'maler' ? (flip ? -4 : 4) : type === 'haenger' ? (flip ? 3 : -3) : 0), y:W*.9/k};
  if (stage === 4) { drawFig(x, f, k); return; }
  if (stage === 3) { FIGFLAT = true; try { drawFig(x, {...f, rope:false}, k, {noShadow:true}); } finally { FIGFLAT = false; } return; }
  const fc = figCanvas(f, f.h*k/100), sil = document.createElement('canvas'); sil.width = fc.width; sil.height = fc.height; const s2 = sil.getContext('2d');
  s2.drawImage(fc, 0, 0); s2.globalCompositeOperation = 'source-in'; s2.fillStyle = stage === 1 ? '#1c1712' : color; s2.fillRect(0, 0, sil.width, sil.height);
  const px = f.x*k - fc.ox, py = f.y*k - fc.oy;
  if (stage === 2) { x.drawImage(sil, px, py); return; }
  const o = document.createElement('canvas'); o.width = sil.width; o.height = sil.height; const oc = o.getContext('2d'), r = Math.max(1.2, W/400);
  for (let a = 0; a < 8; a++) oc.drawImage(sil, Math.cos(a*Math.PI/4)*r, Math.sin(a*Math.PI/4)*r);
  oc.globalCompositeOperation = 'destination-out'; oc.drawImage(sil, 0, 0);
  x.globalAlpha = .8; x.drawImage(o, px, py); x.globalAlpha = 1;
}
function figsView() {
  const list = $('#fgList');
  if (!list.children.length || list.dataset.bg !== cur.bg + (cur.tex || '')) {
    list.dataset.bg = cur.bg + (cur.tex || '');
    list.innerHTML = TYPES.map(([t, n]) => `<button class="fg-it" data-fg="${t}"><canvas width="220" height="220"></canvas>${n}</button>`).join('');
    list.querySelectorAll('[data-fg]').forEach(b => drawStage(b.querySelector('canvas'), b.dataset.fg, ['haenger'].includes(b.dataset.fg) ? '#1fb5a8' : '#23407a', false, 4, 220));
  }
  fgShow();
}
function fgShow() {
  const nm = typeName(fgType);
  $('#fgName').textContent = nm;
  document.querySelectorAll('[data-fg]').forEach(b => b.classList.toggle('on', b.dataset.fg === fgType));
  document.querySelectorAll('[data-st]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.st === fgStage));
  fgZoom();
  $('#fgStageTxt').innerHTML = STAGES[fgStage];
  $('#fgCols').innerHTML = sw(FIGC, fgColor, 'fgc');
  $('#fgTip').textContent = FIG_TIPS[fgType] || '';
  $('#fgPaints').textContent = [colorName(fgColor), ...(FIG_PAINTS[fgType] || [])].filter((v, i, a) => a.indexOf(v) === i).join(' · ') + ' · Pinsel: ' + brushFor(4);
}
function fgZoom(cx, cy) { /* Figur bis 4× vergrößern: Canvas wird breiter, der Rahmen scrollt; cx/cy = Punkt (0..1), der stehen bleibt */
  const box = $('#fgBox'), c = $('#fgCv'), bw = box.clientWidth || 500, fx = cx == null ? .5 : cx, fy = cy == null ? .55 : cy;
  const ax = (box.scrollLeft + bw*fx)/(c.clientWidth || bw), ay = (box.scrollTop + box.clientHeight*fy)/(c.clientHeight || bw);
  c.style.width = c.style.height = fgZ > 1 ? bw*fgZ + 'px' : ''; box.classList.toggle('zoomed', fgZ > 1);
  const W = Math.min(fgZ > 1 ? 3600 : 1100, Math.round(bw*fgZ*DPR()));
  drawStage(c, fgType, fgColor, fgFlip, fgStage, W);
  box.scrollLeft = ax*bw*fgZ - bw*fx; box.scrollTop = ay*bw*fgZ - box.clientHeight*fy;
  $('#fgZLab').textContent = Math.round(fgZ*100) + ' %'; $('#fgZOut').disabled = fgZ <= 1; $('#fgZIn').disabled = fgZ >= 4;
}
const fgZoomTo = (z, e) => { const nz = Math.max(1, Math.min(4, z)); if (nz === fgZ) return; fgZ = nz; if (e) { const r = $('#fgBox').getBoundingClientRect(); fgZoom((e.clientX - r.left)/r.width, (e.clientY - r.top)/r.height); } else fgZoom(); };
$('#fgZIn').addEventListener('click', () => fgZoomTo(fgZ*2)); $('#fgZOut').addEventListener('click', () => fgZoomTo(fgZ/2)); $('#fgZLab').addEventListener('click', () => fgZoomTo(1));
$('#fgBox').addEventListener('dblclick', e => fgZoomTo(fgZ >= 4 ? 1 : fgZ*2, e));
$('#fgBox').addEventListener('wheel', e => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); clearTimeout(fgZoomTo.t); /* Ziel sammeln (Trackpad schickt viele kleine Schritte), erst danach neu malen */
  fgZoomTo.z = Math.max(1, Math.min(4, (fgZoomTo.z || fgZ)*Math.exp(-e.deltaY*(e.deltaMode ? .05 : .004))));
  fgZoomTo.t = setTimeout(() => { const z = Math.round(fgZoomTo.z*4)/4; fgZoomTo.z = 0; fgZoomTo(z, e); }, 90); }, {passive:false});
{ let fp = null; const box = $('#fgBox');
  box.addEventListener('pointerdown', e => { if (fgZ <= 1 || e.pointerType === 'touch' || e.target !== $('#fgCv')) return; /* nicht auf den Scrollbalken */ fp = [e.clientX, e.clientY, box.scrollLeft, box.scrollTop]; box.setPointerCapture(e.pointerId); box.classList.add('panning'); });
  box.addEventListener('pointermove', e => { if (!fp) return; box.scrollLeft = fp[2] - (e.clientX - fp[0]); box.scrollTop = fp[3] - (e.clientY - fp[1]); });
  const up = () => { fp = null; box.classList.remove('panning'); }; box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up); }
$('#fgList').addEventListener('click', e => { const b = e.target.closest('[data-fg]'); if (!b) return; fgType = b.dataset.fg; fgFlip = false; fgZ = 1; fgShow(); if (innerWidth < 900) $('#fgDet').scrollIntoView({behavior:'smooth'}); });
$('#fgStages').addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (!b) return; fgStage = +b.dataset.st; fgShow(); });
$('#fgCols').addEventListener('click', e => { const b = e.target.closest('[data-act=fgc]'); if (!b) return; fgColor = b.dataset.v; fgShow(); });
$('#fgFlip').addEventListener('click', () => { fgFlip = !fgFlip; fgShow(); });
const fgStep = d => { const i = TYPES.findIndex(t => t[0] === fgType); fgType = TYPES[(i + d + TYPES.length) % TYPES.length][0]; fgFlip = false; fgZ = 1; fgShow(); };
$('#fgPrev').addEventListener('click', () => fgStep(-1)); $('#fgNext').addEventListener('click', () => fgStep(1));
$('#fgUse').addEventListener('click', () => { figType = fgType; figColor = fgColor; setView('design'); setTool('figur'); toast('Jetzt auf die Leinwand tippen'); });

/* ---------- Mal-Modus: ein Schritt nach dem anderen ---------- */
const mm = {list:[], i:0, lock:null, tick:0, zoom:true};
const hm = ms => { const m = Math.max(0, Math.round(ms/60000)), h = Math.floor(m/60); return h ? `${h} h ${m%60} min` : `${m} min`; };
const when = t => new Date(t).toLocaleString('de-DE', {weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
function mmOpen() {
  const G = buildGuide(cur); mm.list = [];
  G.steps.forEach((s, si) => s.items.forEach(it => mm.list.push({...it, sec:s.title, secN:si + 1, meta:s.meta})));
  mm.i = Math.max(0, mm.list.findIndex(x => !cur.done[x.id]));
  $('#mm').hidden = false; document.body.style.overflow = 'hidden';
  if (typeof SHOT !== 'undefined') SHOT.portal(view === 'guide' ? $('#gplan') : $('#cv'), $('#mm'), $('#mm').children); /* der Plan geht zum Mal-Modus auf */
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => { mm.lock = l; }).catch(() => {}); } catch (e) {}
  clearInterval(mm.tick); mm.tick = setInterval(mmTimer, 15000); mmShow(); $('#mmNext').focus();
}
function mmClose() { $('#mm').hidden = true; document.body.style.overflow = ''; clearInterval(mm.tick); try { mm.lock && mm.lock.release(); } catch (e) {} mm.lock = null; if (view === 'guide') guide(); }
function mmShow() {
  const st = mm.list[mm.i], n = mm.list.length, ok = mm.list.filter(x => cur.done[x.id]).length;
  $('#mmSec').textContent = `${st.secN}. ${st.sec} · ${st.meta}`; $('#mmCount').textContent = `Schritt ${mm.i + 1} von ${n}`;
  $('#mmBar').style.width = Math.round(ok/n*100) + '%'; $('#mmTxt').innerHTML = st.html + (st.vid ? vidHTML(st.vid) : ''); vidWatch($('#mmTxt')); $('#mmDone').hidden = !cur.done[st.id];
  $('#mmPrev').disabled = mm.i === 0; $('#mmNext').textContent = mm.i === n - 1 ? 'Fertig 🎉' : 'Erledigt – weiter →';
  /* Plan mit Markierung; mit Zoom wird der aktuelle Teil herangeholt */
  const c = $('#mmCv'), W = 1000, k = W/cur.w; c.width = W; c.height = Math.round(cur.h*k); const x = c.getContext('2d');
  const idx = st.ref ? labels(cur).indexOf(st.ref) : -1, b = idx >= 0 ? bbox(cur.items[idx]) : null, p = 1.2;
  let v = [0, 0, cur.w]; /* sichtbarer Ausschnitt: links, oben, Breite in cm */
  const vw = b ? Math.min(cur.w, Math.max(14, b[2] + 10, (b[3] + 10)*cur.w/cur.h)) : cur.w, vh = vw*cur.h/cur.w, canZ = vw < cur.w*.85;
  if (canZ && mm.zoom) { v = [Math.max(0, Math.min(cur.w - vw, b[0] + b[2]/2 - vw/2)), Math.max(0, Math.min(cur.h - vh, b[1] + b[3]/2 - vh/2)), vw]; }
  const z = cur.w/v[2], k2 = k*z;
  if (z > 1) { x.setTransform(1, 0, 0, 1, -v[0]*k2, -v[1]*k2); render(x, cur, W*z, {grid:true, labels:true, u:W/600, cap:1000, cache:true, vp:[Math.round(v[0]*k2), Math.round(v[1]*k2), W, c.height], hi:true}); x.setTransform(1, 0, 0, 1, 0, 0); }
  else render(x, cur, W, {grid:true, labels:true, u:W/600, cap:1000, cache:true});
  if (b) { const r = [(b[0]-p-v[0])*k2, (b[1]-p-v[1])*k2, (b[2]+2*p)*k2, (b[3]+2*p)*k2];
    x.save(); x.fillStyle = 'rgba(10,8,6,.55)'; x.beginPath(); x.rect(0, 0, W, c.height); x.rect(r[0], r[1], r[2], r[3]); x.fill('evenodd');
    x.strokeStyle = '#ff4d12'; x.lineWidth = 5; x.setLineDash([16, 10]); x.strokeRect(r[0], r[1], r[2], r[3]); x.restore();
    $('#mmCap').textContent = st.ref + ' ist markiert · Raster 10 cm' + (z > 1 ? ' · ' + String(Math.round(z*10)/10).replace('.', ',') + '× vergrößert' : ''); }
  else $('#mmCap').textContent = 'Plan mit 10-cm-Raster';
  const zb = $('#mmZoom'); zb.hidden = !canZ; zb.setAttribute('aria-pressed', mm.zoom); zb.textContent = mm.zoom ? 'Ganzen Plan zeigen' : 'Teil heranzoomen';
  c.style.aspectRatio = cur.w + '/' + cur.h; mmTimer();
}
function mmTimer() {
  const st = mm.list[mm.i], el = $('#mmTimer'); if (!st || !st.timer) { el.innerHTML = ''; return; }
  cur.timers = cur.timers || {}; const end = cur.timers[st.id], now = Date.now();
  if (!end) el.innerHTML = `<span>⏱ Trockenzeit <b>${st.timer} h</b></span><button class="act primary" data-tm="start">Timer starten</button>`;
  else if (end > now) el.innerHTML = `<span>⏱ Noch</span><span class="big">${hm(end - now)}</span><span>– trocken ab <b>${when(end)}</b></span><button class="act" data-tm="stop">Timer stoppen</button>`;
  else el.innerHTML = `<span>✓ Trockenzeit vorbei seit <b>${when(end)}</b> – kurz mit dem Fingernagel prüfen, dann weiter.</span><button class="act" data-tm="stop">Zurücksetzen</button>`;
}
$('#mmStart').addEventListener('click', mmOpen);
$('#mmZoom').addEventListener('click', () => { mm.zoom = !mm.zoom; mmShow(); });
$('#mmX').addEventListener('click', mmClose);
$('#mmPrev').addEventListener('click', () => { if (mm.i > 0) { mm.i--; mmShow(); } });
$('#mmSkip').addEventListener('click', () => { if (mm.i < mm.list.length - 1) { mm.i++; mmShow(); } });
$('#mmNext').addEventListener('click', () => { const st = mm.list[mm.i]; cur.done[st.id] = true; persist();
  if (mm.i >= mm.list.length - 1) { mmClose(); toast('Fertig! Glückwunsch zum Bild 🎉'); FX.party(); return; } mm.i++; mmShow(); $('#mm .mm-body').scrollTop = 0; });
$('#mmTimer').addEventListener('click', e => { const b = e.target.closest('[data-tm]'); if (!b) return; const st = mm.list[mm.i]; cur.timers = cur.timers || {};
  if (b.dataset.tm === 'start') { cur.timers[st.id] = Date.now() + st.timer*3600000; toast('Timer läuft – du kannst die Seite schließen'); } else delete cur.timers[st.id];
  persist(); mmTimer(); });

/* ---------- Tastatur ---------- */
addEventListener('keydown', e => {
  if (e.target.matches('input,textarea')) return;
  if ($('#ov3d').classList.contains('open')) { if (e.key === 'Escape') close3d(); return; }
  if (!$('#mm').hidden) { if (e.key === 'Escape') mmClose(); else if (e.key === 'ArrowRight') $('#mmNext').click(); else if (e.key === 'ArrowLeft') $('#mmPrev').click(); else if (e.key.toLowerCase() === 'z' && !e.ctrlKey && !e.metaKey && !$('#mmZoom').hidden) $('#mmZoom').click(); return; }
  if (e.key === 'Escape') { $('#ov').classList.remove('open'); if (sel != null) { sel = null; drawSoon(); panel(); } return; }
  if (view !== 'design') return;
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (mod && k === 'z' && !e.shiftKey) { e.preventDefault(); $('#undo').click(); return; }
  if (mod && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); $('#redo').click(); return; }
  if (mod && (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '0')) { e.preventDefault(); e.key === '0' ? (zoomReset(), drawSoon()) : zoomAt(e.key === '-' ? Z/1.5 : Z*1.5); return; }
  if (mod) return;
  if (e.key === '+' || e.key === '=') { zoomAt(Z*1.5); return; } if (e.key === '-') { zoomAt(Z/1.5); return; } if (e.key === '0') { zoomReset(); drawSoon(); return; }
  if (e.key === ' ' && Z > 1 && !e.target.closest('button,a,select,[tabindex]')) { e.preventDefault(); space = true; cv.classList.add('space'); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel != null) { e.preventDefault(); pushHist(); cur.items.splice(sel, 1); sel = null; changed(); FX.remove(); return; }
  if (sel != null && e.key.startsWith('Arrow')) { e.preventDefault(); const st = e.shiftKey ? 2 : .5, dx = e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0, dy = e.key === 'ArrowUp' ? -st : e.key === 'ArrowDown' ? st : 0, it = cur.items[sel];
    pushHist(); moveItem(it, dx, dy); changed(); return; }
  if (k === 's') setTool('strich'); else if (k === 'f') setTool('figur'); else if (k === 'v') setTool('wahl');
  else if (k === 'r') $('#t-grid').click(); else if (k === 'n') $('#t-lab').click();
});

/* ---------- Start ---------- */
try { const t = localStorage.getItem('impasto-theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) {}
new ResizeObserver(() => fit()).observe($('#wrap'));
PAINT_DONE = () => { if (view === 'design' && Z > 1) draw(true); if (!$('#mm').hidden) mmShow(); };
{ let bw = 0; new ResizeObserver(() => { const w = $('#fgBox').clientWidth; if (view === 'figs' && w && bw && Math.abs(w - bw) > 2) fgZoom(); bw = w; }).observe($('#fgBox')); }
load(); setTool('strich'); openDraft(cur); tplList();
if (location.hash === '#anleitung') setView('guide'); else if (location.hash === '#figuren') setView('figs');
setTimeout(() => { drafts.forEach(d => { if (!d.thumb) d.thumb = thumb(d); }); persist(); list(); }, 60);
}
