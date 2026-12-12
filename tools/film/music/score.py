# Musik für den Skizzenbuch-Film: 100 BPM, 4/4, F-Dur. Pizzicato, Klavier, Marimba, Glockenspiel, Harfe (Opuscar-Sampler, nur CC0-Samples).
# Jeder Schnitt liegt auf einer Takt-Eins (alle zwei Takte), die Knife-Scrapes liegen auf Schlägen.
import sys, json, os
LIB = '/home/user/lemomo-ai/lemo-opuscar'; sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, bp, hp, noise, env_exp, t_, compress
HERE = os.path.dirname(os.path.abspath(__file__))
BPM = 100; B = 60 / BPM; BAR = 4 * B; NB = 13; DUR = NB * BAR + 2.4
S.seed(11)
tb = lambda bar, beat=1: bar * BAR + (beat - 1) * B
# Akkorde je Takt
CH = {'F': (['F3', 'A3', 'C4', 'E4'], 'F1', 'F2'), 'C': (['E3', 'G3', 'C4', 'D4'], 'C2', 'C3'), 'Dm': (['D3', 'F3', 'A3', 'C4'], 'D2', 'D3'),
      'Bb': (['D3', 'F3', 'Bb3', 'C4'], 'Bb1', 'Bb2'), 'Am': (['E3', 'A3', 'C4', 'G4'], 'A1', 'A2')}
PROG = ['F', 'C', 'F', 'Dm', 'Bb', 'C', 'Dm', 'Am', 'Bb', 'F', 'Dm', 'C', 'F']
# Schnitte (Szenengrenzen) in Takten: Titel | Zeichnen | Erklärung | 3D | Tour | Abspann
CUTS = [0, 2, 4, 6, 9, 11]
ev = []
def E(*a): ev.append(a)

for bar, name in enumerate(PROG):
    ch, lo, mid = CH[name]
    sec = max(i for i, c in enumerate(CUTS) if c <= bar)
    if sec == 0:   # Titel: nur Klavier, offen
        E(tb(bar, 1), 'upright', lo.replace('1', '2'), BAR, .42, -.1)
        for k, p in enumerate(ch): E(tb(bar, 1) + k * .07, 'upright', p, BAR * .95, .36, .1 - k * .05)
        continue
    if sec == 5 and bar == NB - 1:   # Schlussakkord, klingt aus
        E(tb(bar), 'contrabass_pizz', lo.replace('1', '2'), 2, .8, 0); E(tb(bar), 'upright', 'F2', 4, .55, -.1)
        for k, p in enumerate(['F3', 'C4', 'F4', 'A4', 'C5']): E(tb(bar) + k * .05, 'upright', p, 4, .5, .15)
        E(tb(bar), 'glockenspiel', 'F6', 3, .7, .2); E(tb(bar), 'glockenspiel', 'C7', 3, .5, .25)
        for k, p in enumerate(['F4', 'A4', 'C5', 'F5', 'A5', 'C6', 'F6']): E(tb(bar) + .04 + k * .05, 'harp', p, 2, .45 + k * .03, -.25)
        continue
    # Groove: Bass-Pizz auf 1 und 3, Geigen-Pizz auf den Offbeats, Shaker in Achteln
    E(tb(bar, 1), 'contrabass_pizz', lo.replace('1', '2') if lo.endswith('1') else lo, .9, .85, -.05)
    E(tb(bar, 3), 'contrabass_pizz', mid.replace('3', '2') if mid.endswith('3') else lo.replace('1', '2'), .7, .7, -.05)
    E(tb(bar, 1), 'cellos_pizz', mid, .6, .5, -.15)
    for bt in (1.5, 2.5, 3.5, 4.5):
        for p in ch[1:3]: E(tb(bar, bt), 'violins_pizz', p.replace('3', '4'), .3, .42, .3)
    for e8 in range(8): E(tb(bar, 1 + e8 * .5), 'shaker', 'up' if e8 % 2 else 'down', None, .22 + .1 * (e8 % 2 == 1), .4)
    if sec in (2, 4): E(tb(bar, 2), 'woodblock', 'a', None, .3, -.3); E(tb(bar, 4), 'woodblock', 'b', None, .3, -.3)
    # Marimba-Melodie (Szenen Zeichnen, Erklärung, Tour)
    if sec in (1, 2, 4):
        mel = {'F': ['C5', 'A4', 'F4', 'A4'], 'C': ['G4', 'E4', 'C5', 'E4'], 'Dm': ['A4', 'F4', 'D5', 'F4'], 'Bb': ['F4', 'D4', 'Bb4', 'D5'], 'Am': ['E4', 'C5', 'A4', 'E4']}[name]
        for k, p in enumerate(mel): E(tb(bar, 1 + k), 'marimba', p, .5, .55 + .1 * (k == 0), .15)
    if sec == 2:   # Glockenspiel-Pops: jeder neue Erklärungs-Schritt
        E(tb(bar, 1), 'glockenspiel', {'Bb': 'D6', 'C': 'E6'}.get(name, 'F6'), 1.2, .55, .2)
    if sec == 3:   # 3D: Streicher tragen, Klavier-Arpeggien, Licht wird flach
        for p in ch: E(tb(bar, 1), 'violins' if p > 'D' else 'violas', p.replace('3', '4'), BAR, .38, .05)
        for k in range(8): E(tb(bar, 1 + k * .5), 'upright', ch[k % 4].replace('3', '5' if k % 4 else '4'), .5, .35, -.2)
E(tb(6, 1) - .9, 'timpani', 'F2', 1.5, .35, 0)                                   # Auftakt in die 3D-Szene
E(tb(8, 1), 'tubular_bells', 'F4', 3, .3, .1)                                      # streifendes Licht am Höhepunkt
music = S.render(ev, dur=DUR)
music = S.room(music, size=.38, mix=.16)

# Foley: Spachtel-Scrapes (gefiltertes Rauschen mit Zug), auf Schlägen
fol = np.zeros_like(music)
def scrape(d=.32, v=1, f0=1800, f1=3600, seed=0):
    np.random.seed(seed); n = np.random.randn(int(d * SR)); e = np.sin(np.pi * np.minimum(1, t_(d)[:len(n)] / d)) ** .7
    x = bp(n, f0, f1) * e; x += .35 * bp(n, 300, 800) * e
    return x / (np.abs(x).max() + 1e-9) * .5 * v
SCR = [tb(0, 1), tb(0, 2), tb(0, 3), tb(0, 4), tb(1, 1),          # Titel: Striche werden gelegt
       tb(2, 1.0), tb(9, 1), tb(11, 1)]                               # Strich ziehen, Tour, Abspann
for i, t in enumerate(SCR): add(fol, scrape(.34 + .1 * (i % 2), .9, 1500 + 200 * (i % 3), 3800, i), t, .55, -.3 + .15 * (i % 5))
mix = music + fol
mix = limit(mix, .92)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out/score.wav'), mix, SR)
json.dump({'BPM': BPM, 'BAR': BAR, 'DUR': DUR, 'CUTS_S': [c * BAR for c in CUTS], 'SCRAPES': SCR, 'NB': NB}, open(os.path.join(HERE, 'out/plan.json'), 'w'), indent=1)
print('ok', DUR, 'cuts', [round(c * BAR, 3) for c in CUTS])
