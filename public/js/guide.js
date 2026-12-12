/* Impasto-Skizzenbuch – erzeugt aus einem Entwurf eine genaue Schritt-für-Schritt-Anleitung */
'use strict';

const FIG_TIPS = {
  hecht: 'Waagerecht in der Luft, Blick nach rechts: hinteres Bein lang gestreckt, vorderes angewinkelt nach unten. Dunkelrote Shorts und Kappe, weißes Shirt, Arm weit vorn, Schläger als feiner schwarzer Ring. Ball als gelber Punkt knapp davor.',
  aufschlag: 'Von hinten: Beine als schmales V, Fußspitzen nach unten gestreckt. Kleid in Figurfarbe, Oberteil etwas heller, blonder Dutt. Ein Arm senkrecht hoch, Schläger als feiner Ring darüber.',
  koffer: 'Seitlich im Schritt nach rechts, dunkle Hose, Jacke in Figurfarbe, dunkles Haar mit Zopf. Hinter ihr ein silbergrauer Rollkoffer mit zwei Rillen, der Arm zieht am dünnen Griff.',
  kraul: 'Von oben gesehen: schmaler Körper in Hautton, dunkle Badehose, ein Arm weit nach vorn gestreckt, der andere hinten. Kappe in Figurfarbe. Zum Schluss mit fast trockenem Pinsel weiße Spritzer um Kopf, Hand und Füße tupfen.',
  reifen: 'Von oben: erst der Reifen als Kreis in Figurfarbe mit vier weißen Streifen, innen Wasserblau, darin Oberkörper und dunkler Kopf, die Arme liegen auf dem Reifen, Beine hängen nach unten ins Wasser.',
  tennis: 'Ganz in Weiß, Shirt in Figurfarbe, ein Arm hoch mit dünnem schwarzem Schläger (ovaler Ring), daneben ein winziger gelber Ball.',
  springer: 'Gestreckt im Flug, schräg nach rechts unten: Beine zusammen, Badehose in Figurfarbe, Arme lang nach vorn, Kopf zwischen den Armen.',
  mantel: 'Seitlich im Schritt. Erst die dunklen Hosenbeine und Schuhe, dann der lange Mantel in Figurfarbe mit Gürtel und Kragen, der Arm mit dem braunen Koffer, zuletzt Kopf und Hut mit breiter Krempe.',
  waechter: 'Der Umhang ist fast ein Dreieck, unten weit. Erst den Speer (dünne braune Linie), dann den Umhang in Figurfarbe mit ein paar senkrechten Falten, darüber den Fellkragen in Braun und die Kapuze.',
  koch: 'Weiße Kochjacke mit zwei Knopfreihen, Schürze in Figurfarbe mit Bändern zum Hals, dunkle Hose. Ein Arm trägt einen Teller hoch über der Schulter – mit einem winzigen Farbtupfer als Essen.',
  besen: 'Erst den Besen: langer brauner Stiel, hinten ein Büschel Stroh. Darauf die Figur im Umhang (Figurfarbe), Knie angezogen, Hände vorn am Stiel. Der Schal weht in Gelb mit dunklen Streifen nach hinten.',
  fallschirm: 'Der Schirm ist die größte Fläche: eine flache Kuppel in Figurfarbe mit welligem Rand und ein paar Nähten. Dann sechs hauchdünne Leinen zum Springer, der klein in Oliv darunter hängt, Arme an den Gurten.',
  rakete: 'Schräg nach rechts oben. Spitze Zigarrenform in Figurfarbe, zwei dunklere Flossen hinten, ein rundes Bullauge in Hellblau mit grauem Rand, hinten die Flamme in Gelb und Orange.',
  paintball: 'Kniend, seitlich. Trikot in Figurfarbe mit einem orangen Farbtreffer, dunkle Hose, schwarze Maske mit hellblauem Visier, Markierer als schwarzer Balken mit gelbem Kugelbehälter.',
  haenger: 'Von hinten gesehen, hängt ruhig am Seil. Reihenfolge: Jeans-Beine leicht gespreizt → dunkle Stiefel → zwei Eimer seitlich (grün und gelb) mit Pinselstielen → brauner Werkzeuggürtel → Hemd in Figurfarbe mit ein paar dunklen Falten → braunes Gurtzeug als „H“ → Arme hängend → Nacken, Haaransatz → gelber Helm → silberner Karabiner. Das Seil zuletzt bis zur Oberkante.',
  kletterer: 'Von hinten an der Wand: ein Arm weit nach oben zum Griff, ein Bein seitlich angezogen. Roter Klettergurt, weißer Chalkbag, weißer Helm. Die Griffe als bunte Punkte unter Händen und Füßen.',
  eislauf: 'Seitlich, nach vorn gebeugt, ein Bein weit nach hinten gestreckt. Weiße Schlittschuhe mit silberner Kufe, Jacke in Figurfarbe, langer weißer Schal mit roter Spitze, rote Mütze mit Bommel.',
  wanderer: 'Seitlich im Schritt. Erst den großen gelben Rucksack mit grüner Isomatte oben, dann Jacke in Figurfarbe, braune Hose, dunkle Schuhe, Wanderstock schräg nach vorn.',
  schirm: 'Erst Handtuch (weiß mit Streifen) und die liegende Person, dann der Stock, zuletzt der Schirm: Segmente abwechselnd Figurfarbe und Weiß, die Spitze etwas dunkler.',
  maler: 'Rücken zum Betrachter. Reihenfolge: Jeans-Beine (eins gestreckt, eins angewinkelt gegen die Paste gestemmt) → weißes Shirt → Weste in Figurfarbe → gelbe Gurte als X → Helm → Farbrolle am langen Stiel. Die Rolle zeigt immer auf den Strich, den der Maler „gerade malt“.',
  watt: 'Gelbe Regenjacke als Rechteck mit runden Ecken, Hose in Figurfarbe, nackte Unterschenkel in Hautton, kleiner grauer Eimer in der Hand, gelber Südwester.',
  kutter: 'Erst den Rumpf als Trapez in Figurfarbe, darauf eine weiße Linie und das weiße Steuerhaus mit zwei hellblauen Fenstern. Mast und Takelage zuletzt mit dem feinsten Pinsel in Dunkelbraun.',
  surf: 'Weißes, ovales Brett zuerst. Darauf Beine leicht gegrätscht, Shorts in Figurfarbe, Arme weit ausgebreitet für die Balance.',
  schwimmer: 'Nur Kopf, Schultern und ein Arm im Kraulzug sind sichtbar. Badekappe in Figurfarbe, dahinter zwei, drei weiße Wellenstriche.',
  ski: 'Skier als schräge dunkle Linie, Knie gebeugt, Oberkörper nach vorn, Jacke in Figurfarbe, roter Helm, zwei dünne Stöcke.',
  golfer: 'Pullover in Figurfarbe, dunkle Hose, Schläger als dünne dunkle Linie nach rechts unten, winziger weißer Ball am Schlägerkopf.',
  kicker: 'Trikot in Figurfarbe, weiße Hose, Stutzen in Trikotfarbe, ein Bein weit nach hinten zum Schuss ausgeholt, dunkle Schuhe.',
  torwart: 'Liegt fast waagerecht in der Luft (ca. 65° gekippt). Trikot in Figurfarbe, beide Arme gestreckt, weiße Handschuhe als Punkte.',
  ball: 'Weißer Kreis, dann mit dem feinsten Pinsel ein schwarzes Fünfeck in die Mitte und angeschnittene Fünfecke am Rand.',
  tor: 'Pfosten und Latte in Weiß mit dem Liner, das Netz als sehr dünne, halbtransparente Linien (Farbe mit Wasser verdünnen).',
  fan: 'Trikot in Figurfarbe, dunkle Hose, beide Arme hoch, darüber ein rot-weiß gestreifter Schal (abwechselnd kleine Rechtecke).',
  leuchtturm: 'Vier Ringe von unten nach oben, abwechselnd Figurfarbe und Gelb, nach oben schmaler. Darauf dunkles Geländer, hellgelbe Laterne, rotes Dach, dunkle Tür.'
};
const FIG_PAINTS = {
  hecht: ['Hautton','Weiß','Bordeaux','Schwarz','Gelb'], aufschlag: ['Hautton','Rosa','Blond','Weiß','Schwarz'], koffer: ['Hautton','Dunkelblau','Silbergrau','Dunkelbraun'],
  kraul: ['Hautton','Schwarz','Weiß'], reifen: ['Hautton','Weiß','Türkis','Dunkelbraun'], tennis: ['Hautton','Weiß','Schwarz','Gelb'], springer: ['Hautton','Dunkelbraun'],
  mantel: ['Hautton','Dunkelgrau','Braun'], waechter: ['Hautton','Braun','Grau'], koch: ['Hautton','Weiß','Dunkelgrau','Rotbraun'], besen: ['Hautton','Ocker','Braun','Gelb','Dunkelgrau'],
  fallschirm: ['Oliv','Hautton','Dunkelbraun'], rakete: ['Gelb','Orange','Hellblau','Grau'], paintball: ['Hautton','Dunkelgrau','Schwarz','Hellblau','Gelb','Orange'],
  haenger: ['Hautton','Jeansblau','Dunkelbraun','Gelb','Grün','Grau'], kletterer: ['Hautton','Dunkelgrau','Rot','Weiß'], eislauf: ['Hautton','Dunkelgrau','Weiß','Rot'],
  wanderer: ['Hautton','Braun','Senfgelb','Grün'], schirm: ['Hautton','Weiß','Türkis','Rot'],
  maler: ['Hautton','Jeansblau','Weiß','Gelb','Dunkelbraun'], watt: ['Hautton','Gelb','Grau'], kutter: ['Weiß','Hellblau','Gelb','Dunkelbraun'],
  surf: ['Hautton','Weiß','Braun'], schwimmer: ['Hautton','Weiß'], ski: ['Hautton','Dunkelgrau','Rot'], golfer: ['Hautton','Dunkelgrau','Weiß'],
  kicker: ['Hautton','Weiß','Dunkelbraun'], torwart: ['Hautton','Dunkelgrau','Weiß'], ball: ['Weiß','Schwarz'], tor: ['Weiß'],
  fan: ['Hautton','Dunkelgrau','Rot','Weiß'], leuchtturm: ['Gelb','Dunkelbraun','Hellgelb']
};

