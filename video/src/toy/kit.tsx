import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { useVideoConfig } from "remotion";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { rand } from "../shorts/util";

export type V3 = [number, number, number];
export const v = (a: V3) => new THREE.Vector3(...a);
export const mixV = (a: V3, b: V3, p: number): V3 => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p];

/** カメラを毎フレーム決まった位置に置く。 */
const Cam: React.FC<{ pos: V3; look: V3; fov: number; roll?: number }> = ({ pos, look, fov, roll = 0 }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.fov = fov;
    camera.near = 0.05;
    camera.far = 900;
    camera.lookAt(...look);
    camera.rotateZ(roll);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  });
  return null;
};
/** 1カット分の立体の舞台。 */
export const Stage: React.FC<{ pos: V3; look: V3; fov?: number; roll?: number; exposure?: number; fog?: [string, number, number]; children: React.ReactNode }> = ({ pos, look, fov = 40, roll, exposure = 1, fog, children }) => { const { width, height } = useVideoConfig(); return (
  <ThreeCanvas width={width} height={height} shadows="soft" gl={{ antialias: true, toneMappingExposure: exposure }} style={{ position: "absolute", inset: 0 }}>
    <Cam pos={pos} look={look} fov={fov} roll={roll} />
    {fog ? <fog attach="fog" args={fog} /> : null}
    {children}
  </ThreeCanvas>
); };

export const Mat: React.FC<{ c: string; rough?: number; metal?: number; glow?: string; gi?: number; flat?: boolean; o?: number }> = ({ c, rough = 0.78, metal = 0, glow, gi = 1, flat, o = 1 }) => (
  <meshStandardMaterial color={c} roughness={rough} metalness={metal} emissive={glow ?? "#000"} emissiveIntensity={glow ? gi : 0} flatShading={flat} transparent={o < 1} opacity={o} />
);
type G = { p?: V3; r?: V3; s?: number | V3; children?: React.ReactNode };
export const Ball: React.FC<G & { a: number; c: string; rough?: number; glow?: string; gi?: number; seg?: number }> = ({ p, r, s, a, c, rough, glow, gi, seg = 24 }) => (
  <mesh position={p} rotation={r} scale={s} castShadow receiveShadow><sphereGeometry args={[a, seg, seg]} /><Mat c={c} rough={rough} glow={glow} gi={gi} /></mesh>
);
const boxes = new Map<string, RoundedBoxGeometry>();
export const Box: React.FC<G & { a: V3; k?: number; c: string; rough?: number; metal?: number; glow?: string; gi?: number }> = ({ p, r, s, a, k = 0.04, c, rough, metal, glow, gi }) => {
  const key = [...a, k].join();
  if (!boxes.has(key)) boxes.set(key, new RoundedBoxGeometry(...a, 3, k));
  return <mesh position={p} rotation={r} scale={s} castShadow receiveShadow geometry={boxes.get(key)}><Mat c={c} rough={rough} metal={metal} glow={glow} gi={gi} /></mesh>;
};
const UP = new THREE.Vector3(0, 1, 0);
/** 2点を結ぶ丸い棒。腕・足・枝・薪に使う。 */
export const Rod: React.FC<{ a: V3; b: V3; r: number; c: string; r2?: number; rough?: number; glow?: string; gi?: number }> = ({ a, b, r, c, r2, rough, glow, gi }) => {
  const d = v(b).sub(v(a)), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  return <mesh position={v(a).addScaledVector(d, 0.5)} quaternion={q} castShadow receiveShadow>{r2 === undefined ? <capsuleGeometry args={[r, len, 6, 14]} /> : <cylinderGeometry args={[r2, r, len, 14]} />}<Mat c={c} rough={rough} glow={glow} gi={gi} /></mesh>;
};

let glowTex: THREE.Texture | null = null;
const softDot = () => {
  if (glowTex) return glowTex;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.25, "rgba(255,255,255,.5)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return (glowTex = new THREE.CanvasTexture(cv));
};
/** 光のにじみ。 */
export const Halo: React.FC<{ p: V3; s: number | V3; c: string; o?: number }> = ({ p, s, c, o = 1 }) =>
  o <= 0.002 ? null : <sprite position={p} scale={typeof s === "number" ? [s, s, 1] : s}><spriteMaterial map={softDot()} color={c} opacity={o} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} /></sprite>;
