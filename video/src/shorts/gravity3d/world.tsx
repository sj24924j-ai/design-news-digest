import { useMemo } from "react";
import * as THREE from "three";
import { Ball, Box, Dog, Doll, Halo, Mat, Puff, Rod, mixPose, project, type Look, type Pose, type V3 } from "../../toy/kit";
import { DAD, KID } from "../../toy/camp";
import { Bench, Car, Clouds, Daylight, Goldfish, Home, Lamp, Lawn, RoundTree, Tower, WaterBall } from "../../toy/town";
import { clamp01 } from "../kit";
import { rand, smooth } from "../util";

/** 重力が消えてから w 秒後の高さ(m)。体のばねで少し押し出され(push)、地球の回転でも離れる(東京で 0.022m/s²)。10秒で重力が戻って落ちる。 */
export const lift = (w: number, push = 0.35, v0 = 0) => {
  const up = (x: number) => push * (1 - Math.exp(-x / 1.5)) + 0.011 * x * x + v0 * x;
  if (w <= 0) return 0;
  if (w <= 10) return up(w);
  const x = w - 10;
  return Math.max(0, up(10) + (0.22 + v0) * x - 4.9 * x * x);
};
export const landed = (w: number, push = 0.35, v0 = 0) => w > 10 && lift(w, push, v0) <= 0;
export const GIRL: Look = { ...KID, cap: undefined, top: "#F6B93B", top2: "#FFFDF5", pants: "#4A78C2" };
export const PAPA: Look = { ...DAD, top: "#4C9F70", top2: "#FFFDF5" };

