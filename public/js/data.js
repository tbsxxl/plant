/* Impasto-Skizzenbuch – Daten, Farben, Hilfsfunktionen, Beispiele */
'use strict';

const KEY = 'impasto-skizzen-v1', EXKEY = 'impasto-skizzen-ex';
const FMTS = [[30,30],[40,40],[40,50],[50,50],[50,70],[60,80],[80,80],[70,50],[100,70]];
const BGS = [['Orange','#ff4d12'],['Blau','#1f6fd1'],['Himmel','#6fc3ef'],['Grün','#2f9e5b'],['Rosa','#ff8fb1'],['Senf','#e3a81c'],['Rot','#c8102e'],['Weiß','#efece6'],['Schwarz','#1d1b1a']];
const PAINT = [['Weiß','#f7f4ee'],['Orange','#ff4d12'],['Blau','#1f6fd1'],['Türkis','#1fb5a8'],['Gelb','#ffc61a'],['Rosa','#ff8fb1'],['Grün','#2f9e5b'],['Rot','#d6332a'],['Schwarz','#1d1b1a']];
const FIGC = [['Westengrün','#2f8a4a'],['Marine','#23407a'],['Rot','#d6332a'],['Gelb','#f6c21c'],['Weiß','#f4f1ea'],['Türkis','#1fb5a8'],['Schwarz','#2a2420']];
const TYPES = [['haenger','Maler hängend (Rücken)'],['maler','Maler mit Rolle'],['kletterer','Kletterer'],['eislauf','Eisläufer'],['wanderer','Wanderer'],['schirm','Sonnenschirm'],['kraul','Kraulschwimmer (von oben)'],['reifen','Schwimmreifen (von oben)'],['tennis','Tennisspieler'],['hecht','Tennis-Hechtsprung'],['aufschlag','Aufschlag im Sprung'],['koffer','Reisende mit Koffer'],['springer','Klippenspringer'],['mantel','Mann im Trenchcoat'],['waechter','Gestalt im Umhang'],['koch','Koch'],['besen','Besenflieger'],['fallschirm','Fallschirmspringer'],['rakete','Retro-Rakete'],['paintball','Paintball-Spieler'],['watt','Wattwanderer'],['kutter','Kutter'],['surf','Surfer'],['schwimmer','Schwimmer'],['ski','Skifahrer'],['golfer','Golfer'],['kicker','Fußballer'],['torwart','Torwart'],['ball','Ball'],['tor','Tor'],['fan','Fan mit Schal'],['leuchtturm','Leuchtturm']];
const HINTS = {
  strich: 'Mit Finger oder Maus über die Leinwand ziehen: So entsteht ein Spachtelstrich.',
  figur: 'Figur wählen, dann auf die Leinwand tippen. Der Tipp-Punkt ist ihr Fuß.',
  wahl: 'Strich oder Figur antippen und ziehen, um sie zu verschieben. Entf löscht. Gezoomt: freie Fläche ziehen verschiebt den Ausschnitt, Doppelklick zoomt.',
  zoom: 'Zoom: zwei Finger spreizen, Strg + Mausrad oder + / −. Verschieben mit zwei Fingern, Mausrad oder Leertaste + Ziehen. 0 zeigt wieder alles.'
};
const W8 = '#f7f4ee';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const rnd = () => Math.floor(Math.random() * 1e9);
const rgb = h => { h = String(h).replace('#',''); return [0,2,4].map(i => parseInt(h.substr(i,2),16) || 0); };
const mix = (h,a) => { const c = rgb(h), t = a > 0 ? 255 : 0, p = Math.abs(a); return c.map(v => Math.round(v + (t - v) * p)); };
const typeName = t => (TYPES.find(x => x[0] === t) || [0, t])[1];
const hx = (h, a) => '#' + mix(h, a).map(v => v.toString(16).padStart(2, '0')).join('');
const shade = (h,a) => `rgb(${mix(h,a).join(',')})`;
const shadeA = (h,a,al) => `rgba(${mix(h,a).join(',')},${al})`;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const chaikin = p => { if (p.length < 3) return p; const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i+1]; o.push([a[0]*.75+b[0]*.25, a[1]*.75+b[1]*.25], [a[0]*.25+b[0]*.75, a[1]*.25+b[1]*.75]); } o.push(p[p.length-1]); return o; };
const len = pts => pts.reduce((s,p,i) => i ? s + Math.hypot(p[0]-pts[i-1][0], p[1]-pts[i-1][1]) : 0, 0);
const gs = v => Math.exp(-v*v);
const f1 = v => (+v).toLocaleString('de-DE', {maximumFractionDigits:1});
const half = v => Math.round(v * 2) / 2;

