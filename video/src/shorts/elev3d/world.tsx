import { useMemo } from "react";
import * as THREE from "three";
import { EARTH_TEX, facing } from "../../toy/globe";
import { Ball, Box, Dog, Doll, Halo, Mat, Rod, SkyDome, Stage, Stars, floaty, mixV, sitDown, stand, type Pose, type V3 } from "../../toy/kit";
import { Room, Table } from "../../toy/props";
import { Sea } from "../../toy/sea";
import { CloudSea, Jet } from "../../toy/sky";
import { Car, Clouds, Daylight, Lawn, RoundTree } from "../../toy/town";
import { clamp01 } from "../kit";
import { GIRL, PAPA } from "../gravity3d/world";
import { Earth, useTextures } from "../moon/globe";
import { lerp, rand, smooth } from "../util";

type Cam = { pos: V3; look: V3; fov: number };
const SUN: V3 = [0.62, 0.5, 0.6];

/** ガラス張りのエレベーター。床の上が y=0、半径1.6、高さ3.1。ケーブルは奥を通る。 */
export const Lift: React.FC<{ t: number; p?: V3; roll?: number; night?: boolean; cable?: number; children?: React.ReactNode }> = ({ t, p = [0, 0, 0], roll = 0, night, cable = 60, children }) => (
  <group position={p}>
    <Box p={[0, cable * 0.1, -2.15]} a={[0.42, cable, 0.05]} k={0.02} c="#3A4358" rough={0.35} metal={0.5} />{[-0.24, 0.24].map((x) => <Box key={x} p={[x, cable * 0.1, -2.13]} a={[0.05, cable, 0.08]} k={0.02} c="#C9D3E4" rough={0.3} />)}
    <Box p={[0, 1.5, -1.75]} a={[0.9, 2.5, 0.4]} k={0.12} c="#E9EEF6" />{[0.55, 1.5, 2.45].map((y) => <mesh key={y} position={[0, y, -2.0]} rotation={[t * roll, 0, 0]}><group rotation={[0, 0, Math.PI / 2]}><mesh><cylinderGeometry args={[0.22, 0.22, 0.8, 20]} /><Mat c="#EF7A3A" /></mesh></group></mesh>)}
    <mesh position={[0, -0.14, 0]} castShadow receiveShadow><cylinderGeometry args={[1.66, 1.5, 0.28, 56]} /><Mat c="#EEF2F8" rough={0.5} /></mesh><mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[1.5, 48]} /><Mat c="#8FB6DC" rough={0.7} /></mesh><mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.62, 0.09, 12, 64]} /><Mat c="#EF7A3A" rough={0.4} /></mesh><mesh position={[0, -0.46, 0]}><cylinderGeometry args={[0.95, 0.5, 0.36, 40]} /><Mat c="#C3CDDC" /></mesh>
    <mesh position={[0, 3.26, 0]} castShadow><cylinderGeometry args={[1.5, 1.66, 0.28, 56]} /><Mat c="#EEF2F8" rough={0.5} /></mesh><mesh position={[0, 3.1, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.62, 0.09, 12, 64]} /><Mat c="#EF7A3A" rough={0.4} /></mesh><mesh position={[0, 3.105, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[0.9, 40]} /><meshBasicMaterial color={night ? "#FFF1CC" : "#FFFFFF"} /></mesh><mesh position={[0, 3.58, 0]}><coneGeometry args={[1.05, 0.5, 40]} /><Mat c="#C3CDDC" /></mesh>
    {[-2.5, -0.64, 0.64, 2.5].map((a) => <Rod key={a} a={[Math.sin(a + Math.PI) * 1.58, 0, Math.cos(a + Math.PI) * 1.58]} b={[Math.sin(a + Math.PI) * 1.58, 3.1, Math.cos(a + Math.PI) * 1.58]} r={0.045} c="#C9D3E4" />)}
    <pointLight position={[0, 2.8, 0.6]} intensity={night ? 7 : 2} distance={6} color="#FFEBC4" />
    {children}
    <mesh position={[0, 1.55, 0]} renderOrder={7}><cylinderGeometry args={[1.6, 1.6, 3.05, 56, 1, true]} /><meshStandardMaterial color="#CFEFFF" transparent opacity={0.13} roughness={0.05} depthWrite={false} /></mesh><mesh position={[0, 1.55, 0]} renderOrder={8}><cylinderGeometry args={[1.61, 1.61, 2.9, 12, 1, true, 0.55, 0.16]} /><meshBasicMaterial color="#fff" transparent opacity={0.22} depthWrite={false} /></mesh>
  </group>
);
const wow = (t: number, k = 0): Pose => ({ ...stand(t, k), lh: [0.46, 1.12 + Math.sin(t * 5) * 0.04, 0.32], rh: [-0.46, 1.12 - Math.sin(t * 5) * 0.04, 0.32], turn: Math.sin(t * 1.1 + k) * 0.35, mouth: "open", eyes: 1.35, brow: 1.1 });
/** 中の2人。pose を渡さなければ、わくわくして立っている。 */
export const Crew: React.FC<{ t: number; y?: number; pose?: Pose; dy?: number; flip?: boolean }> = ({ t, y = 0, pose, dy, flip }) => <><Doll p={[flip ? -0.38 : 0.42, y, 0.35]} ry={flip ? 0.12 : -0.12} s={0.84} look={GIRL} pose={pose ?? wow(t)} t={t} /><Dog p={[flip ? 0.0 : -0.62, dy ?? y * 0.7, flip ? -0.5 : 0.45]} ry={0.2} s={0.95} t={t} alert={y > 0.05 ? 1 : 0.4} /></>;

