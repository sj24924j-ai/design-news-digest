import { useMemo } from "react";
import * as THREE from "three";
import { GIRL, PAPA } from "../gravity3d/world";
import { Street } from "../friction3d/world";
import { wow } from "../ice3d/world";
import { Ball, Box, Dog, Doll, Halo, Mat, Puff, Rod, SkyDome, Stars, floaty, mixPose, stand, walk, type Pose, type V3 } from "../../toy/kit";
import { Falling, Ghosted, Onigiri, Room, Table, Umbrella } from "../../toy/props";
import { Bench, Car, Clouds, Daylight, Home, Lawn, RoundTree } from "../../toy/town";
import { clamp01 } from "../kit";
import { ease, lerp, rand, smooth } from "../util";

export { Street };
const HOLD: Pose = { hip: 0.89, lh: [0.36, 0.84, 0.06], rh: [-0.36, 0.84, 0.06], lf: [0.12, 0.06, 0], rf: [-0.12, 0.06, 0], mouth: "smile" };
/** 透明なパパ。clothes: 服だけ見える。 */
export const Ghost: React.FC<{ p?: V3; ry?: number; pose: Pose; t: number; clothes?: boolean; o?: number; s?: number; hold?: React.ReactNode; free?: React.ReactNode }> = ({ p = [0, 0, 0], ry = 0, pose, t, clothes, o = 1, s = 1, hold, free }) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}><Ghosted keep={clothes ? PAPA : undefined} o={o} t={t}><Doll p={[0, 0, 0]} look={PAPA} pose={pose} t={t} hold={hold} /></Ghosted>{free}</group>
);
/** 変身。q: 魔法がかかってからの秒。 */
export const Vanish: React.FC<{ t: number; q: number }> = ({ t, q }) => { const po: Pose = q < 0 ? { ...stand(t), lh: [0.42, 1.5, 0.3], rh: [-0.42, 1.5, 0.3], turn: 0 } : { ...stand(t), lh: [0.34, 1.2 + Math.sin(t * 8) * 0.04, 0.4], rh: [-0.34, 1.2 - Math.sin(t * 8) * 0.04, 0.4], turn: 0, nod: 0.2 }; return (
  <Street t={t}>{q < 0.12 ? <Doll p={[0.45, 0, 0]} ry={-0.1} look={PAPA} pose={po} t={t} /> : <Ghost p={[0.45, 0, 0]} ry={-0.1} pose={po} t={t} clothes />}
    <Doll p={[-0.85, 0, 0.35]} ry={0.35} s={0.78} look={GIRL} pose={q < 0.2 ? { ...stand(t), turn: 0.3 } : { ...wow(t), turn: 0.4 }} t={t} /><Dog p={[-0.25, 0, 1.15]} ry={q > 0.2 ? 0.6 : 0} t={t} alert={q > 0.2 ? 1 : 0} />
    {q > 0 && q < 1.3 ? <>{q < 0.4 ? <Halo p={[0.45, 1.1, 0.5]} s={5 * (0.5 + q)} c="#E8FBFF" o={1 - q / 0.4} /> : null}{Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = 0.4 + q * (1 + (i % 4) * 0.3); return <Halo key={i} p={[0.45 + Math.cos(a) * r, 0.2 + ((i * 0.37) % 1) * 1.8 + q * 0.4, Math.sin(a) * r * 0.6 + 0.2]} s={0.36} c={i % 2 ? "#9FE8FF" : "#FFE9A0"} o={1 - q / 1.3} />; })}</> : null}</Street>
); };
/** 服だけが歩いてくる。 */
export const Clothes: React.FC<{ t: number; u: number }> = ({ t, u }) => (
  <Street t={t}><Ghost p={[0.55, 0, -2.4 + Math.min(u, 2.0) * 1.15]} ry={-0.1} pose={{ ...walk(t, 1.1), turn: 0 }} t={t} clothes o={0.55} /><Doll p={[-0.95, 0, 0.55]} ry={0.75} s={0.78} look={GIRL} pose={{ ...wow(t), lh: [0.3, 1.45, 0.45] }} t={t} /><Dog p={[-0.35, 0, 1.35]} ry={2.6} t={t} alert={1} /></Street>
);
/** 食べたものが、おなかで宙に浮いて見える。 */
export const Meal: React.FC<{ t: number; u: number }> = ({ t, u }) => {
  const drop = (d: number) => ease(u, d, 0.55), bits: [number, React.ReactNode][] = [[0.2, <Onigiri key="a" s={1.15} />], [0.8, <Ball key="b" s={[1, 1, 0.9]} a={0.085} c="#EF4A3A" />], [1.4, <group key="c"><Rod a={[0, -0.05, 0]} b={[0, 0.03, 0]} r={0.035} c="#9CCB6A" />{[0, 1, 2, 3].map((i) => <Ball key={i} p={[Math.cos(i * 1.57) * 0.05, 0.08, Math.sin(i * 1.57) * 0.05]} a={0.055} c="#4E9A3E" />)}</group>]], at: V3[] = [[-0.03, 0.62, 0.02], [0.1, 0.78, 0.03], [-0.1, 0.84, 0.03]];
  return <><Room /><Table p={[0, 0, 1.35]} />{[[0.72, "#FFFDF7"], [-0.55, "#FFFDF7"]].map(([x, c]) => <mesh key={String(x)} position={[x as number, 0.81, 1.35]} castShadow receiveShadow><cylinderGeometry args={[0.26, 0.17, 0.05, 28]} /><Mat c={c as string} rough={0.3} /></mesh>)}<Onigiri p={[0.72, 0.92, 1.42]} r={[0, -0.3, 0]} /><Onigiri p={[-0.55, 0.94, 1.38]} />
    <Ghost p={[0.45, 0, 0.45]} ry={-0.1} pose={{ ...HOLD, rh: [-0.16, 1.42 + Math.sin(t * 5) * 0.05, 0.42], lh: [0.34, 0.92, 0.5], nod: 0.05 }} t={t} o={1.5} free={bits.map(([d, n], i) => { const k = drop(d); return <group key={i} position={[lerp(0, at[i][0], k), lerp(1.5, at[i][1] + 0.35, k) + Math.sin(t * 2 + i * 2) * 0.015, lerp(0.34, at[i][2], k)]}>{u > d - 0.3 ? n : null}</group>; })} />
    <Doll p={[-0.72, 0, 0.45]} ry={0.55} s={0.86} look={GIRL} pose={{ ...wow(t), rh: [-0.2, 1.2, 0.42], lh: [0.3, 1.12, 0.45], turn: 0.3 }} t={t} /></>;
};
/** 体の表面についた水の粒。 */
const Beads: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const q = useMemo(() => { const R = rand(9), o: V3[] = []; const add = (c: V3, r: V3, n: number) => { for (let i = 0; i < n; i++) { const a = R() * 6.283, y = R() * 2 - 1, s = Math.sqrt(1 - y * y); o.push([c[0] + Math.cos(a) * s * r[0], c[1] + y * r[1], c[2] + Math.sin(a) * s * r[2]]); } }; add([0, 1.66, 0], [0.31, 0.3, 0.3], 80); add([0, 1.13, 0], [0.25, 0.32, 0.21], 60); for (const d of [-1, 1]) { add([d * 0.12, 0.48, 0], [0.1, 0.42, 0.1], 34); add([d * 0.36, 1.12, 0.1], [0.12, 0.26, 0.12], 26); add([d * 0.12, 0.06, 0.07], [0.1, 0.07, 0.16], 12); } return o; }, []);
  const m = useMemo(() => { const x = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshStandardMaterial({ color: "#E8F8FF", roughness: 0.05, emissive: "#7FC8F0", emissiveIntensity: 0.35 }), 260); x.frustumCulled = false; return x; }, []);
  const d = new THREE.Object3D(); m.count = q.length;
  q.forEach((p, i) => { const f = (t * (0.25 + (i % 5) * 0.08) + i * 0.618) % 1; d.position.set(p[0], p[1] - f * 0.09, p[2]); d.scale.set(1, 1.35, 1).multiplyScalar(k * (0.5 + 0.8 * Math.sin(f * Math.PI))); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.instanceMatrix.needsUpdate = true;
  return <primitive object={m} />;
};
export const Rain: React.FC<{ t: number; u: number }> = ({ t, u }) => (
  <><Daylight area={12} top="#5F7F9F" mid="#8FA9BF" low="#C9D6DF" k={0.7} /><Lawn c="#6FA85A" clear={3} tuft={500} /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow><planeGeometry args={[6.4, 60]} /><Mat c="#8B97A6" rough={0.25} /></mesh><Home p={[-6.6, 0, -8]} ry={0.4} s={0.9} lit={0.6} /><RoundTree p={[5.6, 0, -6]} h={5} c="#4E9A4A" /><RoundTree p={[7.6, 0, -13]} h={6} c="#4E9A4A" />
    <Ghost p={[0.55, 0, 0]} ry={-0.2} pose={{ ...stand(t), lh: [0.5, 1.02, 0.3], rh: [-0.5, 1.02, 0.3], turn: -0.2, nod: 0.05 }} t={t} o={0.5 + 0.7 * smooth(u, 0.2, 1.2)} free={<Beads t={t} k={smooth(u, 0.1, 1.1)} />} />
    <Doll p={[-0.8, 0, 0.35]} ry={0.65} s={0.78} look={GIRL} pose={{ ...wow(t), rh: [-0.3, 1.15, 0.3], lh: [0.42, 1.42, 0.42] }} t={t} /><Umbrella p={[-1.06, 0.78, 0.68]} r={[0, 0, 0.06]} s={1.15} />
    <Falling t={t} n={340} v={10} box={[9, 7, 9]} slant={0.06} />
    {Array.from({ length: 40 }, (_, i) => { const q = (t * 1.7 + i * 0.618) % 1, a = i * 2.4; return <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[Math.cos(a) * (0.6 + (i % 7) * 0.4), 0.02, 1 + Math.sin(a) * (0.5 + (i % 5) * 0.6)]}><ringGeometry args={[0.16 * q, 0.16 * q + 0.014, 20]} /><meshBasicMaterial color="#EAF6FF" transparent opacity={0.8 * (1 - q)} /></mesh>; })}</>
);
/** 道を渡ろうとして、車がすぐ前をかすめる。 */
export const Road: React.FC<{ t: number; u: number }> = ({ t, u }) => { const x = lerp(9, -7.5, clamp01(u / 1.7)), j = ease(u, 0.62, 0.3), hop = Math.sin(clamp01((u - 0.62) / 0.55) * Math.PI) * 0.5; return (
  <><Daylight area={12} /><Clouds t={t} seed={5} /><Lawn c="#8CC46A" clear={7} /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow><planeGeometry args={[90, 5.6]} /><Mat c="#59606E" rough={1} /></mesh>{Array.from({ length: 7 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -2.4 + i * 0.8]} receiveShadow><planeGeometry args={[2.8, 0.45]} /><Mat c="#F4F6FA" rough={1} /></mesh>)}
    <Home p={[-4.4, 0, -9]} ry={0.2} /><Home p={[5, 0, -10]} ry={-0.3} wall="#DDEAF2" roof="#3E7FB8" /><RoundTree p={[0.8, 0, -7]} h={4.4} />
    <Ghost p={[0.1, hop, lerp(0.2, 1.7, j)]} ry={lerp(Math.PI, Math.PI * 0.6, j)} pose={u < 0.62 ? walk(t, 1.2) : { ...floaty(t) }} t={t} o={1.1} /><Car p={[x, 0.02, -0.75]} r={[0, -Math.PI / 2, 0]} c="#EF5B4C" spin={-x * 2.6} lights />
    {Array.from({ length: 16 }, (_, i) => <Box key={i} p={[x + 3 + ((i * 0.7) % 4), 0.3 + ((i * 0.37) % 1) * 1.4, -1.5 + (i % 4) * 0.5]} a={[1.7, 0.02, 0.02]} k={0.008} c="#fff" glow="#fff" gi={0.5} />)}{u > 0.7 ? [0, 1, 2, 3].map((i) => <Puff key={i} p={[x + 2.2 + i * 0.6, 0.35, -0.75]} s={1.1 + i * 0.3} c="#E6E9EF" o={0.55 - i * 0.1} />) : null}</>
); };
/** 夕方の公園で、考えこむ透明なパパ。k: 世界が消えて真っ暗に。 */
export const Dusk: React.FC<{ t: number; k: number; pose: Pose }> = ({ t, k, pose }) => {
  const f = 1 - k, mul = (c: string) => `#${new THREE.Color(c).multiplyScalar(f).getHexString()}`;
  return <><Daylight area={12} top={mul("#3E5CA8")} mid={mul("#E08A78")} low={mul("#FFD59A")} k={0.85 * f} /><Lawn c="#7DB25E" clear={3} /><RoundTree p={[-4.8, 0, -6]} h={4.8} c="#5C9A50" /><RoundTree p={[5.2, 0, -8]} h={5.4} c="#5C9A50" /><Home p={[2.6, 0, -13]} ry={-0.2} s={0.9} lit={0.7 * f} /><Bench p={[-2.2, 0, -1.8]} ry={0.4} /><Ghost p={[0, 0, 0]} pose={pose} t={t} o={1.15 - 0.45 * k} /></>;
};
export const think = (t: number): Pose => ({ ...stand(t), rh: [-0.12, 1.36, 0.36], lh: [0.14, 1.06, 0.32], tilt: 0.16, nod: 0.08, turn: 0.1, mouth: "flat", brow: 1.2 });
export const grope = (t: number): Pose => ({ ...stand(t), lh: [0.34 + Math.sin(t * 2.2) * 0.12, 1.34 + Math.sin(t * 3) * 0.08, 0.5], rh: [-0.34 + Math.sin(t * 2.2) * 0.12, 1.3 - Math.sin(t * 3) * 0.08, 0.5], turn: Math.sin(t * 1.7) * 0.5, mouth: "open", brow: 1.6 });

