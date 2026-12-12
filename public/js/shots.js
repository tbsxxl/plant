/* Impasto-Skizzenbuch – Kamera-Übergänge zwischen den Ansichten.
   Nach den Übergangs-Karten von Video ShotCraft (github.com/Vincentwei1021/video-shotcraft, references/shots/transition):
   · Whip-Pan mit Vollbremsung: erst schnell und verwischt (70 % des Wegs in 30 % der Zeit), dann langer, weicher Auslauf.
   · Portal-Wipe: das angetippte Element hebt sich kurz an (−10 px, 1,03×), dann wächst es zum Fenster,
     in dem die neue Ansicht schon steckt (Kurve 0.7,0,0.3,1 – erst langsam, dann schnell); der Inhalt wird gegenläufig skaliert.
   Ein Übergang je Wechsel, nie zwei übereinander. Bei „Bewegung reduzieren“ passiert nichts. */
'use strict';
const SHOT = (() => {
  const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ok = el => el && el.animate && !still();
  /* neue Ansicht kommt aus Richtung dir (1 = von rechts, −1 = von links) herein */
  function whip(el, dir) {
    if (!ok(el)) return;
    el.getAnimations().forEach(a => a.cancel());
    const de = document.documentElement; de.style.overflowX = 'hidden'; /* sonst wird die Seite auf dem Handy kurz breiter */
    const a = el.animate([
      {transform:`translateX(${dir*34}vw)`, filter:'blur(12px)', opacity:.25},
      {transform:`translateX(${dir*10}vw)`, filter:'blur(5px)', opacity:1, offset:.3, easing:'cubic-bezier(.15,.85,.25,1)'},
      {transform:'none', filter:'blur(0)', opacity:1}], {duration:560, easing:'linear'});
    a.finished.catch(() => {}).finally(() => { if (!document.getAnimations().some(x => x.effect && x.effect.target && x.effect.target.classList && x.effect.target.classList.contains('view'))) de.style.overflowX = ''; });
  }
  /* from: Element, aus dem die Ansicht „aufgeht“; to: die neue Vollbild-Ansicht (schon sichtbar); inner: ihre Teile, gegenläufig skaliert */
  function portal(from, to, inner) {
    if (!ok(to) || !from) return Promise.resolve();
    const r = from.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    if (!r.width || r.bottom < 0 || r.top > H) return Promise.resolve();
    const clip = `inset(${Math.max(0, r.top)}px ${Math.max(0, W - r.right)}px ${Math.max(0, H - r.bottom)}px ${Math.max(0, r.left)}px round 14px)`;
    to.style.clipPath = 'inset(50% 50% 50% 50%)'; /* sofort unsichtbar, solange sich der Plan anhebt */
    const lift = from.animate([{transform:'none'}, {transform:'translateY(-10px) scale(1.03)', boxShadow:'0 18px 40px rgba(0,0,0,.25)'}], {duration:170, easing:'cubic-bezier(.3,0,.2,1)', fill:'forwards'});
    return lift.finished.then(() => {
      const a = to.animate([{clipPath:clip}, {clipPath:'inset(0px 0px 0px 0px round 0px)'}], {duration:620, easing:'cubic-bezier(.7,0,.3,1)'});
      [...(inner || [])].forEach(c => c.animate && c.animate([{transform:'scale(1.12)', opacity:.4}, {transform:'none', opacity:1}], {duration:620, easing:'cubic-bezier(.7,0,.3,1)'}));
      to.style.clipPath = '';
      return a.finished;
    }).catch(() => {}).finally(() => { to.style.clipPath = ''; lift.cancel(); });
  }
  return {whip, portal};
})();