/** 海の上の駅。y: のぼった高さ */
export const Port: React.FC<{ t: number; y: number }> = ({ t, y }) => (
  <><Daylight area={16} top="#1F62BC" /><Clouds t={t} seed={4} y={30} /><Clouds t={t} seed={9} y={110} z={-160} n={6} /><Sea t={t} y={-2.6} size={260} amp={0.22} seg={110} />
    <mesh position={[0, -1.5, 0]} castShadow receiveShadow><cylinderGeometry args={[4.6, 4.2, 1.6, 8]} /><Mat c="#E9EEF6" /></mesh><mesh position={[0, -0.69, 0]} receiveShadow><cylinderGeometry args={[4.62, 4.62, 0.05, 8]} /><Mat c="#9FB4CC" /></mesh><mesh position={[0, -0.6, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.1, 0.12, 12, 48]} /><Mat c="#FFC23A" /></mesh>
    {[0, 1, 2, 3].map((i) => { const a = 0.785 + i * 1.571; return <group key={i}><Rod a={[Math.cos(a) * 3.9, -5, Math.sin(a) * 3.9]} b={[Math.cos(a) * 3.9, -1, Math.sin(a) * 3.9]} r={0.42} c="#EF7A3A" /><Rod a={[Math.cos(a) * 3.7, -0.7, Math.sin(a) * 3.7]} b={[Math.cos(a) * 3.7, 0.6, Math.sin(a) * 3.7]} r={0.09} c="#46505E" /><Ball p={[Math.cos(a) * 3.7, 0.7, Math.sin(a) * 3.7]} a={0.16} c="#FF6A4A" glow="#FF4020" gi={0.6 + 0.6 * Math.sin(t * 5)} /></group>; })}
    <Lift t={t} p={[0, y, 0]} roll={9} cable={400}><Crew t={t} /></Lift></>
);
/** 雲をぬけて、旅客機とすれちがう。 */
export const PlaneHigh: React.FC<{ t: number; u: number }> = ({ t, u }) => (
  <><SkyDome top="#0F3F92" mid="#3E8FDD" low="#CFE9FA" /><hemisphereLight args={["#E6F0FF", "#A9BEDF", 1.6]} /><directionalLight position={[9, 14, 12]} intensity={2.5} color="#FFF3DC" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={6} shadow-camera-bottom={-3} shadow-bias={-0.0006} shadow-normalBias={0.03} /><group position={[0, -u * 1.6, 0]}><CloudSea t={t * 0.1} speed={3} offset={0} /></group>
    <group position={[lerp(-24, 22, clamp01(u / 3.2)), 8.2 - u * 1.0, -26]} rotation={[0.02, Math.PI / 2, 0]} scale={0.8}><Jet t={t} k={1} /></group><Lift t={t} roll={9}><Crew t={t} pose={{ ...wow(t), rh: [-0.42, 1.7 + Math.sin(t * 8) * 0.08, 0.15] }} /></Lift></>
);
/** 高い所から見る地球。at・r: 地球の位置と大きさ */
export const Above: React.FC<{ c: Cam; t: number; at: V3; r: number; lon?: number; stars?: number; moon?: V3; moonR?: number; children?: React.ReactNode }> = ({ c, t, at, r, lon = 140, moon, moonR = 0.2, children }) => {
  const tex = useTextures(EARTH_TEX);
  if (!tex) return null;
  return <Stage {...c}><color attach="background" args={["#05091C"]} /><Stars n={1500} full size={4} /><Earth tex={tex} pos={at} r={r} tilt={0.35} spin={facing(lon) - t * 0.004} drift={0.4} sun={SUN} bright={1.15} />{moon ? <Ball p={moon} a={moonR} c="#E9E4D6" rough={1} glow="#8A867C" gi={0.35} /> : null}
    <hemisphereLight args={["#9FB4F0", "#6FA8F0", 0.85]} /><directionalLight position={[16, 13, 16]} intensity={3} color="#FFF6E4" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={6} shadow-camera-bottom={-4} shadow-bias={-0.0006} shadow-normalBias={0.03} /><directionalLight position={[-6, -4, 10]} intensity={0.6} color="#7FC0FF" />{children}</Stage>;
};
/** 宇宙ステーション（骨組みと太陽電池）。横の長さ約11。 */
export const Iss: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r, s = 1 }) => <group position={p} rotation={r} scale={s}><Box a={[10.4, 0.28, 0.28]} k={0.04} c="#C9D3E4" />{[-4.6, -3.2, 3.2, 4.6].map((x) => [-1, 1].map((d) => <group key={`${x}${d}`} position={[x, 0, d * 1.9]}><Box a={[0.95, 0.05, 3.2]} k={0.02} c="#D98A2E" rough={0.35} glow="#7A3A08" gi={0.25} />{[-1.1, 0, 1.1].map((z) => <Box key={z} p={[0, 0.03, z]} a={[0.97, 0.03, 0.05]} k={0.01} c="#FFE0A0" />)}</group>))}{[[0, -0.35, 0.2, 2.8], [0, -0.35, -1.7, 1.4]].map(([x, y, z, l], i) => <mesh key={i} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[0.36, l, 10, 24]} /><Mat c="#F1F4F9" rough={0.5} /></mesh>)}<mesh position={[0, -0.35, 0.9]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.33, 1.9, 10, 24]} /><Mat c="#E3E9F2" rough={0.5} /></mesh>{[-1.7, 1.7].map((x) => <Box key={x} p={[x, -0.1, -0.9]} a={[0.7, 0.04, 1.5]} k={0.02} c="#F7F9FC" />)}</group>;
/** 地球のまわりを落ち続ける軌道。a: 角度 */
export const Falling: React.FC<{ a: number }> = ({ a }) => { const R = 2.12, at = (h: number): V3 => [Math.cos(h) * R, -Math.sin(h) * R * 0.34, Math.sin(h) * R * -0.94]; const q = at(a), d = at(a + 0.4); const tan = new THREE.Vector3(...d).sub(new THREE.Vector3(...q)).normalize(), out: V3 = [q[0] + tan.x * 1.5, q[1] + tan.y * 1.5, q[2] + tan.z * 1.5], inn = mixV(q, [0, 0, 0], 0.4); return (
  <><mesh rotation={[Math.PI / 2 + 0.347, 0, 0]}><torusGeometry args={[R, 0.018, 8, 160]} /><meshBasicMaterial color="#FFE27A" transparent opacity={0.75} /></mesh><Iss p={q} r={[0.35, -a, 0]} s={0.085} /><Halo p={q} s={0.9} c="#FFE9A8" o={0.7} />
    <Rod a={q} b={out} r={0.03} c="#7FE9FF" glow="#4FC8FF" gi={1} /><Ball p={out} a={0.075} c="#7FE9FF" glow="#4FC8FF" gi={1} /><Rod a={q} b={inn} r={0.03} c="#FF8A6A" glow="#FF5030" gi={1} /><Ball p={inn} a={0.075} c="#FF8A6A" glow="#FF5030" gi={1} /></>
); };
/** 重力 g(地球=1) でとびはねる高さ。T: 1回の時間は重力に合わせる */
export const hop = (u: number, v: number, g: number) => { const T = (2 * v) / (9.8 * g), q = ((u % (T + 0.45)) + T + 0.45) % (T + 0.45); return q < T ? v * q - 4.9 * g * q * q : 0; };
export const hopPose = (t: number, y: number, k = 0): Pose => (y > 0.04 ? { ...floaty(t * 0.6, k), lh: [0.5, 1.6, 0.12], rh: [-0.5, 1.6, 0.12], mouth: "open", eyes: 1.2, brow: 1 } : { ...stand(t, k), hip: 0.74, lh: [0.44, 0.86, -0.1], rh: [-0.44, 0.86, -0.1], mouth: "smile" });
/** 放射線の帯の中をのぼる模型。k: のぼった割合 */
export const Belts: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const q = useMemo(() => { const R = rand(5); return Array.from({ length: 110 }, () => [R() * 6.283, R() * 6.283, R(), R()]); }, []);
  return <>{[[1.9, 0.5, "#FF8A4A", 0.24], [3.5, 0.95, "#FF5A7A", 0.15]].map(([R, r, c, o], i) => <mesh key={i} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1.25]} renderOrder={4 + i}><torusGeometry args={[R as number, r as number, 28, 90]} /><meshStandardMaterial color={c as string} emissive={c as string} emissiveIntensity={0.6} transparent opacity={o as number} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}
    {q.map(([a, b, s, m], i) => { const big = m > 0.4, R = big ? 3.5 : 1.9, r = (big ? 0.95 : 0.5) * (0.4 + 0.6 * s), h = a + t * (big ? 0.7 : 1.4), g = b + t * 6; return <Halo key={i} p={[Math.cos(h) * (R + Math.cos(g) * r), Math.sin(g) * r * 1.25, Math.sin(h) * (R + Math.cos(g) * r)]} s={0.13 + 0.1 * s} c={big ? "#FFB0D0" : "#FFE08A"} o={0.95} />; })}
    <Rod a={[0.98, 0.1, 0.3]} b={[7.5, 0.75, 2.3]} r={0.014} c="#DCE7FF" glow="#DCE7FF" gi={0.6} /><group position={mixV([1.05, 0.107, 0.32], [6.2, 0.62, 1.9], k)}><Ball a={0.08} c="#fff" glow="#FFE9A8" gi={1.2} /><Halo p={[0, 0, 0]} s={0.6} c="#FFF1C0" o={0.95} /></group></>;
};
/** 本当の比率の、地球とケーブル。 */
export const CableModel: React.FC<{ t: number; k: number }> = ({ t, k }) => { const L = 7.53 * 2, top = 1 + L * k, geo = 1 + 2.806 * 2; return (
  <><Rod a={[0, 1, 0]} b={[0, top, 0]} r={0.035} c="#DCE7FF" glow="#BFD4FF" gi={0.9} />{k > 0.4 ? <group position={[0, geo, 0]}><mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.32, 0.09, 12, 36]} /><Mat c="#FFC23A" glow="#FFA020" gi={0.5} /></mesh><Halo p={[0, 0, 0]} s={1.6} c="#FFE0A0" o={0.7} /></group> : null}<Ball p={[0, top, 0]} a={0.2} c="#C9D3E4" glow="#8FA6D8" gi={0.5} /><Halo p={[0, 1 + ((t * 2.2) % 1) * (top - 1), 0]} s={0.7} c="#FFF1C0" o={0.9} /></>
); };
/** 50センチの糸を、ものさしで測る。 */
export const Nano: React.FC<{ t: number; k: number }> = ({ t, k }) => (
    <><Room wall="#DCE9F2" floor="#A9B8C9" view={<mesh position={[0, 2.5, -6]}><planeGeometry args={[9, 6]} /><meshBasicMaterial color="#BFE3F7" /></mesh>} />
      <Table p={[0, 0, 0.9]} w={2.6} /><group position={[0, 0.8, 1.12]}><Box p={[0, 0.02, 0.1]} a={[1.5, 0.03, 0.2]} k={0.01} c="#FFE9A8" />{Array.from({ length: 51 }, (_, i) => <Box key={i} p={[-0.7 + i * 0.028, 0.038, 0.18 - (i % 10 ? 0.02 : 0.045)]} a={[0.006, 0.006, i % 10 ? 0.04 : 0.09]} k={0.001} c="#5A4320" />)}
        <Rod a={[-0.7, 0.1, -0.06]} b={[-0.7 + 1.4 * k, 0.1, -0.06]} r={0.006} c="#26304A" glow="#7FE9FF" gi={0.9} />{Array.from({ length: 9 }, (_, i) => <Halo key={i} p={[-0.7 + 1.4 * k * (i / 8), 0.1, -0.04]} s={0.2 + 0.05 * Math.sin(t * 6 + i)} c="#7FE9FF" o={0.75} />)}{[-0.7, 0.7].map((x) => <Box key={x} p={[x, 0.05, -0.06]} a={[0.05, 0.12, 0.08]} k={0.015} c="#7A8AA6" />)}</group>
      <Doll p={[-0.62, 0, 0.0]} ry={0.22} s={0.95} look={GIRL} pose={{ ...stand(t), lh: [0.2, 1.12, 0.52], rh: [-0.26, 1.1, 0.5], nod: 0.32, turn: 0.2 + 0.2 * Math.sin(t), mouth: "open", eyes: 1.3, brow: 1.2 }} t={t} /><Doll p={[0.62, 0, -0.05]} ry={-0.2} look={{ ...PAPA, top: "#F7F9FC", top2: "#6FA8D8" }} pose={{ ...stand(t, 2), lh: [0.34, 1.12, 0.36], rh: [-0.14, 1.14, 0.5], nod: 0.25, tilt: 0.1, mouth: "flat", brow: 1.2 }} t={t + 1} /></>
);
/** 空へのぼる道と「宇宙 100km」の標識。 */
export const Road: React.FC<{ t: number; u: number }> = ({ t, u }) => {
  const g = useMemo(() => { const P: number[] = [], I: number[] = []; const at = (s: number): [number, number] => (s < 14 ? [0, -s] : [((s - 14) ** 2) * 0.016, -s]); for (let i = 0; i <= 80; i++) { const [y, z] = at(i * 1.1); P.push(-1.55, y + 0.02, z + 6, 1.55, y + 0.02, z + 6); if (i < 80) { const n = i * 2; I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); } } const x = new THREE.BufferGeometry(); x.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); x.setIndex(I); x.computeVertexNormals(); return x; }, []);
  const s = 11 + u * 9, y = s < 14 ? 0 : (s - 14) ** 2 * 0.016, sl = s < 14 ? 0 : Math.atan((s - 14) * 0.032), sign = useMemo(() => { const c = document.createElement("canvas"); c.width = 640; c.height = 400; const q = c.getContext("2d")!; q.fillStyle = "#1457B8"; q.fillRect(0, 0, 640, 400); q.strokeStyle = "#fff"; q.lineWidth = 14; q.strokeRect(16, 16, 608, 368); q.fillStyle = "#fff"; q.font = "900 150px 'Noto Sans JP'"; q.textAlign = "center"; q.fillText("宇宙", 250, 185); q.font = "900 130px 'Noto Sans JP'"; q.fillText("100km", 300, 335); q.beginPath(); q.moveTo(520, 60); q.lineTo(585, 150); q.lineTo(545, 150); q.lineTo(545, 215); q.lineTo(495, 215); q.lineTo(495, 150); q.lineTo(455, 150); q.fill(); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return x; }, []);
  return <><Daylight area={14} top="#07133F" mid="#3F86D6" low="#D8EFFB" /><Stars n={500} size={4} o={0.9} r={500} /><Clouds t={t} seed={4} y={26} n={6} /><Lawn clear={6} c="#8CCB68" /><RoundTree p={[-6.2, 0, -7]} h={4.8} /><RoundTree p={[7.4, 0, -11]} h={5.6} />
    <mesh geometry={g} receiveShadow><meshStandardMaterial color="#5C6678" roughness={0.95} side={THREE.DoubleSide} /></mesh>{Array.from({ length: 24 }, (_, i) => { const q = i * 3.4, a = q < 14 ? 0 : (q - 14) ** 2 * 0.016, b = q < 14 ? 0 : Math.atan((q - 14) * 0.032); return <Box key={i} p={[0, a + 0.06, 6 - q]} r={[b, 0, 0]} a={[0.16, 0.03, 1.5]} k={0.01} c="#fff" />; })}
    <Car p={[0.78, y + 0.03, 6 - s]} r={[sl, Math.PI, 0]} c="#FFC23A" spin={-t * 9} />
    <group position={[1.88, 0, -2.4]} rotation={[0, -0.22, 0]}><Rod a={[0, 0, 0]} b={[0, 3.3, 0]} r={0.06} c="#C9D3E4" /><Box p={[0, 2.75, 0.05]} a={[1.75, 1.12, 0.06]} k={0.02} c="#1457B8" /><mesh position={[0, 2.75, 0.095]}><planeGeometry args={[1.7, 1.06]} /><meshStandardMaterial map={sign} roughness={0.6} /></mesh></group>
    <Doll p={[-2.0, 0, -0.6]} ry={2.75} s={0.84} look={GIRL} pose={{ ...stand(t), rh: [-0.4, 1.74 + Math.sin(t * 3) * 0.04, 0.42], nod: -0.35, mouth: "open", eyes: 1.2 }} t={t} /><Dog p={[-1.75, 0, 0.5]} ry={2.9} t={t} alert={0.8} /></>;
};
export { smooth, sitDown, CloudSea };