/* Farbnamen über alle Paletten nachschlagen, sonst nächstgelegene Palettenfarbe */
const ALLC = [...BGS, ...PAINT, ...FIGC, ['Hautton','#e9b48f']];
function colorName(hex) {
  hex = String(hex).toLowerCase();
  const exact = ALLC.find(c => c[1].toLowerCase() === hex);
  if (exact) return exact[0];
  const [r,g,b] = rgb(hex); let best = null, bd = 1e9;
  ALLC.forEach(([n,c]) => { const [r2,g2,b2] = rgb(c), d = (r-r2)**2 + (g-g2)**2 + (b-b2)**2; if (d < bd) { bd = d; best = n; } });
  return 'eigene Farbe (ähnlich ' + best + ')';
}

/* ---------- Beispiele ---------- */
const S = (pts,w,color,seed) => ({k:'s', pts:chaikin(chaikin(pts)), w, color, seed});
const F = (type,x,y,h,color,rope=false,flip=false,air=0) => ({k:'f', type, x, y, h, color, rope, flip, ...(air ? {air} : {})});
function examples() {
  const wave = []; for (let i = 0; i <= 12; i++) { const x = 5 + i*3.3; wave.push([x, 40 + Math.sin(i/1.6)*3.2 - i*.25]); }
  return [
  {id:'ex-union',name:'Fußball: Eiserner Rasen',w:50,h:70,bg:'#c8102e',seed:1966,thick:4,tex:'schwung',notes:'Rot-weiße Fußball-Idee, bewusst ohne Vereinswappen (das ist geschützt). Ein großer grüner Strich als Rasen, eine weiße Seitenlinie, oben das Tor. Ein Stürmer in Rot zieht ab, der Torwart fliegt.',
   items:[S([[6,60],[17,48],[29,37],[39,25],[43,14]],11,'#2f9e5b',8),S([[12,63.5],[23,52],[35,41],[45,28],[48.5,18]],1.2,W8,2),F('tor',39,17.6,8,W8),F('torwart',37.5,22,4.2,'#f6c21c',false,true),F('ball',35.4,19.2,.8,W8),F('kicker',22,45,4.6,'#d6332a')]},
  {id:'ex-singen',name:'Fußball: Weihnachtssingen',w:50,h:70,bg:'#1d1b1a',seed:1223,thick:4,tex:'schwung',notes:'Drei Spachtelstriche in Rot-Weiß-Rot wie ein riesiger Fanschal, oben drauf kleine Fans mit hochgehaltenen Schals. Kerzen könnten als winzige gelbe Lichtpunkte dazugemalt werden.',
   items:[S([[5,52],[25,46],[45,40]],6,'#d6332a',3),S([[5,58.5],[25,52.5],[45,46.5]],6,W8,5),S([[5,65],[25,59],[45,53]],6,'#d6332a',7),
     F('fan',12,49.6,3.4,'#d6332a'),F('fan',20,47.2,3.2,W8,false,true),F('fan',28,44.8,3.6,'#d6332a'),F('fan',36,42.4,3.3,W8),F('fan',42,40.8,3,'#d6332a',false,true)]},
  {id:'ex-elfer',name:'Fußball: Elfmeter',w:40,h:50,bg:'#2f9e5b',seed:11,thick:4,tex:'schwung',notes:'Grüner Grund, ein weißer Strich als Flugbahn vom Punkt ins Tor. Der Torwart springt in die falsche Ecke – die ganze Geschichte in einem Strich.',
   items:[S([[12,42],[15,32],[20,21],[26.5,11.6]],2.2,W8,9),F('tor',22,14,15,W8),F('torwart',15.5,12.6,4.6,'#f6c21c',false,true),F('ball',26.8,11.8,.9,W8),F('kicker',9.5,46,5,'#c8102e')]},
  {id:'ex-pass',name:'Fußball: Steilpass',w:40,h:50,bg:'#ff4d12',seed:5,thick:4,tex:'schwung',notes:'Ein langer, gerader weißer Strich als Pass quer über die Leinwand. Unten der Passgeber, oben der Mitspieler, der Ball ist gerade angekommen.',
   items:[S([[6,43],[20,30],[34,16]],3,W8,4),F('kicker',7.5,45.6,4.2,'#23407a'),F('kicker',33,15,4,'#23407a',false,true),F('ball',30.6,15.3,.6,W8)]},
  {id:'ex-pilsum',name:'Leuchtturm auf dem Deich',w:40,h:40,bg:'#6fc3ef',seed:26721,thick:4,tex:'schwung',notes:'Ostfriesland: ein grüner Deich als breiter Strich, darauf ein rot-gelber Leuchtturm, davor zwei Wattwanderer.',
   items:[S([[3,30],[14,27.5],[26,27],[37,29]],9,'#2f9e5b',6),S([[4,36.5],[20,35.6],[36,36.8]],2,W8,3),F('leuchtturm',24,25,11,'#d6332a'),F('watt',11,35.5,2.6,'#23407a'),F('watt',14.5,36,2.3,'#d6332a',false,true)]},
  {id:'ex-smiley',name:'Übung: Smiley mit Malern',w:60,h:80,bg:'#ff4d12',seed:77,thick:4,tex:'schwung',notes:'Übungsmotiv: drei weiße Spachtelstriche, an jedem Strichende hängt ein kleiner Maler mit Farbrolle. Zum Üben gut – zum Posten lieber ein eigenes Motiv.',
   items:[S([[18.6,20.8],[20.4,28],[22.2,35.2]],3.6,W8,3),S([[28.8,19.2],[30.6,26],[32.4,32.8]],3.8,W8,9),S([[15.6,51.2],[21.6,52.8],[30,52],[37.2,48.8],[43.2,44],[46.8,40]],3.4,W8,13),
     F('maler',26.3,40.8,6.2,'#2f8a4a',true,true),F('maler',36.9,38.9,6.8,'#2f8a4a',true,true),F('maler',51,45.8,6.4,'#2f8a4a',true,true),
     F('maler',10,44,4.6,'#2f9e5b',true),F('maler',44,20,4.2,'#d6332a',true),F('maler',30,66,5,'#23407a')]},
  {id:'ex-piste',name:'Pistenbogen',w:50,h:50,bg:'#6fc3ef',seed:31,thick:4,tex:'schwung',notes:'Ein einziger breiter weißer Bogen als Piste. Wenige, sehr kleine Skifahrer – je kleiner sie sind, desto größer wirkt der Berg.',
   items:[S([[5,7],[15,12],[27,18],[35,26],[37,35],[31,44]],9,W8,21),F('ski',18.5,15.8,3.2,'#d6332a'),F('ski',29.5,23.2,2.8,'#f6c21c'),F('ski',35.5,34.5,3,'#23407a',false,true)]},
  {id:'ex-surf',name:'Welle vor Emden',w:40,h:50,bg:'#ff4d12',seed:12,thick:4,tex:'schwung',notes:'Blaue Welle auf Orange, darauf ein dünner weißer Schaumstrich. Zwei Surfer – starker Kontrast, wirkt auch klein im Feed.',
   items:[S([[3,31],[11,28],[19,27],[27,23],[34,15]],8,'#1f6fd1',3),S([[5,27.4],[13,24.6],[21,23.4],[28,19.6],[32.6,13.8]],2,W8,6),F('surf',14,29.6,2.6,'#23407a'),F('surf',25,25.6,2.3,'#f6c21c',false,true)]},
  {id:'ex-watt',name:'Kutter im Watt',w:50,h:70,bg:'#1f6fd1',seed:4242,thick:4,tex:'schwung',notes:'Weiße Welle mit Kutter, darunter Wattwanderer. Der Maler am Seil „malt“ gerade die Welle.',
   items:[S(wave,4.5,W8,11),S([[9,55],[14,54.4],[18,55.6],[23,55]],2.5,W8,5),F('kutter',28,37.4,6,'#d6332a'),F('watt',13.5,55.4,4,'#23407a'),F('watt',19,56.4,3.5,'#2f9e5b',false,true),F('maler',43,35.4,5,'#23407a',true,true)]},
  {id:'ex-bad',name:'Freibad',w:70,h:50,bg:'#ff8fb1',seed:58,thick:4,tex:'schwung',notes:'Drei türkise Bahnen auf Rosa, in jeder Bahn ein Schwimmer. Sommerlich und ruhig, gut im Querformat.',
   items:[S([[6,14],[35,13],[64,15]],6,'#1fb5a8',4),S([[6,25],[35,24.4],[64,26]],6,'#1fb5a8',8),S([[6,36],[35,36],[64,37]],6,'#1fb5a8',12),F('schwimmer',20,14.6,3,'#d6332a'),F('schwimmer',45,25.6,3,'#f6c21c',false,true),F('schwimmer',30,37,3,'#23407a')]},
  {id:'ex-golf',name:'Grüner Abschlag',w:40,h:50,bg:'#e3a81c',seed:91,thick:4,tex:'schwung',notes:'Ein großer grüner Bogen als Fairway auf Senfgelb, ganz oben ein einzelner Golfer.',
   items:[S([[4,40],[13,35],[23,33],[31,28],[35,19]],8,'#2f9e5b',17),F('golfer',29,29.4,3,'#f4f1ea')]}];
}

