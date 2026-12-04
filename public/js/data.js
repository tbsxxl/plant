/* Impasto-Skizzenbuch – Daten, Farben, Hilfsfunktionen, Beispiele */
'use strict';

const KEY = 'impasto-skizzen-v1', EXKEY = 'impasto-skizzen-ex';
const FMTS = [[30,30],[40,40],[40,50],[50,50],[50,70],[60,80],[80,80],[70,50],[100,70]];
const BGS = [['Orange','#ff4d12'],['Blau','#1f6fd1'],['Himmel','#6fc3ef'],['Grün','#2f9e5b'],['Rosa','#ff8fb1'],['Senf','#e3a81c'],['Rot','#c8102e'],['Weiß','#efece6'],['Schwarz','#1d1b1a']];
const PAINT = [['Weiß','#f7f4ee'],['Orange','#ff4d12'],['Blau','#1f6fd1'],['Türkis','#1fb5a8'],['Gelb','#ffc61a'],['Rosa','#ff8fb1'],['Grün','#2f9e5b'],['Rot','#d6332a'],['Schwarz','#1d1b1a']];
const FIGC = [['Westengrün','#2f8a4a'],['Marine','#23407a'],['Rot','#d6332a'],['Gelb','#f6c21c'],['Weiß','#f4f1ea'],['Türkis','#1fb5a8'],['Schwarz','#2a2420']];
const TYPES = [['haenger','Maler hängend (Rücken)'],['maler','Maler mit Rolle'],['kletterer','Kletterer'],['eislauf','Eisläufer'],['wanderer','Wanderer'],['schirm','Sonnenschirm'],['watt','Wattwanderer'],['kutter','Kutter'],['surf','Surfer'],['schwimmer','Schwimmer'],['ski','Skifahrer'],['golfer','Golfer'],['kicker','Fußballer'],['torwart','Torwart'],['ball','Ball'],['tor','Tor'],['fan','Fan mit Schal'],['leuchtturm','Leuchtturm']];
const HINTS = {
  strich: 'Mit Finger oder Maus über die Leinwand ziehen: So entsteht ein Spachtelstrich.',
  figur: 'Figur wählen, dann auf die Leinwand tippen. Der Tipp-Punkt ist ihr Fuß.',
  wahl: 'Strich oder Figur antippen und ziehen, um sie zu verschieben. Entf löscht.'
};
const W8 = '#f7f4ee';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const rnd = () => Math.floor(Math.random() * 1e9);
const rgb = h => { h = String(h).replace('#',''); return [0,2,4].map(i => parseInt(h.substr(i,2),16) || 0); };
const mix = (h,a) => { const c = rgb(h), t = a > 0 ? 255 : 0, p = Math.abs(a); return c.map(v => Math.round(v + (t - v) * p)); };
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
const F = (type,x,y,h,color,rope=false,flip=false) => ({k:'f', type, x, y, h, color, rope, flip});
function examples() {
  const wave = []; for (let i = 0; i <= 12; i++) { const x = 5 + i*3.3; wave.push([x, 40 + Math.sin(i/1.6)*3.2 - i*.25]); }
  return [
  {id:'ex-union',name:'Fußball: Eiserner Rasen',w:50,h:70,bg:'#c8102e',seed:1966,thick:3,notes:'Rot-weiße Fußball-Idee, bewusst ohne Vereinswappen (das ist geschützt). Ein großer grüner Strich als Rasen, eine weiße Seitenlinie, oben das Tor. Ein Stürmer in Rot zieht ab, der Torwart fliegt.',
   items:[S([[6,60],[17,48],[29,37],[39,25],[43,14]],11,'#2f9e5b',8),S([[12,63.5],[23,52],[35,41],[45,28],[48.5,18]],1.2,W8,2),F('tor',39,17.6,8,W8),F('torwart',37.5,22,4.2,'#f6c21c',false,true),F('ball',35.4,19.2,.8,W8),F('kicker',22,45,4.6,'#d6332a')]},
  {id:'ex-singen',name:'Fußball: Weihnachtssingen',w:50,h:70,bg:'#1d1b1a',seed:1223,thick:3,notes:'Drei Spachtelstriche in Rot-Weiß-Rot wie ein riesiger Fanschal, oben drauf kleine Fans mit hochgehaltenen Schals. Kerzen könnten als winzige gelbe Lichtpunkte dazugemalt werden.',
   items:[S([[5,52],[25,46],[45,40]],6,'#d6332a',3),S([[5,58.5],[25,52.5],[45,46.5]],6,W8,5),S([[5,65],[25,59],[45,53]],6,'#d6332a',7),
     F('fan',12,49.6,3.4,'#d6332a'),F('fan',20,47.2,3.2,W8,false,true),F('fan',28,44.8,3.6,'#d6332a'),F('fan',36,42.4,3.3,W8),F('fan',42,40.8,3,'#d6332a',false,true)]},
  {id:'ex-elfer',name:'Fußball: Elfmeter',w:40,h:50,bg:'#2f9e5b',seed:11,thick:3,notes:'Grüner Grund, ein weißer Strich als Flugbahn vom Punkt ins Tor. Der Torwart springt in die falsche Ecke – die ganze Geschichte in einem Strich.',
   items:[S([[12,42],[15,32],[20,21],[26.5,11.6]],2.2,W8,9),F('tor',22,14,15,W8),F('torwart',15.5,12.6,4.6,'#f6c21c',false,true),F('ball',26.8,11.8,.9,W8),F('kicker',9.5,46,5,'#c8102e')]},
  {id:'ex-pass',name:'Fußball: Steilpass',w:40,h:50,bg:'#ff4d12',seed:5,thick:3,notes:'Ein langer, gerader weißer Strich als Pass quer über die Leinwand. Unten der Passgeber, oben der Mitspieler, der Ball ist gerade angekommen.',
   items:[S([[6,43],[20,30],[34,16]],3,W8,4),F('kicker',7.5,45.6,4.2,'#23407a'),F('kicker',33,15,4,'#23407a',false,true),F('ball',30.6,15.3,.6,W8)]},
  {id:'ex-pilsum',name:'Leuchtturm auf dem Deich',w:40,h:40,bg:'#6fc3ef',seed:26721,thick:3,notes:'Ostfriesland: ein grüner Deich als breiter Strich, darauf ein rot-gelber Leuchtturm, davor zwei Wattwanderer.',
   items:[S([[3,30],[14,27.5],[26,27],[37,29]],9,'#2f9e5b',6),S([[4,36.5],[20,35.6],[36,36.8]],2,W8,3),F('leuchtturm',24,25,11,'#d6332a'),F('watt',11,35.5,2.6,'#23407a'),F('watt',14.5,36,2.3,'#d6332a',false,true)]},
  {id:'ex-smiley',name:'Übung: Smiley mit Malern',w:60,h:80,bg:'#ff4d12',seed:77,thick:3,tex:'rillen',notes:'Übungsmotiv: drei weiße Spachtelstriche, an jedem Strichende hängt ein kleiner Maler mit Farbrolle. Zum Üben gut – zum Posten lieber ein eigenes Motiv.',
   items:[S([[18.6,20.8],[20.4,28],[22.2,35.2]],3.6,W8,3),S([[28.8,19.2],[30.6,26],[32.4,32.8]],3.8,W8,9),S([[15.6,51.2],[21.6,52.8],[30,52],[37.2,48.8],[43.2,44],[46.8,40]],3.4,W8,13),
     F('maler',26.3,40.8,6.2,'#2f8a4a',true,true),F('maler',36.9,38.9,6.8,'#2f8a4a',true,true),F('maler',51,45.8,6.4,'#2f8a4a',true,true),
     F('maler',10,44,4.6,'#2f9e5b',true),F('maler',44,20,4.2,'#d6332a',true),F('maler',30,66,5,'#23407a')]},
  {id:'ex-piste',name:'Pistenbogen',w:50,h:50,bg:'#6fc3ef',seed:31,thick:3,notes:'Ein einziger breiter weißer Bogen als Piste. Wenige, sehr kleine Skifahrer – je kleiner sie sind, desto größer wirkt der Berg.',
   items:[S([[5,7],[15,12],[27,18],[35,26],[37,35],[31,44]],9,W8,21),F('ski',18.5,15.8,3.2,'#d6332a'),F('ski',29.5,23.2,2.8,'#f6c21c'),F('ski',35.5,34.5,3,'#23407a',false,true)]},
  {id:'ex-surf',name:'Welle vor Emden',w:40,h:50,bg:'#ff4d12',seed:12,thick:3,notes:'Blaue Welle auf Orange, darauf ein dünner weißer Schaumstrich. Zwei Surfer – starker Kontrast, wirkt auch klein im Feed.',
   items:[S([[3,31],[11,28],[19,27],[27,23],[34,15]],8,'#1f6fd1',3),S([[5,27.4],[13,24.6],[21,23.4],[28,19.6],[32.6,13.8]],2,W8,6),F('surf',14,29.6,2.6,'#23407a'),F('surf',25,25.6,2.3,'#f6c21c',false,true)]},
  {id:'ex-watt',name:'Kutter im Watt',w:50,h:70,bg:'#1f6fd1',seed:4242,thick:3,notes:'Weiße Welle mit Kutter, darunter Wattwanderer. Der Maler am Seil „malt“ gerade die Welle.',
   items:[S(wave,4.5,W8,11),S([[9,55],[14,54.4],[18,55.6],[23,55]],2.5,W8,5),F('kutter',28,37.4,6,'#d6332a'),F('watt',13.5,55.4,4,'#23407a'),F('watt',19,56.4,3.5,'#2f9e5b',false,true),F('maler',43,35.4,5,'#23407a',true,true)]},
  {id:'ex-bad',name:'Freibad',w:70,h:50,bg:'#ff8fb1',seed:58,thick:3,notes:'Drei türkise Bahnen auf Rosa, in jeder Bahn ein Schwimmer. Sommerlich und ruhig, gut im Querformat.',
   items:[S([[6,14],[35,13],[64,15]],6,'#1fb5a8',4),S([[6,25],[35,24.4],[64,26]],6,'#1fb5a8',8),S([[6,36],[35,36],[64,37]],6,'#1fb5a8',12),F('schwimmer',20,14.6,3,'#d6332a'),F('schwimmer',45,25.6,3,'#f6c21c',false,true),F('schwimmer',30,37,3,'#23407a')]},
  {id:'ex-golf',name:'Grüner Abschlag',w:40,h:50,bg:'#e3a81c',seed:91,thick:3,notes:'Ein großer grüner Bogen als Fairway auf Senfgelb, ganz oben ein einzelner Golfer.',
   items:[S([[4,40],[13,35],[23,33],[31,28],[35,19]],8,'#2f9e5b',17),F('golfer',29,29.4,3,'#f4f1ea')]}];
}

