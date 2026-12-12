# Beat-Analyse nach ShotCraft "music-beat-sync": librosa beat_track → Least-Squares-Gitter → Schnitte auf echte Bass-Einsätze gesetzt
import json, numpy as np, librosa
from scipy.signal import butter, sosfilt
P = json.load(open('out/plan.json'))
y, sr = librosa.load('out/score.wav', sr=None, mono=True)
tempo, beats = librosa.beat.beat_track(y=y, sr=sr, tightness=400, units='time')
i = np.arange(len(beats)); (T, t0), *_ = np.linalg.lstsq(np.vstack([i, np.ones_like(i)]).T, beats, rcond=None)
res = beats - (t0 + i * T)
print(f'beat_track tempo={float(np.atleast_1d(tempo)[0]):.2f}  Gitter: BPM={60/T:.2f} t0={t0:.3f}s  Rest ±{np.abs(res).max()*1000:.0f} ms  ({len(beats)} Schläge)')
# Bass-Einsätze (40–160 Hz) für die Schnitte
sos = butter(4, [40, 160], btype='band', fs=sr, output='sos')
env = librosa.onset.onset_strength(y=sosfilt(sos, y), sr=sr)
on = librosa.onset.onset_detect(onset_envelope=env, sr=sr, units='time', backtrack=False)
cuts = []
for c in P['CUTS_S']:
    near = on[np.argmin(np.abs(on - c))] if len(on) else c
    snap = float(near) if abs(near - c) < .08 else c
    cuts.append({'plan': round(c, 3), 'onset': round(float(near), 3), 'use': round(snap, 3), 'err_frames': round((near - c) * 24, 2)})
grid = [round(float(t0 + k * T), 4) for k in range(int((P['DUR'] - t0) / T) + 1)]
json.dump({'bpm': 60 / T, 't0': float(t0), 'beats': grid, 'cuts': cuts, 'onsets': [round(float(x), 3) for x in on]}, open('out/beats.json', 'w'), indent=1)
for c in cuts: print('Schnitt', c)
