const {chromium} = require('playwright'), fs = require('fs'); const A = '/home/user/film/assets/';
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({viewport:{width:1600,height:1000}, deviceScaleFactor:2});
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('http://localhost:8767/'); await pg.waitForTimeout(1500);
  await pg.screenshot({path:A+'app-design.png'});
  // Strich zeichnen: Einzelbilder der Leinwand
  const r = await pg.$eval('#cv', c => { const b = c.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
  await pg.click('[data-tool=strich]');
  const clip = {x:r[0], y:r[1], width:r[2], height:r[3]}; fs.mkdirSync(A+'draw', {recursive:true});
  let n = 0; await pg.screenshot({path:A+`draw/${String(n++).padStart(3,'0')}.png`, clip});
  const P = i => [r[0]+r[2]*(.18+.6*i), r[1]+r[3]*(.78-.5*i+.12*Math.sin(i*3.1))];
  await pg.mouse.move(...P(0)); await pg.mouse.down();
  for (let i = 1; i <= 22; i++) { await pg.mouse.move(...P(i/22)); await pg.waitForTimeout(40); await pg.screenshot({path:A+`draw/${String(n++).padStart(3,'0')}.png`, clip}); }
  await pg.mouse.up(); await pg.waitForTimeout(900);
  for (let i = 0; i < 4; i++) await pg.screenshot({path:A+`draw/${String(n++).padStart(3,'0')}.png`, clip});
  // Figur setzen
  await pg.click('[data-tool=figur]'); await pg.mouse.click(r[0]+r[2]*.55, r[1]+r[3]*.45); await pg.waitForTimeout(80);
  for (let i = 0; i < 12; i++) { await pg.screenshot({path:A+`draw/${String(n++).padStart(3,'0')}.png`, clip}); await pg.waitForTimeout(70); }
  await pg.waitForTimeout(1600); await pg.screenshot({path:A+`draw/${String(n++).padStart(3,'0')}.png`, clip});
  await pg.keyboard.press('Control+z'); await pg.keyboard.press('Control+z'); await pg.waitForTimeout(900);
  // weitere Ansichten
  for (const [v, f] of [['figuren','app-figuren.png'], ['anleitung','app-anleitung.png']]) {
    await pg.click(v === 'figuren' ? '#tab-figs' : '#tab-guide'); await pg.waitForTimeout(1800); await pg.screenshot({path:A+f});
  }
  await pg.evaluate(() => $('#mmStart').click()); await pg.waitForTimeout(2500); await pg.evaluate(() => $('#mmNext').click()); await pg.evaluate(() => $('#mmNext').click()); await pg.waitForTimeout(1200);
  await pg.screenshot({path:A+'app-malmodus.png'}); await pg.keyboard.press('Escape'); await pg.waitForTimeout(500);
  // Relief für Blender: Farbe + Höhenkarte
  await pg.click('#tab-design'); await pg.waitForTimeout(800);
  const out = await pg.evaluate(() => { const ds = JSON.parse(localStorage.getItem('impasto-skizzen-v1')), id = localStorage.getItem('impasto-skizzen-v1-cur'), cur = ds.find(x => x.id === id); const W = 2000, c = document.createElement('canvas'); c.width = W; c.height = Math.round(W*cur.h/cur.w); render(c.getContext('2d'), cur, W, {cap:W});
    paint.keepH = true; const p = paint(cur, W); paint.keepH = false; const h = p.hmap; let mx = 0; for (const v of h) if (v > mx) mx = v;
    const u = new Uint8Array(h.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i+32768));
    return {png:c.toDataURL('image/png'), W:p.width, H:p.height, k:p.width/cur.w, wcm:cur.w, hcm:cur.h, mx, h:btoa(s)}; });
  fs.writeFileSync(A+'relief-color.png', Buffer.from(out.png.split(',')[1], 'base64'));
  fs.writeFileSync(A+'relief-h.f32', Buffer.from(out.h, 'base64'));
  fs.writeFileSync(A+'relief.json', JSON.stringify({W:out.W, H:out.H, k:out.k, wcm:out.wcm, hcm:out.hcm, max:out.mx}));
  console.log(JSON.stringify({W:out.W,H:out.H,k:out.k,mx:out.mx}), 'errs', errs); await b.close();
})();