/* ---------- Vorlagen im Bronkhorst-Stil: dicke Paste als Landschaft, winzige Figuren darauf (eigene Motive) ---------- */
function templates() {
  const r = rng(2024), ski = []; const cols = ['#d6332a','#23407a','#f6c21c','#2f8a4a','#1fb5a8','#2a2420'];
  for (let i = 0; i < 18; i++) { const row = i % 6, x = 6 + ((i*37) % 48) + r()*4, y = 8 + row*11.5 + r()*5; ski.push(F('ski', x, y, 2.4 + r()*.9, cols[i % cols.length], false, r() < .5)); }
  const lane = []; [10, 20, 30, 40].forEach((x, i) => lane.push(S([[x,1],[x,15]],1.8,W8,50+i), S([[x,15],[x,55]],1.8,'#d6332a',60+i), S([[x,55],[x,69]],1.8,W8,70+i)));
  const kraul = [[5,30],[15,52],[25,22],[35,44],[45,60]].map(([x,y], i) => F('kraul', x, y, 3.6, cols[i % cols.length]));
  const ring = [[17,22],[30,19],[22,31],[33,34],[15,42],[27,46],[34,52],[18,54]].map(([x,y], i) => F('reifen', x, y, 3, ['#ff8fb1','#f6c21c','#d6332a','#1fb5a8'][i % 4]));
  const court = [S([[10,10],[40,10]],.9,W8,81),S([[10,60],[40,60]],.9,W8,82),S([[10,10],[10,60]],.9,W8,83),S([[40,10],[40,60]],.9,W8,84),S([[13.5,10],[13.5,60]],.7,W8,85),S([[36.5,10],[36.5,60]],.7,W8,86),
    S([[13.5,22],[36.5,22]],.7,W8,87),S([[13.5,48],[36.5,48]],.7,W8,88),S([[25,22],[25,48]],.7,W8,89),S([[7,35],[43,35]],1.5,'#f7f4ee',90)];
  const oval = []; for (let i = 0; i <= 16; i++) { const a = i/16*Math.PI*2; oval.push([25 + Math.cos(a)*15, 27 + Math.sin(a)*9]); }
  const circ = (cx, cy, rr, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0)*i/n; o.push([cx + Math.cos(a)*rr, cy + Math.sin(a)*rr]); } return o; };
  const pitch = [S([[8,9],[42,9]],.9,W8,101),S([[8,61],[42,61]],.9,W8,102),S([[8,9],[8,61]],.9,W8,103),S([[42,9],[42,61]],.9,W8,104),S([[8,35],[42,35]],.7,W8,105),
    S(circ(25,35,4.6,0,Math.PI*2,16),.7,W8,106),
    ...[[14.9,35.1,17.3,9,.7],[14.9,35.1,52.7,61,.7],[20.4,29.6,11.8,9,.6],[20.4,29.6,58.2,61,.6]].flatMap(([x0,x1,y,yl,w], i) => [S([[x0,yl],[x0,y]],w,W8,120+i*3),S([[x0,y],[x1,y]],w,W8,121+i*3),S([[x1,y],[x1,yl]],w,W8,122+i*3)]),
    S(circ(25,14.5,4.6,.65,Math.PI-.65,6),.6,W8,111),S(circ(25,55.5,4.6,Math.PI+.65,Math.PI*2-.65,6),.6,W8,112)];
  const elf = [[17,24,'#d6332a'],[31,21,'#d6332a'],[23,31,'#d6332a'],[36,33,'#d6332a'],[13,40,'#d6332a'],[27,38,'#23407a',true],[19,45,'#23407a',true],[33,46,'#23407a',true],[24,51,'#23407a',true],[39,41,'#23407a',true]].map(([x,y,c,f]) => F('kicker',x,y,3.2,c,false,!!f));
  return [
  {id:'tpl-piste', name:'Weiße Piste', w:60, h:80, bg:'#f1eee8', seed:311, thick:5, tex:'schwung', notes:'Wie die bekannten Pisten-Bilder: die ganze Leinwand in weißen Spachtel-Schwüngen, dazwischen viele winzige Skifahrer in bunten Jacken. Je kleiner die Figuren, desto größer wirkt der Hang. Jede Figur wirft einen Schatten nach rechts unten.', items:ski},
  {id:'tpl-bahnen', name:'Bahnenschwimmen', w:50, h:70, bg:'#7cc4e4', seed:312, thick:4, tex:'schwung', notes:'Becken von oben: vier Bahnleinen als dicke Striche – oben und unten weiß, in der Mitte rot. In jeder Bahn ein winziger Kraulschwimmer mit bunter Kappe.', items:[...lane, ...kraul]},
  {id:'tpl-badegaeste', name:'Badegäste von oben', w:50, h:70, bg:'#8fd6e0', seed:313, thick:4, tex:'schwung', notes:'Hellblaue Spachtel-Schwünge rundherum, in der Mitte ein helleres Becken als sehr breiter Strich. Darin kleine Badegäste in bunten Schwimmreifen.', items:[S([[25,14],[25,56]],24,'#c9eef2',91), ...ring]},
  {id:'tpl-tennis', name:'Tennisplatz', w:50, h:70, bg:'#5aa642', seed:314, thick:4, tex:'schwung', notes:'Grüne Spachtel-Schwünge, darauf die Linien eines Tennisplatzes als feine weiße Striche, das Netz etwas dicker. Zwei winzige Spieler in Weiß.', items:[...court, F('tennis',20,17,3.4,'#f4f1ea'), F('tennis',31,56,3.4,'#f4f1ea',false,true)]},
  {id:'tpl-fussball', name:'Fußballplatz', w:50, h:70, bg:'#4f9e3c', seed:317, thick:4, tex:'schwung', notes:'Die Fußball-Version des Tennisplatzes: grüne Spachtel-Schwünge, darauf das Spielfeld als feine weiße Linien – Mittellinie, Mittelkreis, Strafräume, Torräume und Teilkreise. Zwei Teams in Rot und Blau, zwei Tore, ein Torwart fliegt, der Ball liegt am Mittelkreis.', items:[...pitch, F('tor',25,9,5.4,W8), F('tor',25,63.6,5.4,W8), F('torwart',22,11.5,3.2,'#f6c21c'), F('kicker',27.5,60,3,'#2f8a4a',false,true), ...elf, F('ball',25.6,35.6,.55,W8)]},
  {id:'tpl-hecht', name:'Hechtsprung', w:40, h:40, bg:'#c4e2ea', seed:318, thick:4, tex:'zug', notes:'Ganz ruhig: eisblaue Paste in langen, waagerechten Zügen, an den Kanten dick aufgeworfen. In der Mitte ein einziger Tennisspieler im Hechtsprung, der Ball knapp vor dem Schläger. Er schwebt – sein Schatten liegt als dünner Strich ein gutes Stück darunter.', items:[F('hecht',19,21,14,'#f4f1ea',false,false,5.5)]},
  {id:'tpl-aufschlag', name:'Aufschlag', w:30, h:40, bg:'#bfe0e8', seed:319, thick:4, tex:'zug', notes:'Das Gegenstück zum Hechtsprung: hellblaue, lange Züge, eine Spielerin von hinten im Sprung beim Aufschlag. Unter den Füßen ein Stück Luft, dann der flache Schatten.', items:[F('aufschlag',15,24,10,'#f2a7c3',false,false,2.6)]},
  {id:'tpl-reise', name:'Weite Reise', w:40, h:60, bg:'#f3f1ec', seed:320, thick:4, tex:'zug', notes:'Zwei breite hellblaue Bahnen von oben nach unten auf Weiß – die Straße. Dazwischen auf dem weißen Streifen eine kleine Reisende mit Rollkoffer.', items:[S([[10,-1],[10.4,30],[9.8,61]],10,'#9ed3df',131), S([[31,-1],[30.6,30],[31.2,61]],10,'#9ed3df',132), F('koffer',21.5,38,8,'#7fa6c9')]},
  {id:'tpl-fairway', name:'Fairway mit Bunker', w:50, h:50, bg:'#6cb33f', seed:315, thick:4, tex:'schwung', notes:'Alles grün in breiten Schwüngen, ein geschwungener Sandbunker als heller Strich, drei winzige Golfer.', items:[S([[8,34],[16,28],[26,30],[34,24],[42,22]],5,'#eadfc4',92), F('golfer',14,22,3,'#f4f1ea'), F('golfer',30,38,2.9,'#d6332a',false,true), F('golfer',38,15,2.8,'#23407a')]},
  {id:'tpl-klippe', name:'Klippensprung', w:40, h:60, bg:'#1f4fd1', seed:316, thick:5, tex:'schwung', notes:'Tiefblaue Paste in kräftigen Schwüngen, in der Mitte ein schmaler, gezackter heller Spalt. Mitten im Spalt ein einzelner Springer im Flug.', items:[S([[22,0],[18.5,14],[22.5,27],[19,42],[22,60]],6.5,'#f1ece2',93), F('springer',20.5,30,4.6,'#d6332a')]},
  {id:'tpl-fassade', name:'Fassadenmaler', w:50, h:70, bg:'#6fc3ef', seed:301, thick:4, tex:'schwung', notes:'Drei dicke weiße Bahnen, als würde gerade eine Wand gestrichen. An jedem Bahnende hängt ein Maler mit Rolle, unten ruht einer mit seinen Eimern am Seil.',
   items:[S([[6,20],[24,19.6],[40,20.4]],6,W8,11),S([[6,34],[20,34.4],[31,33.8]],6,W8,12),S([[6,48],[14,47.6],[20,48.2]],6,W8,13),
     F('maler',44.6,24.8,5,'#23407a',true,true),F('maler',35.6,38.8,5,'#2f8a4a',true,true),F('maler',24.6,52.8,5,'#d6332a',true,true),F('haenger',13,64,6.5,'#1fb5a8',true)]},
  {id:'tpl-kletter', name:'Kletterwand', w:40, h:60, bg:'#1f6fd1', seed:302, thick:4, tex:'schwung', notes:'Ein einziger, sehr dicker weißer Strich von oben nach unten ist die Wand. Drei Kletterer an Seilen, unten ein Wanderer als Größenvergleich.',
   items:[S([[18,5],[19.5,20],[18.5,36],[20.5,55]],10,W8,7),F('kletterer',17,17,3,'#d6332a',true),F('kletterer',21.5,33,2.8,'#f6c21c',true),F('kletterer',17.5,48,3,'#23407a',true),F('wanderer',31,57.5,3,'#2f9e5b')]},
  {id:'tpl-eis', name:'Eisbahn', w:50, h:50, bg:'#ff8fb1', seed:303, thick:4, tex:'schwung', notes:'Ein geschlossenes weißes Oval als Eisbahn auf Rosa. Kleine Eisläufer mit bunten Schals drehen ihre Runden.',
   items:[S(oval,6,W8,21),F('eislauf',20,19.2,2.6,'#23407a'),F('eislauf',33,19.8,2.5,'#d6332a',false,true),F('eislauf',39.5,28.6,2.4,'#2f8a4a',false,true),F('eislauf',12,32,2.6,'#1fb5a8'),F('eislauf',27,36.6,2.5,'#f6c21c',false,true)]},
  {id:'tpl-strand', name:'Strandtag', w:40, h:50, bg:'#1fb5a8', seed:304, thick:4, tex:'schwung', notes:'Ein breiter gelber Strich ist der Strand, darunter eine dünne weiße Schaumlinie. Zwei Sonnenschirme, Schwimmer im türkisen Wasser.',
   items:[S([[2,30],[12,27],[25,26.5],[38,22]],10,'#ffc61a',5),S([[3,36.4],[13,33.4],[25,33],[38,28.6]],1.6,W8,2),F('schirm',13,29.4,5,'#d6332a'),F('schirm',28,27.8,4.6,'#23407a'),
     F('schwimmer',12,43,2.2,'#d6332a'),F('schwimmer',25,41,2,'#f6c21c',false,true),F('surf',30,13,2.4,'#23407a')]},
  {id:'tpl-gipfel', name:'Gipfelweg', w:40, h:60, bg:'#2f9e5b', seed:305, thick:4, tex:'schwung', notes:'Ein weißer Serpentinenweg windet sich nach oben. Wanderer mit großen Rucksäcken – je höher, desto kleiner.',
   items:[S([[7,56],[30,50],[11,42],[29,34],[13,26],[25,18],[20,10]],3.4,W8,9),F('wanderer',22,52.6,2.6,'#d6332a'),F('wanderer',17,39.4,2.3,'#23407a',false,true),F('wanderer',21,28.2,2,'#f6c21c'),F('wanderer',22.4,13.6,1.7,'#f4f1ea',false,true)]},
  {id:'tpl-pool', name:'Pool in Orange', w:50, h:40, bg:'#ff4d12', seed:306, thick:4, tex:'schwung', notes:'Ein sehr breiter türkiser Strich ist das Becken, Schwimmer darin, oben und unten Sonnenschirme am Beckenrand.',
   items:[S([[5,20],[25,19],[45,21]],13,'#1fb5a8',4),F('schwimmer',15,19,2.6,'#d6332a'),F('schwimmer',29,22,2.6,'#f6c21c',false,true),F('schwimmer',38,17,2.4,'#23407a'),
     F('schirm',12,11.6,4,'#1f6fd1'),F('schirm',37,34.6,4,'#d6332a')]}];
}

