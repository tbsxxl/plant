/* 3D-Ansicht für das Impasto-Skizzenbuch: das Bild als Relief zum Drehen, mit verstellbarem Licht –
   so sieht man, wie Streiflicht die Paste modelliert (wie beim Hängen des echten Bildes neben einem Fenster).
   Gebaut mit React Three Fiber und drei; als ein Bundle gebündelt und erst beim Öffnen geladen. */
import React, { useMemo, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

/* Höhenfeld (Float32, W×H) auf ein Gitter mit n Segmenten entlang der längeren Seite verkleinern; Einheit: dm */
function grid(o, n) {
  const { height, W, H, k, wcm, hcm, lift } = o;
  const nx = wcm >= hcm ? n : Math.max(2, Math.round(n * wcm / hcm)), ny = wcm >= hcm ? Math.max(2, Math.round(n * hcm / wcm)) : n;
  const g = new THREE.PlaneGeometry(wcm / 10, hcm / 10, nx, ny), p = g.attributes.position;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x0 = i / nx * (W - 1), y0 = j / ny * (H - 1), r = Math.max(1, Math.round(W / nx / 2));
    let s = 0, c = 0; /* kleiner Mittelwert, damit das grobe Gitter nicht flimmert */
    for (let dy = -r; dy <= r; dy += r) for (let dx = -r; dx <= r; dx += r) { const x = Math.min(W - 1, Math.max(0, Math.round(x0 + dx))), y = Math.min(H - 1, Math.max(0, Math.round(y0 + dy))); s += height[y * W + x]; c++; }
    p.setZ(j * (nx + 1) + i, s / c / k / 10 * lift);
  }
  g.rotateX(-Math.PI / 2); g.computeVertexNormals();
  return g;
}

/* Licht: az = Richtung in Grad (0 = von links, 90 = von oben im Bild), el = Höhe über der Leinwand in Grad (klein = Streiflicht) */
function Scene({ o, light }) {
  const tex = useMemo(() => { const t = new THREE.CanvasTexture(o.color); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, [o]);
  const look = useMemo(() => grid(o, 360), [o]);
  const w = o.wcm / 10, d = o.hcm / 10, r = Math.max(w, d) * 1.5;
  useEffect(() => () => { tex.dispose(); look.dispose(); }, [tex, look]);
  const az = light.az * Math.PI / 180, el = light.el * Math.PI / 180;
  const pos = [-Math.cos(az) * Math.cos(el) * r, Math.sin(el) * r, -Math.sin(az) * Math.cos(el) * r];
  return (<>
    <ambientLight intensity={.35 + light.amb} />
    <directionalLight position={pos} intensity={2.4} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.0004} shadow-normalBias={.01}
      shadow-camera-left={-w} shadow-camera-right={w} shadow-camera-top={d} shadow-camera-bottom={-d} shadow-camera-near={.1} shadow-camera-far={r * 3} />
    <mesh geometry={look} castShadow receiveShadow><meshStandardMaterial map={tex} roughness={.55} metalness={0} /></mesh>
    {/* Rückseite und Rahmen der Leinwand */}
    <mesh position={[0, -.2, 0]} receiveShadow><boxGeometry args={[w, .38, d]} /><meshStandardMaterial color="#d9cfbf" roughness={.9} /></mesh>
    <OrbitControls makeDefault enableDamping maxPolarAngle={Math.PI * .48} minDistance={.4} maxDistance={Math.max(w, d) * 3} target={[0, 0, 0]} />
  </>);
}

function App({ o, api }) {
  const [light, setLight] = useState({ az: 40, el: 28, amb: .25, ...o.light });
  useEffect(() => { api.light = l => setLight(s => ({ ...s, ...l })); }, [api]);
  const far = Math.max(o.wcm, o.hcm) / 10;
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [0, far * .78, far * 1.12], fov: 40, near: .01, far: 100 }} gl={{ preserveDrawingBuffer: true }}>
      <color attach="background" args={[o.bg || '#1b1714']} />
      <Scene o={o} light={light} />
    </Canvas>
  );
}

/* o: { color: Canvas, height: Float32Array, W, H, k (Pixel pro cm), wcm, hcm, lift, bg, light: {az, el} } */
export function mount(el, o) {
  const root = createRoot(el), api = {};
  root.render(<App o={o} api={api} />);
  return { light: l => api.light && api.light(l), unmount: () => root.unmount() };
}
