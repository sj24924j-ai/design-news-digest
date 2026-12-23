import { useMemo } from "react";
import * as THREE from "three";
import { Earth, useTextures } from "../moon/globe";
import { GIRL, PAPA } from "../gravity3d/world";
import { EARTH_TEX, facing } from "../../toy/globe";
import { Ball, Box, Dog, Doll, Halo, Mat, Puff, Rod, SkyDome, Stage, Stars, mixV, stand, type Pose, type V3 } from "../../toy/kit";
import { Berg, Crag, Palm, Sea } from "../../toy/sea";
import { Bench, Clouds, Daylight, Home, RoundTree, Tower } from "../../toy/town";
import { clamp01 } from "../kit";
import { lerp, rand, smooth } from "../util";
import { RingAround, RingShade, SkyLine, SkyRing, sunFrom } from "./ring";

type Cam = { pos: V3; look: V3; fov: number };
const point = (t: number, k = 0): Pose => ({ ...stand(t, k), lh: [0.4, 1.72 + Math.sin(t * 3) * 0.04, 0.42], nod: -0.42, turn: 0.1, mouth: "open", eyes: 1.35 });
const gaze = (t: number, k = 0): Pose => ({ ...stand(t, k), nod: -0.42 + Math.sin(t * 0.9 + k) * 0.03, turn: Math.sin(t * 0.7 + k) * 0.12, mouth: "open", eyes: 1.3 });
/** 空を見上げる3人。back: うしろ姿。 */
export const Fam: React.FC<{ t: number; p?: V3; back?: boolean; s?: number }> = ({ t, p = [0, 0, 0], back, s = 1 }) => { const r = back ? Math.PI : 0; return (
  <group position={p} scale={s}><Doll p={[-0.62, 0, 0.2]} ry={r + 0.12} s={0.78} look={GIRL} pose={point(t)} t={t} /><Doll p={[0.62, 0, 0]} ry={r - 0.12} look={PAPA} pose={gaze(t, 2)} t={t + 1} /><Dog p={[0.02, 0, 0.65]} ry={r} t={t} alert={0.5} /></group>
); };

