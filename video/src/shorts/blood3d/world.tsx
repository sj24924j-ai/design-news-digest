import { useMemo } from "react";
import * as THREE from "three";
import { Ghosted } from "../../toy/props";
import { Ball, Doll, Dog, Halo, Mat, Rod, SkyDome, mixPose, mixV, rand, slideSit, stand, type Pose, type V3 } from "./parts";
import { Bench, Clouds, Daylight, Lawn, RoundTree } from "../../toy/town";
import { clamp01 } from "../kit";
import { GIRL, PAPA } from "../gravity3d/world";
import { ease, lerp, smooth } from "../util";
import { Helmet } from "../space3d/world";

export const RED = "#EE3B30", DARK = "#7E1730";
const hex = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
/** 赤血球の色。o: 酸素(1→0) */
export const tone = (o: number) => hex(DARK, RED, o);

/** 赤血球の、半径1に対する厚みの半分（実測にもとづく式）。 */
const half = (r: number) => 2 * Math.sqrt(Math.max(0, 1 - r * r)) * (0.0518 + 0.50065 * r * r - 0.2807 * r ** 4);
const geos = new Map<number, THREE.BufferGeometry>();
/** 赤血球の形。k: 0=円盤 1=細い血管で折れ曲がった形（+y側が開く）。半径1。 */
const cellGeo = (k0: number) => {
  const key = Math.round(clamp01(k0) * 40), k = key / 40, hit = geos.get(key);
  if (hit) return hit;
  const J = 44, S = 56, P: number[] = [], I: number[] = [];
  for (let j = 0; j <= J; j++) {
    const side = j <= J / 2 ? 1 : -1, r = Math.sin((Math.PI / 2) * (1 - Math.abs(j - J / 2) / (J / 2))), h = half(r) * side, f = r * 1.55, h2 = h * 0.6;
    const a = lerp(r, 0.62 * Math.sin(f) - h2 * Math.sin(f), k), y = lerp(h, 0.95 * (1 - Math.cos(f)) - 0.42 + h2 * Math.cos(f), k);
    for (let s = 0; s <= S; s++) { const q = (s / S) * Math.PI * 2; P.push(Math.cos(q) * a, y, Math.sin(q) * a); if (j < J && s < S) { const n = j * (S + 1) + s; I.push(n, n + 1, n + S + 1, n + 1, n + S + 2, n + S + 1); } }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  geos.set(key, g);
  return g;
};
const R0 = 1.3;
export const Cell: React.FC<{ p?: V3; r?: V3; s?: number | V3; k?: number; c?: string }> = ({ p, r, s = 1, k = 0, c = RED }) => (
  <mesh geometry={cellGeo(k)} position={p} rotation={r} scale={typeof s === "number" ? s * R0 : (s.map((x) => x * R0) as V3)} castShadow receiveShadow><meshStandardMaterial color={c} roughness={0.36} emissive={c} emissiveIntensity={0.16} side={THREE.DoubleSide} /></mesh>
);
export const ride = (t: number, up = 1): Pose => ({ ...slideSit(t * 0.8), lh: [0.5, lerp(0.35, 1.05, up) + Math.sin(t * 7) * 0.05, 0.12], rh: [-0.5, lerp(0.35, 1.05, up) - Math.sin(t * 7) * 0.05, 0.12], eyes: 1.15, brow: 0.5, mouth: up > 0.5 ? "open" : "smile", lean: -0.12, nod: 0.02 });
/** 赤血球に乗った女の子。円盤の中心が原点。 */
export const Rider: React.FC<{ p?: V3; r?: V3; s?: number; ry?: number; t: number; pose?: Pose; c?: string }> = ({ p, r, s = 1, ry = 0, t, pose, c }) => (
  <group position={p} rotation={r} scale={s}><Cell c={c} s={[1 + 0.02 * Math.sin(t * 6), 1, 1 - 0.02 * Math.sin(t * 6)]} /><Doll p={[0, 0.12, -0.15]} ry={ry} s={0.82} look={GIRL} pose={pose ?? ride(t)} t={t} hold={<Helmet c="#FFC23A" />} /></group>
);

let wall: { map: THREE.Texture; bump: THREE.Texture } | null = null;
/** 血管の内がわの、細長いうろこのような模様。 */
const wallTex = () => {
  if (wall) return wall;
  const N = 256, R = rand(3), pt = Array.from({ length: 34 }, (_, i) => [((i * 0.618034) % 1), (i + R() * 0.8) / 34, R()]);
  const make = (f: (d: number, id: number) => [number, number, number]) => { const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d")!, im = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 9, b = 9, id = 0; pt.forEach(([px, py, q]) => { let dx = Math.abs(x / N - px), dy = Math.abs(y / N - py); dx = Math.min(dx, 1 - dx) * 1.75; dy = Math.min(dy, 1 - dy) * 0.8; const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; id = q; } else if (d < b) b = d; }); im.data.set([...f(Math.min(1, (b - a) * 16), id), 255], (y * N + x) * 4); } g.putImageData(im, 0, 0); const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; return x; };
  const map = make((d, id) => { const k = 0.72 + 0.28 * d - 0.1 * id; return [255 * k, 250 * k, 250 * k]; }), bump = make((d) => { const k = 255 * Math.sqrt(d); return [k, k, k]; });
  map.colorSpace = THREE.SRGBColorSpace;
  return (wall = { map, bump });
};
/** 血管の通り道。s だけ進んだ点。 */
export const path = (s: number): V3 => [3.4 * Math.sin(s * 0.045), 2.2 * Math.sin(s * 0.034 + 1), -s];
const TR = 7;
/** 血管の中のトンネル。d: 進んだ距離、o: まわりの赤血球の酸素、streak: 速さの線。 */
export const Tunnel: React.FC<{ t: number; d: number; o?: number; n?: number; streak?: number; c?: string; fog?: string; children?: React.ReactNode }> = ({ t, d, o = 1, n = 150, streak = 0, c = "#F2877C", fog = "#8E1E2A", children }) => {
  const g = useMemo(() => { const P: number[] = [], U: number[] = [], I: number[] = [], S = 44, L = 330; for (let i = 0; i <= L; i++) { const s = i - 70, q = path(s); for (let j = 0; j <= S; j++) { const a = (j / S) * Math.PI * 2, r = TR * (1 + 0.035 * Math.sin(s * 0.5 + a * 2) + 0.02 * Math.sin(s * 1.1 - a * 3)); P.push(q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r, q[2]); U.push((j / S) * 5, s / 9); if (i < L && j < S) { const k = i * (S + 1) + j; I.push(k, k + 1, k + S + 1, k + 1, k + S + 2, k + S + 1); } } } const x = new THREE.BufferGeometry(); x.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); x.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); x.setIndex(I); x.computeVertexNormals(); return x; }, []);
  const list = useMemo(() => { const R = rand(11); return Array.from({ length: n }, (_, i) => ({ s: R() * 110, a: i * 2.39996, r: 3.1 + R() ** 0.7 * 2.6, f: 0.9 + R() * 0.16, q: [R() * 6, R() * 6, R() * 6], w: R() - 0.5 })); }, [n]);
  const m = useMemo(() => { const x = new THREE.InstancedMesh(cellGeo(0), new THREE.MeshStandardMaterial({ roughness: 0.4, side: THREE.DoubleSide }), n); x.frustumCulled = false; return x; }, [n]);
  const st = useMemo(() => { const R = rand(6); return Array.from({ length: 70 }, () => [R() * 90, R() * 6.283, 2.4 + R() * 3.6]); }, []);
  const mat = m.material as THREE.MeshStandardMaterial, w = wallTex(), O = new THREE.Object3D(); mat.color.set(tone(o)); mat.emissive.set(tone(o)); mat.emissiveIntensity = 0.14;
  list.forEach((e, i) => { const s = d + ((((e.s + d * (e.f - 1)) % 110) + 110) % 110) - 55, q = path(s); O.position.set(q[0] + Math.cos(e.a) * e.r, q[1] + Math.sin(e.a) * e.r, q[2]); O.rotation.set(e.q[0] + t * e.w * 2.4, e.q[1] + t * e.w * 1.8, e.q[2]); O.scale.setScalar(R0 * 0.92); O.updateMatrix(); m.setMatrixAt(i, O.matrix); });
  m.instanceMatrix.needsUpdate = true;
  const h = path(d), e = path(d + 52), b = path(d - 52);
  return (
    <><color attach="background" args={[fog]} /><fog attach="fog" args={[fog, 12, 62]} /><hemisphereLight args={["#FFE3DA", "#B4525A", 1.5]} /><pointLight position={[h[0] + 2, h[1] + 4.5, h[2] - 6]} intensity={90} color="#FFE9D8" distance={34} /><pointLight position={[h[0] - 3, h[1] + 3, h[2] + 5]} intensity={70} color="#FFD0C0" distance={30} />
      <mesh geometry={g} frustumCulled={false}><meshStandardMaterial color={c} map={w.map} bumpMap={w.bump} bumpScale={2.2} roughness={0.55} side={THREE.DoubleSide} /></mesh><primitive object={m} />
      <Halo p={e} s={34} c="#FFB59A" o={0.55} /><Halo p={b} s={34} c="#FFB59A" o={0.4} />
      {streak > 0 ? st.map(([s0, a, r], i) => { const s = d + (((s0 - d) % 90) + 90) % 90 - 45, q = path(s), z = path(s + 5); return <mesh key={i} position={mixV([q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r, q[2]], [z[0] + Math.cos(a) * r, z[1] + Math.sin(a) * r, z[2]], 0.5)} scale={[0.035, 0.035, 5]}><boxGeometry /><meshBasicMaterial color="#FFE9E0" transparent opacity={0.6 * streak} /></mesh>; }) : null}
      {children}</>
  );
};
/** 白血球。 */
export const White: React.FC<{ p: V3; t: number }> = ({ p, t }) => { const L = useMemo(() => { const R = rand(4); return Array.from({ length: 60 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 60, a = i * 2.39996, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q, y, Math.sin(a) * q, 0.16 + R() * 0.12]; }); }, []); return <group position={p} rotation={[t * 0.3, t * 0.4, 0]} scale={2.1}><Ball a={1} c="#FFF6EA" rough={0.7} />{L.map(([x, y, z, a], i) => <Ball key={i} p={[x, y, z]} a={a} c="#FFF6EA" rough={0.7} seg={10} />)}</group>; };