/** ふわっとした煙・雲の粒。 */
export const Puff: React.FC<{ p: V3; s: number; c: string; o: number }> = ({ p, s, c, o }) =>
  o <= 0.004 ? null : <sprite position={p} scale={[s, s, 1]}><spriteMaterial map={softDot()} color={c} opacity={o} transparent depthWrite={false} /></sprite>;

/** 上下2色〜3色の空。 */
export const SkyDome: React.FC<{ top: string; mid: string; low: string; r?: number }> = ({ top, mid, low, r = 600 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, c: { value: new THREE.Color(low) } },
    vertexShader: "varying vec3 q; void main(){ q = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "uniform vec3 a,b,c; varying vec3 q; void main(){ float h = q.y; vec3 k = mix(c, b, smoothstep(-.03,.2,h)); k = mix(k, a, smoothstep(.15,.75,h)); gl_FragColor = vec4(k,1.); \n#include <colorspace_fragment>\n }",
  }), [top, mid, low]);
  return <mesh material={m} renderOrder={-10}><sphereGeometry args={[r, 32, 24]} /></mesh>;
};
export const Stars: React.FC<{ n?: number; r?: number; size?: number; o?: number; seed?: number; full?: boolean }> = ({ n = 900, r = 560, size = 5, o = 1, seed = 2, full }) => {
  const [a, b] = useMemo(() => {
    const R = rand(seed);
    return [0, 1].map((k) => {
      const m = k ? Math.floor(n / 6) : n, f = new Float32Array(m * 3);
      for (let i = 0; i < m; i++) { const y = full ? R() * 2 - 1 : R() ** 1.2 * 0.98 + 0.02, h = R() * 6.283, q = Math.sqrt(1 - y * y); f.set([Math.cos(h) * q * r, y * r, Math.sin(h) * q * r], i * 3); }
      return f;
    });
  }, [n, r, seed, full]);
  return <>{[a, b].map((f, i) => <points key={i}><bufferGeometry><bufferAttribute attach="attributes-position" args={[f, 3]} /></bufferGeometry><pointsMaterial size={size * (i ? 2 : 1)} sizeAttenuation={false} map={softDot()} transparent opacity={o * (i ? 1 : 0.7)} depthWrite={false} toneMapped={false} fog={false} /></points>)}</>;
};