/** 宇宙から見た地球と輪。 */
export const Globe: React.FC<{ c: Cam; t: number; sun: V3; lon: number; grow?: number; op?: number; melt?: number; rock?: number; shade?: number; bright?: number; children?: React.ReactNode; ringBright?: number }> = ({ c, t, sun, lon, grow = 1, op = 1, melt = 0, rock = 0, shade = 0, bright = 1.12, ringBright = 1.05, children }) => {
  const tex = useTextures(EARTH_TEX);
  if (!tex) return null;
  return <Stage {...c}><hemisphereLight args={["#AFC4FF", "#2A3560", 0.7]} /><directionalLight position={sun.map((x) => x * 40) as V3} intensity={3.2} color="#FFF6E2" /><Stars n={1700} full size={4} /><Earth tex={tex} pos={[0, 0, 0]} r={2} tilt={0} spin={facing(lon)} drift={0.4} sun={sun} bright={bright} />{grow > 0 ? <><RingAround R={2} sun={sun} grow={grow} op={op} melt={melt} rock={rock} bright={ringBright} t={t} />{shade > 0 ? <RingShade R={2} sun={sun} op={shade} /> : null}</> : null}{children}</Stage>;
};
/** 土星。 */
export const Saturn: React.FC<{ t: number }> = ({ t }) => {
  const m = useMemo(() => { const c = document.createElement("canvas"); c.width = 4; c.height = 256; const g = c.getContext("2d")!, R = rand(5), G = g.createLinearGradient(0, 0, 0, 256), P = ["#A98F62", "#C9AC78", "#E9CF9C", "#D8B982", "#F2DDB0", "#E2C48E", "#F6E6C0", "#DDBE88", "#EBD3A2", "#C8AA76", "#AE9468"]; P.forEach((x, i) => G.addColorStop(i / (P.length - 1), x)); g.fillStyle = G; g.fillRect(0, 0, 4, 256); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${R() > 0.5 ? "255,246,220" : "120,90,50"},${0.05 + R() * 0.12})`; g.fillRect(0, R() * 256, 4, 1 + R() * 5); } const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return x; }, []);
  const sun: V3 = [0.55, 0.32, 0.8];
  return <><Stars n={1700} full size={4} /><ambientLight intensity={0.14} /><directionalLight position={[22, 13, 32]} intensity={3.4} color="#FFF4DC" /><group rotation={[0.1, 0, 0.32]}><mesh scale={[2, 1.82, 2]} rotation={[0, t * 0.1, 0]}><sphereGeometry args={[1, 64, 48]} /><meshStandardMaterial map={m} roughness={0.95} /></mesh><RingAround R={2} sun={sun} bright={1.05} t={0} /></group></>;
};

/** 赤道の砂浜。輪は真上の1本の線。 */
export const Equator: React.FC<{ t: number; glow: number }> = ({ t, glow }) => (
  <><Daylight area={11} top="#1F5FB8" mid="#5AA8EA" low="#CFEBFA" /><Clouds t={t} seed={12} y={44} n={4} /><SkyLine glow={glow} />
    <mesh rotation={[-Math.PI / 2 + 0.05, 0, 0]} position={[0, -0.2, 0]} receiveShadow><planeGeometry args={[90, 30]} /><Mat c="#F6E2B0" rough={1} /></mesh><Sea t={t} y={0.02} at={[0, -210]} size={400} amp={0.12} freq={0.7} seg={120} c="#1FB0DC" /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, -9.6]}><planeGeometry args={[90, 0.5 + 0.2 * Math.sin(t * 1.6)]} /><meshBasicMaterial color="#fff" transparent opacity={0.85} /></mesh>
    <Palm p={[-3.0, -0.1, -2.6]} h={5.6} t={t} lean={0.12} /><Palm p={[3.4, -0.1, -3.4]} h={6.4} t={t + 2} lean={-0.14} /><Palm p={[5.6, -0.1, -6]} h={5.2} t={t + 1} lean={-0.05} />
    <Fam t={t} p={[0, -0.12, 0.6]} back /></>
);
const Grass: React.FC<{ c?: string; r?: number }> = ({ c = "#79BE58" }) => <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow><planeGeometry args={[900, 900]} /><Mat c={c} rough={1} /></mesh>;
const TOWN = Array.from({ length: 15 }, (_, i) => ({ x: (i - 7) * 12 + ((i * 37) % 7) - 3, z: -78 - ((i * 53) % 26), f: 3 + ((i * 29) % 7) }));
const Skyline: React.FC<{ lit?: number; wall?: string }> = ({ lit = 0, wall }) => <>{TOWN.map((b, i) => <Tower key={i} p={[b.x, 0, b.z]} floors={b.f} cols={3} wall={wall ?? ["#F1E3CF", "#DDE7EE", "#E9D8D0"][i % 3]} seed={i + 3} lit={lit} />)}</>;
/** 日本の丘。昼の空に輪のアーチ。 */
export const Arch: React.FC<{ t: number; op: number }> = ({ t, op }) => (
  <><Daylight area={11} top="#1B57B0" mid="#4E9CE4" low="#C9E6F8" /><SkyRing lat={35.7} sun={sunFrom(35.7, 1.5, 8)} op={op * 0.92} bright={1.25} /><Clouds t={t} seed={21} y={30} n={5} />
    <Grass /><Skyline /><RoundTree p={[-5.6, 0, -7]} h={4.6} sway={Math.sin(t) * 0.01} /><RoundTree p={[6.4, 0, -10]} h={5.4} /><Bench p={[2.9, 0, -1.6]} ry={Math.PI} /><Fam t={t} p={[-0.2, 0, 0]} back /></>
);
/** シロクマ。頭が +z。 */
const Bear: React.FC<{ p: V3; ry?: number; s?: number; t: number; k?: number }> = ({ p, ry = 0, s = 1, t, k = 0 }) => { const n = Math.sin(t * 0.9 + k), c = "#FBF8F0"; return (
  <group position={p} rotation={[0, ry, 0]} scale={s}><Ball p={[0, 0.98, -0.15]} s={[0.85, 0.88, 1.35]} a={0.78} c={c} /><group position={[0, 1.35, 0.95]} rotation={[-0.32 + 0.08 * n, n * 0.5, 0]}><Ball p={[0, 0, -0.1]} a={0.42} c={c} /><Ball p={[0, 0.14, 0.25]} s={[1, 0.95, 1]} a={0.4} c={c} /><Ball p={[0, 0.02, 0.6]} s={[0.85, 0.75, 1.1]} a={0.21} c="#FFFDF8" /><Ball p={[0, 0.09, 0.82]} a={0.07} c="#22222C" />{[-1, 1].map((d) => <group key={d}><Ball p={[d * 0.29, 0.48, 0.12]} a={0.12} c={c} /><Ball p={[d * 0.16, 0.24, 0.6]} a={0.052} c="#14141C" /></group>)}</group>
    {[-1, 1].map((d) => [0.55, -0.78].map((z) => <group key={`${d}${z}`}><Rod a={[d * 0.36, 0.8, z]} b={[d * 0.38, 0.14, z]} r={0.23} c={c} /><Ball p={[d * 0.38, 0.12, z + 0.1]} s={[1, 0.6, 1.25]} a={0.23} c={c} /></group>))}<Ball p={[0, 1.15, -1.2]} a={0.13} c={c} /></group>
); };
/** 北極。輪は見えない。 */
export const Pole: React.FC<{ t: number }> = ({ t }) => (
  <><Daylight area={11} top="#3E8FE0" mid="#92CBF5" low="#EAF6FD" k={0.95} /><Clouds t={t} seed={9} y={42} /><Sea t={t} y={-0.35} at={[0, -150]} size={400} amp={0.1} c="#2E8FD2" seg={100} />
    {([[0, -0.35, 1, 7.5, 5], [-9, -0.4, -9, 5, 3.4], [8.5, -0.4, -11, 6, 4], [-3, -0.4, -21, 8, 4], [13, -0.4, -27, 8, 5]] as const).map(([x, y, z, w, d], i) => <mesh key={i} position={[x, y, z]} scale={[w, 0.7, d]} castShadow receiveShadow><cylinderGeometry args={[1, 0.94, 1, 11]} /><Mat c="#F7FBFF" rough={0.95} flat /></mesh>)}
    <Berg p={[-8, -0.3, -25]} s={2.4} t={t} seed={4} /><Berg p={[10, -0.3, -34]} s={3.4} t={t} seed={7} /><Bear p={[-0.55, 0, 0.6]} ry={0.35} s={1.25} t={t} /><Bear p={[1.75, 0, 1.5]} ry={-0.55} s={0.62} t={t} k={2} />
    {[0, 1, 2].map((i) => <Puff key={i} p={[-0.2 + i * 0.1, 2.05 + ((t * 0.4 + i / 3) % 1) * 0.5, 2.2]} s={0.5} c="#fff" o={0.35 * (1 - ((t * 0.4 + i / 3) % 1))} />)}</>
);

const NightSky: React.FC<{ glow: number }> = ({ glow }) => (
  <><SkyDome top="#0B1740" mid="#1B3270" low="#41609F" /><Stars n={700} size={3.6} o={0.55} /><hemisphereLight args={["#B9CCFF", "#33507A", 0.9 + 0.7 * glow]} /><directionalLight position={[-3, 26, -14]} intensity={0.8 + 1.5 * glow} color="#FFF3D8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-bias={-0.0006} shadow-normalBias={0.03} /><directionalLight position={[3, 5, 12]} intensity={0.55} color="#9FBEFF" /></>
);
/** 夜の丘。h: 真夜中からの時間。 */
export const NightHill: React.FC<{ t: number; h: number; home?: boolean; dec?: number; op?: number }> = ({ t, h, home, dec = 3, op = 1 }) => (
  <><NightSky glow={op} /><SkyRing lat={35.7} sun={sunFrom(35.7, 12 + h, dec)} bright={1.35} op={op} /><Grass c="#4E8A55" /><Skyline lit={0.6} wall="#8E9CC4" />
    <RoundTree p={[-5.6, 0, -7]} h={4.6} c="#3F7F55" sway={Math.sin(t) * 0.01} /><RoundTree p={[6.4, 0, -10]} h={5.4} c="#3A7650" />{home ? <Home p={[7.4, 0, -4.6]} ry={-0.5} s={0.8} /> : <Bench p={[2.9, 0, -1.6]} ry={Math.PI} />}<Fam t={t} p={[-0.2, 0, 0]} back />
    {Array.from({ length: 14 }, (_, i) => <Halo key={i} p={[Math.sin(i * 2.4) * 5, 0.5 + Math.sin(t * 0.8 + i * 1.7) * 0.4 + (i % 3) * 0.3, -2 - (i % 5)]} s={0.3} c="#D8FF7A" o={0.5 + 0.5 * Math.sin(t * 2.2 + i * 2)} />)}</>
);
/** 冬の町。lit: 日ざし(1→0.3)。sun: 太陽を見せる。 */
export const Winter: React.FC<{ t: number; lit: number; sky?: boolean }> = ({ t, lit, sky }) => {
  const S = sunFrom(35.7, 0.0, -23.4), p = S.map((x) => x * 420) as V3, k = 0.42 + 0.58 * lit;
  const mul = (c: string) => `#${new THREE.Color(c).multiplyScalar(0.35 + 0.65 * lit).getHexString()}`;
  return <><Daylight area={12} top={mul("#4C86C8")} mid={mul("#93BCE4")} low={mul("#E3EEF8")} k={k} />{sky ? <><Halo p={p} s={210 * (0.4 + 0.6 * lit)} c="#FFF0C4" o={0.95 * lit} /><Halo p={p} s={62} c="#FFFBEA" o={0.55 + 0.45 * lit} /><SkyRing lat={35.7} sun={S} op={0.95 * (1 - smooth(lit, 0.4, 1)) + 0.12} bright={0.62} /></> : <Clouds t={t} seed={8} y={34} n={6} />}
    <Grass c="#F1F6FB" /><Skyline wall="#DCE6F0" /><Home p={[-6.2, 0, -7]} ry={0.5} s={0.85} /><mesh position={[-6.2, 3.9, -7]} scale={[3.4, 0.5, 2.6]}><sphereGeometry args={[1, 24, 16]} /><Mat c="#FBFDFF" rough={1} /></mesh>
    {([[5.4, -6, 4.2], [8.4, -11, 5], [-10.5, -13, 5]] as const).map(([x, z, h], i) => <group key={i} position={[x, 0, z]}><Rod a={[0, 0, 0]} b={[0, h * 0.55, 0]} r={0.16} r2={0.07} c="#7A5C44" />{Array.from({ length: 9 }, (_, j) => { const a = j * 2.4, y = h * (0.35 + j * 0.05), l = h * (0.34 - j * 0.02); return <Rod key={j} a={[0, y, 0]} b={[Math.cos(a) * l, y + l * 0.75, Math.sin(a) * l]} r={0.055} r2={0.02} c="#7A5C44" />; })}</group>)}
    <Snowman p={[2.5, 0, 0.2]} /><Bundled t={t} back={sky} />
    {Array.from({ length: 70 }, (_, i) => { const y = 7 - ((i * 0.618 * 7 + t * (0.8 + (i % 5) * 0.12)) % 7.5), a = i * 2.4; return <Ball key={i} p={[Math.sin(a) * (1 + (i % 9) * 0.7) + Math.sin(t + i) * 0.3, y, Math.cos(a) * 2.8 + 0.4]} a={0.035 + (i % 3) * 0.014} c="#fff" seg={6} />; })}</>;
};
const Snowman: React.FC<{ p: V3 }> = ({ p }) => <group position={p}><Ball p={[0, 0.45, 0]} a={0.52} c="#FBFDFF" /><Ball p={[0, 1.15, 0]} a={0.36} c="#FBFDFF" />{[-1, 1].map((d) => <Ball key={d} p={[d * 0.12, 1.22, 0.33]} a={0.04} c="#22222C" />)}<Rod a={[0, 1.13, 0.34]} b={[0, 1.1, 0.62]} r={0.05} r2={0.01} c="#FF8A3A" /><mesh position={[0, 1.5, 0]}><cylinderGeometry args={[0.2, 0.26, 0.26, 20]} /><Mat c="#EF5B4C" /></mesh></group>;
/** マフラーをして、寒がる3人。 */
const Bundled: React.FC<{ t: number; back?: boolean }> = ({ t, back }) => { const r = back ? Math.PI : 0, sh = Math.sin(t * 34) * 0.012, po = (k: number): Pose => ({ ...stand(t, k), lh: [0.2, 1.05 + sh, 0.34], rh: [-0.2, 1.05 - sh, 0.34], nod: back ? -0.3 : 0.05, mouth: "flat", brow: 1.5, eyes: 1.1 }); return (
  <group position={[-0.2 + sh, 0, 0.6]}>{([[-0.62, 0.2, 0.78, GIRL, "#F2583E", 0], [0.62, 0, 1, PAPA, "#3E7FF0", 2]] as const).map(([x, z, s, l, c, k]) => <group key={x} position={[x, 0, z]} rotation={[0, r, 0]} scale={s}><Doll p={[0, 0, 0]} look={l} pose={po(k)} t={t + k} /><mesh position={[0, 1.31, 0.02]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.2, 0.085, 12, 28]} /><Mat c={c} /></mesh><Box p={[0.12, 1.08, 0.24]} r={[0.1, 0, -0.1]} a={[0.13, 0.4, 0.06]} k={0.03} c={c} /></group>)}<Dog p={[0.02, 0, 0.65]} ry={r} t={t} alert={0} />
    {back ? null : [0, 1].map((i) => { const q = (t * 0.6 + i * 0.5) % 1; return <Puff key={i} p={[i ? 0.62 : -0.62, (i ? 1.6 : 1.24) + q * 0.15, 0.5 + q * 0.5]} s={0.3 + q * 0.5} c="#fff" o={0.6 * (1 - q)} />; })}</group>
); };

