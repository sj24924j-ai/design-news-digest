import { useMemo } from "react";
import * as THREE from "three";
import { GIRL, PAPA } from "../gravity3d/world";
import { Ball, Box, Dog, Doll, Halo, Mat, Puff, Rod, sitDown, stand, walk, type Pose, type V3 } from "../../toy/kit";
import { Sea, Whale } from "../../toy/sea";
import { Car, Clouds, Daylight, Home, Lamp, Lawn, RoundTree, Tower } from "../../toy/town";
import { clamp01 } from "../kit";
import { lerp, rand, smooth } from "../util";

const wow = (t: number, k = 0): Pose => ({ ...stand(t, k), nod: -0.4, lh: [0.42, 1.28, 0.26], rh: [-0.42, 1.28, 0.26], mouth: "open", eyes: 1.45, brow: 1.5 });
export const lookSelf = (t: number): Pose => ({ ...stand(t), lh: [0.42, 1.12, 0.36], rh: [-0.42, 1.12, 0.36], nod: 0.32, turn: Math.sin(t * 1.4) * 0.4, mouth: "open", eyes: 1.35, brow: 1.4 });
export const proud = (t: number): Pose => ({ ...stand(t), lh: [0.4, 0.98, 0.0], rh: [-0.55, 1.95 + Math.sin(t * 5) * 0.06, 0.1], nod: 0.18, mouth: "smile" });