export type Pose = {
  /** 手の位置（体の前が +z、右手が -x）。 */
  lh: V3; rh: V3; lf: V3; rf: V3;
  /** 腰の高さ */ hip?: number;
  lean?: number; turn?: number; nod?: number; tilt?: number;
  mouth?: "smile" | "open" | "flat"; eyes?: number; brow?: number;
};
export const mixPose = (a: Pose, b: Pose, p: number): Pose => ({
  lh: mixV(a.lh, b.lh, p), rh: mixV(a.rh, b.rh, p), lf: mixV(a.lf, b.lf, p), rf: mixV(a.rf, b.rf, p),
  hip: (a.hip ?? 0.8) + ((b.hip ?? 0.8) - (a.hip ?? 0.8)) * p,
  lean: (a.lean ?? 0) * (1 - p) + (b.lean ?? 0) * p, turn: (a.turn ?? 0) * (1 - p) + (b.turn ?? 0) * p,
  nod: (a.nod ?? 0) * (1 - p) + (b.nod ?? 0) * p, tilt: (a.tilt ?? 0) * (1 - p) + (b.tilt ?? 0) * p,
  mouth: p < 0.5 ? a.mouth : b.mouth, eyes: (a.eyes ?? 1) * (1 - p) + (b.eyes ?? 1) * p, brow: (a.brow ?? 0) * (1 - p) + (b.brow ?? 0) * p,
});
/** 途中で曲がる手足。bend はひじ・ひざの出る向き。 */
const Limb: React.FC<{ a: V3; b: V3; r: number; c: string; bend: V3; len: number }> = ({ a, b, r, c, bend, len }) => {
  const d = v(b).sub(v(a)).length(), out = Math.sqrt(Math.max(0, (len / 2) ** 2 - (d / 2) ** 2));
  const m = v(a).add(v(b)).multiplyScalar(0.5).addScaledVector(v(bend).normalize(), out);
  const e: V3 = [m.x, m.y, m.z];
  return <><Rod a={a} b={e} r={r} c={c} /><Rod a={e} b={b} r={r * 0.94} c={c} /></>;
};
export type Look = { skin: string; hair: string; top: string; top2: string; pants: string; shoe: string; long?: boolean; cap?: string; /** 前髪を付けない（まげなどを face で付けるとき） */ bare?: boolean };
/** まるっこい人形。足もとが原点、立って約1.75。 */
export const Doll: React.FC<{ p: V3; ry?: number; s?: number; look: Look; pose: Pose; t: number; hold?: React.ReactNode; /** 頭に付けるもの（ひげなど） */ face?: React.ReactNode }> = ({ p, ry = 0, s = 1, look: k, pose: q, t, hold, face }) => {
  const hip = q.hip ?? 0.8, blink = q.eyes !== undefined && q.eyes > 1.1 ? 1 : (t * 0.37) % 1 > 0.965 ? 0.1 : 1, e = (q.eyes ?? 1) * blink, br = Math.sin(t * 2.1) * 0.006;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <Limb a={[0.12, hip, 0]} b={q.lf} r={0.095} c={k.pants} bend={[0.1, 0.4, 1]} len={0.86} /><Limb a={[-0.12, hip, 0]} b={q.rf} r={0.095} c={k.pants} bend={[-0.1, 0.4, 1]} len={0.86} />
      {[q.lf, q.rf].map((f, i) => <Ball key={i} p={[f[0], f[1] - 0.02, f[2] + 0.07]} s={[0.8, 0.62, 1.35]} a={0.12} c={k.shoe} />)}
      <group position={[0, hip, 0]} rotation={[q.lean ?? 0, 0, 0]}>
        <mesh position={[0, 0.24, 0]} scale={[1.12, 1 + br, 0.92]} castShadow receiveShadow><capsuleGeometry args={[0.215, 0.24, 10, 24]} /><Mat c={k.top} /></mesh>
        <mesh position={[0, 0.2, 0]} scale={[1.13, 1, 0.93]} castShadow receiveShadow><cylinderGeometry args={[0.2165, 0.2165, 0.1, 28, 1, true]} /><Mat c={k.top2} /></mesh>
        <mesh position={[0, 0.475, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.12, 0.05, 10, 24]} /><Mat c={k.top2} /></mesh>
        <Limb a={[0.24, 0.38, 0]} b={[q.lh[0], q.lh[1] - hip, q.lh[2]]} r={0.07} c={k.top} bend={[1, -0.9, -0.2]} len={0.66} /><Limb a={[-0.24, 0.38, 0]} b={[q.rh[0], q.rh[1] - hip, q.rh[2]]} r={0.07} c={k.top} bend={[-1, -0.9, -0.2]} len={0.66} />
        <Ball p={[q.lh[0], q.lh[1] - hip, q.lh[2]]} a={0.082} c={k.skin} /><Ball p={[q.rh[0], q.rh[1] - hip, q.rh[2]]} a={0.082} c={k.skin} />
        {hold}
        <group position={[0, 0.5, 0]} rotation={[q.nod ?? 0, q.turn ?? 0, q.tilt ?? 0]}>
          <group position={[0, 0.27, 0]}>
            <Ball a={0.29} s={[1, 0.97, 0.96]} c={k.skin} rough={0.62} seg={36} />
            {[-1, 1].map((d) => <Ball key={d} p={[d * 0.285, -0.02, 0]} s={[0.5, 1, 0.8]} a={0.065} c={k.skin} />)}
            <mesh rotation={[-0.42, 0, 0]} position={[0, 0.012, -0.012]} castShadow><sphereGeometry args={[0.312, 36, 20, 0, 6.2832, 0, 1.42]} /><meshStandardMaterial color={k.hair} roughness={0.6} side={THREE.DoubleSide} /></mesh>
            {(k.cap || k.bare ? [] : [-0.14, -0.05, 0.05, 0.14]).map((d, i) => <Ball key={d} p={[d, 0.19 - Math.abs(d) * 0.2, 0.215 - Math.abs(d) * 0.3]} r={[0.5, 0, d * 3]} s={[0.9, 0.62, 0.6]} a={0.095 + (i % 2) * 0.008} c={k.hair} rough={0.6} />)}
            {k.long ? <><Ball p={[0, -0.06, -0.14]} s={[1.02, 1.1, 0.7]} a={0.29} c={k.hair} rough={0.6} /><Ball p={[0.24, -0.16, 0]} s={[0.55, 1.5, 0.8]} a={0.11} c={k.hair} rough={0.6} /><Ball p={[-0.24, -0.16, 0]} s={[0.55, 1.5, 0.8]} a={0.11} c={k.hair} rough={0.6} /></> : null}
            {k.cap ? <><mesh rotation={[-0.2, 0, 0]} position={[0, 0.04, 0]} castShadow><sphereGeometry args={[0.33, 32, 16, 0, 6.2832, 0, 1.3]} /><meshStandardMaterial color={k.cap} roughness={0.9} side={THREE.DoubleSide} /></mesh><mesh position={[0, 0.115, 0.03]} rotation={[Math.PI / 2 - 0.2, 0, 0]} castShadow><torusGeometry args={[0.305, 0.042, 12, 36]} /><Mat c="#F4EBDD" rough={0.95} /></mesh><Ball p={[0, 0.39, -0.06]} a={0.075} c="#F4EBDD" rough={0.95} /></> : null}
            {[-1, 1].map((d) => <group key={d}>
              <Ball p={[d * 0.105, 0.005, 0.258]} s={[0.8, 1.15 * e, 0.4]} a={0.036} c="#1A1210" rough={0.25} />
              <mesh position={[d * 0.105 + 0.011, 0.02 * e, 0.275]} scale={e > 0.4 ? 1 : 0}><sphereGeometry args={[0.0095, 10, 10]} /><meshBasicMaterial color="#fff" /></mesh>
              <Rod a={[d * 0.07, 0.085 + (q.brow ?? 0) * 0.035, 0.262]} b={[d * 0.142, 0.078 + (q.brow ?? 0) * 0.012, 0.248]} r={0.0085} c={k.hair} />
              <mesh position={[d * 0.165, -0.065, 0.228]} rotation={[0, d * 0.62, 0]} scale={[1, 0.7, 1]}><circleGeometry args={[0.04, 20]} /><meshStandardMaterial color="#F08A7A" transparent opacity={0.5} roughness={1} /></mesh>
            </group>)}
            <Ball p={[0, -0.04, 0.279]} a={0.021} c={k.skin} rough={0.9} />{face}
            {q.mouth === "open" ? <Ball p={[0, -0.118, 0.247]} s={[0.85, 1.1, 0.4]} a={0.042} c="#7A2420" /> : q.mouth === "flat" ? <Rod a={[-0.035, -0.115, 0.258]} b={[0.035, -0.115, 0.258]} r={0.008} c="#7A2420" /> : <mesh position={[0, -0.088, 0.256]} rotation={[0.2, 0, Math.PI]}><torusGeometry args={[0.046, 0.009, 8, 20, Math.PI]} /><Mat c="#7A2420" /></mesh>}
          </group>
        </group>
      </group>
    </group>
  );
};
/** しば犬。座っている。 */
export const Dog: React.FC<{ p: V3; ry?: number; s?: number; t: number; alert?: number }> = ({ p, ry = 0, s = 1, t, alert = 0 }) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <Ball p={[0, 0.2, -0.16]} s={[1, 0.95, 1.1]} a={0.2} c="#D98E45" /><Rod a={[0, 0.24, -0.12]} b={[0, 0.42, 0.06]} r={0.15} c="#D98E45" /><Ball p={[0, 0.34, 0.11]} s={[0.85, 1.3, 0.7]} a={0.13} c="#FBEFDC" />
    {[-1, 1].map((d) => <group key={d}><Rod a={[d * 0.08, 0.3, 0.12]} b={[d * 0.085, 0.05, 0.19]} r={0.045} c="#E09A52" /><Ball p={[d * 0.085, 0.035, 0.22]} s={[1, 0.6, 1.3]} a={0.052} c="#FBEFDC" /><Ball p={[d * 0.18, 0.07, 0.02]} s={[0.8, 0.6, 1.5]} a={0.08} c="#D98E45" /></group>)}
    <mesh position={[0, 0.3, -0.38]} rotation={[0, Math.PI / 2, 0.3 + Math.sin(t * 9) * 0.25 * (1 - alert)]} castShadow><torusGeometry args={[0.09, 0.05, 10, 20, 4.6]} /><Mat c="#D98E45" /></mesh>
    <group position={[0, 0.62, 0.13]} rotation={[-0.12 - alert * 0.25, Math.sin(t * 0.9) * 0.2 * (1 - alert), alert * 0.2]}>
      <Ball a={0.17} s={[1.08, 0.96, 1]} c="#D98E45" /><Ball p={[0, -0.05, 0.13]} s={[1, 0.75, 0.95]} a={0.098} c="#FBEFDC" /><Ball p={[0, -0.015, 0.225]} s={[1.2, 0.8, 0.8]} a={0.027} c="#1A1210" rough={0.3} />
      {[-1, 1].map((d) => <group key={d}><mesh position={[d * 0.115, 0.17, 0]} rotation={[0.1, 0, d * -0.25]} castShadow><coneGeometry args={[0.062, 0.15, 14]} /><Mat c="#B8702F" /></mesh><Ball p={[d * 0.07, 0.035, 0.153]} s={[1, 1 + alert * 0.4, 0.5]} a={0.023} c="#1A1210" rough={0.25} /><Ball p={[d * 0.12, -0.05, 0.1]} a={0.07} c="#FBEFDC" /></group>)}
    </group>
  </group>
);