/** やわらかい明るい舞台（模型用）。 */
export const Soft: React.FC<{ top?: string; mid?: string; low?: string; k?: number; area?: number }> = ({ top = "#6E2447", mid = "#C9586A", low = "#F6B29C", k = 1, area = 6 }) => <><SkyDome top={top} mid={mid} low={low} /><hemisphereLight args={["#FFF2EC", "#C47A80", 1.6 * k]} /><directionalLight position={[4, 8, 9]} intensity={2.3 * k} color="#FFF1DE" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-area} shadow-camera-right={area} shadow-camera-top={area} shadow-camera-bottom={-area} shadow-bias={-0.0006} shadow-normalBias={0.04} /></>;

/** 髪の毛と赤血球の大きさくらべ。髪の太さは赤血球の約10倍。 */
export const HairScene: React.FC<{ t: number }> = ({ t }) => {
  const tex = useMemo(() => { const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d")!, R = rand(8); g.fillStyle = "#808080"; g.fillRect(0, 0, 1024, 512); for (let i = 26; i >= 0; i--) { const y = i * 40 - 20, G = g.createLinearGradient(0, y - 46, 0, y + 14); G.addColorStop(0, "#5c5c5c"); G.addColorStop(1, "#ffffff"); g.fillStyle = G; g.beginPath(); g.moveTo(0, y - 60); const z = [R(), R(), R()]; for (let x = 0; x <= 1024; x += 8) { const a = (x / 1024) * 6.2832; g.lineTo(x, y + 9 * Math.sin(a * 3 + z[0] * 6) + 7 * Math.sin(a * 7 + z[1] * 6) + 4 * Math.sin(a * 13 + z[2] * 6)); } g.lineTo(1024, y - 60); g.fill(); } const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(1, 3); return x; }, []);
  return <><Soft top="#3C6E9E" mid="#8FC2DC" low="#E6F2EE" area={26} /><mesh position={[0, 0, -15]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[13, 13, 130, 96, 1, true]} /><meshStandardMaterial color="#C98A5C" map={tex} bumpMap={tex} bumpScale={5} roughness={0.42} emissive="#6A3A20" emissiveIntensity={0.35} /></mesh>
    <Rider t={t} p={[0, 0.2 + Math.sin(t * 2) * 0.1, 2.2]} r={[0.16, -0.25, 0.06]} /></>;
};

const curve = (P: V3[]) => new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)));
const AORTA = curve([[0.15, 0.55, 0.15], [0.05, 1.35, 0.1], [0.35, 2.05, 0], [1.0, 2.2, -0.2], [1.45, 1.6, -0.45], [1.5, 0.3, -0.75], [1.45, -2.5, -0.8], [1.4, -6, -0.8]]);
const VENA = curve([[-1.05, 4.5, -0.1], [-1.0, 2.5, -0.05], [-0.85, 1.2, 0], [-0.75, 0.5, 0.1]]), CAVA = curve([[-0.75, -5, -0.4], [-0.8, -2, -0.35], [-0.8, -0.6, -0.1], [-0.7, 0, 0.1]]), PULM = curve([[0.55, 0.5, 0.5], [0.45, 1.15, 0.5], [0.0, 1.55, 0.15], [-0.9, 1.7, -0.5], [-2.4, 1.6, -0.9]]), PULV = curve([[2.6, 0.75, -0.6], [1.7, 0.75, -0.4], [0.95, 0.65, -0.1]]);
/** ドクンの強さ（0→1）。b: 打つ秒の並び */
export const beatOf = (t: number, b: number[]) => b.reduce((a, h) => (t >= h ? Math.max(a, Math.exp(-(t - h) * 5) * smooth(t, h, h + 0.08)) : a), 0);
/** 心臓の模型。b: 打つ強さ、flow: 大動脈を進んだ粒の位置 */
export const Heart: React.FC<{ b: number; flow: number }> = ({ b, flow }) => {
  const body = useMemo(() => { const g = new THREE.SphereGeometry(1, 72, 56), P = g.attributes.position; for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const low = Math.max(0, -y), w = 1 - 0.42 * low ** 1.4; x = x * 1.28 * w + 0.5 * low ** 1.3; z = z * 1.02 * w; const groove = 0.09 * Math.exp(-(((x - 0.12 - low * 0.45) / 0.14) ** 2)) * (z > 0 ? 1 : 0); y = y * (y < 0 ? 1.55 : 0.95); P.setXYZ(i, x, y, z - groove); } g.computeVertexNormals(); return g; }, []);
  const m = useMemo(() => { const x = new THREE.InstancedMesh(cellGeo(0), new THREE.MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: 0.35, roughness: 0.4, side: THREE.DoubleSide }), 90); x.frustumCulled = false; return x; }, []);
  const O = new THREE.Object3D(); for (let i = 0; i < 90; i++) { const q = AORTA.getPointAt((((i * 0.618034 + flow) % 1) + 1) % 1), a = i * 2.4, r = 0.2 * Math.sqrt((i % 9) / 9); O.position.set(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * 0.6, q.z + Math.sin(a) * r); O.rotation.set(i, i * 2 + flow * 20, 0); O.scale.setScalar(0.085); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }
  m.instanceMatrix.needsUpdate = true;
  const T = (c: THREE.CatmullRomCurve3, r: number, col: string, o = 1) => <mesh castShadow={o === 1} receiveShadow renderOrder={o < 1 ? 4 : 0}><tubeGeometry args={[c, 70, r, 24]} /><meshStandardMaterial color={col} roughness={0.45} transparent={o < 1} opacity={o} depthWrite={o === 1} side={o < 1 ? THREE.FrontSide : THREE.DoubleSide} /></mesh>;
  return <group><group scale={[1 - 0.07 * b, 1 - 0.05 * b, 1 - 0.07 * b]}><mesh geometry={body} castShadow receiveShadow><meshStandardMaterial color="#D9434A" roughness={0.42} emissive="#7A1020" emissiveIntensity={0.2 + b * 0.5} /></mesh><Ball p={[-0.95, 0.62, 0.05]} s={[0.95, 1.1, 0.95]} a={0.56} c="#C23A48" rough={0.45} /><Ball p={[0.95, 0.62, -0.05]} s={[0.95, 0.9, 0.9]} a={0.5} c="#D24A50" rough={0.45} />
    {[[[0.15, 0.5, 0.86], [0.32, -0.1, 0.97], [0.55, -0.8, 0.78], [0.62, -1.25, 0.5]], [[0.28, 0.0, 0.98], [-0.2, -0.35, 0.95], [-0.45, -0.7, 0.72]], [[0.42, -0.4, 0.94], [0.8, -0.65, 0.65], [1.0, -1.0, 0.3]]].map((q, i) => <mesh key={i}><tubeGeometry args={[curve(q as V3[]), 30, 0.035, 8]} /><Mat c="#FFB08A" /></mesh>)}</group>
    {T(VENA, 0.27, DARK)}{T(CAVA, 0.27, DARK)}{T(PULM, 0.27, "#96293C")}{T(PULV, 0.2, "#E2584E")}<primitive object={m} />{T(AORTA, 0.36, "#FFC2B4", 0.42)}</group>;
};
export const HeartScene: React.FC<{ t: number; b: number; flow: number; arrive?: number }> = ({ t, b, flow, arrive }) => (
  <><Soft /><Halo p={[0.2, 0.4, -3]} s={9 + b * 3} c="#FFB09A" o={0.45 + b * 0.4} /><group position={[0, 0.75, -0.5]}><Heart b={b} flow={flow} /></group>
    {arrive === undefined ? <Rider t={t} s={0.42} p={[-0.95, -0.95 + Math.sin(t * 2) * 0.05, 2.0]} r={[0.18, 0.35, 0.08]} pose={ride(t, 0.2)} /> : <Rider t={t} s={lerp(0.34, 0.6, arrive)} p={[lerp(2.4, -0.25, arrive), lerp(1.3, -0.62, arrive) + Math.sin(arrive * 3.14) * 0.5, lerp(0.2, 2.5, arrive)]} r={[0.2, lerp(-0.6, 0.05, arrive), lerp(0.4, 0.04, arrive)]} />}</>
);