function bladeFor(w) {
  if (w <= 2) return 'kleines Malmesser (Tropfenform, ca. 2 cm)';
  if (w <= 4.5) return 'Malmesser ca. 4–5 cm';
  if (w <= 8.5) return 'Spachtel ca. 6–8 cm';
  return 'breiter Spachtel / Glättkelle 10–12 cm';
}
function brushFor(h) {
  if (h < 3) return 'Pinsel 5/0 bis 0, Liner 10/0';
  if (h < 6) return 'Pinsel 0 bis 2, Liner 5/0';
  return 'Pinsel 2 bis 4, Liner 0';
}
function dirText(a, b) {
  const hx = b[0]-a[0], vy = b[1]-a[1], D = Math.hypot(hx, vy) || 1;
  const v1 = Math.abs(vy) > .3*D ? (vy > 0 ? 'oben' : 'unten') : '', h1 = Math.abs(hx) > .3*D ? (hx > 0 ? 'links' : 'rechts') : '';
  const v2 = v1 ? (v1 === 'oben' ? 'unten' : 'oben') : '', h2 = h1 ? (h1 === 'links' ? 'rechts' : 'links') : '';
  return `von ${[v1,h1].filter(Boolean).join(' ')} nach ${[v2,h2].filter(Boolean).join(' ')}`;
}
function bendText(pts) {
  const a = pts[0], b = pts[pts.length-1], dx = b[0]-a[0], dy = b[1]-a[1], L = Math.hypot(dx,dy) || 1;
  let m = 0; pts.forEach(p => { const dev = ((p[0]-a[0])*dy - (p[1]-a[1])*dx)/L; if (Math.abs(dev) > Math.abs(m)) m = dev; });
  const r = Math.abs(m)/L; return r < .05 ? 'fast gerade' : r < .15 ? 'leicht gebogen' : 'deutlich gebogen';
}
const pt = p => `${f1(half(p[0]))} | ${f1(half(p[1]))}`;
const minDist = (A, B) => { let m = 1e9; for (const p of A) for (const q of B) { const d = Math.hypot(p[0]-q[0], p[1]-q[1]); if (d < m) m = d; } return m; };
const strokeMl = s => len(s.pts)*s.w*.5*1.2; /* Paste für einen Strich, auch in der Editor-Karte */
const ml = v => v >= 1000 ? f1(v/1000) + ' l' : Math.round(v) + ' ml';

