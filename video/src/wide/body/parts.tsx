import { useMemo } from "react";
import * as THREE from "three";
import { clamp01 } from "../../shorts/kit";
import { ease, rand, smooth } from "../../shorts/util";
import { Ball, Doll, Halo, Mat, Rod, stand, v, type Pose, type V3 } from "../../toy/kit";
import { HERO } from "../island/world";

const TAU = Math.PI * 2;
/** 式で形を決める面。u は長さ方向、w はまわり方向（どちらも 0→1）。tone は 0 で c、1 で c2 の色。 */
export const Skin: React.FC<{ nu: number; nw: number; f: (u: number, w: number) => V3; tone?: (u: number, w: number) => number; c: string; c2?: string; closed?: boolean; rough?: number; o?: number; glow?: string; gi?: number }> = ({ nu, nw, f, tone, c, c2 = "#000", closed, rough = 0.42, o = 1, glow = "#000", gi = 0 }) => {
  const g = useMemo(() => {
    const q = new THREE.BufferGeometry(), n = (nu + 1) * (nw + 1), ix: number[] = [];
    q.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    q.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) { const a = i * (nw + 1) + j, b = a + nw + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    q.setIndex(ix);
    return q;
  }, [nu, nw]);
  const P = g.attributes.position as THREE.BufferAttribute, C = g.attributes.color as THREE.BufferAttribute, A = new THREE.Color(c), B = new THREE.Color(c2), K = new THREE.Color();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nw; j++) {
    const k = i * (nw + 1) + j, u = i / nu, w = closed && j === nw ? 0 : j / nw, p = f(u, w);
    P.setXYZ(k, ...p);
    K.copy(A); if (tone) K.lerp(B, clamp01(tone(u, w)));
    C.setXYZ(k, K.r, K.g, K.b);
  }
  g.computeVertexNormals();
  const N = g.attributes.normal as THREE.BufferAttribute;
  if (closed) for (let i = 0; i <= nu; i++) { const a = i * (nw + 1), b = a + nw, m = new THREE.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, m.x, m.y, m.z); N.setXYZ(b, m.x, m.y, m.z); }
  P.needsUpdate = C.needsUpdate = N.needsUpdate = true;
  return <mesh geometry={g} frustumCulled={false}><meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={rough} transparent={o < 1} opacity={o} depthWrite={o >= 1} emissive={glow} emissiveIntensity={gi} /></mesh>;
};
/** 奥へのびる管の内側。rad は z と角度から半径を返す。 */
export const Cave: React.FC<{ rad: (z: number, a: number) => number; mid?: (z: number) => [number, number]; z0?: number; z1?: number; nu?: number; nw?: number; c: string; c2: string; tone?: (z: number, a: number) => number; rough?: number }> = ({ rad, mid = () => [0, 0], z0 = 9, z1 = -44, nu = 110, nw = 56, c, c2, tone, rough }) => (
  <Skin nu={nu} nw={nw} closed c={c} c2={c2} rough={rough} tone={tone ? (u, w) => tone(z0 + (z1 - z0) * u, w * TAU) : undefined} f={(u, w) => { const z = z0 + (z1 - z0) * u, a = w * TAU, r = rad(z, a), [x, y] = mid(z); return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }} />
);
/** 同じ形をたくさん置く。 */
export const Inst: React.FC<{ n: number; geo: THREE.BufferGeometry; set: (i: number, d: THREE.Object3D, c: THREE.Color) => void; rough?: number; o?: number; basic?: boolean; glow?: string; gi?: number }> = ({ n, geo, set, rough = 0.5, o = 1, basic, glow = "#000", gi = 0 }) => {
  const m = useMemo(() => { const x = new THREE.InstancedMesh(geo, basic ? new THREE.MeshBasicMaterial({ transparent: o < 1, opacity: o, depthWrite: o >= 1 }) : new THREE.MeshStandardMaterial({ roughness: rough, transparent: o < 1, opacity: o, depthWrite: o >= 1, emissive: glow, emissiveIntensity: gi }), n); x.frustumCulled = false; return x; }, [n, geo, basic, rough, o, glow, gi]);
  const d = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.setScalar(1); c.set("#fff"); set(i, d, c); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c); }
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  return <primitive object={m} />;
};
export const SPH = new THREE.SphereGeometry(1, 14, 10), PILL = new THREE.CapsuleGeometry(1, 2, 5, 10);
/** 赤血球（まん中がへこんだ円盤、半径1）。 */
export const DISC = new THREE.LatheGeometry(([[0, -0.1], [0.3, -0.13], [0.6, -0.25], [0.85, -0.26], [0.98, -0.12], [1, 0], [0.98, 0.12], [0.85, 0.26], [0.6, 0.25], [0.3, 0.13], [0, 0.1]] as const).map(([x, y]) => new THREE.Vector2(x, y)), 26);
{ const P = DISC.attributes.position, N = DISC.attributes.normal; for (let i = 0; i < P.count; i++) if (Math.hypot(P.getX(i), P.getZ(i)) < 1e-3) N.setXYZ(i, 0, Math.sign(P.getY(i)), 0); }
export const RED = "#E0342C", DARK = "#7E1420";

