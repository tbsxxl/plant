/* Kleine Pixel-Effekte (pixelfx, MIT – siehe js/vendor/pixelfx-LICENSE.txt).
   Jeder Effekt bekommt ein eigenes, kurzlebiges Canvas über der Seite; nichts läuft, wenn kein Effekt spielt. */
const FX = (() => {
  const ok = () => typeof PFX !== 'undefined' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const live = new Set();
  let raf = 0, last = 0, lastPt = null;

  // letzter Zeigerpunkt auf der Leinwand – dort entsteht der Staub beim Setzen und Löschen
  addEventListener('pointerdown', e => { if (e.target.id === 'cv') lastPt = [e.clientX, e.clientY]; }, true);
  addEventListener('pointerup', e => { if (e.target.id === 'cv') lastPt = [e.clientX, e.clientY]; }, true);

  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    for (const p of live) {
      p.fx.update(dt);
      PFX.clearFrame(p.frame); p.fx.draw(p.frame);
      PFX.composite(p.frame, p.img.data, null, p.light);
      p.ctx.putImageData(p.img, 0, 0);
      if (p.fx.done() || p.fx.t > p.fx.meta.duration + .2) { p.cv.remove(); live.delete(p); }
    }
    raf = live.size ? requestAnimationFrame(loop) : 0;
  }

  // x/y: Bildschirmpunkt (CSS-Pixel), an dem der Ursprung des Effekts liegt; s: Größe eines Effekt-Pixels
  function play(mod, x, y, s, o = {}, light = 1) {
    if (!ok() || live.size > 6) return;
    const [w, h] = mod.meta.size, [ox, oy] = mod.meta.origin;
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h; cv.className = 'pfx'; cv.setAttribute('aria-hidden', 'true');
    Object.assign(cv.style, { width: w*s + 'px', height: h*s + 'px', left: Math.round(x - ox*s) + 'px', top: Math.round(y - oy*s) + 'px' });
    document.body.append(cv);
    const frame = PFX.createFrame(w, h, -ox, -oy);
    live.add({ cv, ctx: cv.getContext('2d'), img: new ImageData(w, h), frame, light, fx: PFX.createFx(mod, { seed: (Math.random()*1e6) | 0, ...o }) });
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }

  // Staub in Farbtönen von Leinwand und Paste statt lila-grau
  const DUST = ['#4a4036', '#8a7c6a', '#bfb29e', '#e2d9c8', '#f6f1e7', '#ffffff'];
  const atCanvas = () => {
    const r = $('#cv').getBoundingClientRect();
    return lastPt && lastPt[0] >= r.left && lastPt[0] <= r.right && lastPt[1] >= r.top && lastPt[1] <= r.bottom ? lastPt : null;
  };
  return {
    // eine Figur ist gesetzt worden
    place() { const p = atCanvas(); if (p) play(PFX.fx.poof, p[0], p[1] + 10, 1, { palette: DUST }, .5); },
    // ein Element wurde gelöscht
    remove() { const p = atCanvas(); if (p) play(PFX.fx.poof, p[0], p[1] + 14, 1.5, { palette: DUST, stars: ['#bfb29e', '#e2d9c8', '#ffffff'] }, .4); },
    // Bild fertig: Konfetti vom unteren Bildschirmrand
    party() {
      const vw = innerWidth, s = Math.max(2, Math.min(4, Math.floor(vw / 220)));
      play(PFX.fx.confetti, vw / 2, innerHeight - 8, s);
    },
  };
})();