/* Mengen – identisch mit der Material-Karte im Editor */
function amounts(d) {
  const th = d.thick || 3, base = d.w*d.h*th/10*1.2;
  const strokes = d.items.filter(i => i.k === 's').map(s => ({s, L:len(s.pts), ml:strokeMl(s)}));
  const sml = strokes.reduce((a, s) => a + s.ml, 0), tot = base + sml;
  return {th, base, strokes, sml, tot, buy:Math.max(250, Math.ceil(tot/250)*250)};
}

function buildGuide(d) {
  const A = amounts(d), lab = labels(d), figs = d.items.map((it, i) => ({it, n:lab[i]})).filter(o => o.it.k === 'f');
  const strokes = d.items.map((it, i) => ({it, n:lab[i]})).filter(o => o.it.k === 's');
  const baseH = Math.max(24, A.th*8), strokeH = strokes.some(s => s.it.w >= 8) ? 72 : 48;
  const dayStrokes = 1 + Math.ceil(baseH/24), dayFigs = dayStrokes + Math.ceil(strokeH/24), dayVarnish = dayFigs + 1;
  const bgName = colorName(d.bg);

  /* Farben gruppieren */
  const pasteByColor = {}; pasteByColor[d.bg] = (pasteByColor[d.bg] || 0) + A.base;
  A.strokes.forEach(o => { pasteByColor[o.s.color] = (pasteByColor[o.s.color] || 0) + o.ml; });
  const figPaints = new Set(); figs.forEach(o => { figPaints.add(colorName(o.it.color)); (FIG_PAINTS[o.it.type] || []).forEach(p => figPaints.add(p)); });
  if (figs.length) figPaints.add('Schwarz / Dunkelbraun (Schatten)');
  const widths = [...new Set(strokes.map(s => bladeFor(s.it.w)))].filter(w => !w.startsWith('breiter'));
  const brushes = [...new Set(figs.map(o => brushFor(o.it.h)))];

  const steps = []; const add = (sec, id, html, ex) => sec.items.push({id, html, ...(ex || {})});
  const sec = (id, title, meta) => { const s = {id, title, meta, items:[]}; steps.push(s); return s; };

  /* 1 Vorbereitung */
  let s = sec('prep', 'Vorbereitung', 'Tag 1 · ca. 30 Min.');
  add(s, 'prep-1', `<b>Arbeitsplatz abdecken</b> (Folie oder Zeitung), Leinwand <b>${d.w} × ${d.h} cm</b> flach auf zwei Becher oder Klötze legen, damit die Ränder frei sind.`);
  add(s, 'prep-2', '<b>Grundieren prüfen:</b> Fertige Leinwände sind meist schon grundiert. Rohe Leinwand vorher einmal mit Gesso streichen und 2 h trocknen lassen.');
  add(s, 'prep-3', '<b>Seitenkanten</b> mit Malerkrepp abkleben, wenn sie sauber bleiben sollen – oder später in der Grundfarbe ummalen.');
  add(s, 'prep-4', `<b>Ausdrucken:</b> diese Anleitung mit Plan und den Figuren in Originalgröße (Knopf „Drucken / PDF“ oben, Skalierung 100 %).`);

  /* 2 Grundschicht */
  s = sec('base', 'Grundschicht', `Tag 1 · ca. 45 Min. + ${baseH} h trocknen`);
  add(s, 'base-1', `<b>${ml(A.base)} Strukturpaste</b> in einen Becher geben und mit Acrylfarbe <b>${esc(bgName)}</b> <span class="dot" style="--c:${esc(d.bg)}"></span> einfärben: ca. <b>${ml(Math.max(10, A.base*.12))}</b> Farbe (1 Teil Farbe auf 8 Teile Paste). Gründlich rühren, bis keine Schlieren mehr da sind.`);
  add(s, 'base-2', '<b>Farbprobe:</b> Ein Klecks auf Papier trocknen lassen – Paste wird beim Trocknen etwas dunkler. Bei Bedarf nachtönen. Etwas Rest im Glas mit Deckel aufheben (für Ausbesserungen).');
  if (d.tex === 'schwung') {
    add(s, 'base-3', `<b>Auftragen (Spachtel-Schwünge):</b> Paste dick, ca. <b>${A.th} mm</b>, auf ein Feld von etwa 20 × 20 cm geben. Dann mit dem breiten Spachtel in großen, leicht gebogenen Zügen schräg darüberziehen – jeder Zug 7–20 cm lang, 3–7 cm breit. Am Ende jedes Zugs die Klinge abheben: so bleibt ein scharfer Grat stehen.`, {vid:'grat'});
    add(s, 'base-3b', '<b>Feld für Feld weiter</b>, die Züge in alle Richtungen leicht drehen und überlappen lassen – nie glattstreichen. Die Grate sind das, was später das Licht fängt. Ränder der Leinwand mitnehmen.');
  } else if (d.tex === 'zug') {
    add(s, 'base-3', `<b>Auftragen (lange Züge):</b> Paste dick, ca. <b>${A.th} mm</b>, als Streifen am linken Rand auftragen. Dann mit dem breitesten Spachtel in <b>einem einzigen, langsamen Zug</b> waagerecht bis über den rechten Rand ziehen. Jeder Zug ca. 4–6 cm breit, der nächste überlappt den vorigen um etwa ein Drittel.`);
    add(s, 'base-3b', '<b>Feine Rillen und dicker Rand:</b> Die Klinge leicht schräg und mit gleichmäßigem Druck führen – kleine Unebenheiten der Kante ziehen von selbst feine Linien. Wo der Zug am linken Rand beginnt, darf ein runder Ansatz stehen bleiben. Zum Schluss rundum an den Kanten Paste dick aufwerfen und nur grob verstreichen.');
  } else if (d.tex === 'rillen') {
    add(s, 'base-3', `<b>Auftragen (feine Rillen):</b> Mit dem breiten Spachtel in wenigen, breiten Bahnen von oben nach unten, jede Bahn ca. 6–14 cm breit. Ziel-Dicke <b>${A.th} mm</b>. Wo zwei Bahnen sich treffen, bleibt eine kleine stehende Kante – die soll man sehen.`);
    add(s, 'base-3b', '<b>Rillen ziehen:</b> Jede Bahn direkt danach noch einmal ganz leicht von oben nach unten abziehen: Spachtel fast senkrecht halten, kaum Druck, nicht absetzen. Die feinen Längsrillen entstehen von selbst. Wer es gleichmäßiger will: eine Gabel oder ein Kleberkamm mit feinen Zähnen, ganz locker.');
  } else
    add(s, 'base-3', `<b>Auftragen:</b> Mit dem breiten Spachtel in senkrechten Bahnen von oben nach unten, jede Bahn ca. 3–6 cm breit. Ziel-Dicke <b>${A.th} mm</b>. Die Bahnen dürfen sich leicht überlappen – die kleinen Grate dazwischen sind gewollt und geben später das Licht-Relief.`);
  add(s, 'base-4', '<b>Nicht glattstreichen!</b> Jede Bahn nur einmal ziehen. Kanten der Leinwand mit dem Spachtel umfahren.');
  add(s, 'base-5', `<b>Trocknen lassen: mindestens ${baseH} h</b> liegend, staubfrei, nicht in der Sonne oder auf der Heizung (sonst Risse). Test: Fingernagel an einer dicken Stelle – keine Delle mehr.`, {timer:baseH});

  /* 3 Anzeichnen */
  s = sec('mark', 'Plan übertragen', `Tag ${dayStrokes} · ca. 20 Min.`);
  add(s, 'mark-1', '<b>Hilfsraster:</b> Mit Lineal und weichem Bleistift oder Pastellkreide alle 10 cm ganz leichte Punkte an den Rändern setzen (wie im Plan). Koordinaten in dieser Anleitung: <b>x | y</b> = cm von <b>links</b> | cm von <b>oben</b>.');
  strokes.forEach(o => { const p = o.it.pts; add(s, 'mark-' + o.n, `<span class="tag s">${o.n}</span> Start <b>${pt(p[0])}</b> · Mitte <b>${pt(p[Math.floor(p.length/2)])}</b> · Ende <b>${pt(p[p.length-1])}</b> – drei Punkte setzen und dünn verbinden.`, {ref:o.n}); });
  figs.forEach(o => add(s, 'mark-' + o.n, `<span class="tag f">${o.n}</span> Fußpunkt <b>${pt([o.it.x, o.it.y])}</b> markieren (kleines Kreuz).`, {ref:o.n}));
  if (!strokes.length && !figs.length) add(s, 'mark-0', 'Noch keine Striche oder Figuren im Entwurf – zuerst im Editor etwas anlegen.');

  /* 4 Striche */
  if (strokes.length) {
    s = sec('strokes', 'Spachtelstriche', `Tag ${dayStrokes} · ca. ${10 + strokes.length*10} Min. + ${strokeH} h trocknen`);
    add(s, 'st-0', '<b>Technik für jeden Strich:</b> Paste großzügig auf die <i>Unterseite</i> der Klinge laden (mehr als man denkt). Am Startpunkt mit Druck aufsetzen, in <b>einem Zug</b> ohne Absetzen ziehen, am Ende die Klinge langsam anheben – so entsteht die dicke „Lippe“ am Strichende. Nicht nachbessern.', {vid:'klinge'});
    add(s, 'st-00', '<b>Erst üben:</b> zwei, drei Probestriche auf Pappe in gleicher Breite und Länge.');
    add(s, 'st-000', '<b>Wulst aus Grundfarbe</b> (der farbige Rand um jeden Strich, wie in der Vorschau): Am schönsten, wenn du den Strich in eine <i>frisch</i> aufgetragene Stelle der Grundfarbe drückst – die Paste quillt seitlich hoch. Ist die Grundschicht schon trocken: vorher mit dem kleinen Malmesser eine dünne „Wurst“ Grundfarben-Paste entlang der angezeichneten Linie legen und den Strich hineinziehen. Ohne Wulst sieht es auch gut aus – nur flacher.', {vid:'wulst'});
    strokes.forEach((o, j) => { const st = o.it, p = st.pts, L = len(p), am = A.strokes[j].ml;
      const prev = strokes.slice(0, j).filter(q => minDist(q.it.pts, p) < (q.it.w + st.w)/2);
      const wait = prev.filter(q => q.it.color !== st.color).map(q => q.n);
      add(s, 'st-' + o.n, `<span class="tag s">${o.n}</span> <b>${esc(colorName(st.color))}</b> <span class="dot" style="--c:${esc(st.color)}"></span> · <b>${f1(st.w)} cm</b> breit · <b>${f1(L)} cm</b> lang · ${bendText(p)}, ${dirText(p[0], p[p.length-1])}.
        <br>Werkzeug: ${bladeFor(st.w)}${st.w > 12 ? ' – breiter als die Klinge: in zwei Bahnen direkt nebeneinander ziehen' : ''}. Paste: ca. <b>${ml(Math.max(15, am))}</b>${st.color !== d.bg ? `, eingefärbt mit ca. ${ml(Math.max(3, am*.12))} Farbe` : ''}.
        ${wait.length ? `<br><span class="warn">Berührt ${wait.join(', ')} in anderer Farbe: ${wait.join(', ')} vorher 2–4 h anziehen lassen, sonst verschmieren die Farben.</span>` : prev.length ? `<br>Berührt ${prev.map(q => q.n).join(', ')} in gleicher Farbe – darf nass in nass gezogen werden.` : ''}`, {ref:o.n, timer:wait.length ? 3 : 0}); });
    add(s, 'st-dry', `<b>Trocknen lassen: mindestens ${strokeH} h.</b> Dicke Lippen bleiben innen länger weich – vor dem Bemalen vorsichtig mit dem Fingernagel testen.`, {timer:strokeH});
  }

  /* 5 Figuren */
  if (figs.length) {
    s = sec('figs', 'Figuren malen', `Tag ${dayFigs} · ca. ${15 + figs.length*15} Min.`);
    add(s, 'fg-0', '<b>Licht kommt von links oben.</b> Jede Figur bekommt deshalb rechts unten einen kleinen, dunklen Schatten (Farbe der Grundschicht + etwas Schwarz, leicht verdünnt) und links oben eine helle Kante.', {vid:'licht'});
    add(s, 'fg-00', '<b>Reihenfolge je Figur:</b> 1. Silhouette in der Hauptfarbe · 2. Haut, Hose, Schuhe · 3. Details (Helm, Gurte, Werkzeug) · 4. Schatten · 5. Lichtpunkte in Weiß. Farbe immer gut deckend, aber nicht pastos. Hand auf einer Brücke (Lineal über zwei Bücher) abstützen.');
    figs.forEach(o => { const f = o.it, nm = typeName(f.type);
      add(s, 'fg-' + o.n, `<span class="tag f">${o.n}</span> <b>${esc(nm)}</b>, <b>${f1(f.h)} cm</b> hoch, Farbe <b>${esc(colorName(f.color))}</b> <span class="dot" style="--c:${esc(f.color)}"></span>, Fuß bei <b>${pt([f.x, f.y])}</b>${f.flip ? ', <b>gespiegelt</b> (schaut nach links)' : ''}.
        <br>${FIG_TIPS[f.type] || ''}<br>Pinsel: ${brushFor(f.h)}. Kopf ≈ ${f1(Math.max(.2, f.h/7))} cm.
        ${f.air ? `<br><b>Schwebt ${f1(f.air)} cm über dem Boden:</b> Keinen Schatten direkt an der Figur malen. Stattdessen ${f1(f.air)} cm unter den Füßen einen dünnen, waagerechten Schattenstrich ziehen (Grundfarbe + etwas Ultramarin und Schwarz, verdünnt), etwa so breit wie die Figur, an den Enden auslaufend.` : ''}
        ${f.rope ? `<br><b>Seil:</b> senkrecht vom Kopf bis zur Oberkante bei x = ${f1(half(f.x))} cm – Leinenfaden mit Acrylbinder einkleben oder mit dem Liner in Beige malen.` : ''}`, {ref:o.n}); });
  }

  /* 6 Abschluss */
  s = sec('finish', 'Abschluss', `Tag ${dayVarnish} · ca. 20 Min.`);
  add(s, 'fin-1', '<b>Kontrolle:</b> Bild aufstellen, 3 m Abstand – stimmen Figurgrößen und Kontraste? Kleine Ausbesserungen mit der aufgehobenen Restpaste.');
  add(s, 'fin-2', '<b>Firnis:</b> frühestens 24 h nach der letzten Farbe. Seidenmatter Acrylfirnis mit weichem Pinsel dünn auftragen, auch in die Rillen. Schützt vor Staub und Vergilben.', {timer:24});
  add(s, 'fin-3', '<b>Signieren</b> (unten rechts, klein), Seitenkanten ggf. in Grundfarbe streichen, Aufhänger anbringen.');
  add(s, 'fin-4', '<b>Foto:</b> bei Streiflicht von links schräg fotografieren – so sieht man das Relief am besten.');

  /* Material */
  const matRows = [
    [`Leinwand auf Keilrahmen`, `${d.w} × ${d.h} cm, am besten 2–4 cm tiefer Rahmen`],
    [`Strukturpaste / Modellierpaste`, `ca. ${ml(A.tot)} gebraucht → <b>${ml(A.buy)} kaufen</b> (≈ ${f1(A.tot/1000*1.6)} kg)`],
    ...Object.entries(pasteByColor).map(([c, v]) => [`Acrylfarbe ${esc(colorName(c))} <span class="dot" style="--c:${esc(c)}"></span>`, `zum Einfärben von ${ml(v)} Paste: ca. ${ml(Math.max(5, v*.12))}`]),
    ...(figs.length ? [[`Acrylfarben für Figuren`, [...figPaints].map(esc).join(', ') + ' – kleine Tuben reichen']] : []),
    [`Spachtel / Malmesser`, ['breiter Spachtel 10–12 cm (Grundschicht)', ...widths].filter((v, i, a) => a.indexOf(v) === i).join(' · ')],
    ...(figs.length ? [[`Pinsel`, brushes.join(' · ')]] : []),
    [`Kleinkram`, 'Becher + Rührstäbchen, Malerkrepp, weicher Bleistift oder Pastellkreide, Lineal/Maßband, Küchenpapier, Wasserglas, Folie'],
    [`Firnis`, 'Acrylfirnis seidenmatt + weicher, breiter Pinsel']
  ];

  return {A, steps, matRows, figs, strokes, days:{dayStrokes, dayFigs, dayVarnish}, baseH, strokeH};
}