let gm: THREE.ShaderMaterial | null = null, gl2: THREE.ShaderMaterial | null = null;
const rim = (c: string, base: number, k: number) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(c) } }, vertexShader: "varying vec3 n, e; void main(){ vec4 w = modelViewMatrix*vec4(position,1.); n = normalize(normalMatrix*normal); e = normalize(-w.xyz); gl_Position = projectionMatrix*w; }", fragmentShader: `uniform vec3 c; varying vec3 n, e; void main(){ float f = pow(1.-abs(dot(normalize(n),normalize(e))), 2.2); gl_FragColor = vec4(c, ${base.toFixed(2)} + f*${k.toFixed(2)}); }` });
/** ふちだけ光るガラス（船の窓）と、すけた体。 */
export const glass = () => (gl2 ??= rim("#D6F4FF", 0.06, 0.75)), ghost = () => (gm ??= rim("#9FD8FF", 0.07, 0.7));

export type Mood = "calm" | "scared" | "happy" | "think";
const seat = (t: number, m: Mood): Pose => {
  const q: Pose = { ...stand(t), hip: 0.42, lf: [0.18, 0.1, 0.42], rf: [-0.18, 0.1, 0.42], lh: [0.26, 0.62, 0.42], rh: [-0.26, 0.62, 0.42] };
  if (m === "scared") return { ...q, lh: [0.44, 1.28 + 0.05 * Math.sin(t * 9), 0.2], rh: [-0.44, 1.28 - 0.05 * Math.sin(t * 9), 0.2], mouth: "open", eyes: 1.5, brow: 1.6, turn: Math.sin(t * 3) * 0.15 };
  if (m === "happy") return { ...q, rh: [-0.5, 1.32 + 0.08 * Math.sin(t * 8), 0.15], mouth: "open", brow: 0.8 };
  if (m === "think") return { ...q, rh: [-0.14, 0.92, 0.34], tilt: 0.22, mouth: "flat", brow: 1.2 };
  return q;
};
/** 丸い窓の小さな船。半径1、正面が +z。 */
export const Pod: React.FC<{ p?: V3; r?: V3; s?: number; t: number; mood?: Mood; lamp?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, t, mood = "calm", lamp = 1 }) => (
  <group position={p} rotation={r} scale={s}>
    <Doll p={[0, -0.78, -0.12]} s={0.92} look={HERO} pose={seat(t, mood)} t={t} />
    <mesh><sphereGeometry args={[1, 36, 18, 0, TAU, 1.98, Math.PI - 1.98]} /><meshStandardMaterial color="#FFB02E" roughness={0.35} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, -0.4, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.93, 0.085, 12, 44]} /><Mat c="#FFF6E2" rough={0.35} /></mesh>
    {[-1, 1].map((d) => <group key={d}><Rod a={[d * 0.98, -0.42, 0.05]} b={[d * 0.98, -0.42, -0.42]} r={0.15} c="#E8573A" rough={0.35} /><Ball p={[d * 0.46, -0.66, 0.74]} a={0.12} c="#FFFBE0" glow="#FFF0B0" gi={1.4 * lamp} /><Halo p={[d * 0.46, -0.66, 0.9]} s={0.9} c="#FFE9A0" o={0.5 * lamp} /></group>)}
    <group position={[0, -0.42, -1.05]} rotation={[0, 0, t * 14]}>{[0, 1, 2].map((i) => <mesh key={i} rotation={[0, 0, (i * TAU) / 3]} position={[Math.cos((i * TAU) / 3) * 0.17, Math.sin((i * TAU) / 3) * 0.17, 0]}><boxGeometry args={[0.32, 0.12, 0.04]} /><Mat c="#FFF6E2" /></mesh>)}</group>
    <mesh material={glass()} renderOrder={8}><sphereGeometry args={[1.02, 40, 28, 0, TAU, 0, 2.02]} /></mesh>
    <pointLight position={[0, 0.7, 1.5]} intensity={2.2 * s * s * lamp} distance={7 * s} color="#FFF0D8" />
  </group>
);
/** 体の中の明かり。 */
export const Wet: React.FC<{ bg: string; k?: number; sky?: string; low?: string; key3?: V3 }> = ({ bg, k = 1, sky = "#FFF1EA", low = "#A84A48", key3 = [3, 6, 9] }) => <><color attach="background" args={[bg]} /><hemisphereLight args={[sky, low, 1.25 * k]} /><directionalLight position={key3} intensity={1.9 * k} color="#FFF2E2" /></>;
/** 説明用の、紺色の舞台。 */
export const Navy: React.FC<{ k?: number }> = ({ k = 1 }) => <><color attach="background" args={["#14285E"]} /><Halo p={[0, 1, -9]} s={34} c="#2C56B4" o={0.55} /><hemisphereLight args={["#F2F7FF", "#53608E", 1.5 * k]} /><directionalLight position={[4, 8, 9]} intensity={2.1 * k} color="#FFF3E0" /></>;

