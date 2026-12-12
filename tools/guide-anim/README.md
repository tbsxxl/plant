# Erklär-Schleifen für die Anleitung (Manim)

Vier kurze, stumme Schleifen (je 4–5 s, 720 × 406), die in der Anleitung und im Mal-Modus unter dem passenden Schritt laufen:

| Szene | Datei | Schritt |
|---|---|---|
| `Klinge` | `public/media/guide/klinge.mp4` | Technik für jeden Strich: aufsetzen, ziehen, langsam abheben → Lippe |
| `Grat` | `public/media/guide/grat.mp4` | Grundschicht auftragen: Klinge abheben → Grate fangen das Licht |
| `Wulst` | `public/media/guide/wulst.mp4` | Wulst aus Grundfarbe: Strich in frische Paste drücken |
| `Licht` | `public/media/guide/licht.mp4` | Figuren: Licht von links oben, Schatten rechts unten |

Sie laufen nur, solange sie sichtbar sind; bei „Bewegung reduzieren“ gibt es stattdessen Bedienknöpfe. Beim Drucken werden sie ausgeblendet.

## Neu bauen

Manim Community 0.18 und ffmpeg werden gebraucht.

```sh
for s in Klinge Grat Wulst Licht; do
  manim -ql --disable_caching -r 720,406 --fps 24 tools/guide-anim/explainers.py $s
  n=$(echo $s | tr A-Z a-z)
  ffmpeg -y -i media/videos/explainers/406p24/$s.mp4 -an -c:v libx264 -crf 28 -preset slow -pix_fmt yuv420p -movflags +faststart public/media/guide/$n.mp4
done
# Standbilder (poster): klinge 4.6 s · grat 4.3 s · wulst 3.0 s · licht 3.6 s
ffmpeg -y -ss 4.6 -i public/media/guide/klinge.mp4 -frames:v 1 -pix_fmt yuvj420p -q:v 5 public/media/guide/klinge.jpg
```