/** 体の地図。すけた体の中を、光が心臓から足先へ(k 0→1)、静脈をのぼって戻る(back 0→1)。 */
const ART: V3[] = [[0.03, 1.14, 0.1], [0.02, 1.0, 0.1], [0.05, 0.82, 0.08], [0.13, 0.6, 0.14], [0.14, 0.38, 0.12], [0.14, 0.16, 0.05], [0.14, 0.06, 0.16]], VEI: V3[] = [[0.17, 0.05, 0.16], [0.185, 0.16, 0.03], [0.19, 0.38, 0.1], [0.18, 0.6, 0.12], [0.1, 0.84, 0.05], [-0.04, 1.0, 0.07], [-0.05, 1.12, 0.1]];
const [cA, cV] = [curve(ART), curve(VEI)];
export const legAt = (k: number, back: boolean): V3 => { const q = (back ? cV : cA).getPointAt(clamp01(k)); return [q.x, q.y, q.z]; };
export const BodyMap: React.FC<{ t: number; k: number; back?: boolean; x?: number }> = ({ t, k, back, x = 0 }) => { const q = legAt(k, !!back), pose: Pose = { ...stand(t), lh: [0.5, 0.92, 0.05], rh: [-0.5, 0.92, 0.05], turn: 0, tilt: 0 }; const tube = (c: THREE.CatmullRomCurve3, r: number, col: string, on: boolean) => <mesh><tubeGeometry args={[c, 60, r, 12]} /><Mat c={col} glow={col} gi={on ? 0.9 : 0.15} /></mesh>; return (
  <><Soft top="#2A1846" mid="#5B2F66" low="#A85A78" k={0.8} /><group position={[x, 0, 0]}><Ghosted c="#FFD9E4" t={0}><Doll p={[0, 0, 0]} look={{ ...GIRL, long: false }} pose={pose} t={t} /></Ghosted>
    {tube(cA, 0.022, "#FF4A3C", !back)}{tube(cV, 0.026, "#A82040", !!back)}{[-1, 1].map((d) => <mesh key={d}><tubeGeometry args={[curve([[0.0, 1.14, 0.1], [d * 0.2, 1.2, 0.06], [d * 0.36, 1.05, 0.03], [d * 0.48, 0.94, 0.05]]), 30, 0.014, 8]} /><Mat c="#C8424A" /></mesh>)}<mesh><tubeGeometry args={[curve([[0.0, 1.16, 0.1], [0.02, 1.32, 0.05], [0.05, 1.55, 0.08], [0.1, 1.7, 0.1]]), 30, 0.014, 8]} /><Mat c="#C8424A" /></mesh><mesh><tubeGeometry args={[curve([[0.02, 0.9, 0.09], [-0.1, 0.75, 0.1], [-0.14, 0.4, 0.12], [-0.13, 0.1, 0.08]]), 30, 0.014, 8]} /><Mat c="#C8424A" /></mesh>
    <group position={[0, 1.16, 0.1]} scale={0.075 * (1 + 0.1 * Math.sin(t * 7))}><Heart b={0} flow={0} /></group>
    <Ball p={q} a={0.045} c="#FFE9A0" glow="#FFD040" gi={2} /><Halo p={q} s={0.42} c="#FFE08A" o={0.95} />{Array.from({ length: 7 }, (_, i) => { const w = legAt(Math.max(0, k - 0.03 * (i + 1)), !!back); return <Halo key={i} p={w} s={0.22} c="#FFB060" o={0.5 * (1 - i / 7)} />; })}</group></>
); };