/** 町の一角。まん中(x=0)に南北の道。area: 影を落とす範囲。 */
export const Block: React.FC<{ t: number; area?: number; at?: V3; children?: React.ReactNode; cars?: boolean; near?: boolean }> = ({ t, area = 32, at = [0, 4, 0], children, cars = true, near = true }) => {
  const list = useMemo(() => { const R = rand(52), o: { p: V3; f: number; w: string; s: number; ry: number; c: number }[] = []; for (let r = 0; r < 4; r++) for (const d of [-1, 1]) for (let i = 0; i < 2; i++) o.push({ p: [d * (19 + i * 17), 0, -22 - r * 21], f: 4 + Math.floor(R() * 6), w: ["#F1E3CF", "#DDE7EE", "#E9D8D0", "#D9E3D3"][Math.floor(R() * 4)], s: o.length + 1, ry: 0, c: 3 }); return o; }, []);
  return (
    <>
      <Daylight area={area} at={at} /><Clouds t={t} seed={6} y={58} n={9} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow><planeGeometry args={[700, 700]} /><Mat c="#8CC46A" rough={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -40]} receiveShadow><planeGeometry args={[16, 260]} /><Mat c="#8E96A3" rough={1} /></mesh><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 6]} receiveShadow><planeGeometry args={[200, 11]} /><Mat c="#8E96A3" rough={1} /></mesh>
      {[-1, 1].map((d) => <mesh key={d} rotation={[-Math.PI / 2, 0, 0]} position={[d * 9.4, 0.012, -64]} receiveShadow><planeGeometry args={[2.8, 128]} /><Mat c="#E3D8C2" rough={1} /></mesh>)}
      {Array.from({ length: 18 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -4 - i * 6]}><planeGeometry args={[0.28, 3]} /><Mat c="#fff" /></mesh>)}
      {[-1, 1].flatMap((d) => Array.from({ length: 7 }, (_, i) => <mesh key={`${d}${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[(i - 3) * 1.9, 0.014, 6 + d * 7.6]}><planeGeometry args={[1, 2.6]} /><Mat c="#fff" /></mesh>))}
      {list.map((b, i) => <Tower key={i} p={b.p} floors={b.f} cols={b.c} wall={b.w} seed={b.s} />)}
      {near ? <><Home p={[-17, 0, -7]} s={1.15} ry={0.5} /><Home p={[18, 0, -8]} s={1.15} ry={-0.5} wall="#DDEAF2" roof="#4E7FB0" /></> : null}
      {[-1, 1].flatMap((d) => [0, 1, 2].map((i) => <group key={`${d}${i}`}><RoundTree p={[d * 10.8, 0, -5 - i * 14]} h={4.4} sway={Math.sin(t + i) * 0.01} /><Lamp p={[d * 8.4, 0, -11 - i * 14]} h={5} /></group>))}
      {cars ? <><Car p={[-4, 0, -17]} c="#F2C23E" /><Car p={[4.2, 0, -26]} r={[0, Math.PI, 0]} c="#3E7FB8" /><Car p={[13, 0, 4]} r={[0, -Math.PI / 2, 0]} c="#EF5B4C" /></> : null}
      {children}
    </>
  );
};
/** 足もとの2人。 */
export const Tiny: React.FC<{ t: number; p: V3; ry?: number; calm?: boolean; s?: number }> = ({ t, p, ry = 0, calm, s = 1 }) => <group position={p} rotation={[0, ry, 0]} scale={s}><Doll p={[-0.4, 0, 0]} s={0.78} look={GIRL} pose={calm ? stand(t) : wow(t)} t={t} /><Dog p={[0.45, 0, 0.35]} t={t} alert={calm ? 0.1 : 1} /></group>;
/** 巨大化したパパ。s: 何倍か。 */
export const Big: React.FC<{ t: number; s: number; pose: Pose; p?: V3; ry?: number; hold?: React.ReactNode }> = ({ t, s, pose, p = [0, 0, 0], ry = 0, hold }) => <Doll p={p} ry={ry} s={s * 0.95} look={PAPA} pose={pose} t={t} hold={hold} />;

/** 体重計。k: 針の回り(0〜1)。 */
export const Scale: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <Block t={t} area={24}>
    <Box p={[0, 0.9, 1]} a={[12, 1.8, 10]} k={0.5} c="#F5F8FC" rough={0.4} /><Box p={[0, 1.9, 0.4]} a={[10.6, 0.3, 7.4]} k={0.14} c="#5A6478" />
    <group position={[0, 0.98, 6.05]} rotation={[-0.12, 0, 0]}><mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.82, 0.82, 0.1, 40]} /><Mat c="#fff" /></mesh>{Array.from({ length: 11 }, (_, i) => { const a = 2.4 - i * 0.48; return <Box key={i} p={[Math.sin(-a) * 0.66, Math.cos(a) * 0.66, 0.07]} r={[0, 0, a]} a={[0.04, 0.16, 0.02]} k={0.005} c={i > 7 ? "#EF5B4C" : "#26344E"} />; })}<group position={[0, 0, 0.1]} rotation={[0, 0, 2.4 - 4.8 * k + Math.sin(t * 28) * 0.05 * k]}><Box p={[0, 0.27, 0]} a={[0.06, 0.62, 0.03]} k={0.01} c="#EF5B4C" /></group><Ball p={[0, 0, 0.1]} a={0.08} c="#26344E" /></group>
    <group position={[0, 2.05 - 0.12 * k, 0.4]}><Big t={t} s={10} pose={lookSelf(t)} /></group><Tiny t={t} p={[-3.6, 0, 11]} ry={0.35} />
  </Block>
);
/** 1000個の箱。n: 積んだ数。 */
export const Thousand: React.FC<{ t: number; n: number }> = ({ t, n }) => {
  const m = useMemo(() => { const i = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 1000); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; const k = new THREE.Color(); for (let j = 0; j < 1000; j++) i.setColorAt(j, k.set(["#4C9F70", "#57AE7D", "#458F65"][(j * 7 + Math.floor(j / 10)) % 3])); return i; }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let j = 0; j < 1000; j++) { const y = Math.floor(j / 100), z = Math.floor((j % 100) / 10), x = j % 10, a = clamp01((n - j) / 60); o.position.set(x - 4.5, y + 0.5 + (1 - a) * 5, z - 4.5); o.scale.setScalar(a > 0 ? 0.2 + 0.8 * a : 0); o.updateMatrix(); m.setMatrixAt(j, o.matrix); }
  m.instanceMatrix.needsUpdate = true;
  return (
    <>
      <Daylight area={15} at={[0, 3, 0]} /><Clouds t={t} seed={6} y={48} /><Lawn clear={9} c="#8CCB68" />
      <primitive object={m} position={[1.4, 0, -4]} rotation={[0, -0.35, 0]} />
      <group position={[-5.6, 0, 2.6]}><Box p={[0, 0.5, 0]} a={[1, 1, 1]} k={0.06} c="#FFB43A" /><Doll p={[1.7, 0, 0.6]} ry={0.5} s={0.78} look={GIRL} pose={wow(t)} t={t} /></group><Dog p={[-2.4, 0, 3.8]} ry={0.8} t={t} alert={1} />
    </>
  );
};
/** アフリカゾウ。体高約3.3、頭が +z。 */
export const Elephant: React.FC<{ p: V3; ry?: number; s?: number; t: number; k?: number }> = ({ p, ry = 0, s = 1, t, k = 0 }) => {
  const c = "#9AA3B2", w = Math.sin(t * 2 + k);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <Ball p={[0, 2.1, -0.4]} s={[0.92, 0.95, 1.35]} a={1.25} c={c} /><Ball p={[0, 2.65, 1.35]} s={[0.95, 1, 0.95]} a={0.82} c={c} />
      {[-1, 1].map((d) => <group key={d}>{[0.65, -1.4].map((z) => <group key={z}><Rod a={[d * 0.62, 1.7, z]} b={[d * 0.62, 0.35, z]} r={0.36} c={c} />{[-0.17, 0, 0.17].map((x) => <Ball key={x} p={[d * 0.62 + x, 0.12, z + 0.33]} a={0.08} c="#F1EEE6" seg={8} />)}</group>)}
        <group position={[d * 0.7, 2.85, 1.0]} rotation={[0, d * (0.55 + w * 0.12), d * -0.15]}><Ball p={[d * 0.55, -0.15, 0]} s={[1, 1.15, 0.16]} a={0.75} c="#8A93A3" /></group>
        <Ball p={[d * 0.42, 2.85, 2.02]} a={0.085} c="#14141C" /><Rod a={[d * 0.36, 2.2, 1.95]} b={[d * 0.5, 1.75, 2.65]} r={0.085} r2={0.02} c="#FFF7E4" /></group>)}
      {Array.from({ length: 6 }, (_, i) => { const f = (j: number): V3 => [Math.sin(t * 1.5 + k + j * 0.4) * 0.05 * j, 2.35 - j * 0.33, 2.05 + 0.32 * Math.sin(j * 0.6)]; return <Rod key={i} a={f(i)} b={f(i + 1)} r={0.25 - i * 0.026} c={c} />; })}
      <Rod a={[0, 2.4, -2.0]} b={[0.15 * w, 1.4, -2.25]} r={0.05} c={c} />
    </group>
  );
};
/** シーソー。片方に巨大なパパ、片方にゾウ10頭。k: つり合うまで(0→1)。 */
export const Seesaw: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const a = lerp(0.2, 0.0, k) + Math.sin(t * 2.2) * 0.012;
  return (
    <>
      <Daylight area={30} at={[0, 4, 0]} /><Clouds t={t} seed={6} y={58} n={9} /><Lawn clear={18} c="#8CCB68" tuft={500} />
      {[-24, -12, 15, 27].map((x, i) => <RoundTree key={x} p={[x, 0, -24 - (i % 2) * 5]} h={8} c={i % 2 ? "#4FA64A" : "#5DB04E"} />)}
      <mesh position={[0, 1.9, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[2.3, 2.3, 7, 3]} /><Mat c="#F2C23E" flat /></mesh>
      <group position={[0, 3.6, 0]} rotation={[0, 0, a]}><Box a={[31, 0.6, 7]} k={0.16} c="#EF7A5A" />
        <group position={[-9, 0.25, 0]}><Big t={t} s={9.4} pose={{ ...sitDown(t), hip: 0.26, lf: [0.2, 0.12, 0.72], rf: [-0.2, 0.12, 0.74], lh: [0.5, 0.9, 0.2], rh: [-0.5, 0.9, 0.2], lean: -0.05, turn: 0.35, mouth: "open", eyes: 1.3, brow: 1.4 }} ry={0.3} /></group>
        {Array.from({ length: 10 }, (_, i) => { const r = i < 6 ? 0 : i < 9 ? 1 : 2, x = r === 0 ? 4.0 + (i % 3) * 4.4 : r === 1 ? 5.4 + ((i - 6) % 3) * 3.4 : 8.6, z = r === 0 ? (i < 3 ? -1.7 : 1.7) : 0, y = 0.3 + r * 3.05 + Math.max(0, (1 - clamp01(k * 2.4 - i * 0.12)) * 9); return <Elephant key={i} p={[x, y, z]} ry={-0.5 + (i % 3) * 0.2} t={t} k={i} s={0.92} />; })}
      </group>
      <Tiny t={t} p={[-0.6, 0, 11]} s={1.5} />
    </>
  );
};
const BONE = "#FFF6E2";
const Femur: React.FC<{ h: number; r: number; crack?: number; bend?: number }> = ({ h, r, crack = 0, bend = 0 }) => (
  <group>
    <mesh position={[0, h * 0.27, 0]} castShadow receiveShadow><cylinderGeometry args={[r * 0.82, r, h * 0.5, 28]} /><Mat c={BONE} rough={0.55} /></mesh>
    {[-1, 1].map((d) => <Ball key={d} p={[d * r * 0.72, r * 0.62, 0]} s={[1, 0.85, 1.1]} a={r * 0.95} c={BONE} rough={0.55} />)}
    <group position={[0, h * 0.52, 0]} rotation={[0, 0, bend]}><mesh position={[0, h * 0.2, 0]} castShadow receiveShadow><cylinderGeometry args={[r, r * 0.82, h * 0.42, 28]} /><Mat c={BONE} rough={0.55} /></mesh>
      {[-1, 1].map((d) => <Ball key={d} p={[d * r * 0.7, h * 0.42, 0]} s={[1, 0.9, 1.05]} a={r * 0.98} c={BONE} rough={0.55} />)}</group>
    {crack > 0 ? Array.from({ length: 7 }, (_, i) => { const s = clamp01(crack * 7 - i), z = r * 0.86; if (s <= 0) return null; const p = (j: number): V3 => { const a = -1.1 + (j / 7) * 2.2; return [Math.sin(a) * z, h * 0.52 + (j % 2 ? 0.16 : -0.16) * r * 1.6, Math.cos(a) * z]; }; return <Rod key={i} a={p(i)} b={p(i + s)} r={r * 0.05} c="#8A2B20" />; }) : null}
  </group>
);
/** 骨くらべ。load: のせたおもりの数(0→10)。 */
export const Bones: React.FC<{ t: number; load: number; crack: number }> = ({ t, load, crack }) => {
  const sh = load > 6 ? Math.sin(t * 60) * 0.02 * (load - 6) : 0;
  return (
    <>
      <color attach="background" args={["#1B3358"]} /><fog attach="fog" args={["#1B3358", 24, 60]} />
      <hemisphereLight args={["#E2ECFF", "#4A6A98", 1.5]} /><directionalLight position={[6, 14, 10]} intensity={2.6} color="#FFF1D6" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={14} shadow-camera-bottom={-6} shadow-bias={-0.0006} shadow-normalBias={0.03} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[200, 200]} /><Mat c="#2C4E80" rough={1} /></mesh>
      {Array.from({ length: 21 }, (_, i) => <group key={i}><Box p={[(i - 10) * 2, 0.005, 0]} a={[0.03, 0.01, 40]} k={0.003} c="#4670A8" /><Box p={[0, 0.005, (i - 10) * 2]} a={[40, 0.01, 0.03]} k={0.003} c="#4670A8" /></group>)}
      <group position={[-2.35, 0, 1.8]}><Box p={[0, 0.1, 0]} a={[1.3, 0.2, 1.3]} k={0.05} c="#F2C23E" /><group position={[0, 0.2, 0]} scale={0.8}><Femur h={1.6} r={0.16} /></group>{load > 0.02 ? <Weight p={[0, 1.55 + 2.4 * (1 - clamp01(load)), 0]} s={0.42} /> : null}</group>
      <group position={[1.35 + sh, 0, 0]}><Box p={[0, 0.12, 0]} a={[4, 0.24, 4]} k={0.08} c="#F2C23E" /><group position={[0, 0.24, 0]}><Femur h={6.2} r={0.72} crack={crack} bend={-0.05 * crack} /></group>
        {Array.from({ length: 10 }, (_, i) => { const a = clamp01(load - i); return a > 0 ? <Weight key={i} p={[(i % 2 ? 0.06 : -0.06) + (i > 5 ? sh * 2 : 0), 6.75 + i * 0.52 + (1 - a) * 3, 0]} s={0.8} /> : null; })}</group>
    </>
  );
};
const Weight: React.FC<{ p: V3; s: number }> = ({ p, s }) => <group position={p} scale={s}><mesh position={[0, 0.32, 0]} castShadow receiveShadow><cylinderGeometry args={[1.15, 1.25, 0.62, 30]} /><Mat c="#4A5568" rough={0.4} metal={0.25} /></mesh><mesh position={[0, 0.32, 0]}><cylinderGeometry args={[1.235, 1.235, 0.16, 30]} /><Mat c="#EF5B4C" /></mesh></group>;

/** 足をくじいて、しりもちをつく。q: 折れてからの秒。 */
export const Snap: React.FC<{ t: number; q: number }> = ({ t, q }) => {
  const f = smooth(q, 0.1, 0.55), po: Pose = q < 0 ? { ...walk(t, 0.45), mouth: "smile", lh: [0.5, 1.0, 0.3], rh: [-0.5, 1.0, -0.2] } : { ...sitDown(t), hip: lerp(0.8, 0.27, f), lh: [0.3, lerp(1.1, 0.5, f), lerp(0.2, 0.5, f)], rh: [-0.1, lerp(1.1, 0.5, f), lerp(0.2, 0.52, f)], lean: 0.05, nod: 0.12, mouth: "open", eyes: 1.5, brow: 1.7, turn: Math.sin(t * 20) * 0.05 };
  return (
    <Block t={t} area={26} cars={false}>
      <group position={[0, q > 0.5 ? 0.25 * Math.exp(-(q - 0.5) * 6) * Math.sin(q * 40) : 0, 0]}><Big t={t} s={9.5} pose={po} p={[0, 0, -4]} /></group>
      {q > 0 && q < 1.4 ? Array.from({ length: 8 }, (_, i) => { const a = i * 0.785, r = 1.2 + q * 3.2; return <Rod key={i} a={[2 + Math.cos(a) * r, 5 - 2.2 * f + Math.sin(a) * r, 1.8]} b={[2 + Math.cos(a) * (r + 1.1), 5 - 2.2 * f + Math.sin(a) * (r + 1.1), 1.8]} r={0.16 * (1 - q / 1.4) + 0.01} c="#FFD84D" glow="#FFC23A" gi={0.8} />; }) : null}
      {q > 0.45 ? Array.from({ length: 22 }, (_, i) => { const s = q - 0.45, a = i * 0.286; return <Puff key={i} p={[Math.cos(a) * (3.5 + s * 7), 0.8 + s * 1.4, -4 + Math.sin(a) * (3.5 + s * 6)]} s={3.4 + s * 3} c="#E9DFCC" o={0.85 * (1 - clamp01(s / 1.6))} />; }) : null}
      <Tiny t={t} p={[-4.4, 0, 8]} ry={0.4} />
      {[-5, 5].map((x, i) => <group key={x} position={[0, q > 0.5 ? Math.max(0, 2.4 * (q - 0.5) - 5 * (q - 0.5) ** 2) : 0, 0]}><Car p={[x * 1.5, 0, 3 + i * 2]} r={[0, 0.3 - i, 0]} c={i ? "#3E7FB8" : "#F2C23E"} /></group>)}
    </Block>
  );
};
/** キリン。高さ約5。 */
const Giraffe: React.FC<{ p: V3; ry?: number; t: number }> = ({ p, ry = 0, t }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Ball p={[0, 2.3, 0]} s={[0.75, 0.8, 1.25]} a={0.8} c="#F2C46A" /><Rod a={[0, 2.6, 0.7]} b={[0, 4.6, 1.35 + Math.sin(t) * 0.05]} r={0.3} r2={0.18} c="#F2C46A" /><Ball p={[0, 4.8, 1.55]} s={[0.75, 0.75, 1.4]} a={0.3} c="#F2C46A" /><Ball p={[0, 4.7, 1.9]} a={0.16} c="#D9A24C" />
    {[-1, 1].map((d) => <group key={d}><Rod a={[d * 0.1, 5, 1.45]} b={[d * 0.12, 5.28, 1.42]} r={0.035} c="#8A5E3C" /><Ball p={[d * 0.12, 5.3, 1.42]} a={0.06} c="#6B4630" /><Ball p={[d * 0.2, 4.87, 1.7]} a={0.05} c="#14141C" /><Ball p={[d * 0.3, 4.95, 1.4]} r={[0, 0, d * -0.5]} s={[1.6, 0.6, 0.6]} a={0.1} c="#F2C46A" />{[0.6, -0.65].map((z) => <Rod key={z} a={[d * 0.32, 2, z]} b={[d * 0.34, 0.1, z]} r={0.13} c="#E9B65A" />)}</group>)}
    {Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, y = i / 16; return i < 9 ? <Ball key={i} p={[Math.cos(a) * 0.55, 2.3 + Math.sin(a) * 0.42, (y * 2.6 - 0.75)]} a={0.17} s={[1, 1, 1]} c="#B8702F" seg={8} /> : <Ball key={i} p={[Math.cos(a) * 0.2, 2.9 + (i - 9) * 0.25, 0.86 + (i - 9) * 0.085]} a={0.11} c="#B8702F" seg={8} />; })}
  </group>
);
/** 胸の心臓から頭まで血を送る。 */
export const HeartUp: React.FC<{ t: number }> = ({ t }) => {
  const b = Math.max(0, Math.sin(t * 7.8)) ** 3, y0 = 11.4;
  return (
    <Block t={t} area={26} cars={false} near={false}>
      <Big t={t} s={10} pose={{ ...stand(t), turn: 0, tilt: 0, mouth: "flat", eyes: 1.1, brow: 1.2, lh: [0.44, 0.85, 0.05], rh: [-0.44, 0.85, 0.05] }} />
      <group position={[0.35, y0, 2.35]} scale={1.05 + 0.22 * b} rotation={[0, 0, -0.2]}>{[-1, 1].map((d) => <Ball key={d} p={[d * 0.36, 0.25, 0]} s={[1, 1, 0.6]} a={0.52} c="#F0405A" glow="#FF3050" gi={0.35 + 0.5 * b} rough={0.35} />)}<mesh position={[0, -0.32, 0]} rotation={[Math.PI, 0, 0]} scale={[1, 1, 0.55]}><coneGeometry args={[0.8, 1.15, 28]} /><Mat c="#F0405A" glow="#FF3050" gi={0.35 + 0.5 * b} rough={0.35} /></mesh></group>
      {[-1, 1].map((d) => <group key={d}><Rod a={[0.3 + d * 0.2, y0 + 0.6, 2.35]} b={[d * 0.75, 13.35, 2.5]} r={0.1} c="#FF8A98" /><Rod a={[d * 0.75, 13.35, 2.5]} b={[d * 2.3, 15.6, 2.05]} r={0.1} c="#FF8A98" /></group>)}
      {Array.from({ length: 8 }, (_, i) => { const q = (i / 8 + t * 0.55) % 1, d = i % 2 ? 1 : -1, a = clamp01(q / 0.4), b = clamp01((q - 0.4) / 0.6); return <Ball key={i} p={[lerp(lerp(0.3 + d * 0.2, d * 0.75, a), d * 2.3, b), lerp(lerp(y0 + 0.6, 13.35, a), 15.6, b), lerp(lerp(2.42, 2.58, a), 2.12, b)]} a={0.17} c="#F0203E" glow="#FF2040" gi={0.7} seg={14} />; })}
      <Giraffe p={[3.0, 0, 12.5]} ry={-0.5} t={t} />
    </Block>
  );
};
/** おにぎりの山とパパ。k: 積み上がる度合い。 */
export const RicePile: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const N = 2000, [a, b, pts] = useMemo(() => {
    const s = new THREE.Shape(), r = 0.13; s.moveTo(-r, -r * 0.8); s.quadraticCurveTo(-r * 1.25, -r * 0.8, -r * 1.1, -r * 0.45); s.lineTo(-r * 0.25, r * 0.95); s.quadraticCurveTo(0, r * 1.25, r * 0.25, r * 0.95); s.lineTo(r * 1.1, -r * 0.45); s.quadraticCurveTo(r * 1.25, -r * 0.8, r, -r * 0.8); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, -0.045);
    const x = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.9 }), N), y = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.13, 0.15), new THREE.MeshStandardMaterial({ color: "#1E2A24", roughness: 0.8 }), N);
    for (const q of [x, y]) { q.castShadow = q.receiveShadow = true; q.frustumCulled = false; }
    const R = rand(66), p = Array.from({ length: N }, () => { const h = 1 - Math.sqrt(R()), q = (1 - h) * (R() > 0.25 ? 0.86 + R() * 0.14 : Math.sqrt(R())), th = R() * 6.283; return { x: Math.cos(th) * q * 2.3, y: h * 2.6 + 0.12, z: Math.sin(th) * q * 2.3, r: [R() * 1.2 - 0.6, R() * 6, R() * 1.2 - 0.6] as V3 }; }).sort((c, d) => c.y - d.y);
    return [x, y, p] as const;
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []), off = useMemo(() => new THREE.Vector3(), []);
  pts.forEach((q, i) => { const w = clamp01((k * N * 1.03 - i) / 60); o.position.set(q.x, q.y + (1 - w) * 1.6, q.z); o.rotation.set(...q.r); o.scale.setScalar(w > 0 ? 1.12 : 0); o.updateMatrix(); a.setMatrixAt(i, o.matrix); off.set(0, -0.075, 0).applyMatrix4(o.matrix); o.position.copy(off); o.updateMatrix(); b.setMatrixAt(i, o.matrix); });
  a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true;
  return (
    <>
      <Daylight area={13} at={[0, 3, 0]} /><Clouds t={t} seed={6} y={50} /><Lawn clear={5} c="#8CCB68" />
      <mesh position={[0.6, 0.03, 0]}><cylinderGeometry args={[3, 3, 0.08, 48]} /><Mat c="#EF7A5A" /></mesh><primitive object={a} position={[0.6, 0, 0]} /><primitive object={b} position={[0.6, 0, 0]} />
      <Doll p={[-2.35, 0, 2.5]} ry={0.6} s={0.78} look={GIRL} pose={{ ...wow(t), nod: -0.1 }} t={t} /><Dog p={[2.9, 0, 2.7]} ry={-0.6} t={t} alert={0.7} />
      <Big t={t} s={10} p={[0, -4.4, -11.5]} pose={{ ...stand(t), hip: 0.6, lean: 0.3, nod: 0.12, turn: Math.sin(t * 1.2) * 0.12, tilt: 0, lh: [0.46, 0.62, 0.62], rh: [-0.46, 0.62, 0.62], mouth: "open", eyes: 1.4, brow: 1.3 }} />
    </>
  );
};
/** 汗が雨のように降る。 */
export const Sweat: React.FC<{ t: number }> = ({ t }) => (
  <Block t={t} area={24} cars={false} near={false}>
    <Big t={t} s={10} p={[0, 0, -3]} pose={{ ...stand(t), turn: Math.sin(t * 1.5) * 0.15, tilt: 0, nod: 0.24, lh: [0.44, 0.85, 0.05], rh: [-0.2, 1.62 + Math.sin(t * 6) * 0.03, 0.34], mouth: "open", eyes: 0.6, brow: 1.6 }} />
    {Array.from({ length: 34 }, (_, i) => { const R = (i * 0.618) % 1, q = (R * 3 + t * 0.75) % 1, x = Math.sin(i * 2.4) * (1.6 + (i % 4) * 0.7), y0 = 16.4 - (i % 5) * 1.6; const y = y0 - q * q * (y0 + 1); return <group key={i} position={[x * (1 + q * 0.5), y, 0.6 + (i % 5) * 0.55]}><Ball s={[0.8, 1.25, 0.8]} a={0.19 + (i % 3) * 0.05} c="#7FD6FF" glow="#3FB0F0" gi={0.35} rough={0.1} seg={14} /></group>; })}
    {Array.from({ length: 9 }, (_, i) => { const q = (i / 9 + t * 0.4) % 1; return <Puff key={i} p={[Math.sin(i * 2.1) * 3, 16.5 + q * 5, -3 + Math.cos(i * 2.1)]} s={2 + q * 3} c="#fff" o={0.5 * (1 - q)} />; })}
    {/* かさをさす女の子 */}
    <group position={[-1.7, 0, 7.6]} scale={1.5}><Doll p={[0, 0, 0]} ry={0.2} s={0.78} look={GIRL} pose={{ ...stand(t), lh: [0.3, 1.25, 0.3], nod: -0.12, mouth: "flat", brow: 1.3, eyes: 1.2 }} t={t} /><Rod a={[0.24, 0.75, 0.24]} b={[0.24, 1.78, 0.24]} r={0.02} c="#F3F0EA" />{Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[0.24, 1.66, 0.24]} rotation={[0, i * 0.785, 0]} castShadow><coneGeometry args={[0.82, 0.36, 8, 1, true, 0, 0.785]} /><meshStandardMaterial color={i % 2 ? "#fff" : "#F2583E"} side={THREE.DoubleSide} /></mesh>)}<Dog p={[0.85, 0, 0.5]} s={0.95} t={t} alert={0.4} /></group>
    <Halo p={[9, 27, -14]} s={16} c="#FFE7A0" o={0.9} />
  </Block>
);
/** 転倒。a: 倒れた角度(0→90度のラジアン)、q: 地面に当たってからの秒。 */
export const Topple: React.FC<{ t: number; a: number; q: number }> = ({ t, a, q }) => (
  <Block t={t} area={30} at={[0, 3, 0]} near={false} cars={false}>
    <group position={[-7, 0.6, 0]} rotation={[0, 0, -a]}><Big t={t} s={9.5} p={[0, -0.6, 0]} ry={Math.PI / 2 - 0.5 * (1 - clamp01(a))} pose={{ ...stand(t), lh: [0.5, 1.55, 0.45], rh: [-0.5, 1.45, 0.5], lf: [0.14, 0.06, -0.05], rf: [-0.14, 0.12, 0.2], nod: -0.2, turn: 0.4, tilt: 0, mouth: "open", eyes: 1.5, brow: 1.7 }} /></group>
    {q > 0 ? Array.from({ length: 34 }, (_, i) => { const s = q, x = -6 + (i % 17) * 1.05, d = i < 17 ? 1 : -1; return <Puff key={i} p={[x, 0.8 + s * 2.2, d * (1.5 + s * 6)]} s={3.2 + s * 4} c="#E9DFCC" o={0.9 * (1 - clamp01(s / 1.8))} />; }) : null}
    {([[11, 5, "#F2C23E"], [-10, 7, "#3E7FB8"], [3, 10.5, "#EF5B4C"]] as const).map(([x, z, c], i) => { const s = Math.max(0, q - 0.05 * i), y = Math.max(0, 3.4 * s - 4.9 * s * s); return <Car key={i} p={[x, y, z]} r={[0.2 * y, i * 1.9 + 0.4, 0.3 * y]} c={c} />; })}
    <Tiny t={t} p={[-3.5, q > 0 ? Math.max(0, 2.4 * q - 4.9 * q * q) : 0, 11]} ry={0.5} s={1.3} />
  </Block>
);
/** 海の中。mode: float=ぷかぷか浮く、whale=クジラと泳ぐ。 */
export const Under: React.FC<{ t: number; u: number; whale: boolean }> = ({ t, u, whale }) => {
  const f = Math.sin(t * 1.4) * 0.5;
  return (
    <>
      <color attach="background" args={["#1F86C8"]} /><fog attach="fog" args={["#1F86C8", 34, 130]} />
      <hemisphereLight args={["#D8F2FF", "#1E6FA8", 1.7]} /><directionalLight position={[8, 40, 16]} intensity={2.1} color="#F4FBFF" />
      <group position={[0, 17, -30]}><Sea t={t} size={240} amp={0.5} freq={0.4} seg={60} c="#8FDCFF" /></group>
      {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[-18 + i * 6 + Math.sin(t * 0.4 + i) * 1.2, 4, -22 - (i % 3) * 5]} rotation={[0, 0, 0.28]}><planeGeometry args={[1.4 + (i % 3), 60]} /><meshBasicMaterial color="#DFF6FF" transparent opacity={0.1} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -24, -30]}><planeGeometry args={[300, 260]} /><Mat c="#C9BE8E" rough={1} /></mesh>
      <group position={whale ? [-1.4, 4.2 + f, 0] : [0, 4.6 + f, 0]} rotation={whale ? [0, 0, 0] : [0, 0, 0]}><group rotation={whale ? [1.25, 0, 0.35] : [-0.7, 0.15, 0.12]}><Big t={t} s={whale ? 6.4 : 8} p={[0, whale ? -5.4 : -6.4, 0]} pose={whale ? { ...stand(t), lh: [0.45, 1.85, 0.1], rh: [-0.45, 1.85, 0.1], lf: [0.13, 0.05, Math.sin(t * 5) * 0.2], rf: [-0.13, 0.05, -Math.sin(t * 5) * 0.2], nod: -0.75, turn: 0.1, mouth: "smile", eyes: 1.1 } : { ...stand(t), lh: [0.62, 1.05 + Math.sin(t * 1.7) * 0.08, 0.2], rh: [-0.62, 1.05 - Math.sin(t * 1.7) * 0.08, 0.2], lf: [0.26, 0.1, 0.12], rf: [-0.26, 0.1, 0.05], nod: 0.55, tilt: 0.1, mouth: "smile", eyes: 1.1 }} /></group></group>
      {whale ? <Whale p={[lerp(5, 1.4, clamp01(u / 4)), -1.2 + f * 0.6, lerp(-14, -3, clamp01(u / 4))]} r={[0, -0.75, 0.08]} s={2.1} t={t} /> : <Whale p={[lerp(-16, -9, clamp01(u / 4)), -3, -34]} r={[0, 1.0, 0]} s={1.6} t={t} />}
      {Array.from({ length: 30 }, (_, i) => { const y = ((i * 1.7 + t * (1.6 + (i % 4) * 0.4)) % 26) - 11; return <mesh key={i} position={[Math.sin(i * 2.4) * (4 + (i % 5) * 1.4), y, Math.cos(i * 2.4) * 5 + 2]}><sphereGeometry args={[0.1 + (i % 4) * 0.06, 12, 10]} /><meshStandardMaterial color="#E8FAFF" transparent opacity={0.6} roughness={0.05} /></mesh>; })}
      {Array.from({ length: 22 }, (_, i) => <group key={i} position={[((i * 3.1 + t * 2.4) % 30) - 15, -2 + Math.sin(i * 1.9) * 4.5, -9 - (i % 5) * 2]} rotation={[0, Math.PI / 2, 0]}><Ball s={[0.4, 0.75, 1.3]} a={0.4} c={i % 2 ? "#FFC23A" : "#FF8A5A"} seg={14} /><Ball p={[0, 0, -0.6]} s={[0.25, 1, 0.6]} a={0.3} c={i % 2 ? "#FFC23A" : "#FF8A5A"} seg={10} /></group>)}
    </>
  );
};