const Fountain: React.FC<{ t: number; w: number; t0: number }> = ({ t, w, t0 }) => {
  const q = Math.max(0, w), T = Math.min(t, t0), gone = smooth(q, 0, 2.2), back = w > 10 ? w - 10 : 0;
  const drops = useMemo(() => { const R = rand(6); return Array.from({ length: 84 }, (_, i) => ({ a: R() * 6.283, s: 0.75 + R() * 0.45, u: 4.0 + R() * 0.7, ph: R(), k: i, d: 0.6 + R() * 0.9 })); }, []);
  const blobs = useMemo(() => { const R = rand(9); return Array.from({ length: 11 }, (_, i) => ({ x: Math.cos(i * 2.4) * (0.35 + 0.42 * Math.sqrt(i)), z: Math.sin(i * 2.4) * (0.35 + 0.42 * Math.sqrt(i)), a: 0.2 + R() * 0.24, v: 0.12 + R() * 0.16, k: i })).map((b) => (b.k === 4 ? { ...b, x: -0.1, z: 1.45, a: 0.46, v: 0.16 } : b.z > 0.7 ? { ...b, x: b.x * 1.5, a: b.a * 0.7 } : b)); }, []);
  return (
    <group>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow><cylinderGeometry args={[2.1, 2.2, 0.4, 48, 1, true]} /><Mat c="#E9DFCC" /></mesh>
      <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow><torusGeometry args={[2.05, 0.13, 14, 60]} /><Mat c="#F7F0E2" /></mesh>
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[2.05, 48]} /><Mat c="#8FC7DE" /></mesh>
      <mesh position={[0, 0.36 - 0.26 * gone, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[2.0, 48]} /><meshStandardMaterial color="#4DB8F2" roughness={0.12} transparent opacity={0.85 * (1 - 0.7 * gone)} /></mesh>
      <Rod a={[0, 0, 0]} b={[0, 0.95, 0]} r={0.16} r2={0.12} c="#F7F0E2" /><mesh position={[0, 0.98, 0]} castShadow><cylinderGeometry args={[0.55, 0.2, 0.16, 32]} /><Mat c="#F7F0E2" /></mesh>
      {drops.map((d) => {
        const life = 1.12, x = (T * 0.9 + d.ph * life) % life, r0 = d.s * x, y0 = 1.05 + d.u * x - 4.9 * x * x, vy = d.u - 9.8 * x;
        const D = 1.3 * (1 - Math.exp(-q / 1.3)) * d.d, y = Math.max(0.1, y0 + vy * D * 0.55 + 0.02 * q * q - 4.9 * back * back), r = r0 + d.s * D * 0.7;
        if (y0 < 0.36 && q <= 0) return null;
        const a = 0.045 + 0.045 * gone * d.d;
        return y <= 0.11 && back ? null : <mesh key={d.k} position={[Math.cos(d.a) * r, y, Math.sin(d.a) * r]} scale={[1, 1 + 0.9 * (1 - gone), 1]}><sphereGeometry args={[a, 12, 10]} /><meshStandardMaterial color="#8FD8FF" roughness={0.1} emissive="#4DB8F2" emissiveIntensity={0.35} transparent opacity={0.85} /></mesh>;
      })}
      {q > 0 ? blobs.map((b) => { const g = smooth(q, 0.15 + b.k * 0.06, 1.4 + b.k * 0.08), y = 0.3 + b.v * q * 1.1 + 0.4 * g - 4.9 * back * back; return y < 0.05 ? null : <WaterBall key={b.k} p={[b.x * (1 + q * 0.03), y, b.z * (1 + q * 0.03)]} a={b.a * g} t={t} k={b.k} o={b.k === 4 ? 0.38 : 0.62}>{b.k === 4 ? <Goldfish t={t} s={1.5} ry={1.1 + Math.sin(t * 0.8) * 0.9} /> : null}</WaterBall>; }) : null}
      {/* 落ちた水のしぶき */}
      {back > 0.35 ? Array.from({ length: 46 }, (_, i) => { const s = back - 0.4 - (i % 5) * 0.05, a = i * 2.4; if (s < 0) return null; const y = 0.4 + (2.2 + (i % 4) * 0.5) * s - 4.9 * s * s; return y < 0 ? null : <mesh key={i} position={[Math.cos(a) * (0.6 + (i % 7) * 0.2 + s * 1.8), y, Math.sin(a) * (0.6 + (i % 7) * 0.2 + s * 1.8)]}><sphereGeometry args={[0.05 + (i % 3) * 0.02, 10, 8]} /><meshStandardMaterial color="#8FD8FF" emissive="#4DB8F2" emissiveIntensity={0.35} transparent opacity={0.85} /></mesh>; }) : null}
    </group>
  );
};
/** 車のばね。 */
const Coil: React.FC<{ p: V3; h: number }> = ({ p, h }) => <group position={p}>{Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[0, (i / 4) * h, 0]} rotation={[Math.PI / 2 + 0.16, 0, 0]} castShadow><torusGeometry args={[0.13, 0.026, 8, 20]} /><Mat c="#FFC23A" rough={0.35} metal={0.3} /></mesh>)}</group>;

export const CAR_V = 0.42;
export const CAR_AT: V3 = [3.4, 0, -6.7];
/** 停まっていた車。ばねがのびて、毎秒0.5mほどで上がっていく。 */
export const FloatCar: React.FC<{ w: number; p?: V3; c?: string; v?: number; tilt?: number }> = ({ w, p = CAR_AT, c, v = CAR_V, tilt = 1 }) => {
  const h = lift(w, 0.1, v), q = Math.min(10, Math.max(0, w)), hit = w > 10 && h <= 0, drop = 0.24 * smooth(w, 0, 0.25) * (hit ? 0 : 1);
  const lean = hit ? 0 : smooth(q, 0.1, 10) * tilt;
  return (
    <group position={[p[0], p[1] + h, p[2]]} rotation={[lean * 0.5, Math.PI / 2 + lean * 0.35, lean * 0.42]}>
      <Car p={[0, 0, 0]} c={c} drop={drop} spin={q * 0.5} />
      {drop > 0.02 ? [1.25, -1.25].flatMap((z) => [1, -1].map((d) => <Coil key={`${z}${d}`} p={[d * 0.78, 0.36 - drop, z]} h={0.3 + drop} />)) : null}
    </group>
  );
};
const Ruler: React.FC<{ p: V3; h?: number }> = ({ p, h = 2 }) => <group position={p}>{Array.from({ length: h * 4 }, (_, i) => <Box key={i} p={[0, 0.125 + i * 0.25, 0]} a={[0.16, 0.25, 0.05]} k={0.005} c={i % 2 ? "#fff" : "#F2583E"} />)}{Array.from({ length: h }, (_, i) => <Box key={i} p={[0.17, i + 1, 0]} a={[0.34, 0.05, 0.05]} k={0.01} c="#fff" />)}</group>;

