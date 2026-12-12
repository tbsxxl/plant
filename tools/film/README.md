# Werbefilm „Impasto-Skizzenbuch“ (33 s)

Der Film ist komplett in Code entstanden. Hier liegen nur die Skripte, keine Bilder oder Videos.

| Szene | Zeit | Werkzeug |
|---|---|---|
| 1 Titel: Leinwand wird Strich für Strich bemalt | 0–4,8 s | [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar), Stil *Impasto · Palette Knife* (WebGL-Engine `impasto.js`) |
| 2 App: Strich ziehen, Figur setzen | 4,8–9,6 s | echte Aufnahme der App (`capture/capture.js`, Playwright) |
| 3 Erklärung: Strich → Höhe → Licht | 9,6–14,4 s | [Manim](https://github.com/ManimCommunity/manim) (`manim/relief_explainer.py`) |
| 4 Das Bild als 3D-Relief, Kamera und streifendes Licht | 14,4–21,6 s | [Blender](https://www.blender.org) als Python-Modul `bpy`, Cycles (`blender/relief.py`) |
| 5 Rundgang durch Anleitung, Mal-Modus, Figuren | 21,6–26,4 s | Kamerakarte *steep-tilt-glide* aus [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) (in `page/film.js`) |
| 6 Abspann | 26,4–33 s | Lemo-Opuscar Impasto |

- **Musik:** `music/score.py` mit dem Sampler von Lemo-Opuscar. Die Samples kommen aus VSCO 2 CE und VCSL und sind CC0. Tempo 100 BPM.
- **Schnitte:** `music/analyze.py` arbeitet mit [librosa](https://librosa.org) nach der Methode *music-beat-sync* von ShotCraft. Es legt ein Beat-Gitter, sucht die Bass-Einsätze und setzt jeden Schnitt auf einen echten Einsatz. Die Abweichung liegt bei höchstens 0,8 Bildern.
- **Bild und Ton zusammenführen:** `core/render/video.mjs` und `core/render/mux.sh` aus Lemo-Opuscar. Die Lautheit wird auf −14 LUFS normalisiert.

## Neu bauen

Die Befehle gehen davon aus, dass Lemo-Opuscar unter `$OPUS` liegt und ein Python-venv mit `bpy`, `manim`, `librosa`, `numpy`, `scipy`, `soundfile`, `soxr` und `pillow` eingerichtet ist.

```sh
# 1. App-Aufnahmen und Höhenkarte (App lokal auf :8767)
node capture/capture.js
# 2. Musik und Beat-Analyse
python music/score.py && (cd music && python analyze.py)
# 3. Manim und Blender
manim render -q h --format png manim/relief_explainer.py Relief
python blender/relief.py --frames 1:173 --res 1280x720 --samples 10
# 4. Seite zusammenstellen: page/ + engine/ (aus $OPUS/styles/impasto/demo/engine) + assets/ + beats.json
node $OPUS/core/render/video.mjs page --fps 24 --out out/video.mp4
sh $OPUS/core/render/mux.sh out/video.mp4 music/out/score.wav out/film.mp4 24 0
```

## Lizenzen

- Lemo-Opuscar-Code: MIT. Mit der Bibliothek gemachte Filme gehören der Person, die sie macht.
- video-shotcraft: Apache-2.0.
- Manim: MIT.
- Blender: GPL. Die Renderbilder sind frei.
- librosa: ISC.
- Samples: CC0.