/* ---------- Vorlagen „inspiriert von Filmen & Serien“: nur Stimmung und Motive, keine Filmfiguren oder Logos ---------- */
function filmTemplates() {
  return [
  {id:'film-insel', name:'Insel im Sturm', from:'Shutter Island', w:40, h:50, bg:'#3d4b5c', seed:401, thick:4, tex:'schwung', notes:'Stimmung aus Shutter Island: eine graue Sturminsel, ein heller Leuchtturm, zwei Männer im Trenchcoat auf dem Weg nach oben, unten die Fähre. Keine Filmfiguren – nur die Atmosphäre.',
   items:[S([[2,15],[16,12],[30,14],[39,11]],2.4,'#8b97a6',5),S([[4,38],[14,33],[26,33.5],[37,37]],10,'#4f5b45',4),S([[3,44],[14,39.8],[26,40.3],[38,43.5]],1.4,W8,2),
     F('leuchtturm',30,31.5,11,'#efece6'),F('mantel',12,35.4,3,'#c9b48a'),F('mantel',16.5,34.4,2.9,'#8a7a5a'),F('kutter',9,48,4,'#5a5a5a')]},
  {id:'film-mauer', name:'Die Mauer aus Eis', from:'Game of Thrones', w:50, h:50, bg:'#1d2733', seed:402, thick:4, tex:'schwung', notes:'Stimmung aus Game of Thrones: ein riesiger Eiswall als breiter Spachtelstrich, oben dunkle Wachen in Umhängen mit Speeren, unten im Schnee zwei Gestalten in Braun.',
   items:[S([[0,30],[25,29],[50,31]],14,'#dfe9ee',8),S([[0,44.5],[25,45],[50,44]],3,W8,9),
     F('waechter',12,22.6,3,'#2a2420'),F('waechter',21,22.2,2.8,'#2a2420',false,true),F('waechter',38,23,3,'#2a2420'),F('waechter',30,43.6,2.2,'#7a5a3a'),F('waechter',34,43.4,2.1,'#7a5a3a',false,true)]},
  {id:'film-kueche', name:'Küchen-Rush', from:'The Bear', w:40, h:50, bg:'#26313d', seed:403, thick:4, tex:'schwung', notes:'Stimmung aus The Bear: eine lange Edelstahl-Theke als Spachtelstrich, darauf eine Küchenbrigade in weißen Jacken und Schürzen im Hochbetrieb. Ein blaues Geschirrtuch als kleiner Strich.',
   items:[S([[4,32],[20,31.5],[36,32.5]],7,'#c9ccd1',3),S([[8,40],[15,40.4]],2.5,'#1f6fd1',4),
     F('koch',10,28.4,3.4,'#1f6fd1'),F('koch',18.5,28.2,3.2,'#2a2420',false,true),F('koch',27,28.6,3.4,'#1f6fd1'),F('koch',32.5,28.8,3.1,'#7a4a28',false,true)]},
  {id:'film-besen', name:'Besenflug bei Nacht', from:'Harry Potter', w:40, h:50, bg:'#16213e', seed:404, thick:4, tex:'schwung', notes:'Stimmung aus Harry Potter: ein weißer Schweif als Flugweg durch den Nachthimmel, ein Mond aus dicker Paste, kleine Besenflieger mit wehenden Schals. Ohne Filmfiguren und Wappen.',
   items:[S([[8,9],[8.6,9.4]],6,'#ffe9a8',3),S([[4,42],[14,34],[24,31],[30,23],[36,13]],3,W8,7),F('besen',15,35,3.4,'#d6332a'),F('besen',27,26.5,3,'#2f8a4a'),F('besen',33.5,15.5,2.6,'#23407a')]},
  {id:'film-absprung', name:'Absprung über den Feldern', from:'Band of Brothers', w:50, h:70, bg:'#4a5a6c', seed:405, thick:4, tex:'schwung', notes:'Stimmung aus Band of Brothers: Dämmerhimmel, Felder als breite Spachtelstriche in Oliv und Ocker, Fallschirmspringer schweben herab. Ruhig und respektvoll gehalten.',
   items:[S([[0,49],[25,48.5],[50,50]],4,'#4a5a30',5),S([[0,57],[25,55],[50,58]],10,'#5d6b3a',3),S([[0,65.5],[25,64.5],[50,66.5]],7,'#8a7a3a',4),
     F('fallschirm',12,22,9,'#d9d2b6'),F('fallschirm',31,15,8,'#d9d2b6'),F('fallschirm',41,31,9.5,'#d9d2b6'),F('fallschirm',21,38,8.5,'#d9d2b6')]},
  {id:'film-retro', name:'Retro-Zukunft', from:'Futurama', w:50, h:50, bg:'#5cc6b8', seed:406, thick:4, tex:'schwung', notes:'Stimmung aus Futurama: eine gläserne Röhrenbahn als heller, geschwungener Strich über einer bunten Stadt aus kurzen, dicken Strichen, darüber Retro-Raketen. Keine Serienfiguren.',
   items:[S([[8,50],[8,42]],4,'#ff8fb1',2),S([[16,50],[16,37]],5,'#ffc61a',3),S([[25,50],[25,44]],4,'#f7f4ee',7),S([[34,50],[34,40]],4.5,'#1f6fd1',4),S([[42,50],[42,33]],4,'#d6332a',5),
     S([[3,36],[14,28],[26,30],[36,21],[47,14]],6,'#d8f3f8',6),F('rakete',30,17,7,'#d6332a'),F('rakete',13,15,5,'#f6c21c',false,true)]},
  {id:'film-paintball', name:'Paintball auf dem Campus', from:'Community', w:40, h:40, bg:'#efece6', seed:407, thick:4, tex:'schwung', notes:'Stimmung aus Community: weißer Grund, dicke Farbkleckse aus Strukturpaste, kleine Paintball-Spieler gehen hinter den Klecksen in Deckung.',
   items:[S([[8,10],[11,12]],6,'#ff4d12',1),S([[28,8],[30,11]],5,'#1f6fd1',2),S([[19,21],[22.5,20]],7,'#ffc61a',3),S([[32,26],[34,28]],5,'#2f9e5b',4),S([[7,27],[9.5,26]],6,'#ff8fb1',5),S([[3,37.5],[37,36.8]],2.5,'#2f9e5b',6),
     F('paintball',11,35.8,3,'#1f6fd1'),F('paintball',29,35.6,3,'#d6332a',false,true),F('paintball',21,16.4,2.4,'#f6c21c')]}];
}
