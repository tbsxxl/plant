/* 3D-Ansicht für das Impasto-Skizzenbuch: das Bild als Relief zum Drehen, dazu Murmeln, die über die Paste rollen.
   Gebaut mit React Three Fiber, drei und React Three Rapier; als ein Bundle gebündelt und erst beim Öffnen geladen. */
import React, { useMemo, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Physics, RigidBody, BallCollider, CuboidCollider, HeightfieldCollider } from '@react-three/rapier';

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
  /* dasselbe Gitter als Rapier-Höhenfeld (Zeilen entlang z, Spalten entlang x, spaltenweise gespeichert) – massiv, Murmeln fallen nicht durch */
  const hf = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) hf[j + i * (ny + 1)] = p.getZ(j * (nx + 1) + i);
  g.rotateX(-Math.PI / 2); g.computeVertexNormals();
  g.userData.hf = [ny, nx, hf];
  return g;
}

const R = .1; /* 1 cm Murmeln */
const COLS = ['#f4f1ea', '#e94f37', '#2f6fd6', '#f2b134', '#3aa564', '#c9c3b8'];
function Marbles({ n, w, d, top }) {
  const balls = useMemo(() => Array.from({ length: n }, (_, i) => ({
    p: [(Math.random() - .5) * w * .8, top + .4 + Math.random() * 1.6, (Math.random() - .5) * d * .8], c: COLS[i % COLS.length], key: i + '-' + Math.random(),
  })), [n, w, d, top]);
  return balls.map(b => (
    <RigidBody key={b.key} position={b.p} colliders={false} restitution={.35} friction={.6} linearDamping={.15} angularDamping={.2} ccd>
      <BallCollider args={[R]} />
      <mesh castShadow><sphereGeometry args={[R, 28, 18]} /><meshPhysicalMaterial color={b.c} roughness={.08} clearcoat={1} /></mesh>
    </RigidBody>
  ));
}

function Scene({ o, drops }) {
  const tex = useMemo(() => { const t = new THREE.CanvasTexture(o.color); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, [o]);
  const look = useMemo(() => grid(o, 320), [o]), hit = useMemo(() => grid(o, 110), [o]);
  const w = o.wcm / 10, d = o.hcm / 10;
  useEffect(() => () => { tex.dispose(); look.dispose(); hit.dispose(); }, [tex, look, hit]);
  return (<>
    <ambientLight intensity={.9} />
    <directionalLight position={[-w, 3, -d * .6]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-w} shadow-camera-right={w} shadow-camera-top={d} shadow-camera-bottom={-d} />
    <mesh geometry={look} receiveShadow><meshStandardMaterial map={tex} roughness={.55} metalness={0} /></mesh>
    {/* Rückseite und Rahmen der Leinwand */}
    <mesh position={[0, -.2, 0]}><boxGeometry args={[w, .38, d]} /><meshStandardMaterial color="#d9cfbf" roughness={.9} /></mesh>
    <Physics gravity={[0, -9.81, 0]}>
      <RigidBody type="fixed" colliders={false}><HeightfieldCollider args={[...hit.userData.hf, { x: w, y: 1, z: d }]} friction={.7} /></RigidBody>
      {/* unsichtbarer Rand, damit die Murmeln nicht sofort herunterfallen */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[w / 2, .3, .02]} position={[0, .3, d / 2 + .02]} /><CuboidCollider args={[w / 2, .3, .02]} position={[0, .3, -d / 2 - .02]} />
        <CuboidCollider args={[.02, .3, d / 2]} position={[w / 2 + .02, .3, 0]} /><CuboidCollider args={[.02, .3, d / 2]} position={[-w / 2 - .02, .3, 0]} />
      </RigidBody>
      {drops.map(k => <Marbles key={k} n={12} w={w} d={d} top={.2} />)}
    </Physics>
    <OrbitControls makeDefault enableDamping maxPolarAngle={Math.PI * .48} minDistance={.4} maxDistance={Math.max(w, d) * 3} target={[0, 0, 0]} />
  </>);
}

function App({ o, api }) {
  const [drops, setDrops] = useState([]);
  useEffect(() => { api.drop = () => setDrops(s => [...s.slice(-3), Date.now()]); api.clear = () => setDrops([]); }, [api]);
  const far = Math.max(o.wcm, o.hcm) / 10;
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [0, far * .78, far * 1.12], fov: 40, near: .01, far: 100 }} gl={{ preserveDrawingBuffer: true }}>
      <color attach="background" args={[o.bg || '#1b1714']} />
      <Scene o={o} drops={drops} />
    </Canvas>
  );
}

/* o: { color: Canvas, height: Float32Array, W, H, k (Pixel pro cm), wcm, hcm, lift, bg } */
export function mount(el, o) {
  const root = createRoot(el), api = {};
  root.render(<App o={o} api={api} />);
  return { drop: () => api.drop && api.drop(), clear: () => api.clear && api.clear(), unmount: () => root.unmount() };
}