/* kurze Erklär-Schleifen (mit Manim gebaut, Quelle: tools/guide-anim) – bei „Bewegung reduzieren“ nur auf Knopfdruck */
const VID_ALT = {klinge:'Spachtel aufsetzen, in einem Zug ziehen, am Ende langsam abheben – so entsteht die Lippe', grat:'Klinge am Ende abheben: die Grate fangen das Licht', wulst:'Strich in frische Grundfarbe drücken: sie quillt seitlich zum Wulst hoch', licht:'Licht von links oben: Schatten rechts unten, helle Kante links oben'};
function vidHTML(n) {
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return `<video class="g-vid no-print" src="media/guide/${n}.mp4" poster="media/guide/${n}.jpg" muted loop playsinline preload="${still ? 'none' : 'metadata'}" ${still ? 'controls' : 'data-auto'} aria-label="${VID_ALT[n]}" title="${VID_ALT[n]}"></video>`;
}
/* nur abspielen, solange die Schleife sichtbar ist */
let VID_IO = null;
function vidWatch(root) {
  const vs = root.querySelectorAll('.g-vid[data-auto]'); if (!vs.length) return;
  if (typeof IntersectionObserver === 'undefined') { vs.forEach(v => v.play().catch(() => {})); return; }
  VID_IO = VID_IO || new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); }), {threshold:.4});
  vs.forEach(v => VID_IO.observe(v));
}
function guideHTML(d, done) {
  const G = buildGuide(d); let total = 0, ok = 0;
  G.steps.forEach(s => s.items.forEach(i => { total++; if (done[i.id]) ok++; }));
  const pct = total ? Math.round(ok/total*100) : 0;
  return `
  <header class="g-head">
    <div><p class="eyebrow">Anleitung</p><h2>${esc(d.name || 'Ohne Namen')}</h2>
      <p class="g-sub">${d.w} × ${d.h} cm · ${G.strokes.length} Spachtelstrich${G.strokes.length === 1 ? '' : 'e'} · ${G.figs.length} Figur${G.figs.length === 1 ? '' : 'en'} · fertig nach ca. ${G.days.dayVarnish} Tagen</p>
      ${d.notes ? `<p class="g-notes">${esc(d.notes)}</p>` : ''}</div>
    <div class="g-prog no-print" aria-label="Fortschritt"><div class="g-bar"><i style="width:${pct}%"></i></div><span id="gpct">${ok} von ${total} Schritten erledigt</span></div>
  </header>
  <section class="g-grid">
    <figure class="g-plan"><canvas id="gplan" aria-label="Plan mit Raster und Nummern"></canvas><figcaption>Plan mit 10-cm-Raster. <b class="tag s">S</b> = Spachtelstrich (Pfeil = Zugrichtung), <b class="tag f">F</b> = Figur (Punkt = Fuß).</figcaption></figure>
    <div class="g-side">
      <div class="g-card"><h3>Zeitplan</h3><ol class="g-time">
        <li><b>Tag 1</b> Vorbereitung + Grundschicht</li>
        ${G.strokes.length ? `<li><b>Tag ${G.days.dayStrokes}</b> Plan übertragen + Spachtelstriche</li>` : ''}
        ${G.figs.length ? `<li><b>Tag ${G.days.dayFigs}</b> Figuren malen</li>` : ''}
        <li><b>Tag ${G.days.dayVarnish}</b> Firnis + Signatur</li></ol></div>
      <div class="g-card"><h3>Einkaufsliste</h3><table class="g-mat">${G.matRows.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</table></div>
    </div>
  </section>
  ${G.steps.map((s, si) => `<section class="g-step"><h3><span class="g-num">${si + 1}</span>${s.title}<small>${s.meta}</small></h3>
    <ul>${s.items.map(i => `<li><label><input type="checkbox" data-step="${i.id}" ${done[i.id] ? 'checked' : ''}><span>${i.html}</span></label>${i.vid ? vidHTML(i.vid) : ''}</li>`).join('')}</ul></section>`).join('')}
  ${G.figs.length ? `<section class="g-step g-life"><h3><span class="g-num">✂</span>Figuren in Originalgröße<small>zum Abpausen</small></h3>
    <p class="g-small">Beim Drucken <b>Skalierung 100 % / „Tatsächliche Größe“</b> wählen. Prüfe mit dem Lineal: der Balken unten muss genau 5 cm lang sein. Rückseite mit Bleistift schraffieren, auflegen, Umriss nachfahren – fertig ist die Pause.</p>
    <div class="g-ruler"><i></i><span>5 cm</span></div>
    <div class="g-figs">${G.figs.map((o, i) => `<figure><canvas data-life="${i}"></canvas><figcaption><b>${o.n}</b> ${f1(o.it.h)} cm</figcaption></figure>`).join('')}</div></section>` : ''}
  <p class="g-small">Alle Mengen sind grobe Schätzungen mit 20 % Reserve: Fläche × Schichtdicke für die Grundschicht, Länge × Breite × ca. 5 mm Höhe für die Striche. Trockenzeiten hängen stark von Raumtemperatur und Luftfeuchte ab.</p>`;
}