/** ロケット。高さ約 9。 */
const Rocket: React.FC<{ p: V3; r?: V3; s?: number; t: number; fire?: number }> = ({ p, r = [0, 0, 0], s = 1, t, fire = 1 }) => (
  <group position={p} rotation={r} scale={s}><Rod a={[0, 0.9, 0]} b={[0, 6.6, 0]} r={0.72} c="#F7F9FC" /><mesh position={[0, 6.45, 0]} castShadow scale={[1, 1.9, 1]}><sphereGeometry args={[0.72, 28, 18, 0, 6.2832, 0, Math.PI / 2]} /><Mat c="#EF5B4C" /></mesh>{[2.2, 4.4].map((y) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.735, 0.735, 0.24, 30]} /><Mat c="#EF5B4C" /></mesh>)}<Ball p={[0, 5.4, 0.62]} s={[1, 1, 0.4]} a={0.26} c="#5FC8F2" glow="#3FA0E0" gi={0.4} />
    {[-1, 1].map((d) => <group key={d}><Rod a={[d * 0.98, 0.7, 0]} b={[d * 0.98, 3.6, 0]} r={0.32} c="#E3E9F2" /><mesh position={[d * 0.98, 3.75, 0]}><coneGeometry args={[0.32, 0.8, 20]} /><Mat c="#EF5B4C" /></mesh></group>)}<mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.4, 0.56, 0.6, 24]} /><Mat c="#4A5568" /></mesh>
    {fire > 0 ? [-0.98, 0, 0.98].map((x, i) => { const l = (2.6 + Math.sin(t * 50 + i * 2) * 0.35) * fire * (x ? 0.8 : 1.15); return <group key={x} position={[x, -0.1, 0]}><mesh position={[0, -l / 2, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[x ? 0.26 : 0.42, l, 18, 1, true]} /><meshBasicMaterial color="#FFB23A" transparent opacity={0.9} /></mesh><mesh position={[0, -l * 0.3, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[x ? 0.14 : 0.24, l * 0.6, 14, 1, true]} /><meshBasicMaterial color="#FFF6D0" /></mesh><Halo p={[0, -l * 0.35, 0.3]} s={2.6} c="#FFB04A" o={0.8} /></group>; }) : null}</group>
);
export const Launch: React.FC<{ t: number; u: number }> = ({ t, u }) => { const y = 0.9 + Math.max(0, u - 0.15) ** 2 * 5; return (
  <><Daylight area={14} at={[0, 4, 0]} top="#1B57B0" mid="#4E9CE4" low="#C9E6F8" /><SkyRing lat={30.4} sun={sunFrom(30.4, 1.5, 8)} op={0.92} bright={1.25} /><Grass c="#8CBF6A" /><Sea t={t} y={0.05} at={[0, -230]} size={380} amp={0.1} c="#2E93D6" seg={60} />
    <Box p={[0, 0.3, 0]} a={[6, 0.6, 6]} k={0.15} c="#C9CDD4" /><group position={[2.6, 0, -0.6]}>{[-0.5, 0.5].map((x) => <Rod key={x} a={[x, 0.5, 0]} b={[x, 9.4, 0]} r={0.1} c="#D9604A" />)}{Array.from({ length: 9 }, (_, i) => <Rod key={i} a={[i % 2 ? 0.5 : -0.5, 0.8 + i, 0]} b={[i % 2 ? -0.5 : 0.5, 1.8 + i, 0]} r={0.05} c="#D9604A" />)}</group>
    <Rocket p={[0, y, 0]} t={t} />{Array.from({ length: 36 }, (_, i) => { const a = i * 0.7, q = clamp01(u * 0.9 - (i % 6) * 0.05), r = 0.6 + q * (3 + (i % 4)); return <Puff key={i} p={[Math.cos(a) * r, 0.7 + q * (0.6 + (i % 5) * 0.4), Math.sin(a) * r * 0.7]} s={2 + q * 2.6} c={i % 3 ? "#fff" : "#FFE2C0"} o={0.85 * q} />; })}{Array.from({ length: 8 }, (_, i) => { const h = y - 1.6 - i * 0.9; return h > 0.6 ? <Puff key={i} p={[Math.sin(i * 2) * 0.3, h, 0]} s={1.7 + i * 0.25} c="#fff" o={0.75} /> : null; })}</>
); };
/** 輪の中。氷の粒が飛んでいく。mode: rock は岩の輪。 */
export const Inside: React.FC<{ t: number; u: number; rock?: boolean }> = ({ t, u, rock }) => {
  const N = 520, m = useMemo(() => { const x = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: rock ? 1 : 0.35, flatShading: true }), N), R = rand(rock ? 71 : 70), k = new THREE.Color(); x.frustumCulled = false; for (let i = 0; i < N; i++) x.setColorAt(i, k.set((rock ? ["#8C6B52", "#6E5442", "#A4826A", "#584439"] : ["#FFFFFF", "#DDF2FF", "#BFE4FA", "#F4FBFF"])[Math.floor(R() * 4)])); return x; }, [rock]);
  const q = useMemo(() => { const R = rand(rock ? 81 : 80); return Array.from({ length: N }, (_, i) => ({ x: R() * 64, y: (R() + R() - 1) * 3.4, z: i < 26 ? 1 + R() * 4 : -R() * 46 + 1, s: i < 26 ? 0.05 + R() * 0.12 : 0.06 + R() ** 4 * (rock ? 1.4 : 0.9), r: R() * 6, w: R() * 2 - 1 })); }, [rock]);
  const o = useMemo(() => new THREE.Object3D(), []), V = rock ? 1.4 : 26;
  q.forEach((e, i) => { const x = ((e.x + t * V * (0.92 + 0.16 * (i % 5) / 5)) % 64) - 32, near = Math.abs(x) < 3.2 && Math.abs(e.y) < 1.5 && e.z > -2.4 && e.z < 2 && !rock; const big = rock && e.s > 0.45 && e.z > -9; o.position.set(x, e.y + (near ? 2.4 : 0) + (big ? 9 : 0), e.z); o.rotation.set(e.r + t * e.w * 2, e.r * 2, t * e.w); o.scale.set(e.s * (rock ? 1 : 1.5), e.s, e.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.instanceMatrix.needsUpdate = true;
  return <><Stars n={1500} full size={4} /><hemisphereLight args={["#C4D6FF", "#3A4A7A", 1.0]} /><directionalLight position={[12, 14, 16]} intensity={3} color="#FFF6E2" /><primitive object={m} />
    {rock ? null : <><Rocket p={[-0.2, -2.7 + Math.sin(t * 1.4) * 0.15 + u * 0.2, 0]} r={[0, 0, -0.14 + Math.sin(t * 21) * 0.012]} s={0.5} t={t} fire={0.7} />{Array.from({ length: 34 }, (_, i) => { const x = ((i * 7.3 + t * 58) % 60) - 30; return <Box key={i} p={[x, Math.sin(i * 2.4) * 4.4, -3 - (i % 7) * 3]} a={[3.4, 0.03, 0.03]} k={0.01} c="#EAF6FF" glow="#CFE8FF" gi={0.7} />; })}{(() => { const s = u - 1.5; return s > 0 && s < 0.9 ? Array.from({ length: 12 }, (_, i) => { const a = i * 0.52; return <Rod key={i} a={[0.3 + Math.cos(a) * s * 2.2, -0.2 + Math.sin(a) * s * 2.2, 0.7]} b={[0.3 + Math.cos(a) * (s * 2.8 + 0.2), -0.2 + Math.sin(a) * (s * 2.8 + 0.2), 0.7]} r={0.05 * (1 - s / 0.9) + 0.005} c="#FFD84D" glow="#FFC23A" gi={1} />; }) : null; })()}</>}</>;
};
/** 4億6600万年前の、浅い海の岸。 */
export const Ancient: React.FC<{ t: number; op: number }> = ({ t, op }) => (
  <><Daylight area={12} top="#2A5CA0" mid="#7DB2DC" low="#F6E3C6" /><SkyRing lat={24} sun={sunFrom(24, 2, 0)} op={0.92 * op} bright={1.25} /><Sea t={t} y={0} at={[0, -190]} size={400} amp={0.16} freq={0.6} c="#22A6B8" seg={120} />
    <Crag p={[-26, -0.5, -48]} w={34} h={7} d={6} n={12} seed={5} c="#A5806A" c2="#85634E" rough={1} /><Crag p={[34, -0.5, -66]} w={44} h={10} d={6} n={12} seed={9} c="#A5806A" c2="#85634E" rough={1} />
    <mesh position={[0, -1.5, 4]} scale={[7, 1.75, 3.6]} receiveShadow castShadow><dodecahedronGeometry args={[1, 2]} /><Mat c="#B08C70" rough={1} flat /></mesh>
    {/* 三葉虫 */}{([[-1.1, 3.6, 0.5, 1], [0.9, 4.1, -0.6, 0.8], [0.1, 2.9, 2.2, 0.62]] as const).map(([x, z, r, s], i) => <group key={i} position={[x + Math.sin(t * 0.5 + i) * 0.12, 0.24, z]} rotation={[0, r + Math.sin(t * 0.7 + i) * 0.15, 0]} scale={s}><Ball p={[0, 0.06, 0.42]} s={[1.15, 0.5, 0.75]} a={0.42} c="#6E4A38" /><Ball p={[0, 0.14, 0.42]} s={[0.8, 0.7, 0.9]} a={0.2} c="#85604A" />{Array.from({ length: 8 }, (_, j) => <group key={j}><Ball p={[0, 0.07, 0.2 - j * 0.14]} s={[1, 0.5, 0.36]} a={0.4 - j * 0.03} c={j % 2 ? "#7C5542" : "#6A4735"} seg={16} /><Ball p={[0, 0.13, 0.2 - j * 0.14]} s={[1, 0.8, 0.8]} a={0.13 - j * 0.008} c="#8E6852" seg={12} /></group>)}{[-1, 1].map((d) => <group key={d}><Ball p={[d * 0.22, 0.24, 0.46]} a={0.065} c="#14141C" /><Rod a={[d * 0.12, 0.1, 0.7]} b={[d * 0.45, 0.2, 1.15 + Math.sin(t * 5 + d) * 0.05]} r={0.018} c="#6E4A38" /></group>)}</group>)}
    {/* まっすぐな貝のイカの仲間 */}<group position={[lerp(-3.4, -0.6, clamp01((t % 60) / 60)) + Math.sin(t * 0.6) * 0.5 + 1.6, 0.42 + Math.sin(t * 1.2) * 0.12, -4.6]} rotation={[0, 0.35, 0.1]} scale={1.15}><mesh rotation={[0, 0, Math.PI / 2]} position={[-1.2, 0, 0]} castShadow><coneGeometry args={[0.46, 3.4, 28]} /><Mat c="#F2D9B0" /></mesh>{Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[0.3 - i * 0.42, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.44 - i * 0.056, 0.045, 8, 26]} /><Mat c="#B5623E" /></mesh>)}<Ball p={[0.62, 0, 0]} s={[1, 0.9, 0.9]} a={0.42} c="#E98A6A" />{[-1, 1].map((d) => <group key={d}><Ball p={[0.74, 0.14, d * 0.32]} a={0.1} c="#fff" /><Ball p={[0.79, 0.15, d * 0.38]} a={0.055} c="#14141C" /></group>)}{Array.from({ length: 8 }, (_, i) => { const a = i * 0.785; return <Rod key={i} a={[0.9, Math.sin(a) * 0.2, Math.cos(a) * 0.2]} b={[1.7 + Math.sin(t * 3 + i) * 0.1, Math.sin(a) * 0.36 + Math.sin(t * 4 + i) * 0.12, Math.cos(a) * 0.36]} r={0.065} r2={0.02} c="#E98A6A" />; })}</group></>
);
/** 近づきすぎてくだけた小惑星。u: 秒。 */
export const Breakup: React.FC<{ t: number; u: number }> = ({ t, u }) => {
  const b = 1.05, a0 = 1.05, q = useMemo(() => { const R = rand(15); return Array.from({ length: 90 }, () => ({ r: 3.0 + (R() + R()) * 0.75, y: (R() - 0.5) * 0.1, s: 0.03 + R() ** 3 * 0.13, w: R() * 3, v: R() })); }, []);
  const rock = (i: number) => <Mat c={["#8C7562", "#6E5A4A", "#A58C76"][i % 3]} rough={1} flat />;
  if (u < b) { const p = mixV([4.6, 3.6, 6.4], [3.7 * Math.cos(a0), 0, 3.7 * Math.sin(a0)], (u / b) ** 0.8); return <mesh position={p} rotation={[t * 1.4, t, 0]} scale={[0.62, 0.5, 0.52]}><dodecahedronGeometry args={[1, 1]} />{rock(0)}</mesh>; }
  const s = u - b;
  return <>{s < 0.7 ? <Halo p={[3.7 * Math.cos(a0), 0, 3.7 * Math.sin(a0)]} s={3.6 * (1 - s)} c="#FFE0A0" o={1 - s / 0.7} /> : null}{q.map((e, i) => { const k = smooth(s, 0, 0.5), r = lerp(3.7, e.r, k), a = a0 - s * (1.1 + 1.8 * (e.v - 0.3)) * (3.7 / r) ** 1.5; return <mesh key={i} position={[Math.cos(a) * r, e.y * k, Math.sin(a) * r]} rotation={[t * e.w, t, e.w]} scale={e.s * lerp(1.9, 1, k)}><dodecahedronGeometry args={[1, 0]} />{rock(i)}</mesh>; })}</>;
};