/** 針葉樹の林（同じ形をまとめて描く）。 */
export const Pines: React.FC<{ at: [number, number, number][]; c?: string; y?: number }> = ({ at, c = "#2C5A46", y = 0 }) => {
  const [cones, trunks] = useMemo(() => {
    const g1 = new THREE.ConeGeometry(1, 1.25, 9), g2 = new THREE.CylinderGeometry(0.13, 0.17, 1, 8);
    const a = new THREE.InstancedMesh(g1, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), at.length * 4);
    const b = new THREE.InstancedMesh(g2, new THREE.MeshStandardMaterial({ color: "#5A3E2A", roughness: 1 }), at.length);
    const m = new THREE.Matrix4(), base = new THREE.Color(c), R = rand(at.length + 7);
    at.forEach(([x, z, h], i) => {
      const tone = 0.8 + R() * 0.45, rot = R() * 6;
      for (let k = 0; k < 4; k++) {
        const w = h * (0.27 - k * 0.052);
        m.compose(new THREE.Vector3(x, y + h * (0.3 + k * 0.19), z), new THREE.Quaternion().setFromAxisAngle(UP, rot + k), new THREE.Vector3(w, h * 0.27, w));
        a.setMatrixAt(i * 4 + k, m);
        a.setColorAt(i * 4 + k, base.clone().multiplyScalar(tone * (0.85 + k * 0.1)));
      }
      m.compose(new THREE.Vector3(x, y + h * 0.1, z), new THREE.Quaternion(), new THREE.Vector3(h * 0.16, h * 0.26, h * 0.16));
      b.setMatrixAt(i, m);
    });
    for (const q of [a, b]) { q.castShadow = q.receiveShadow = true; q.frustumCulled = false; }
    return [a, b];
  }, [at, c, y]);
  return <><primitive object={cones} /><primitive object={trunks} /></>;
};