/* ---------- Vorlagen im Bronkhorst-Stil: dicke Paste als Landschaft, winzige Figuren darauf (eigene Motive) ---------- */
function templates() {
  const oval = []; for (let i = 0; i <= 16; i++) { const a = i/16*Math.PI*2; oval.push([25 + Math.cos(a)*15, 27 + Math.sin(a)*9]); }
  return [
  {id:'tpl-fassade', name:'Fassadenmaler', w:50, h:70, bg:'#6fc3ef', seed:301, thick:3, tex:'rillen', notes:'Drei dicke weiße Bahnen, als würde gerade eine Wand gestrichen. An jedem Bahnende hängt ein Maler mit Rolle, unten ruht einer mit seinen Eimern am Seil.',
   items:[S([[6,20],[24,19.6],[40,20.4]],6,W8,11),S([[6,34],[20,34.4],[31,33.8]],6,W8,12),S([[6,48],[14,47.6],[20,48.2]],6,W8,13),
     F('maler',44.6,24.8,5,'#23407a',true,true),F('maler',35.6,38.8,5,'#2f8a4a',true,true),F('maler',24.6,52.8,5,'#d6332a',true,true),F('haenger',13,64,6.5,'#1fb5a8',true)]},
  {id:'tpl-kletter', name:'Kletterwand', w:40, h:60, bg:'#1f6fd1', seed:302, thick:3, tex:'rillen', notes:'Ein einziger, sehr dicker weißer Strich von oben nach unten ist die Wand. Drei Kletterer an Seilen, unten ein Wanderer als Größenvergleich.',
   items:[S([[18,5],[19.5,20],[18.5,36],[20.5,55]],10,W8,7),F('kletterer',17,17,3,'#d6332a',true),F('kletterer',21.5,33,2.8,'#f6c21c',true),F('kletterer',17.5,48,3,'#23407a',true),F('wanderer',31,57.5,3,'#2f9e5b')]},
  {id:'tpl-eis', name:'Eisbahn', w:50, h:50, bg:'#ff8fb1', seed:303, thick:3, tex:'rillen', notes:'Ein geschlossenes weißes Oval als Eisbahn auf Rosa. Kleine Eisläufer mit bunten Schals drehen ihre Runden.',
   items:[S(oval,6,W8,21),F('eislauf',20,19.2,2.6,'#23407a'),F('eislauf',33,19.8,2.5,'#d6332a',false,true),F('eislauf',39.5,28.6,2.4,'#2f8a4a',false,true),F('eislauf',12,32,2.6,'#1fb5a8'),F('eislauf',27,36.6,2.5,'#f6c21c',false,true)]},
  {id:'tpl-strand', name:'Strandtag', w:40, h:50, bg:'#1fb5a8', seed:304, thick:3, tex:'rillen', notes:'Ein breiter gelber Strich ist der Strand, darunter eine dünne weiße Schaumlinie. Zwei Sonnenschirme, Schwimmer im türkisen Wasser.',
   items:[S([[2,30],[12,27],[25,26.5],[38,22]],10,'#ffc61a',5),S([[3,36.4],[13,33.4],[25,33],[38,28.6]],1.6,W8,2),F('schirm',13,29.4,5,'#d6332a'),F('schirm',28,27.8,4.6,'#23407a'),
     F('schwimmer',12,43,2.2,'#d6332a'),F('schwimmer',25,41,2,'#f6c21c',false,true),F('surf',30,13,2.4,'#23407a')]},
  {id:'tpl-gipfel', name:'Gipfelweg', w:40, h:60, bg:'#2f9e5b', seed:305, thick:3, tex:'rillen', notes:'Ein weißer Serpentinenweg windet sich nach oben. Wanderer mit großen Rucksäcken – je höher, desto kleiner.',
   items:[S([[7,56],[30,50],[11,42],[29,34],[13,26],[25,18],[20,10]],3.4,W8,9),F('wanderer',22,52.6,2.6,'#d6332a'),F('wanderer',17,39.4,2.3,'#23407a',false,true),F('wanderer',21,28.2,2,'#f6c21c'),F('wanderer',22.4,13.6,1.7,'#f4f1ea',false,true)]},
  {id:'tpl-pool', name:'Pool in Orange', w:50, h:40, bg:'#ff4d12', seed:306, thick:3, tex:'rillen', notes:'Ein sehr breiter türkiser Strich ist das Becken, Schwimmer darin, oben und unten Sonnenschirme am Beckenrand.',
   items:[S([[5,20],[25,19],[45,21]],13,'#1fb5a8',4),F('schwimmer',15,19,2.6,'#d6332a'),F('schwimmer',29,22,2.6,'#f6c21c',false,true),F('schwimmer',38,17,2.4,'#23407a'),
     F('schirm',12,11.6,4,'#1f6fd1'),F('schirm',37,34.6,4,'#d6332a')]}];
}