/** 縦に半分に切った管。x の向きに進む。r(x): 太さ */
const HalfTube: React.FC<{ r: (x: number) => number; a: number; b: number; c?: string; rim?: string }> = ({ r, a, b, c = "#F08E84", rim = "#FFC9BC" }) => {
  const w = wallTex(), N = 90, S = 26, P: number[] = [], U: number[] = [], I: number[] = [];
  for (let i = 0; i <= N; i++) { const x = lerp(a, b, i / N), q = r(x); for (let j = 0; j <= S; j++) { const h = (j / S) * Math.PI; P.push(x, Math.cos(h) * q, -Math.sin(h) * q); U.push((j / S) * 1.6, x / 6); if (i < N && j < S) { const n = i * (S + 1) + j; I.push(n, n + 1, n + S + 1, n + 1, n + S + 2, n + S + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  return <><mesh geometry={g} receiveShadow><meshStandardMaterial color={c} map={w.map} bumpMap={w.bump} bumpScale={1.2} roughness={0.6} side={THREE.DoubleSide} /></mesh>{[1, -1].map((d) => <mesh key={d} castShadow><tubeGeometry args={[curve(Array.from({ length: 40 }, (_, i) => { const x = lerp(a, b, i / 39); return [x, d * (r(x) + 0.1), 0] as V3; })), 120, 0.13, 10]} /><Mat c={rim} rough={0.5} /></mesh>)}</>;
};
const O2: React.FC<{ p: V3; s?: number; r?: number }> = ({ p, s = 1, r = 0 }) => <group position={p} scale={s} rotation={[0, 0, r]}><Ball p={[-0.075, 0, 0]} a={0.1} c="#BFF3FF" glow="#5FD8FF" gi={0.9} seg={12} /><Ball p={[0.075, 0, 0]} a={0.1} c="#BFF3FF" glow="#5FD8FF" gi={0.9} seg={12} /><Halo p={[0, 0, 0.05]} s={0.8} c="#6FDCFF" o={0.55} /></group>;
export const capR = (x: number) => lerp(2.5, 1.08, smooth(x, -4.6, -1.2));
/** 毛細血管。x: 乗っている赤血球の位置。o: 酸素。mode: give=体に渡す / take=肺で受け取る */
export const Cap: React.FC<{ t: number; u: number; x: number; o: number; mode?: "give" | "take"; from?: number; gap?: number }> = ({ t, u, x, o, mode, gap = 3.6 }) => {
  const air = mode === "take", lit = mode === "give" ? smooth(u, 0.6, 1.8) : 0;
  const blobs = useMemo(() => { const R = rand(21), L: number[][] = []; for (let i = -7; i <= 11; i++) for (const d of [-1, 1]) for (let r = 0; r < 4; r++) L.push([i * 2.5 + (r % 2) * 1.2 + R() * 0.6, d, 1.5 + r * 2.0 + R() * 0.4, -0.7 - R() * 1.4, 1.25 + R() * 0.25, R()]); return L; }, []);
  const k = smooth(x, -3.4, -0.9);
  return <><Soft top={air ? "#2F6CA8" : "#7A2C48"} mid={air ? "#7FB9DE" : "#C96070"} low={air ? "#D8EEF6" : "#F3AE9C"} area={9} />
    <HalfTube r={capR} a={-9} b={26} c={air ? "#F3A296" : "#F08E84"} />
    {air ? <>{[[-3.6, 6.4, 5.2], [6.6, 6.7, 5.5], [1.4, -6.6, 5.4], [11.4, -6.2, 5], [-8.4, -6.8, 5.4]].map(([a, b, r], i) => <group key={i} position={[a, b, -1.6]} scale={1 + 0.012 * Math.sin(t * 2 + i)}><mesh renderOrder={3}><sphereGeometry args={[r, 48, 36]} /><meshStandardMaterial color="#F9D7D2" transparent opacity={0.34} roughness={0.25} depthWrite={false} /></mesh><mesh><sphereGeometry args={[r * 0.985, 48, 36]} /><meshStandardMaterial color="#CDEBFA" emissive="#8FCDF0" emissiveIntensity={0.3} roughness={0.7} side={THREE.BackSide} /></mesh></group>)}</>
      : blobs.map(([a, d, y, z, s, q], i) => { const yy = d * (capR(a) + y); return <group key={i} position={[a, yy, z]}><Ball a={s} s={[1.05, 0.86, 0.8]} c={hex(q > 0.5 ? "#F2A58C" : "#EE9A8E", "#FFD9A0", lit * 0.75)} rough={0.7} glow="#FFB060" gi={lit * 0.35 * (y < 3 ? 1 : 0.4)} seg={20} /><Ball p={[0.1, 0.05, s * 0.55]} a={s * 0.34} c={hex("#B65A78", "#E0884A", lit)} rough={0.6} seg={14} /></group>; })}
    {[-2, -1, 1, 2, 3].map((i) => { const y = x + i * gap, q = smooth(y, -3.4, -0.9); return <Cell key={i} p={[y, 0, 0]} r={[0.25 * (1 - q), 0, lerp(0.35 + i * 0.4, Math.PI / 2, q)]} k={q} c={tone(air ? clamp01(o + i * 0.35) : clamp01(o - (mode ? i * 0.2 : 0)))} />; })}
    <group position={[x, 0, 0]}><Cell r={[lerp(0.18, 0, k), 0, lerp(-0.06, Math.PI / 2, k)]} k={k} c={tone(o)} /></group>
    <group position={[x + lerp(0, -2.3, k), lerp(0.1, 0.02, k), lerp(-0.1, 0.18, k)]} rotation={[0, 0, lerp(0, -Math.PI / 2 + 0.1 + 0.06 * Math.sin(t * 5), k)]}><Doll p={[0, 0, 0]} s={0.8} look={GIRL} pose={mixPose(ride(t), { hip: 0.82, lh: [0.24, 1.86, 0.22], rh: [-0.24, 1.86, 0.22], lf: [0.13, 0.06 + 0.1 * Math.sin(t * 9), 0.04], rf: [-0.13, 0.06 - 0.1 * Math.sin(t * 9), 0.04], turn: 0.1, mouth: mode ? "smile" : "open", eyes: mode ? 1 : 1.4, brow: mode ? 0.4 : 1.3 }, k)} t={t} hold={<Helmet c="#FFC23A" />} /></group>
    {mode ? Array.from({ length: 26 }, (_, i) => { const a = 0.15 + i * 0.075, f = clamp01((u - a) / 0.95), d = i % 2 ? 1 : -1, h = (i * 0.618034) % 1, far = 2.9 + h * 1.5, g = air ? 1 - f : f, e = smooth(g, 0, 1); if (air ? f >= 1 : f <= 0) return null; return <O2 key={i} p={[x + (h - 0.5) * 1.6 + e * (h - 0.4) * 2.4, d * lerp(0.3, far, e) + Math.sin(t * 3 + i) * 0.05, 0.55 + h * 0.4]} r={i + t} s={(air ? 1 : 1 - smooth(f, 0.85, 1) * 0.6) * (0.85 + h * 0.4)} />; }) : null}</>;
};
/** 明るい赤血球と、暗い赤血球。 */
export const Compare: React.FC<{ t: number; u: number; at: number }> = ({ t, u, at }) => { const q = path(at); return <group position={q}><Cell p={[1.05, 1.3 + Math.sin(t * 2) * 0.08, 0]} r={[0.95, 0, -0.35]} s={0.95} c={RED} /><Rider t={t} p={[-0.55, -1.0 + Math.sin(t * 2 + 1) * 0.08, 0.4]} r={[0.32, -0.2, -0.06]} c={tone(1 - smooth(u, 0.1, 1.0))} pose={{ ...ride(t, 0), nod: 0.4, turn: 0.35 * Math.sin(t * 1.3), mouth: "open", eyes: 1.4, brow: 1.4 }} /></group>; };

/** 静脈の弁。c: 閉じぐあい。管は y の向き。 */
const Valve: React.FC<{ y: number; c: number; R: number }> = ({ y, c, R }) => <group position={[0, y, 0]}>{[-1, 1].map((d) => {
  const A = 16, B = 14, P: number[] = [], I: number[] = [], f = (a: number, b: number): V3 => [d * R * Math.cos(b) * (1 - lerp(0.16, 0.985, c) * a ** 0.85), a * 2.1 - 0.35 * Math.sin(a * Math.PI) * c, -R * Math.sin(b) * 0.985];
  for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { P.push(...f(i / A, (j / B) * Math.PI / 2)); if (i < A && j < B) { const n = i * (B + 1) + j; I.push(n, n + 1, n + B + 1, n + 1, n + B + 2, n + B + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return <group key={d}><mesh geometry={g} castShadow><meshStandardMaterial color="#FFE3D6" roughness={0.45} side={THREE.DoubleSide} /></mesh><mesh castShadow><tubeGeometry args={[curve(Array.from({ length: 14 }, (_, i) => f(i / 13, 0))), 40, 0.11, 10]} /><Mat c="#FFF3EA" /></mesh></group>;
})}</group>;
/** 静脈を縦に切った場面。y: 乗っている赤血球の高さ、c: 弁の閉じぐあい、sq: 筋肉のしぼり */
export const Vein: React.FC<{ t: number; y: number; c: number; sq?: number; muscle?: boolean }> = ({ t, y, c, sq = 0, muscle }) => {
  const R = muscle ? 1.95 : 2.5, r = (s: number) => R - 0.6 * sq * Math.exp(-(((s - 0.4) / 2.6) ** 2)), cells = useMemo(() => { const Q = rand(12); return Array.from({ length: 34 }, (_, i) => [((i * 0.618034) % 1) * 2 - 1, i / 34, Q(), Q() * 6]); }, []);
  return <><Soft top="#4A1834" mid="#93374E" low="#D98578" area={9} /><group rotation={[0, 0, Math.PI / 2]}><HalfTube r={r} a={-14} b={14} c="#D9747A" rim="#F6B9B0" /></group>
    {(muscle ? [-4.6, 5.4] : [0]).map((v) => <Valve key={v} y={v} c={c} R={R * 0.97} />)}
    {cells.map(([a, h, z, q], i) => { const raw = ((h * 22 + y) % 22 + 22) % 22 - 11; const near = !muscle && c > 0.5 && raw > -0.2 && raw < 2.6 ? 2.6 + h : raw; if (Math.abs(near - y) < 2.1) return null; const w = r(near) - 1.0; return <Cell key={i} p={[a * w, near, -0.4 - z * 1.0]} r={[q + t * 0.3, q, q * 2]} s={0.8} c={DARK} />; })}
    <Rider t={t} p={[0, y, 0.35]} r={[0.14, 0, 0.05 * Math.sin(t * 3)]} s={0.92} c={DARK} pose={ride(t, muscle ? 1 : 0.4)} />
    {muscle ? [-1, 1].map((d) => <group key={d} position={[d * (R + 1.75 - 0.45 * sq), 0.4, -0.3]} scale={[1 + 0.18 * sq, 1 - 0.05 * sq, 1]}>{[0, 1, 2, 3].map((i) => <mesh key={i} position={[d * (i - 1.2) * 0.85 + 0, 0, 0.5 - i * 0.35]} scale={[0.72, 5.2, 1]} castShadow receiveShadow><sphereGeometry args={[1, 28, 40]} /><meshStandardMaterial color={i % 2 ? "#D8575A" : "#C9474F"} roughness={0.5} emissive="#8A1A20" emissiveIntensity={sq * 0.4} /></mesh>)}{[-1, 1].map((e) => <mesh key={e} position={[0, e * 5.0, 0]} castShadow><capsuleGeometry args={[0.55, 1.6, 8, 18]} /><Mat c="#FFF1E4" /></mesh>)}</group>) : null}</>;
};

/** 肺胞（空気の小部屋）のふさ。k: 女の子の進み */
export const Lung: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const L = useMemo(() => { const o: number[][] = []; for (let i = 0; i < 46; i++) { const y = 1 - (2 * (i + 0.5)) / 46, a = i * 2.39996, q = Math.sqrt(1 - y * y); o.push([Math.cos(a) * q * 1.75, y * 1.9 - 0.2, Math.sin(a) * q * 1.4, 0.62 + 0.1 * Math.sin(i * 7)]); } return o; }, []);
  const br = 1 + 0.045 * Math.sin(t * 2.4), way = curve([[-3.4, -1.3, 0.8], [-1.7, -0.75, 2.6], [0.2, -0.35, 3.1], [2.0, 0.1, 2.5], [3.6, 0.9, 0.8]]), q = way.getPointAt(clamp01(k));
  return <><Soft top="#2D5F9A" mid="#7FB4DC" low="#F0E2E2" /><mesh castShadow><tubeGeometry args={[curve([[0.6, 6, -0.6], [0.35, 3.8, -0.3], [0.05, 2.6, 0], [0, 1.4, 0]]), 40, 0.42, 20]} /><Mat c="#F8C9BE" /></mesh>{[0, 1, 2, 3, 4, 5, 6].map((i) => <mesh key={i} position={[0.08 + i * 0.07, 2.4 + i * 0.42, -i * 0.055]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.44, 0.06, 8, 30]} /><Mat c="#FFE7DC" /></mesh>)}
    <group scale={br}>{L.map(([x, y, z, r], i) => <group key={i} position={[x, y, z]}><mesh castShadow receiveShadow><sphereGeometry args={[r, 26, 20]} /><meshStandardMaterial color={i % 3 ? "#FBB8AE" : "#F9A79E"} roughness={0.4} emissive="#FF9A8A" emissiveIntensity={0.18} /></mesh>{[0, 1].map((j) => <mesh key={j} rotation={[i * 1.3 + j * 1.5, i * 0.9 + j, 0]}><torusGeometry args={[r * 1.0, 0.03, 6, 30]} /><Mat c={(i + j) % 2 ? "#E23A34" : "#9C2540"} rough={0.4} /></mesh>)}</group>)}</group>
    <mesh renderOrder={4}><tubeGeometry args={[way, 60, 0.62, 20]} /><meshStandardMaterial color="#C04A5C" transparent opacity={0.28} roughness={0.2} depthWrite={false} /></mesh>{[-0.42, -0.24, 0.22, 0.42].map((d, i) => { const w = way.getPointAt(clamp01(k + d)); return k + d > 0 && k + d < 1 ? <Cell key={i} p={[w.x, w.y, w.z]} r={[i, i * 2, 0.4]} s={0.34} c={DARK} /> : null; })}
    <Rider t={t} s={0.42} p={[q.x, q.y - 0.05, q.z]} r={[0.2, 0.2, 0.18]} c={DARK} pose={ride(t, 0.8)} /></>;
};
/** 一生まわり続ける輪。a: 角度 */
export const Loop: React.FC<{ t: number; a: number; old: number }> = ({ t, a, old }) => { const R = 1.4, at = (h: number): V3 => [Math.sin(h) * R, Math.cos(h) * R * 1.05, Math.cos(h) * 0.35]; const c = hex(RED, "#A8483F", old), way = useMemo(() => { const x = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => new THREE.Vector3(...at((i / 40) * 6.2832))), true); return x; }, []); const q = at(a); return (
  <><Soft top="#4B1F52" mid="#B04C6A" low="#F4A98F" /><group scale={0.36} position={[-0.02, 0.05, -0.3]}><Heart b={beatOf(t % 0.8, [0])} flow={t * 0.5} /></group><mesh renderOrder={4}><tubeGeometry args={[way, 120, 0.42, 20, true]} /><meshStandardMaterial color="#FFB6A8" transparent opacity={0.3} roughness={0.2} depthWrite={false} /></mesh>
    {Array.from({ length: 12 }, (_, i) => { const w = at(a - 0.14 * (i + 1)); return <Halo key={i} p={w} s={0.8} c="#FF9A6A" o={0.42 * (1 - i / 12)} />; })}<Rider t={t} s={0.42} p={q} r={[0.22, 0, 0]} c={c} pose={ride(t, 1)} /></>
); };

const heartShape = (() => { let g: THREE.BufferGeometry | null = null; return () => { if (g) return g; const s = new THREE.Shape(); s.moveTo(0, -0.9); s.bezierCurveTo(-1.5, 0.1, -0.95, 1.1, 0, 0.45); s.bezierCurveTo(0.95, 1.1, 1.5, 0.1, 0, -0.9); g = new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 6, curveSegments: 24 }); return g; }; })();
/** いつもの公園。胸の中で血がまわっている。 */
export const Park: React.FC<{ t: number }> = ({ t }) => { const b = beatOf(t % 0.9, [0]), pose = (k: number): Pose => ({ ...stand(t, k), rh: [-0.02, 1.12, 0.3], turn: 0.08 * Math.sin(t + k), nod: 0.02, mouth: "smile" }); const H = (p: V3, s: number) => <><mesh geometry={heartShape()} position={p} scale={s * (1 + 0.22 * b)}><Mat c="#FF4D4D" glow="#FF3030" gi={0.5 + b} rough={0.35} /></mesh><Halo p={p} s={0.8 + b * 0.8} c="#FF8A70" o={0.45 + 0.4 * b} /></>; return (
  <><Daylight area={10} /><Clouds t={t} seed={4} y={36} /><Lawn clear={3} c="#8CCB68" /><RoundTree p={[-4.4, 0, -4.8]} h={4.8} sway={Math.sin(t) * 0.012} /><RoundTree p={[5.2, 0, -8]} h={5.6} /><Bench p={[2.7, 0, -2.2]} ry={-0.3} /><Doll p={[-0.72, 0, 0.5]} ry={0.1} s={0.82} look={GIRL} pose={pose(0)} t={t} /><Doll p={[0.62, 0, 0]} ry={-0.1} look={PAPA} pose={pose(2)} t={t + 1} /><Dog p={[0.05, 0, 1.2]} t={t} />{H([-0.62, 1.03, 0.98], 0.1)}{H([0.6, 1.24, 0.48], 0.12)}</>
); };
void Rod; void ease;