/** 立体の点が、画面のどこ(px)に映るか。名札を付けるのに使う。 */
export const project = (cam: { pos: V3; look: V3; fov: number }, pt: V3, [w, h]: [number, number] = [1080, 1920]): [number, number] => {
  const c = new THREE.PerspectiveCamera(cam.fov, w / h, 0.05, 900);
  c.position.set(...cam.pos);
  c.lookAt(...cam.look);
  c.updateMatrixWorld();
  const q = v(pt).project(c);
  return [w / 2 + (q.x * w) / 2, h / 2 - (q.y * h) / 2];
};
/** 立っている姿勢。 */
export const stand = (t: number, k = 0): Pose => ({ hip: 0.89, lh: [0.36, 0.84 + Math.sin(t * 1.6 + k) * 0.01, 0.06], rh: [-0.36, 0.84, 0.06], lf: [0.12, 0.06, 0], rf: [-0.12, 0.06, 0], turn: Math.sin(t * 0.8 + k) * 0.3, tilt: Math.sin(t * 1.1 + k) * 0.05, mouth: "smile" });
/** 宙に浮いて、手足をばたばたさせる姿勢。 */
export const floaty = (t: number, k = 0): Pose => ({ hip: 0.82, lh: [0.55, 1.15 + Math.sin(t * 5 + k) * 0.14, 0.18], rh: [-0.55, 1.15 + Math.sin(t * 5 + k + 2) * 0.14, 0.18], lf: [0.22, 0.12 + Math.sin(t * 4 + k) * 0.08, 0.1 + Math.sin(t * 4 + k) * 0.16], rf: [-0.2, 0.12 - Math.sin(t * 4 + k) * 0.08, 0.1 - Math.sin(t * 4 + k) * 0.16], turn: Math.sin(t * 2 + k) * 0.3, mouth: "open", eyes: 1.45, brow: 1.5 });
/** 地面にしりもちをついた姿勢。 */
export const sitDown = (t: number, k = 0): Pose => ({ hip: 0.24, lh: [0.4, 0.09, -0.18], rh: [-0.4, 0.09, -0.18], lf: [0.2, 0.1, 0.78], rf: [-0.2, 0.1, 0.74], lean: -0.18, turn: Math.sin(t * 2 + k) * 0.2, mouth: "flat", eyes: 0.5, brow: 1.2 });
/** 歩く姿勢。hz: 1秒の歩数/2。 */
export const walk = (t: number, hz = 1.1, k = 0): Pose => {
  const a = t * hz * 6.283 + k, leg = (x: number): [number, number] => [0.06 + Math.max(0, Math.sin(x)) * 0.16, -Math.cos(x) * 0.27];
  const [y1, z1] = leg(a), [y2, z2] = leg(a + Math.PI);
  return { hip: 0.86 + Math.abs(Math.sin(a)) * 0.02, lh: [0.33, 0.86, Math.cos(a) * 0.24], rh: [-0.33, 0.86, -Math.cos(a) * 0.24], lf: [0.11, y1, z1], rf: [-0.11, y2, z2], lean: 0.05, turn: Math.sin(t * 0.7 + k) * 0.2, tilt: Math.sin(a) * 0.03, mouth: "smile" };
};
/** 足がつるつる空回りして、あわてる姿勢。 */
export const slipping = (t: number, k = 0): Pose => {
  const a = t * 17 + k;
  return { hip: 0.8, lh: [0.6, 1.2 + Math.sin(t * 13 + k) * 0.22, 0.1], rh: [-0.6, 1.2 - Math.sin(t * 13 + k) * 0.22, 0.1], lf: [0.13, 0.1 + Math.max(0, Math.sin(a)) * 0.24, 0.12 + Math.cos(a) * 0.36], rf: [-0.13, 0.1 + Math.max(0, -Math.sin(a)) * 0.24, 0.12 - Math.cos(a) * 0.36], lean: -0.2 + Math.sin(t * 9) * 0.14, mouth: "open", eyes: 1.5, brow: 1.6 };
};
/** しりもちのまま、手を上げてすべっていく姿勢。 */
export const slideSit = (t: number, k = 0): Pose => ({ hip: 0.22, lh: [0.52, 0.98 + Math.sin(t * 7 + k) * 0.08, 0.1], rh: [-0.52, 0.98 - Math.sin(t * 7 + k) * 0.08, 0.1], lf: [0.24, 0.16, 0.74], rf: [-0.24, 0.2, 0.72], lean: -0.24, nod: 0.1, turn: Math.sin(t * 3 + k) * 0.3, mouth: "open", eyes: 1.4, brow: 1.5 });