const cr = (a: V3[], closed = false) => new THREE.CatmullRomCurve3(a.map(v), closed, "centripetal");
/** 道のりの線。k で途中まで描く。 */
export const Path: React.FC<{ a: V3[]; r: number; c: string; k?: number; glow?: number; rough?: number }> = ({ a, r, c, k = 1, glow = 0, rough = 0.45 }) => {
  const key = JSON.stringify(a), g = useMemo(() => new THREE.TubeGeometry(cr(a), a.length * 14, r, 12), [key, r]); // eslint-disable-line react-hooks/exhaustive-deps
  g.setDrawRange(0, Math.floor(a.length * 14 * clamp01(k)) * 12 * 6);
  return k > 0.002 ? <mesh geometry={g}><Mat c={c} rough={rough} glow={glow ? c : undefined} gi={glow} /></mesh> : null;
};
export const along = (a: V3[], k: number): V3 => { const q = cr(a).getPointAt(clamp01(k)); return [q.x, q.y, q.z]; };

const GUT: V3[] = [[0.1, -0.2, 0.2], [-0.45, -0.38, 0.2], [0.5, -0.55, 0.24], [-0.52, -0.72, 0.22], [0.52, -0.9, 0.24], [-0.5, -1.07, 0.22], [0.45, -1.24, 0.24], [-0.6, -1.36, 0.2]];
const COLON: V3[] = [[-0.86, -1.42, 0.12], [-0.9, -0.85, 0.1], [-0.84, -0.22, 0.1], [0, -0.34, 0.06], [0.84, -0.16, 0.1], [0.9, -0.85, 0.1], [0.8, -1.42, 0.1], [0.2, -1.62, 0.06], [0, -2.05, 0]];
const BAG: V3[] = [[0.1, 0.66, 0.1], [0.42, 0.62, 0.14], [0.62, 0.32, 0.18], [0.48, 0.02, 0.2], [0.12, -0.08, 0.22]];
/** 体の地図の中の道のり。 */
export const FOOD: V3[] = [[0, 2.72, 1.15], [0, 2.66, 0.6], [0, 2.35, 0.42], [0.04, 1.4, 0.42], [0.1, 0.72, 0.46], [0.5, 0.45, 0.5], [0.46, 0.02, 0.5], [0.1, -0.16, 0.5], ...GUT.slice(1).map(([x, y]): V3 => [x, y, 0.5]), ...COLON.map(([x, y]): V3 => [x, y, 0.5])];
export const BLOOD: V3[] = [[0.1, -0.7, 0.5], [-0.12, -0.2, 0.52], [-0.5, 0.32, 0.6], [-0.22, 0.68, 0.6], [0.1, 0.98, 0.72]];
export const LUNGWAY: V3[] = [[0.1, 0.98, 0.72], [0.3, 1.42, 0.62], [0.66, 1.2, 0.56]];
const LOOPS: V3[][] = [
  [[0.15, 1.0, 0.5], [0.2, 1.7, 0.4], [0.22, 2.9, 0.4], [0, 3.5, 0.4], [-0.22, 2.9, 0.4], [-0.16, 1.7, 0.4]],
  [[0.15, 1.0, 0.5], [0.9, 1.6, 0.35], [1.5, 0.6, 0.3], [1.72, -0.7, 0.3], [1.56, -0.7, 0.3], [1.3, 0.6, 0.3], [0.7, 1.45, 0.35]],
  [[-0.02, 1.0, 0.5], [-0.9, 1.6, 0.35], [-1.5, 0.6, 0.3], [-1.72, -0.7, 0.3], [-1.56, -0.7, 0.3], [-1.3, 0.6, 0.3], [-0.7, 1.45, 0.35]],
  [[0.15, 1.0, 0.5], [0.22, 0, 0.5], [0.5, -1.7, 0.4], [0.56, -3.4, 0.35], [0.4, -3.4, 0.35], [0.3, -1.7, 0.4], [-0.04, 0, 0.5]],
  [[0.05, 1.0, 0.5], [0.02, 0, 0.5], [-0.36, -1.7, 0.4], [-0.44, -3.4, 0.35], [-0.6, -3.4, 0.35], [-0.52, -1.7, 0.4], [-0.16, 0, 0.5]],
];
export const pulse = (t: number) => { const q = ((t % 0.857) + 0.857) % 0.857; return Math.exp(-q * 9) + 0.55 * Math.exp(-Math.abs(q - 0.26) * 16); };
export type Organ = "lung" | "heart" | "stomach" | "liver" | "gut" | "colon";
/** すけた体の地図。正面が +z、頭のてっぺんが y3.9。hi: 光らせる臓器、flow: 血のめぐり。 */
export const BodyMap: React.FC<{ t: number; hi?: Organ[]; flow?: number; children?: React.ReactNode }> = ({ t, hi = [], flow = 0, children }) => {
  const g = (o: Organ) => (hi.includes(o) ? 0.55 + 0.2 * Math.sin(t * 5) : 0.06), loops = useMemo(() => LOOPS.map((a) => cr(a, true)), []), b = 1 + 0.12 * pulse(t);
  const O = ({ p, s, c, k, r, o = 1 }: { p: V3; s: V3; c: string; k: Organ; r?: V3; o?: number }) => <mesh position={p} scale={s} rotation={r}><sphereGeometry args={[1, 28, 20]} /><Mat c={c} glow={c} gi={g(k)} rough={0.45} o={o} /></mesh>;
  const G = ({ p, s, r }: { p: V3; s: V3; r?: V3 }) => <mesh position={p} scale={s} rotation={r} material={ghost()} renderOrder={9}><sphereGeometry args={[1, 40, 28]} /></mesh>;
  return <group>
    {[-1, 1].map((d) => <group key={d}>{O({ p: [d * 0.6, 1.12, -0.08], s: [0.4, 0.76, 0.34], r: [0, 0, d * 0.1], c: "#F6A9A6", k: "lung", o: 0.92 })}</group>)}
    <Path a={[[0, 2.35, 0.1], [0, 1.95, 0.12], [0, 1.6, 0.1]]} r={0.085} c="#CFE8F6" /><Path a={[[0, 1.62, 0.1], [-0.25, 1.42, 0.05], [-0.5, 1.25, 0]]} r={0.06} c="#CFE8F6" /><Path a={[[0, 1.62, 0.1], [0.25, 1.42, 0.05], [0.5, 1.25, 0]]} r={0.06} c="#CFE8F6" />
    <Path a={[[0, 2.6, 0.3], [0, 2.3, -0.06], [0.02, 1.4, -0.06], [0.1, 0.68, 0.08]]} r={0.07} c="#E98B84" /><Path a={BAG} r={0.2} c="#F08A78" glow={g("stomach")} />
    {O({ p: [-0.42, 0.4, 0.12], s: [0.56, 0.27, 0.32], r: [0, 0, 0.18], c: "#A8452F", k: "liver" })}{O({ p: [0.1, 0.98, 0.34], s: [0.25 * b, 0.3 * b, 0.23 * b], r: [0, 0, 0.45], c: "#E0322C", k: "heart" })}
    <Path a={GUT} r={0.092} c="#F7A892" glow={g("gut")} /><Path a={COLON} r={0.135} c="#C97B6C" glow={g("colon")} />
    {flow > 0 ? <Inst n={150} geo={SPH} basic set={(i, d, c) => { const L = loops[i % 5], q = ((i * 0.618034) % 1 + t * 0.16) % 1, p = L.getPointAt(q); d.position.copy(p); d.scale.setScalar(0.052 * flow); c.set(q < 0.5 ? "#FF4A3A" : "#B0283C"); }} /> : null}
    {G({ p: [0, 3.05, 0], s: [0.8, 0.86, 0.76] })}{G({ p: [0, 1.15, 0], s: [1.28, 1.25, 0.72] })}{G({ p: [0, -0.65, 0], s: [1.16, 1.5, 0.7] })}{[-1, 1].map((d) => <group key={d}>{G({ p: [d * 1.42, 0.55, 0], s: [0.27, 1.25, 0.27], r: [0, 0, d * 0.22] })}{G({ p: [d * 0.5, -2.9, 0], s: [0.44, 1.5, 0.42] })}</group>)}
    {children}
  </group>;
};
/** 心臓の模型。k: 鼓動 0→1。 */
export const HeartModel: React.FC<{ k: number }> = ({ k }) => { const s = 1 - 0.07 * k; return <group>
  <group scale={[s, 1 - 0.05 * k, s]}>
    <Skin nu={40} nw={40} closed c="#C8302A" c2="#8E1A20" rough={0.32} tone={(u, w) => 0.5 + 0.5 * Math.sin(w * TAU * 3 + u * 5)} f={(u, w) => { const a = w * TAU, h = 1 - u * 2, r = Math.sqrt(Math.max(0, 1 - h * h)) * (h < 0 ? 1 + h * 0.18 : 1.02) * (1 + 0.012 * Math.sin(a * 9 + h * 6)); return [Math.cos(a) * r * 1.5 + (h < 0 ? h * h * 0.55 : 0), h * 1.95, Math.sin(a) * r * 1.25]; }} />
    <Path a={[[-0.75, 1.45, 0.85], [-0.2, 0.75, 1.24], [0.2, -0.3, 1.24], [0.5, -1.3, 0.72]]} r={0.07} c="#FFB27A" /><Path a={[[-0.2, 0.75, 1.24], [0.6, 0.35, 1.14], [1.1, -0.4, 0.75]]} r={0.05} c="#FFB27A" /><Path a={[[0.0, 0.2, 1.26], [-0.6, -0.4, 1.06], [-0.7, -1.0, 0.7]]} r={0.05} c="#7C86D8" />
  </group>
  <Ball p={[-1.0, 1.35, 0]} s={[0.95, 0.85, 0.9]} a={0.85 * (1 + 0.07 * k)} c="#A8283A" rough={0.35} /><Ball p={[1.0, 1.4, -0.2]} s={[0.9, 0.8, 0.9]} a={0.8 * (1 + 0.07 * k)} c="#C83A34" rough={0.35} />
  <Path a={[[0.1, 1.3, 0], [0, 2.4, 0.05], [0.4, 3.1, -0.05], [1.1, 3.1, -0.35], [1.45, 2.3, -0.6], [1.5, 1.0, -1.0]]} r={0.36} c="#E2453A" rough={0.35} />{[0.15, 0.5, 0.85].map((x) => <Rod key={x} a={[x, 3.2, -0.05 - x * 0.2]} b={[x + 0.12, 4.1, -0.05 - x * 0.2]} r={0.13} c="#E2453A" rough={0.35} />)}
  <Path a={[[-0.35, 1.2, 0.7], [-0.1, 2.0, 0.7], [0.6, 2.35, 0.35], [1.7, 2.3, 0.1]]} r={0.31} c="#6B5AB4" rough={0.35} /><Path a={[[-1.1, 1.4, 0], [-1.15, 2.6, 0], [-1.1, 4.0, 0]]} r={0.3} c="#5A56A8" rough={0.35} />
</group>; };
/** 肺の番人（マクロファージ）。食べるほど口のくぼみが深くなる。 */
export const Guard: React.FC<{ p: V3; s?: number; ry?: number; t: number; gulp?: number }> = ({ p, s = 1, ry = 0, t, gulp = 0 }) => {
  const bump = (a: number, h: number) => 0.13 * Math.sin(a * 5 + t * 1.3 + h * 3) + 0.1 * Math.sin(a * 3 - t * 0.9 + h * 6) + 0.05 * Math.sin(a * 9 + h * 9 + t * 2);
  return <group position={p} rotation={[0, ry, 0]} scale={s}>
    <Skin nu={44} nw={64} closed c="#CFC2F2" c2="#8E78CC" rough={0.38} tone={(u, w) => 0.5 - 2.2 * bump(w * TAU, 1 - u * 2) + 0.3 * u} f={(u, w) => { const a = w * TAU, h = Math.cos(u * Math.PI), q = Math.sin(u * Math.PI), foot = Math.max(0, -h) ** 2 * (0.5 + 0.35 * Math.sin(a * 6 + t * 0.8)) * (1 - 0.85 * Math.max(0, Math.sin(a))), r = 1 + bump(a, h) * q + foot; return [Math.cos(a) * q * r * 1.25, h * (h < 0 ? 0.62 : 1.0) * (1 + bump(a, h) * 0.4 * q), Math.sin(a) * q * r * 1.15]; }} />
    {[-1, 1].map((d) => <group key={d} position={[d * 0.4, 0.42, 1.05]}><Ball a={0.27} c="#FFFFFF" rough={0.25} /><Ball p={[-0.02 * d, -0.02, 0.2]} a={0.13} c="#2A1A4A" rough={0.2} /><Rod a={[-d * 0.2, 0.2, 0.2]} b={[d * 0.24, 0.42, 0.12]} r={0.055} c="#6B55B0" /></group>)}
    <Ball p={[0, -0.12, 1.3]} s={[1 + gulp * 0.5, 0.35 + gulp, 0.62]} a={0.34} c="#3A1F5C" rough={0.4} />
  </group>;
};
export const R01 = (n: number, seed: number) => { const R = rand(seed); return Array.from({ length: n }, () => [R(), R(), R(), R()] as [number, number, number, number]); };
export { ease, smooth, TAU };