export type Cast = { girl: Pose; papa: Pose };
/** 公園。w: 重力が消えてからの秒（負なら消える前、10を超えたら戻ったあと）。 */
export const Park: React.FC<{ t: number; w: number; t0: number; cast: Cast; ruler?: boolean; dots?: number; ghost?: number; far?: boolean; girlAt?: V3; papaAt?: V3; dogAt?: V3 }> = ({ t, w, t0, cast, ruler, dots = 0, girlAt = [-1.05, 0, 2.8], papaAt = [1.05, 0, 2.7], dogAt = [-0.1, 0, 3.55], ghost }) => {
  const g = lift(w), p = lift(w, 0.28), d = lift(w, 0.42), q = Math.min(10, Math.max(0, w)), air = w > 0 && !landed(w) ? 1 : 0;
  const trees = useMemo(() => [[-8.5, -1.5, 4.6], [-7, -5.4, 4.0], [8.4, -1.2, 4.8], [-11, 3, 4.4], [11.5, 3.5, 4.2], [-13, -4, 5], [13.5, -4.6, 4.6], [-15.5, -14.5, 4.6], [0.5, -14.4, 4.4]], []);
  const roll = air * (0.35 * smooth(q, 0.6, 9));
  return (
    <>
      <Daylight area={12} at={[0, 0, -1]} /><Clouds t={t} />
      <Lawn clear={5.1} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow><circleGeometry args={[5, 64]} /><Mat c="#EAD9B8" rough={1} /></mesh>
      {Array.from({ length: 3 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]} receiveShadow><ringGeometry args={[2.7 + i * 0.8, 2.74 + i * 0.8, 64]} /><Mat c="#D4BF98" rough={1} /></mesh>)}
      {/* 道路と町 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -8.4]} receiveShadow><planeGeometry args={[160, 5.6]} /><Mat c="#6D7683" rough={1} /></mesh>
      {Array.from({ length: 20 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[i * 3 - 30, 0.03, -8.8]}><planeGeometry args={[1.5, 0.13]} /><Mat c="#fff" rough={1} /></mesh>)}
      <Box p={[0, 0.07, -5.5]} a={[160, 0.14, 0.3]} k={0.03} c="#DCD6CA" /><Box p={[0, 0.07, -11.3]} a={[160, 0.14, 0.3]} k={0.03} c="#DCD6CA" />
      <Home p={[-8, 0, -17]} wall="#F9E4C4" roof="#D8604A" /><Home p={[0.4, 0, -18]} wall="#DDEAF2" roof="#4E7FB0" /><Home p={[-18, 0, -18]} wall="#EFE3F3" roof="#7D68A8" /><Tower p={[12, 0, -17]} floors={10} cols={3} /><Home p={[24, 0, -17]} wall="#F9E4C4" roof="#5E9B66" /><Tower p={[-29, 0, -22]} floors={8} cols={3} wall="#DDE7EE" seed={3} />
      {trees.map(([x, z, h], i) => <RoundTree key={i} p={[x, 0, z]} h={h} c={["#5DB04E", "#73BE55", "#4DA251"][i % 3]} sway={Math.sin(t * 1.1 + i) * 0.012} />)}
      <Bench p={[-4.3, 0, -1.6]} ry={0.95} /><Bench p={[4.5, 0, -1.3]} ry={-0.95} /><Lamp p={[-5.3, 0, -3.6]} /><Lamp p={[5.6, 0, -3.4]} />
      <Fountain t={t} w={w} t0={t0} />
      <FloatCar w={w} /><FloatCar w={w} p={[-5.6, 0, -6.7]} c="#F2C23E" v={0.36} tilt={-0.8} />
      {/* 人と犬 */}
      <group position={[girlAt[0], girlAt[1] + g, girlAt[2]]} rotation={[air * 0.12 * smooth(q, 0.5, 6), 0, roll]}><Doll p={[0, 0, 0]} ry={0.55} s={0.78} look={GIRL} pose={cast.girl} t={t} /></group>
      <group position={[papaAt[0], papaAt[1] + p, papaAt[2]]} rotation={[-air * 0.18 * smooth(q, 0.5, 8), 0, -roll * 0.8]}><Doll p={[0, 0, 0]} ry={-0.5} look={PAPA} pose={cast.papa} t={t + 1} /></group>
      <group position={[dogAt[0], dogAt[1] + d, dogAt[2]]} rotation={[-air * 0.5 * smooth(q, 0.4, 7), 0, -roll * 1.4]}><Dog p={[0, 0, 0]} ry={0.15} t={t} alert={air} /></group>
      <Ball p={[0.75, 0.2 + lift(w, 0.6), 3.9]} r={[q * 0.5, 0, q * 0.3]} a={0.2} c="#F2583E" rough={0.5} /><mesh position={[0.75, 0.2 + lift(w, 0.6), 3.9]} rotation={[q * 0.5 + 0.6, 0.3, q * 0.3]}><torusGeometry args={[0.2, 0.022, 8, 40]} /><Mat c="#fff" /></mesh>
      {/* ジュースのコップと落ち葉も浮く */}
      <group position={[-3.75, 0.52 + lift(w, 0.5), -0.95]} rotation={[q * 0.12, 0, q * 0.16]}><mesh castShadow><cylinderGeometry args={[0.1, 0.075, 0.24, 20]} /><Mat c="#fff" /></mesh><mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.098, 0.086, 0.12, 20]} /><Mat c="#F2583E" /></mesh></group>
      {Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = 2.9 + (i % 9) * 0.42; return <mesh key={i} position={[Math.cos(a) * r, 0.03 + lift(w, 0.3 + (i % 5) * 0.22), Math.sin(a) * r]} rotation={[-Math.PI / 2 + q * (0.2 + (i % 4) * 0.1), i, q * 0.2]} castShadow><circleGeometry args={[0.075, 7]} /><meshStandardMaterial color={["#E8A23A", "#D9692E", "#9CBF4A"][i % 3]} side={THREE.DoubleSide} roughness={1} /></mesh>; })}
      {dots > 0 ? Array.from({ length: 12 }, (_, i) => (i / 12 < dots ? <Ball key={i} p={[girlAt[0], 1.45 + lift(w) + i * 0.095, girlAt[2]]} a={0.032} c="#FFC23A" glow="#FFB020" gi={1.2} /> : null)) : null}
      {ruler ? <Ruler p={[girlAt[0] - 0.95, 0, girlAt[2] + 0.1]} /> : null}
      {ghost !== undefined ? <Ghost y={ghost} t={t} /> : null}
      {landed(w, 0.35) ? [girlAt, papaAt, dogAt].flatMap((a, k) => Array.from({ length: 8 }, (_, i) => { const s = clamp01((w - 10.55) * 1.4); return <Puff key={`${k}${i}`} p={[a[0] + Math.cos(i * 0.785) * (0.3 + s * 0.7), 0.12 + s * 0.2, a[2] + Math.sin(i * 0.785) * (0.3 + s * 0.7)]} s={0.4 + s * 0.4} c="#F5E8CC" o={0.75 * (1 - s)} />; })) : null}
    </>
  );
};
/** 跳んだ場合の想像図（光る半透明の人）と、軌跡の点線。 */
export const GHOST_AT: V3 = [7.0, 0, -12.6];
const Ghost: React.FC<{ y: number; t: number }> = ({ y, t }) => (
  <group position={GHOST_AT}>
    {Array.from({ length: 30 }, (_, i) => (i < y ? <Ball key={i} p={[0, i + 0.5, 0]} a={0.11} c="#FFC23A" glow="#FFB020" gi={1.1} /> : null))}
    <group position={[0, y, 0]} scale={1.9}><Doll p={[0, 0, 0]} ry={0.05} look={PAPA} pose={{ hip: 0.82, lh: [0.45, 1.75, 0.1], rh: [-0.45, 1.75, 0.1], lf: [0.16, 0.05 + Math.sin(t * 7) * 0.05, -0.1], rf: [-0.16, 0.05 - Math.sin(t * 7) * 0.05, -0.1], mouth: "open", eyes: 1.4, brow: 1.4, nod: -0.1 }} t={t} /></group>
    <Halo p={[0, y + 1.7, -0.6]} s={7} c="#FFD36A" o={0.45} />
  </group>
);