const RET = "#FF7A3A";
/** 目の断面の模型。film: 膜の見え方、thru: 光がつきぬける。 */
export const EyeCut: React.FC<{ t: number; u: number; clear?: boolean }> = ({ t, u, clear }) => {
  const R = 1.35, C: V3 = [0.45, -0.75, 0], src: V3 = [-1.4, 1.62, 0], dir = new THREE.Vector3(C[0] - src[0], C[1] - src[1], 0).normalize(), a = Math.atan2(dir.y, dir.x), n = new THREE.Vector3(-dir.y, dir.x, 0);
  const at = (s: number, h: number): V3 => [C[0] + dir.x * s + n.x * h, C[1] + dir.y * s + n.y * h, 0.05], L = clamp01(u / 0.9), hit = smooth(u, 0.8, 1.1);
  const rays = [-0.5, -0.25, 0, 0.25, 0.5].map((h) => [at(-3.0, h * 1.1), at(-R * 0.98, h * 0.92), at(R * 0.97, -h * 0.5), at(R + 2.6, -h * 1.7)]);
  return <><color attach="background" args={["#0F1D4A"]} /><hemisphereLight args={["#DCE8FF", "#3A4A8A", 1.5]} /><directionalLight position={[-4, 7, 9]} intensity={2.2} color="#FFF3DC" />{Array.from({ length: 13 }, (_, i) => <group key={i}><Box p={[(i - 6) * 1.2, 0, -3.2]} a={[0.015, 20, 0.015]} k={0.004} c="#2F4590" /><Box p={[0, (i - 6) * 1.2, -3.2]} a={[20, 0.015, 0.015]} k={0.004} c="#2F4590" /></group>)}
    <group position={src} rotation={[0, 0, 0.1]}><Ball s={[1.08, 1, 1]} a={0.42} c="#F2483A" rough={0.4} /><Rod a={[0, 0.36, 0]} b={[0.05, 0.6, 0]} r={0.03} c="#7A4B30" /><Ball p={[0.18, 0.56, 0]} r={[0, 0, 0.5]} s={[1.7, 0.6, 0.6]} a={0.1} c="#5DB04E" /></group>
    <group position={C} rotation={[0, 0, a]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><sphereGeometry args={[R, 64, 40, 0, 6.2832, Math.PI / 2, Math.PI / 2]} /><meshStandardMaterial color="#EAF3FF" side={THREE.DoubleSide} roughness={0.6} transparent opacity={clear ? 0.22 : 1} depthWrite={!clear} /></mesh>
      <mesh><torusGeometry args={[R, 0.075, 14, 90, Math.PI * 1.66]} /><Mat c="#FFFFFF" o={clear ? 0.35 : 1} /></mesh><mesh rotation={[0, 0, Math.PI * 1.02]} position={[0, 0, 0]}><torusGeometry args={[R, 0.01, 8, 20, 0.2]} /><Mat c="#BFE6FF" /></mesh>
      <mesh rotation={[0, 0, -0.92]} position={[-0.02, 0, 0.04]}><torusGeometry args={[R - 0.13, 0.075, 14, 60, 1.84]} />{clear ? <meshStandardMaterial color="#CFF3FF" transparent opacity={0.28 + 0.08 * Math.sin(t * 5)} depthWrite={false} /> : <Mat c={RET} glow="#FF5A1A" gi={0.4 + 1.1 * hit * (0.75 + 0.25 * Math.sin(t * 9))} />}</mesh>
      <Ball p={[-R * 0.84, 0, 0]} s={[0.42, 1, 0.6]} a={0.42} c="#9FE0FF" rough={0.1} glow="#4FB0F0" gi={0.35} />{[-1, 1].map((d) => <Rod key={d} a={[-R * 0.92, d * 0.42, 0.06]} b={[-R * 0.7, d * 0.98, 0.06]} r={0.075} c="#6B4630" />)}
    </group>
    {rays.map((r, i) => { const seg = (p: V3, q: V3, s: number) => s <= 0 ? null : <Rod a={p} b={[lerp(p[0], q[0], s), lerp(p[1], q[1], s), lerp(p[2], q[2], s)]} r={0.028} c="#FFE27A" glow="#FFC93A" gi={1.4} />; return <group key={i}>{seg(r[0], r[1], clamp01(L * 2))}{seg(r[1], r[2], clamp01(L * 2 - 1))}{clear ? seg(r[2], r[3], clamp01((u - 0.9) / 0.5)) : null}</group>; })}
    {clear ? null : <Halo p={at(R * 0.85, 0)} s={1.5 * hit} c="#FFB04A" o={0.65 * hit} />}</>;
};
/** 目の膜の先（名札用）。 */
export const FILM: V3 = [1.62, -1.0, 0.1];
/** 空中に浮かぶ2つの膜。 */
export const TwoFilms: React.FC<{ t: number; u: number }> = ({ t, u }) => { const k = ease(u, 0.6, 0.35); return (
  <Street t={t}><Ghost p={[0.4, 0, 0.3]} ry={-0.12} pose={{ ...stand(t), turn: Math.sin(t * 1.6) * 0.3, rh: [-0.42, 1.5 + Math.sin(t * 7) * 0.08, 0.3] }} t={t} o={1.3} hold={null} />
    <group position={[0.4, 1.66, 0.3]} rotation={[0, -0.12 + Math.sin(t * 1.6) * 0.3, 0]} scale={k}>{[-1, 1].map((d) => <group key={d} position={[d * 0.115, 0.01, 0.2]}><mesh rotation={[Math.PI / 2, 0, 0]} castShadow><sphereGeometry args={[0.092, 28, 16, 0, 6.2832, Math.PI * 0.5, Math.PI * 0.5]} /><meshStandardMaterial color={RET} emissive="#FF5A1A" emissiveIntensity={0.5} side={THREE.DoubleSide} /></mesh>{[0, 1, 2, 3, 4].map((i) => <Rod key={i} a={[0, 0, -0.082]} b={[Math.cos(i * 1.257) * 0.07, Math.sin(i * 1.257) * 0.07, -0.045]} r={0.004} c="#B8261A" />)}</group>)}</group>
    <Doll p={[-0.72, 0, 0.3]} ry={0.8} s={0.78} look={GIRL} pose={{ ...wow(t), rh: [-0.33, 1.32, 0.22], lh: [0.33, 1.32, 0.22] }} t={t} /><Dog p={[-0.2, 0, 1.0]} ry={2.9} t={t} alert={1} /></Street>
); };
/** 葉の上のグラスフロッグ。sleep: 血をかくす度合い。 */
export const Frog: React.FC<{ t: number; sleep: number }> = ({ t, sleep }) => {
  const N = 90, dots = useMemo(() => { const R = rand(4); return Array.from({ length: N }, () => { const a = R() * 6.283, r = Math.sqrt(R()); return { p: [Math.cos(a) * r * 0.62, 0.42 + (R() - 0.5) * 0.36, Math.sin(a) * r * 0.75] as V3, k: R() * 6, stay: R() < 0.1 }; }); }, []);
  const br = 1 + Math.sin(t * 3) * 0.02, sk = `#${new THREE.Color("#8FDC4A").lerp(new THREE.Color("#BDF08A"), sleep).getHexString()}`, op = 0.66 - 0.3 * sleep;
  const G: React.FC<{ p?: V3; r?: V3; s?: V3 | number; a: number; o?: number }> = ({ p, r, s, a, o = op }) => <mesh position={p} rotation={r} scale={s} renderOrder={4}><sphereGeometry args={[a, 32, 24]} /><meshStandardMaterial color={sk} transparent opacity={o} roughness={0.12} depthWrite={false} emissive="#4FA030" emissiveIntensity={0.25} /></mesh>;
  return <><SkyDome top="#0B2A2A" mid="#12403A" low="#1D5A48" /><hemisphereLight args={["#CFFFE0", "#1E4A38", 1.3]} /><directionalLight position={[4, 8, 6]} intensity={2.4} color="#E8FFD8" castShadow shadow-mapSize={[1024, 1024]} />
    {Array.from({ length: 16 }, (_, i) => { const a = i * 2.4; return <mesh key={i} position={[Math.cos(a) * (3 + (i % 4)), 1 + Math.sin(a) * 4, -4 - (i % 5)]} rotation={[0.3, 0.2, a]} scale={[0.7, 2.6, 0.12]}><sphereGeometry args={[1, 20, 14]} /><Mat c={["#1F6A44", "#2A7D4E", "#17553A"][i % 3]} /></mesh>; })}
    <group rotation={[0.42, 0, 0.05]} position={[0, -0.35, 0]}><mesh scale={[2.0, 0.09, 3.1]} receiveShadow><sphereGeometry args={[1, 48, 24]} /><Mat c="#3FA04E" rough={0.5} /></mesh><Rod a={[0, 0.09, -2.9]} b={[0, 0.09, 2.9]} r={0.035} c="#7FCB6E" />{Array.from({ length: 10 }, (_, i) => [-1, 1].map((d) => <Rod key={`${i}${d}`} a={[0, 0.09, -2.2 + i * 0.5]} b={[d * 1.35, 0.055, -1.7 + i * 0.5]} r={0.016} c="#6FBE62" />))}
      <group position={[0, 0.06, 0.2]} scale={1.18}>
        {/* 中の臓器 */}<Ball p={[0.02, 0.44, 0.42]} s={1 + 0.12 * Math.sin(t * 8) * (1 - 0.6 * sleep)} a={0.1} c="#E8303A" glow="#C01020" gi={0.3} /><Ball p={[0, 0.4, 0.08]} s={[1.25, 0.8, 0.9]} a={0.2 + 0.05 * sleep} c={`#${new THREE.Color("#F4F6EC").lerp(new THREE.Color("#C8202C"), sleep * 0.85).getHexString()}`} /><Ball p={[0.1, 0.36, -0.32]} s={[1.2, 0.7, 1]} a={0.19} c="#EEF3E0" />
        {dots.map((e, i) => { const k = e.stay ? 0 : smooth(sleep, 0.02 * (i % 20), 0.6 + 0.02 * (i % 20)), w = 1 - k, p: V3 = [lerp(e.p[0] + Math.sin(t * 3 + e.k) * 0.05, 0, k), lerp(e.p[1], 0.4, k), lerp(e.p[2] + Math.cos(t * 3 + e.k) * 0.05, 0.08, k)]; return w > 0.02 ? <Ball key={i} p={p} a={0.026} c="#F02A34" glow="#D01020" gi={0.5} seg={8} /> : null; })}
        <G p={[0, 0.42, -0.05]} s={[1, 0.62 * br, 1.25]} a={0.72} /><G p={[0, 0.52, 0.72]} s={[1.1, 0.68, 0.85]} a={0.56} />
        {[-1, 1].map((d) => <group key={d}><Ball p={[d * 0.36, 0.86, 0.82]} a={0.2} c="#F2C84A" rough={0.2} />{sleep > 0.5 ? <mesh position={[d * 0.36, 0.86, 0.82]} rotation={[0.35, 0, 0]}><sphereGeometry args={[0.212, 24, 16]} /><Mat c="#9ADB62" /></mesh> : <Ball p={[d * 0.4, 0.89, 0.97]} s={[1, 0.62, 0.5]} a={0.09} c="#151515" />}
          <G p={[d * 0.78, 0.3, -0.42]} r={[0, d * 0.5, 0]} s={[0.62, 0.55, 1.35]} a={0.42} /><G p={[d * 0.98, 0.14, 0.02]} r={[0, d * -0.3, 0]} s={[0.4, 0.35, 1.3]} a={0.4} /><G p={[d * 0.66, 0.22, 0.72]} r={[0, d * 0.6, 0]} s={[0.36, 0.5, 1]} a={0.36} />{[0, 1, 2, 3].map((j) => <group key={j}><G p={[d * (0.72 + j * 0.1), 0.1, 1.14 - j * 0.07]} a={0.065} o={0.85} /><G p={[d * (0.86 + j * 0.1), 0.1, 0.62 - j * 0.05]} a={0.06} o={0.85} /></group>)}</group>)}
        <mesh position={[0, 0.43, 1.17]} rotation={[0.25, 0, Math.PI]}><torusGeometry args={[0.22, 0.012, 8, 24, Math.PI]} /><Mat c="#4E8A2E" /></mesh>
        {sleep > 0.6 ? [0, 1].map((i) => { const q = (t * 0.45 + i / 2) % 1; return <Ball key={i} p={[0.55 + q * 0.4, 1.0 + q * 0.7, 0.9]} s={0.4 + q} a={0.07} c="#E8FBFF" />; }) : null}
      </group></group></>;
};
/** 研究室のマウス。k: 背中がすける度合い。 */
export const Mouse: React.FC<{ t: number; u: number }> = ({ t, u }) => { const k = smooth(u, 0.75, 1.6), dye = clamp01((u - 0.2) / 0.45); return (
  <><color attach="background" args={["#DCE8F2"]} /><hemisphereLight args={["#fff", "#A9B7C8", 1.6]} /><directionalLight position={[-4, 8, 7]} intensity={2.1} color="#FFF3DC" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-normalBias={0.03} /><Box p={[0, 2, -4]} a={[14, 12, 0.2]} k={0.02} c="#EAF2F8" /><Box p={[0, -0.2, 0]} a={[14, 0.4, 7]} k={0.05} c="#F7F9FC" />
    {[[-1.9, "#7FD0F0", 0.7], [-2.6, "#F2A0B8", 1.0], [2.3, "#9BE09A", 0.8]].map(([x, c, h]) => <group key={String(x)} position={[x as number, 0, -2]}><mesh position={[0, 0.45, 0]}><coneGeometry args={[0.45, 0.9, 28]} /><Mat c={c as string} rough={0.15} /></mesh><mesh position={[0, 0.95, 0]}><cylinderGeometry args={[0.11, 0.11, 0.4 * (h as number), 20]} /><Mat c="#EAF6FC" rough={0.1} /></mesh></group>)}
    <group position={[0, 0, 0.2]} rotation={[0, -0.5, 0]}><Ball p={[0, 0.62, 0]} s={[1.0, 0.86 + Math.sin(t * 9) * 0.012, 1.35]} a={0.7} c="#FBFBFD" />
      {k > 0.01 ? <group position={[0.36, 0.86, 0.12]} rotation={[-0.35, 0.75, 0]} scale={[k, k, 1]}><mesh position={[0, 0, 0.37]}><circleGeometry args={[0.38, 40]} /><meshStandardMaterial color="#F7C9A8" roughness={0.15} /></mesh><Ball p={[-0.08, 0.1, 0.37]} s={[1.3, 0.9, 0.35]} a={0.13} c="#B0303A" /><Ball p={[0.13, 0.0, 0.37]} s={[1, 1.2, 0.35]} a={0.09} c="#F2A0A8" />{Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[-0.14 + i * 0.065, -0.14 + (i % 2) * 0.05, 0.38]}><torusGeometry args={[0.05, 0.022, 8, 18]} /><Mat c="#F6B7A0" /></mesh>)}<mesh position={[0, 0, 0.42]}><torusGeometry args={[0.38, 0.03, 10, 44]} /><Mat c="#F2B63A" /></mesh></group> : null}
      <group position={[0, 0.72, 0.98]} rotation={[0.1 + Math.sin(t * 6) * 0.03, 0.25, 0]}><Ball s={[0.95, 0.9, 1.15]} a={0.44} c="#FBFBFD" /><Ball p={[0, -0.05, 0.5]} a={0.065} c="#F2909C" />{[-1, 1].map((d) => <group key={d}><Ball p={[d * 0.32, 0.38, -0.08]} s={[1, 1, 0.35]} a={0.24} c="#F9C9CE" /><Ball p={[d * 0.21, 0.1, 0.38]} a={0.06} c="#1A1210" rough={0.2} />{[0, 1, 2].map((j) => <Rod key={j} a={[d * 0.1, -0.05, 0.46]} b={[d * 0.46, -0.1 + j * 0.08 + Math.sin(t * 18) * 0.01, 0.5]} r={0.006} c="#8A93A3" />)}</group>)}</group>
      {[-1, 1].map((d) => <group key={d}><Ball p={[d * 0.34, 0.06, 0.72]} s={[1, 0.6, 1.4]} a={0.1} c="#F9C9CE" /><Ball p={[d * 0.46, 0.08, -0.3]} s={[1, 0.6, 1.8]} a={0.13} c="#F9C9CE" /></group>)}{Array.from({ length: 9 }, (_, i) => <Ball key={i} p={[Math.sin(i * 0.5 + t) * 0.08 * i * 0.4, 0.16 + i * 0.012, -0.9 - i * 0.13]} a={0.055 - i * 0.004} c="#F2A9B0" />)}</group>
    <group position={[0.75, 2.05 + (1 - smooth(u, 0, 0.3)) * 1.2, 0.45]} rotation={[0, 0, -0.28]}><mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.09, 0.09, 0.7, 20]} /><meshStandardMaterial color="#F7C62E" roughness={0.1} transparent opacity={0.9} /></mesh><mesh position={[0, -0.02, 0]}><cylinderGeometry args={[0.07, 0.022, 0.34, 16]} /><Mat c="#EAF6FC" rough={0.1} /></mesh><Ball p={[0, 1.0, 0]} s={[1, 1.4, 1]} a={0.17} c="#E8604A" /></group>
    {dye > 0 && dye < 1 ? <Ball p={[0.68, lerp(1.8, 1.25, dye * dye), 0.5]} s={[1, 1.4, 1]} a={0.06} c="#F7C62E" /> : null}</>
); };
/** 虹の出た丘。もとにもどったパパ。 */
export const Rainbow: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { o: { value: 0 } }, vertexShader: "varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "uniform float o; varying vec2 q; void main(){ float r = (length(q)-1.)/.14; vec3 c = clamp(abs(mod(r*4.4+vec3(4.6,2.6,.6),6.)-3.)-1.,0.,1.); gl_FragColor = vec4(mix(c,vec3(1.),.18), o*smoothstep(0.,.16,r)*smoothstep(1.,.84,r)); }" }), []);
  m.uniforms.o.value = 0.72 * k;
  return <><Daylight area={12} /><Clouds t={t} seed={4} y={52} n={5} /><mesh material={m} position={[4, -8, -120]} scale={52}><ringGeometry args={[1, 1.14, 120, 2]} /></mesh><Lawn clear={3.2} c="#8CCB68" /><RoundTree p={[-5.2, 0, -7]} h={4.8} sway={Math.sin(t) * 0.012} /><RoundTree p={[6, 0, -9]} h={5.4} /><Home p={[4.6, 0, -13]} ry={-0.3} s={0.85} />
    <Doll p={[-0.68, 0, 0.3]} ry={Math.PI + 0.35} s={0.78} look={GIRL} pose={{ ...stand(t), lh: [0.4, 1.72 + Math.sin(t * 3) * 0.05, 0.4], nod: -0.25, turn: 0.25, mouth: "open" }} t={t} /><Doll p={[0.62, 0, 0.1]} ry={Math.PI - 0.5} look={PAPA} pose={{ ...stand(t, 2), rh: [-0.3, 1.52, 0.36], nod: -0.2, turn: -0.35 }} t={t + 1} /><Dog p={[0.05, 0, 0.95]} ry={2.7} t={t} /></>;
};