/** 港の海。w: 重力が消えてからの秒。 */
const seaH = (x: number, z: number, w: number, t: number) => {
  const q = Math.min(10, Math.max(0, w)), b = Math.max(0, w - 10);
  const calm = 0.25 * Math.sin(x * 0.35 + t * 1.3) + 0.18 * Math.sin(z * 0.5 + t * 1.7);
  const off = clamp01((-z - 12) / 45), up = off * (q ** 1.25) * 1.35 * (0.8 + 0.3 * Math.sin(x * 0.09 + 0.6) + 0.12 * Math.sin(x * 0.31 + z * 0.24 + t * 0.7));
  const fall = Math.max(0, 1 - (b / 1.35) ** 2);
  // 戻ったあとは、岸へ向かう波になる
  const front = -52 + b * 17 + 2.5 * Math.sin(x * 0.11), wave = b > 0.5 ? 11 * smooth(b, 0.5, 1.4) * Math.exp(-(((z - front) / (z > front ? 3.2 : 9)) ** 2)) * (0.85 + 0.15 * Math.sin(x * 0.2)) : 0;
  return calm * (1 - 0.5 * off * smooth(q, 0, 3)) + up * fall + wave;
};
export const Harbor: React.FC<{ t: number; w: number }> = ({ t, w }) => {
  const N = 110;
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(190, 130, N, N); g.rotateX(-Math.PI / 2); g.translate(0, 0, -65); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array((N + 1) ** 2 * 3), 3)); return g; }, []);
  useMemo(() => {
    const p = geo.attributes.position, c = geo.attributes.color, a = new THREE.Color("#1F7FC4"), b = new THREE.Color("#7FD6F5"), f = new THREE.Color("#FFFFFF"), k = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = seaH(x, z, w, t); p.setY(i, y); k.copy(a).lerp(b, clamp01(y / 16)).lerp(f, w > 10.5 ? clamp01((y - 6.5) / 3) * 0.95 : clamp01((y - 5) / 9) * 0.12); c.setXYZ(i, k.r, k.g, k.b); }
    p.needsUpdate = c.needsUpdate = true;
    geo.computeVertexNormals();
  }, [geo, w, t]);
  const q = Math.min(10, Math.max(0, w)), b = Math.max(0, w - 10), boat: V3 = [-3, seaH(-3, -30, w, t), -30];
  return (
    <>
      <Daylight area={55} at={[0, 0, -30]} /><Clouds t={t} y={40} seed={11} />
      <mesh geometry={geo} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={0.25} side={THREE.DoubleSide} /></mesh>
      {/* 岸壁と灯台 */}
      <Box p={[0, -1.0, 4]} a={[80, 4, 14]} k={0.3} c="#C9C3B6" /><Box p={[0, 1.05, -2.8]} a={[80, 0.35, 0.9]} k={0.1} c="#F2C23E" />
      {[-7, -1, 5, 11].map((x) => <mesh key={x} position={[x, 1.4, -1.2]} castShadow><cylinderGeometry args={[0.3, 0.36, 0.8, 18]} /><Mat c="#46505E" /></mesh>)}
      <group position={[11, 0, -17]}><mesh position={[0, 0, 0]} castShadow receiveShadow><dodecahedronGeometry args={[4, 0]} /><Mat c="#8A8F98" flat /></mesh>{[0, 1, 2, 3].map((i) => <mesh key={i} position={[0, 4.4 + i * 2.2, 0]} castShadow receiveShadow><cylinderGeometry args={[1.35 - i * 0.12, 1.47 - i * 0.12, 2.2, 28]} /><Mat c={i % 2 ? "#E8503E" : "#FFFDF7"} /></mesh>)}<mesh position={[0, 13, 0]}><cylinderGeometry args={[0.8, 0.8, 1.2, 20]} /><Mat c="#FFF2C0" glow="#FFE08A" gi={0.9} /></mesh><mesh position={[0, 14.1, 0]} castShadow><coneGeometry args={[1.2, 1.1, 24]} /><Mat c="#E8503E" /></mesh></group>
      {/* 漁船 */}
      <group position={[boat[0], boat[1] + 0.5 + 0.12 * q, boat[2]]} rotation={[0.05 * q * (b ? 1 - clamp01(b) : 1) + Math.sin(t) * 0.04, 0.9, Math.sin(t * 1.3) * 0.06 - 0.035 * q]} scale={1.5}>
        <mesh scale={[1, 0.62, 2.3]} castShadow><sphereGeometry args={[1.5, 28, 14, 0, 6.2832, Math.PI / 2, Math.PI / 2]} /><meshStandardMaterial color="#FFFDF7" side={THREE.DoubleSide} roughness={0.5} /></mesh><mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 2.3, 1]}><torusGeometry args={[1.5, 0.09, 10, 40]} /><Mat c="#2F6FB5" /></mesh><mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1, 2.3, 1]} position={[0, -0.12, 0]}><circleGeometry args={[1.45, 32]} /><Mat c="#C99A62" /></mesh>
        <Box p={[0, 0.75, -0.5]} a={[1.4, 1.6, 1.5]} k={0.12} c="#FFFDF7" /><Box p={[0, 1.0, 0.27]} a={[1.1, 0.55, 0.05]} k={0.02} c="#26344E" /><Box p={[0, 1.6, -0.5]} a={[1.7, 0.14, 1.8]} k={0.05} c="#2F6FB5" /><Rod a={[0, 0, 1.6]} b={[0, 2.3, 1.4]} r={0.05} c="#C99A62" />
      </group>
      {/* ちぎれて浮く水の玉 */}
      {q > 2 ? Array.from({ length: 34 }, (_, i) => { const x = Math.sin(i * 12.9) * 34, z = -26 - ((i * 37) % 50), s = smooth(q, 2 + (i % 9) * 0.4, 5 + (i % 9) * 0.4), y = seaH(x, z, Math.min(w, 10), t) + 1 + (i % 6) * 1.5 * s + (q - 2) * 0.4 - 4.9 * b * b; return y < 0 ? null : <WaterBall key={i} p={[x, y, z]} a={(0.6 + (i % 5) * 0.34) * s} t={t} k={i} o={0.8} />; }) : null}
      {/* 波しぶき */}
      {b > 1.4 ? Array.from({ length: 60 }, (_, i) => { const s = clamp01((b - 1.4) * 0.8), x = (i - 30) * 1.7, f = -52 + b * 17; return <Puff key={i} p={[x, seaH(x, f, w, t) + 0.6 + (i % 5) * 0.5, f + 2]} s={3.4 + (i % 4)} c="#fff" o={0.75 * s} />; }) : null}
    </>
  );
};
export { mixPose, project };
