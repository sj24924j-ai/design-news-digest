import { useMemo } from "react";
import * as THREE from "three";
import { GIRL, PAPA } from "../gravity3d/world";
import { Ball, Box, Dog, Doll, Halo, Mat, Puff, Rod, stand, type Look, type Pose, type V3 } from "../../toy/kit";
import { Crag, Sea, Whale } from "../../toy/sea";
import { Car, Clouds, Daylight } from "../../toy/town";
import { clamp01 } from "../kit";
import { lerp, rand, smooth } from "../util";

const mixC = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k)).getHexString()}`;
/** 深さ(m)ごとの水の色。 */
export const waterAt = (d: number) => d < 200 ? mixC("#2BA2E2", "#0C4C8C", d / 200) : mixC("#0C4C8C", "#030A1E", (d - 200) / 750);

/** 海の中のあかりと霧。 */
export const Water: React.FC<{ d: number; near?: number; far?: number; lamp?: number }> = ({ d, near = 10, far = 75, lamp = 1 }) => {
  const c = waterAt(d), s = Math.max(0, 1 - d / 800), n = 1 - s;
  return (
    <>
      <color attach="background" args={[c]} /><fog attach="fog" args={[c, near, far]} />
      <hemisphereLight args={[mixC("#D8F2FF", "#5C86C8", n), mixC("#1E6FA8", "#0A1C40", n), 0.5 + 1.3 * s + 0.25 * n]} />
      <directionalLight position={[6, 24, 10]} intensity={0.25 + 1.9 * s} color={mixC("#F4FBFF", "#7FB0FF", n)} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-bias={-0.0006} shadow-normalBias={0.04} />
      {lamp * n > 0.02 ? <directionalLight position={[-5, 5, 14]} intensity={1.35 * n * lamp} color="#FFF0D4" /> : null}
    </>
  );
};
const round = (s: { fragmentShader: string }) => { s.fragmentShader = s.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n if (length(gl_PointCoord - 0.5) > 0.5) discard;"); };
/** 海の雪（マリンスノー）と泡。v: 上へ流れる速さ（もぐる速さ）。 */
export const Snow: React.FC<{ t: number; v?: number; n?: number; o?: number; c?: string; box?: V3; size?: number }> = ({ t, v = 1.2, n = 420, o = 0.75, c = "#CFE4FF", box = [26, 24, 26], size = 0.09 }) => {
  const [g, base] = useMemo(() => { const R = rand(41), b = Array.from({ length: n }, () => [R(), R(), R(), R()] as const), q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); return [q, b] as const; }, [n]);
  const a = g.attributes.position as THREE.BufferAttribute;
  base.forEach(([x, y, z, w], i) => { const q = (y + (t * v * (0.7 + w * 0.6)) / box[1]) % 1; a.setXYZ(i, (x - 0.5) * box[0] + Math.sin(t * 0.6 + w * 9) * 0.3, ((q + 1) % 1 - 0.5) * box[1], (z - 0.5) * box[2]); });
  a.needsUpdate = true;
  return <points geometry={g} frustumCulled={false}><pointsMaterial color={c} size={size} transparent opacity={o} depthWrite={false} sizeAttenuation onBeforeCompile={round} /></points>;
};
export const Bubbles: React.FC<{ p: V3; t: number; n?: number; h?: number; w?: number; s?: number }> = ({ p, t, n = 16, h = 8, w = 1.2, s = 1 }) => <group position={p}>{Array.from({ length: n }, (_, i) => { const q = (i * 0.618 + t * (0.28 + (i % 4) * 0.05)) % 1; return <mesh key={i} position={[Math.sin(i * 2.4 + t * 2) * w * (0.4 + q), q * h, Math.cos(i * 2.4) * w * 0.6]}><sphereGeometry args={[(0.06 + (i % 4) * 0.04) * s * (1 + q * 0.6), 12, 10]} /><meshStandardMaterial color="#E8FAFF" transparent opacity={0.65 * (1 - q)} roughness={0.05} depthWrite={false} /></mesh>; })}</group>;
/** 水面から差しこむ光のすじ。 */
export const Rays: React.FC<{ t: number; o: number; y?: number }> = ({ t, o, y = 8 }) => o > 0.01 ? <>{Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[-14 + i * 4.8 + Math.sin(t * 0.4 + i), y, -14 - (i % 3) * 4]} rotation={[0, 0, 0.26]}><planeGeometry args={[1.1 + (i % 3) * 0.8, 46]} /><meshBasicMaterial color="#DFF6FF" transparent opacity={0.13 * o} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} /></mesh>)}</> : null;

/** 先へ行くほど消える、あかりのすじ。 */
const BEAM = (() => { const g = new THREE.ConeGeometry(1.25, 5.2, 36, 8, true).translate(0, -2.6, 0), p = g.attributes.position, c: number[] = []; for (let i = 0; i < p.count; i++) { const k = (1 + p.getY(i) / 5.2) ** 2; c.push(k, 0.94 * k, 0.76 * k); } g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); return g; })();
const aboard = (t: number, k = 0, wow = 0): Pose => ({ hip: 0.3, lh: [0.36, lerp(0.5, 0.95, wow), 0.36], rh: [-0.36, lerp(0.5, 0.95, wow) + Math.sin(t * 2 + k) * 0.02, 0.36], lf: [0.15, 0.1, 0.46], rf: [-0.15, 0.1, 0.46], turn: Math.sin(t * 0.9 + k) * 0.4, nod: -0.02, mouth: wow > 0.5 ? "open" : "smile", eyes: 1 + wow * 0.4, brow: 1 + wow * 0.4 });
/** 丸い窓の潜水艇。前が +z。lamp: 前のあかり、wow: 中の人のおどろき。 */
export const Sub: React.FC<{ p?: V3; r?: V3; s?: number; t: number; lamp?: number; wow?: number; arm?: boolean; still?: boolean }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, t, lamp = 0, wow = 0, arm, still }) => {
  const b = still ? 0 : 1, Y = "#FFC21F";
  return (
    <group position={[p[0], p[1] + Math.sin(t * 1.3) * 0.09 * b, p[2]]} rotation={[r[0] + Math.sin(t * 0.9) * 0.02 * b, r[1] + Math.sin(t * 0.6) * 0.04 * b, r[2] + Math.sin(t * 1.1) * 0.025 * b]} scale={s}>
      {/* 中の人たち */}
      <Box p={[0, -0.92, -0.05]} a={[1.7, 0.16, 1.5]} k={0.08} c="#33415E" /><mesh position={[0, 0, -0.62]}><circleGeometry args={[1.42, 40]} /><Mat c="#3C4E74" /></mesh>{[-0.8, 0, 0.8].map((x, i) => <Ball key={x} p={[x, 0.86 - Math.abs(x) * 0.25, -0.58]} a={0.09} c={["#7FE9A0", "#FFD84D", "#FF7A5A"][i]} glow={["#4FD070", "#FFC23A", "#FF5030"][i]} gi={0.9} seg={12} />)}
      <Doll p={[-0.55, -0.84, 0.0]} ry={0.2} s={0.94} look={GIRL} pose={aboard(t, 0, wow)} t={t} /><Doll p={[0.5, -0.84, -0.14]} ry={-0.15} s={1.06} look={PAPA} pose={aboard(t, 2, wow)} t={t + 1} /><Dog p={[-0.02, -0.84, 0.72]} s={0.62} t={t} alert={wow} />
      <pointLight position={[0, 0.9, 0.7]} intensity={3.2} distance={3.4} decay={1.4} color="#FFE9C2" />
      {/* 窓 */}
      <mesh renderOrder={7}><sphereGeometry args={[1.5, 48, 32]} /><meshStandardMaterial color="#CDEFFF" transparent opacity={0.13} roughness={0.05} depthWrite={false} /></mesh>
      <mesh renderOrder={8} position={[-0.62, 0.78, 1.08]} rotation={[-0.55, -0.5, 0.5]}><circleGeometry args={[0.2, 24]} /><meshBasicMaterial color="#fff" transparent opacity={0.4} depthWrite={false} /></mesh>
      {/* 船体 */}
      <mesh rotation={[0, 0, 0]} position={[0, 0, -0.35]} castShadow><torusGeometry args={[1.5, 0.15, 14, 48]} /><Mat c={Y} rough={0.4} /></mesh>
      <mesh position={[0, 0, -0.42]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.5, 2.2, 1.5]} castShadow receiveShadow><sphereGeometry args={[1, 36, 20, 0, 6.2832, 0, Math.PI / 2]} /><meshStandardMaterial color={Y} roughness={0.42} side={THREE.DoubleSide} /></mesh><mesh position={[0, 0, -1.35]}><torusGeometry args={[1.37, 0.07, 10, 40]} /><Mat c="#fff" /></mesh>
      <Box p={[0, 1.55, -1.0]} a={[0.7, 0.55, 1.2]} k={0.16} c="#fff" /><Box p={[0, 1.86, -1.15]} a={[0.42, 0.2, 0.6]} k={0.08} c="#EF5B4C" /><Rod a={[0.1, 1.9, -1.2]} b={[0.1, 2.6, -1.25]} r={0.03} c="#C9D3E4" /><Ball p={[0.1, 2.64, -1.25]} a={0.08} c="#FF6B4A" glow="#FF4020" gi={0.4 + Math.max(0, Math.sin(t * 4))} />
      {[-1, 1].map((d) => <group key={d}><Rod a={[d * 0.95, -1.62, 0.9]} b={[d * 0.95, -1.62, -2.0]} r={0.12} c="#EF5B4C" /><Rod a={[d * 0.95, -1.62, 0.2]} b={[d * 0.75, -1.1, -0.3]} r={0.07} c="#8A93A3" /><Rod a={[d * 0.95, -1.62, -1.5]} b={[d * 0.75, -0.95, -1.4]} r={0.07} c="#8A93A3" />
        <group position={[d * 1.75, 0.1, -1.4]} rotation={[Math.PI / 2, 0, 0]}><mesh castShadow><cylinderGeometry args={[0.36, 0.36, 0.7, 24, 1, true]} /><meshStandardMaterial color="#fff" side={THREE.DoubleSide} /></mesh><mesh rotation={[0, t * 9, 0]}><boxGeometry args={[0.62, 0.05, 0.12]} /><Mat c="#44557A" /></mesh><mesh rotation={[0, t * 9 + 1.57, 0]}><boxGeometry args={[0.62, 0.05, 0.12]} /><Mat c="#44557A" /></mesh></group>
        <Rod a={[d * 0.65, 1.35, -0.3]} b={[d * 0.82, 1.62, 0.1]} r={0.05} c="#8A93A3" /><mesh position={[d * 0.82, 1.62, 0.22]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.2, 0.15, 0.3, 20]} /><Mat c="#33415E" /></mesh><mesh position={[d * 0.82, 1.62, 0.385]}><circleGeometry args={[0.17, 24]} /><meshBasicMaterial color={lamp > 0.05 ? "#FFFBE6" : "#A9B7C8"} /></mesh>
        {lamp > 0.02 ? <><Halo p={[d * 0.82, 1.62, 0.5]} s={1.5} c="#FFF1C4" o={0.8 * lamp} /><mesh geometry={BEAM} position={[d * 0.82, 1.62, 0.4]} rotation={[-0.75, 0, d * 0.16]} renderOrder={5}><meshBasicMaterial vertexColors transparent opacity={0.2 * lamp} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} /></mesh></> : null}</group>)}
      {arm ? <><Rod a={[-0.95, -1.2, 0.4]} b={[-1.25, -0.9, 1.5]} r={0.08} c="#C9D3E4" /><Ball p={[-1.25, -0.9, 1.5]} a={0.13} c="#EF5B4C" /><Rod a={[-1.25, -0.9, 1.5]} b={[-0.75, -0.95, 2.3]} r={0.07} c="#C9D3E4" /></> : null}
    </group>
  );
};
/** 魚。頭が +x。 */
export const Fishy: React.FC<{ p: V3; s?: number; ry?: number; t: number; k?: number; c: string; fin?: string }> = ({ p, s = 1, ry = 0, t, k = 0, c, fin }) => { const w = Math.sin(t * 7 + k) * 0.28; return (
  <group position={p} rotation={[0, ry + w * 0.2, 0]} scale={s}><Ball s={[1.25, 0.78, 0.34]} a={0.6} c={c} rough={0.5} /><group position={[-0.66, 0, 0]} rotation={[0, w, 0]}>{[-1, 1].map((d) => <mesh key={d} position={[-0.26, d * 0.17, 0]} rotation={[0, 0, d * -0.6]} castShadow><coneGeometry args={[0.16, 0.6, 4]} /><Mat c={fin ?? c} /></mesh>)}</group><mesh position={[-0.05, 0.5, 0]} scale={[1, 1, 0.2]}><coneGeometry args={[0.42, 0.34, 4]} /><Mat c={fin ?? c} /></mesh>{[-1, 1].map((d) => <group key={d}><Ball p={[0.46, 0.12, d * 0.13]} a={0.095} c="#fff" seg={12} /><Ball p={[0.5, 0.12, d * 0.19]} a={0.055} c="#14141C" seg={10} /></group>)}</group>
); };
/** 海面。 */
export const Surface: React.FC<{ t: number; y: number }> = ({ t, y }) => (
  <><Daylight area={14} /><Clouds t={t} seed={5} y={42} /><Sea t={t} y={0} size={420} at={[0, -130]} amp={0.22} freq={0.6} seg={130} c="#1F8FD6" o={0.9} />
    <Sub p={[0, y, 0]} r={[0, 0.3, 0]} t={t} wow={y < 0.4 ? 1 : 0} />{Array.from({ length: 14 }, (_, i) => { const a = i * 0.45, q = (t * 0.5 + i * 0.37) % 1; return <Puff key={i} p={[Math.cos(a) * (1.7 + q), 0.15, -0.4 + Math.sin(a) * (2.2 + q)]} s={1.1} c="#fff" o={0.5 * (1 - q)} />; })}</>
);
/** もぐりはじめ。u: 秒。 */
export const Dive: React.FC<{ t: number; u: number }> = ({ t, u }) => (
  <><Water d={4} far={70} /><Rays t={t} o={1.4} y={2} /><group position={[0, 7.6 + u * 1.3, -20]}><Sea t={t} size={150} amp={0.35} freq={0.5} seg={60} c="#A6E6FF" /></group><Snow t={t} v={2} o={0.4} />
    <Sub p={[0, 3.2 - u * 1.7, 0]} r={[0.08, 0.35, 0]} t={t} wow={0.7} /><Bubbles p={[0, 1.4 - u * 1.4, -0.8]} t={t} n={34} h={9} w={2} s={1.4} />
    {Array.from({ length: 14 }, (_, i) => <Fishy key={i} p={[((i * 2.7 + t * 1.6) % 24) - 12, 3.5 + Math.sin(i * 1.7) * 2.5, -7 - (i % 4) * 2]} s={0.55} t={t} k={i} c={i % 2 ? "#FFC23A" : "#5FC8F2"} />)}</>
);
/** 赤い魚と赤いボールの色が消えていく。k: 0→1 */
export const RedGone: React.FC<{ t: number; k: number; d: number }> = ({ t, k, d }) => {
  const c = (a: string, b = "#2B3A48") => mixC(a, b, k);
  return <><Water d={d} far={60} /><Rays t={t} o={1} /><Snow t={t} v={2} o={0.45} />
    <Sub p={[0.65, 1.6, -2.4]} r={[0, -0.3, 0]} t={t} wow={0.6} /><Bubbles p={[1, 2.6, -3.5]} t={t} n={12} />
    {([[-1.0, -0.5, 2.4, 1.15, 0], [1.2, -1.5, 2.6, 0.95, 2], [-1.1, -2.3, 1.7, 0.8, 4], [-2.4, 1.3, 0, 0.75, 7]] as const).map(([x, y, z, s, q], i) => <Fishy key={i} p={[x + Math.sin(t * 0.7 + q) * 0.35, y + Math.sin(t * 1.1 + q) * 0.12, z]} s={s} t={t} k={q} c={c("#F2402E")} fin={c("#FF7A50", "#34465A")} />)}</>;
};
/** うす暗い海。大きなクジラの影が横切る。 */
export const Twilight: React.FC<{ t: number; u: number; d: number }> = ({ t, u, d }) => (
  <><Water d={d} near={12} far={95} lamp={0.4} /><Rays t={t} o={0.55} y={10} /><Halo p={[2, 26, -34]} s={[46, 30, 1]} c="#5FB4F0" o={0.5} /><Snow t={t} v={2.2} o={0.6} />
    <Sub p={[-0.6, -0.4, 0]} r={[-0.05, 0.4, 0]} t={t} lamp={0.35} wow={1} /><Whale p={[lerp(13, -5, clamp01(u / 4.4)), 6.6, -15]} r={[0.05, -1.35, 0]} s={1.35} t={t} c="#0F3A66" belly="#17507F" /></>
);
const DIVER: Look = { skin: "#F2C39B", hair: "#1B2230", top: "#20293A", top2: "#FFC21F", pants: "#20293A", shoe: "#FFC21F" };
/** スキューバの記録の深さ。 */
export const Scuba: React.FC<{ t: number; d: number }> = ({ t, d }) => (
  <><Water d={d} near={12} far={70} lamp={1.6} /><Snow t={t} v={0.9} o={0.6} />
    <Rod a={[-0.9, 30, 1.0]} b={[-0.9, -30, 1.0]} r={0.035} c="#FFE7A0" /><group position={[-1.45, -0.5, 1]} rotation={[0.1, 0.4, 0.05 + Math.sin(t) * 0.05]}>
      <Doll p={[0, 0, 0]} s={1.15} look={DIVER} pose={{ ...stand(t), hip: 0.86, lh: [0.36, 1.35, 0.2], rh: [-0.5, 0.9 + Math.sin(t * 2) * 0.05, 0.3], lf: [0.14, 0.02, Math.sin(t * 3) * 0.25], rf: [-0.14, 0.02, -Math.sin(t * 3) * 0.25], turn: 0.2, mouth: "flat", eyes: 1.2 }} t={t} />
      <mesh position={[0, 1.76, 0.32]} rotation={[0, 0.1, 0]}><torusGeometry args={[0.22, 0.045, 10, 30]} /><Mat c="#FFC21F" /></mesh><mesh position={[0.02, 1.76, 0.34]}><circleGeometry args={[0.21, 24]} /><meshStandardMaterial color="#BFEFFF" transparent opacity={0.35} /></mesh>
      {[-0.17, 0.17].map((x) => <Rod key={x} a={[x, 0.75, -0.36]} b={[x, 1.45, -0.36]} r={0.15} c="#F2F5FA" />)}<Bubbles p={[0, 1.95, 0.3]} t={t} n={16} h={7} w={0.4} s={0.9} /></group>
    <Sub p={[1.25, 0.6, -3.4]} r={[0, -0.45, 0]} t={t} lamp={0.5} wow={1} /></>
);
/** 永遠の夜。k: あかりがつく(0→1)。 */
export const Night: React.FC<{ t: number; k: number; d: number }> = ({ t, k, d }) => (
  <><Water d={d} near={8} far={50} lamp={0.35 + 0.65 * k} /><Snow t={t} v={1.8} o={0.25 + 0.6 * k} size={0.075} /><Sub p={[0, 0.2, 0]} r={[0.05, 0.42, 0]} t={t} lamp={k} wow={1 - k * 0.6} /></>
);
const Jelly: React.FC<{ p: V3; s: number; t: number; k: number; c: string }> = ({ p, s, t, k, c }) => { const q = Math.sin(t * 2.6 + k), w = 1 + q * 0.12; return (
  <group position={[p[0], p[1] + Math.sin(t * 0.9 + k) * 0.35, p[2]]} rotation={[0.15 * Math.sin(k), 0, 0.2 * Math.sin(t * 0.5 + k)]} scale={s}><Halo p={[0, 0.1, 0]} s={4.4} c={c} o={0.55} />
    <mesh scale={[w, 1.05 / w, w]} renderOrder={6}><sphereGeometry args={[0.9, 32, 18, 0, 6.2832, 0, 1.65]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.0} transparent opacity={0.55} side={THREE.DoubleSide} depthWrite={false} /></mesh><Ball p={[0, 0.3, 0]} s={[1, 0.6, 1]} a={0.4} c="#fff" glow={c} gi={1.6} />
    {Array.from({ length: 9 }, (_, i) => { const a = i * 0.698, f = (j: number): V3 => [Math.cos(a) * 0.72 * (1 - j * 0.09) + Math.sin(t * 2 + j * 0.8 + i) * 0.07 * j, -j * 0.42, Math.sin(a) * 0.72 * (1 - j * 0.09)]; return [0, 1, 2, 3, 4].map((j) => <Rod key={`${i}${j}`} a={f(j)} b={f(j + 1)} r={0.035} c={c} glow={c} gi={1.2} />); })}</group>
); };
const Angler: React.FC<{ p: V3; s: number; t: number }> = ({ p, s, t }) => (
  <group position={[p[0] + Math.sin(t * 0.8) * 0.2, p[1] + Math.sin(t * 1.1) * 0.12, p[2]]} rotation={[0, -0.55, 0]} scale={s}><Ball s={[1.25, 1, 0.85]} a={1} c="#4A3F63" rough={0.6} /><mesh position={[0.72, -0.22, 0]} rotation={[0, 0, -0.18]} scale={[1, 0.62, 0.82]}><sphereGeometry args={[0.72, 28, 18]} /><Mat c="#12091C" /></mesh>
    {Array.from({ length: 9 }, (_, i) => { const a = -1.1 + i * 0.275; return [1, -1].map((d) => <mesh key={`${i}${d}`} position={[0.78 + Math.cos(a) * 0.62, -0.2 + d * 0.36, Math.sin(a) * 0.62]} rotation={[d > 0 ? Math.PI : 0, 0, 0]}><coneGeometry args={[0.05, 0.3, 6]} /><Mat c="#F4F0FF" glow="#BFD8FF" gi={0.4} /></mesh>); })}
    {[-1, 1].map((d) => <group key={d}><Ball p={[0.72, 0.52, d * 0.48]} a={0.15} c="#EAF6FF" glow="#BFE8FF" gi={0.6} /><Ball p={[0.83, 0.54, d * 0.54]} a={0.075} c="#0A0A14" /></group>)}
    <Rod a={[0.35, 0.92, 0]} b={[0.75, 1.75, 0]} r={0.045} c="#5B4E78" /><Rod a={[0.75, 1.75, 0]} b={[1.55, 1.72 + Math.sin(t * 2) * 0.08, 0]} r={0.035} c="#5B4E78" /><Ball p={[1.6, 1.66 + Math.sin(t * 2) * 0.08, 0]} a={0.17} c="#F2FFD8" glow="#C8FF6A" gi={2.4} /><Halo p={[1.6, 1.66, 0.1]} s={3.4} c="#C8FF7A" o={0.95} /><pointLight position={[1.7, 1.3, 0.6]} intensity={9} distance={5} color="#D8FF9A" />
    <group position={[-1.15, 0, 0]} rotation={[0, Math.sin(t * 5) * 0.3, 0]}><mesh position={[-0.35, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1, 0.25]}><coneGeometry args={[0.7, 0.9, 5]} /><Mat c="#5B4E78" /></mesh></group></group>
);
/** 光る生き物。 */
export const Glow: React.FC<{ t: number; d: number }> = ({ t, d }) => (
  <><Water d={d} near={12} far={60} lamp={0.35} /><Snow t={t} v={0.5} n={260} o={0.95} c="#7FF0FF" size={0.12} />
    <Angler p={[-0.85, 1.6, 0.6]} s={1.05} t={t} /><Jelly p={[1.55, 3.3, -1]} s={0.95} t={t} k={1} c="#FF7AD8" /><Jelly p={[-2.6, 5.0, -4]} s={0.9} t={t} k={3} c="#5FD8FF" /><Jelly p={[1.2, -0.7, 1.2]} s={0.6} t={t} k={5} c="#7F9BFF" /><Jelly p={[-1.9, -1.9, -2]} s={0.7} t={t} k={7} c="#7FFFC8" /><Jelly p={[4.4, 1.0, -7]} s={1} t={t} k={4} c="#C08AFF" /></>
);

const Peak: React.FC<{ p: V3; h: number; w: number; snow: string; c: string; rough?: number; seed: number; cap: number }> = ({ p, h, w, snow, c, rough = 0, seed, cap }) => {
  const g = useMemo(() => {
    const R = rand(seed), N = 40, M = 22, pos: number[] = [], col: number[] = [], idx: number[] = [], a = new THREE.Color(c), b = new THREE.Color(snow);
    const wob = Array.from({ length: N }, () => R());
    for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const v = j / M, f = (i / N) * 6.2832, ridge = rough * (0.5 + 0.5 * Math.cos(f * 4)) * 0.45 + rough * (wob[i] - 0.5) * 0.35, rr = w * (rough ? (1 - v) ** 0.95 : (1 - v) ** 1.55 + 0.045) * (1 - ridge * (1 - v * 0.5)); pos.push(Math.cos(f) * rr, v * h, Math.sin(f) * rr); const k = clamp01((v - cap + (wob[(i * 3) % N] - 0.5) * 0.14) * 22), q = a.clone().multiplyScalar(0.86 + wob[(i * 7 + j * 3) % N] * 0.26).lerp(b, k); col.push(q.r, q.g, q.b); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const q = j * N + i, r = j * N + ((i + 1) % N); idx.push(q, q + N, r, r, q + N, r + N); }
    const n = pos.length / 3; pos.push(0, h, 0); col.push(b.r, b.g, b.b); for (let i = 0; i < N; i++) idx.push(M * N + i, n, M * N + ((i + 1) % N));
    const e = new THREE.BufferGeometry(); e.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); e.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); e.setIndex(idx); e.computeVertexNormals(); return e;
  }, [h, w, snow, c, rough, seed, cap]);
  return <mesh geometry={g} position={p} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.95} flatShading={rough > 0} side={THREE.DoubleSide} /></mesh>;
};
/** 海の断面模型（1 = 1000m、水面が y=0）。fuji/ever: 山をしずめた度合い(0→1)。 */
export const Tank: React.FC<{ t: number; fuji?: number; ever?: number; sub: number }> = ({ t, fuji = 0, ever = 0, sub }) => (
  <>
    <Daylight area={11} at={[0, -5, 0]} top="#2C78D6" /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -13, 0]} receiveShadow><planeGeometry args={[500, 500]} /><Mat c="#E9E3D2" rough={1} /></mesh>
    {/* 海底の断面：左に4000mの棚、右にいちばん深い所 */}
    <Box p={[-3.6, -8.2, 0]} a={[4.8, 8.4, 5]} k={0.12} c="#9C7E60" rough={1} /><Box p={[0, -11.92, 0]} a={[12, 2, 5]} k={0.12} c="#86694E" rough={1} /><Box p={[5.7, -6.8, 0]} a={[0.8, 10.4, 5]} k={0.1} c="#9C7E60" rough={1} />
    {Array.from({ length: 16 }, (_, i) => <Ball key={i} p={[-5.6 + (i % 4) * 1.2, -5.2 - Math.floor(i / 4) * 1.6, 2.5]} s={[1.4, 0.8, 0.14]} a={0.24} c={i % 2 ? "#7D6148" : "#B59674"} seg={8} />)}
    {fuji > 0.01 ? <Peak p={[-3.55, -4 + (1 - fuji) * 6.5, 0.2]} h={3.776} w={2.3} snow="#fff" c="#4F74A8" seed={3} cap={0.72} /> : null}
    {ever > 0.01 ? <Peak p={[2.05, -10.92 + (1 - ever) * 14, 0.1]} h={8.849} w={3.1} snow="#F4F8FF" c="#6E6A78" rough={1} seed={9} cap={0.45} /> : null}
    <mesh position={[0, -5.46, 0]} renderOrder={6}><boxGeometry args={[12, 10.92, 4.96]} /><meshStandardMaterial color="#1E86D8" transparent opacity={0.24} roughness={0.12} depthWrite={false} /></mesh><mesh position={[0, -8, 0]} renderOrder={7}><boxGeometry args={[12.01, 5.84, 4.97]} /><meshStandardMaterial color="#062A66" transparent opacity={0.24} depthWrite={false} /></mesh>
    <Sea t={t} y={0} size={12} amp={0.05} freq={2} seg={30} c="#7FD6FF" o={0.75} />
    {Array.from({ length: 11 }, (_, i) => <Box key={i} p={[-0.95, -i, 2.52]} a={[i % 5 ? 0.35 : 0.7, 0.05, 0.03]} k={0.01} c="#fff" />)}<Box p={[-0.95, -5.46, 2.51]} a={[0.05, 10.9, 0.03]} k={0.01} c="#fff" />
    <group position={[0, -sub, 2.75]}><Sub s={0.2} t={t} r={[0, 0.6, 0]} /><Halo p={[0, 0, 0.3]} s={1.6} c="#FFE08A" o={0.8} /></group>
  </>
);
/** 発泡スチロールのカップがちぢむ。k: 0→1 */
export const Cup: React.FC<{ t: number; k: number; d: number }> = ({ t, k, d }) => {
  const s = lerp(1, 0.42, k);
  return <><Water d={d} near={10} far={46} lamp={1.1} /><Snow t={t} v={1.4} o={0.6} /><Sub p={[0.55, 0.35, -2.2]} r={[0, 0.12, 0]} s={1.05} t={t} lamp={0.4} wow={1} arm />
    <group position={[-0.25, -0.65 + Math.sin(t * 1.3) * 0.08, 0.75]} rotation={[0.18, t * 0.3, 0.05 + Math.sin(t * 40) * 0.02 * (k > 0.02 && k < 0.98 ? 1 : 0)]} scale={s * 1.15}><mesh castShadow><cylinderGeometry args={[0.62, 0.45, 1.15, 40]} /><Mat c="#FFFDF7" rough={0.9} /></mesh><mesh position={[0, 0.57, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.62, 0.05, 10, 40]} /><Mat c="#fff" /></mesh><mesh position={[0, 0.585, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.6, 40]} /><Mat c="#FFE3B8" /></mesh>
      <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.565, 0.515, 0.36, 40]} /><Mat c="#EF5B4C" /></mesh>{Array.from({ length: 8 }, (_, i) => <Ball key={i} p={[Math.sin(i * 0.785) * 0.55, 0.02, Math.cos(i * 0.785) * 0.55]} a={0.07} c="#FFE08A" seg={10} />)}</group>
    {k > 0.02 && k < 0.98 ? Array.from({ length: 6 }, (_, i) => { const a = i * 1.047 + 0.3, q = 1.75 - ((t * 1.6) % 1) * 0.6; return <mesh key={i} position={[-0.25 + Math.cos(a) * q, -0.65 + Math.sin(a) * q, 0.9]} rotation={[0, 0, a + Math.PI / 2]}><coneGeometry args={[0.13, 0.34, 4]} /><Mat c="#FFB43A" glow="#FFB43A" gi={0.6} /></mesh>; }) : null}</>;
};
/** いちばん深い所を泳ぐ魚（クサウオのなかま）。頭が +x。 */
const Snail: React.FC<{ p: V3; s: number; t: number; k?: number; ry?: number }> = ({ p, s, t, k = 0, ry = 0 }) => {
  const w = (i: number) => Math.sin(t * 4.5 + k - i * 0.5) * 0.045 * (i + 1), c = "#DCE9FF";
  return (
    <group position={[p[0], p[1] + Math.sin(t * 1.4 + k) * 0.1, p[2]]} rotation={[0, ry, 0.04]} scale={s}><Ball p={[0.1, 0, 0]} s={[1, 0.88, 0.86]} a={0.74} c={c} glow="#7FA8E8" gi={0.22} rough={0.3} />
      {Array.from({ length: 34 }, (_, j) => j / 3).map((i) => <group key={i} position={[-0.38 - i * 0.24, 0.02, w(i)]}><Ball s={[1.1, 1.1, 0.7]} a={0.56 * (1 - i * 0.075)} c={c} glow="#7FA8E8" gi={0.22} rough={0.3} seg={16} /><Ball s={[0.8, 1, 0.09]} a={0.7 - i * 0.032} c="#B4CCF4" glow="#7FA8E8" gi={0.12} seg={14} /></group>)}
      <mesh position={[-3.25, 0.02, w(11)]} scale={[1.3, 0.9, 0.1]}><sphereGeometry args={[0.42, 16, 12]} /><meshStandardMaterial color="#BFD8FF" transparent opacity={0.6} /></mesh>
      {[-1, 1].map((d) => <group key={d}><Ball p={[0.52, 0.22, d * 0.5]} a={0.115} c="#14141C" seg={16} /><Ball p={[0.57, 0.27, d * 0.59]} a={0.035} c="#fff" seg={8} />{[0, 1, 2, 3].map((j) => <mesh key={j} position={[0.05 - j * 0.12, -0.3 - j * 0.02, d * (0.68 + j * 0.03)]} rotation={[0.7 * d, 0, 0.9 - j * 0.35 + Math.sin(t * 5 + k) * 0.2]} scale={[1, 0.34, 0.12]}><sphereGeometry args={[0.36, 14, 10]} /><Mat c="#F2F8FF" /></mesh>)}</group>)}
      <mesh position={[0.76, -0.16, 0]} rotation={[0, Math.PI / 2, Math.PI]}><torusGeometry args={[0.2, 0.026, 8, 24, Math.PI]} /><Mat c="#5A78B0" /></mesh></group>
  );
};
export const FishZone: React.FC<{ t: number; u: number; d: number }> = ({ t, u, d }) => (
  <><Water d={d} near={10} far={46} lamp={1.2} /><Snow t={t} v={0.8} o={0.7} /><Sub p={[0.9, 1.75, -3.6]} r={[0.1, -0.12, 0]} t={t} lamp={1} wow={1} />
    <Snail p={[lerp(-0.6, 1.5, clamp01(u / 5)), -1.1, 1.6]} s={0.95} ry={-0.45} t={t} /><Snail p={[lerp(-2.2, -0.9, clamp01(u / 5)), 0.5, 0]} s={0.5} ry={-0.3} t={t} k={2} /></>
);
/** 海の底の地面。 */
const Floor: React.FC<{ y?: number }> = ({ y = 0 }) => {
  const g = useMemo(() => { const q = new THREE.PlaneGeometry(120, 120, 90, 90).rotateX(-Math.PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); p.setY(i, (Math.sin(x * 0.6) * Math.cos(z * 0.5) * 0.14 + Math.sin(x * 0.17 + z * 0.21) * 0.6) * smooth(r, 3, 14)); } q.computeVertexNormals(); return q; }, []);
  return <group position={[0, y, 0]}><mesh geometry={g} receiveShadow><Mat c="#B9A98C" rough={1} /></mesh>{Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = 4.5 + (i * 1.7) % 16; return <mesh key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r - 3]} rotation={[i, i * 2, 0]} scale={[1, 0.6, 1]} castShadow><dodecahedronGeometry args={[0.2 + (i % 5) * 0.14, 0]} /><Mat c="#8C7C66" rough={1} flat /></mesh>; })}</group>;
};
/** 着底。q: 着いてからの秒。 */
export const Landing: React.FC<{ t: number; q: number; d: number }> = ({ t, q, d }) => (
  <><Water d={d} near={12} far={48} lamp={1.1} /><Snow t={t} v={0.4} o={0.55} /><Floor /><Sub p={[0, q < 0 ? 1.76 - q * 3.0 : 1.76, 0]} r={[0, 0.35, 0]} t={t} lamp={1} wow={1} still={q > 0} />
    {q > 0 ? Array.from({ length: 30 }, (_, i) => { const a = i * 0.2094, r = 1.6 + Math.sqrt(q) * 3.2; return <Puff key={i} p={[Math.cos(a) * r, 0.4 + q * 0.5 * (1 + (i % 3) * 0.4), Math.sin(a) * r * 0.8]} s={2.2 + q * 1.4} c="#CDBD9E" o={0.75 * (1 - clamp01(q / 2.9))} />; }) : null}</>
);
/** 指先に車1台ぶんの重さ。k: 車がのる(0→1)。 */
export const Finger: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const sh = k > 0.95 ? Math.sin(t * 46) * 0.02 : 0, po: Pose = { ...stand(t, 1), hip: lerp(0.89, 0.62, k), lean: 0.04, lh: [0.6, 0.92, 0.12], rh: [-0.3, lerp(2.02, 1.86, k), 0.1], lf: [0.3, 0.06, 0.02], rf: [-0.3, 0.06, 0.02], turn: -0.12, tilt: 0, nod: -0.22, mouth: k > 0.5 ? "open" : "flat", eyes: 1.4, brow: 1.7 };
  return <><color attach="background" args={["#0E2A55"]} /><fog attach="fog" args={["#0E2A55", 24, 60]} /><hemisphereLight args={["#E2ECFF", "#3A5A90", 1.5]} /><directionalLight position={[6, 14, 10]} intensity={2.7} color="#FFF1D6" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={12} shadow-camera-bottom={-4} shadow-bias={-0.0006} shadow-normalBias={0.03} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[200, 200]} /><Mat c="#1D4580" rough={1} /></mesh>{Array.from({ length: 21 }, (_, i) => <group key={i}><Box p={[(i - 10) * 2, 0.005, 0]} a={[0.03, 0.01, 40]} k={0.003} c="#3C6BB0" /><Box p={[0, 0.005, (i - 10) * 2]} a={[40, 0.01, 0.03]} k={0.003} c="#3C6BB0" /></group>)}
    <group position={[sh, 0, 0]}><Doll p={[0.35, 0, 0]} s={1.6} look={PAPA} pose={po} t={t} /></group><Doll p={[-1.7, 0, 1.3]} ry={0.5} s={1.05} look={GIRL} pose={{ ...stand(t), lh: [0.42, 1.28, 0.26], rh: [-0.42, 1.28, 0.26], nod: -0.3, mouth: "open", eyes: 1.45, brow: 1.5 }} t={t} />
    <group position={[-0.15 + sh, 3.18 - 0.26 * k + (1 - k) * 3.5, 0.16]} rotation={[0, 0.55, sh * 2]}><Car p={[0, 0, 0]} c="#EF5B4C" /></group>
    {k > 0.95 ? Array.from({ length: 8 }, (_, i) => { const a = i * 0.785 + 0.2, q = 0.55 + ((t * 1.2 + i * 0.13) % 1) * 0.3; return <Rod key={i} a={[-0.15 + Math.cos(a) * q, 2.85 + Math.sin(a) * q * 0.6, 1.3]} b={[-0.15 + Math.cos(a) * (q + 0.35), 2.85 + Math.sin(a) * (q + 0.35) * 0.6, 1.3]} r={0.045} c="#FFD84D" glow="#FFC23A" gi={0.8} />; }) : null}</>;
};
/** エビに似た生き物（ヨコエビのなかま）。頭が +x。 */
const Amphi: React.FC<{ p: V3; s: number; ry: number; t: number; k: number }> = ({ p, s, ry, t, k }) => { const hop = Math.abs(Math.sin(t * 1.6 + k)) * 0.12, at = (i: number) => { const a = 0.25 + i * 0.3, R = 0.62 - i * 0.012; return [Math.cos(a) * R * 1.25, 0.5 + Math.sin(a) * R, a] as const; }; return (
  <group position={[p[0], p[1] + hop, p[2]]} rotation={[0, ry, 0]} scale={s}>
    {Array.from({ length: 10 }, (_, i) => { const [x, y, a] = at(i); return <group key={i} position={[x, y, 0]} rotation={[0, 0, a]}><Ball s={[1.05, 0.62, 0.8]} a={0.34 - i * 0.02} c={i % 2 ? "#FFF3E6" : "#FFD9B8"} glow="#FFB070" gi={0.1} rough={0.3} seg={20} />{i < 7 ? [-1, 1].map((d) => <Rod key={d} a={[-0.2, 0, d * 0.16]} b={[-0.52 - 0.05 * Math.sin(t * 9 + i + k), Math.sin(t * 9 + i * 0.8 + k) * 0.1, d * 0.3]} r={0.026} c="#FFC08A" />) : null}</group>; })}
    <Ball p={[0.83, 0.52, 0]} s={[0.85, 1, 0.85]} a={0.27} c="#FFE6CC" rough={0.3} />{[-1, 1].map((d) => <group key={d}><Ball p={[0.96, 0.6, d * 0.19]} a={0.075} c="#14141C" seg={14} /><Ball p={[0.99, 0.63, d * 0.235]} a={0.024} c="#fff" seg={8} /><Rod a={[1.0, 0.68, d * 0.08]} b={[1.75, 1.15 + Math.sin(t * 4 + d) * 0.1, d * 0.4]} r={0.02} c="#FFB06A" /><Rod a={[1.02, 0.5, d * 0.08]} b={[1.6, 0.62 + Math.sin(t * 5 + d) * 0.08, d * 0.45]} r={0.018} c="#FFB06A" /><Rod a={[0.85, 0.36, d * 0.14]} b={[1.12, 0.12 + Math.sin(t * 6 + d) * 0.05, d * 0.22]} r={0.045} r2={0.02} c="#FFC08A" /></group>)}
    {[-0.5, 0, 0.5].map((a) => <mesh key={a} position={[-0.86, 0.18, a * 0.3]} rotation={[a * 0.6, 0, 2.5]} scale={[1, 1, 0.3]}><coneGeometry args={[0.09, 0.42, 8]} /><Mat c="#FFD9B8" /></mesh>)}
  </group>
); };
export const Shrimps: React.FC<{ t: number; d: number }> = ({ t, d }) => (
  <><Water d={d} near={11} far={46} lamp={1.2} /><Snow t={t} v={0.3} o={0.6} /><Floor /><Sub p={[0.9, 2.3, -5]} r={[0.06, -0.1, 0]} t={t} lamp={1} wow={1} still /><Amphi p={[-0.45, 0.05, 2.0]} s={1.05} ry={-0.35} t={t} k={0} /><Amphi p={[1.35, 0.02, 0.4]} s={0.7} ry={-2.4} t={t} k={2} /><Amphi p={[-1.7, 0.02, 0.1]} s={0.62} ry={0.4} t={t} k={4} /><Amphi p={[0.9, 0.02, 3.6]} s={0.5} ry={2.7} t={t} k={5} /></>
);
/** 底にたどり着いていたプラスチックごみ。 */
export const Trash: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const bag = useMemo(() => { const N = 60, M = 24, pos: number[] = [], idx: number[] = []; for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const v = j / M, f = (i / N) * 6.2832, r = (v < 0.72 ? 0.62 * Math.sqrt(Math.min(1, v * 5)) * (1 + 0.28 * Math.sin(v * 3.6)) : lerp(0.72, 0.34, smooth(v, 0.72, 0.95))) * (1 + (0.03 + 0.09 * v) * Math.sin(f * 9 + v * 3)); pos.push(Math.cos(f) * r, -0.8 + v * 1.6, Math.sin(f) * r * 0.72); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const q = j * N + i, w = j * N + ((i + 1) % N); idx.push(q, q + N, w, w, q + N, w + N); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }, []);
  return <><Water d={d} near={11} far={46} lamp={1.2} /><Snow t={t} v={0.3} o={0.6} /><Floor /><Sub p={[0.9, 2.3, -5]} r={[0.06, -0.1, 0]} t={t} lamp={1} wow={0.6} still />
    <group position={[-0.7, 1.05 + Math.sin(t * 1.2) * 0.08, 1.2]} rotation={[0.1, t * 0.15, 0.2 + Math.sin(t) * 0.08]}><mesh geometry={bag} castShadow><meshStandardMaterial color="#F6FBFF" transparent opacity={0.62} roughness={0.2} side={THREE.DoubleSide} depthWrite={false} /></mesh>{[-1, 1].map((q) => <mesh key={q} position={[q * 0.23, 0.78, q * 0.06]} rotation={[0, 0.2 * q, q * -0.25]} scale={[0.7, 1.5, 1]}><torusGeometry args={[0.27, 0.06, 8, 24, Math.PI]} /><Mat c="#EAF4FF" /></mesh>)}</group>
    <group position={[1.0, 0.24, 2.0]} rotation={[0, 0.5, Math.PI / 2 - 0.05]}><mesh castShadow><cylinderGeometry args={[0.24, 0.24, 0.95, 22]} /><meshStandardMaterial color="#9FDCF5" transparent opacity={0.7} roughness={0.1} /></mesh><mesh position={[0, 0.62, 0]}><cylinderGeometry args={[0.09, 0.24, 0.3, 22]} /><meshStandardMaterial color="#9FDCF5" transparent opacity={0.7} /></mesh><mesh position={[0, 0.82, 0]}><cylinderGeometry args={[0.11, 0.11, 0.13, 18]} /><Mat c="#3E7FF0" /></mesh><mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.25, 0.25, 0.36, 22]} /><Mat c="#fff" /></mesh></group>
    <group position={[0.35, 0.05, 3.2]} rotation={[0, -0.6, 0]}><Rod a={[-0.4, 0.06, 0]} b={[0.4, 0.09, 0]} r={0.035} c="#FF7A9A" /></group><Amphi p={[-1.6, 0.02, 2.7]} s={0.5} ry={0.3} t={t} k={2} /></>;
};
/** 宇宙に行った人と、海の底に行った人の数くらべ。k: 並ぶ度合い。 */
export const Count: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const N = 600, sp = useMemo(() => {
    const mk = (g: THREE.BufferGeometry, c: string) => { const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }), N); m.castShadow = true; m.frustumCulled = false; return m; };
    return [mk(new THREE.CapsuleGeometry(0.075, 0.15, 4, 10), "#F5F8FC"), mk(new THREE.SphereGeometry(0.072, 14, 10), "#FFC9A0")] as const;
  }, []), o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < N; i++) { const a = clamp01(k * N * 1.2 - i > 0 ? (k * N * 1.2 - i) / 60 : 0), x = (i % 24) * 0.185 - 2.13, z = -Math.floor(i / 24) * 0.21 + 2.5, y = Math.abs(Math.sin(t * 4 + i * 1.3)) * 0.03; o.rotation.set(0, 0, 0); o.scale.setScalar(a); o.position.set(x, 0.17 + y, z); o.updateMatrix(); sp[0].setMatrixAt(i, o.matrix); o.position.set(x, 0.38 + y, z); o.updateMatrix(); sp[1].setMatrixAt(i, o.matrix); }
  sp[0].instanceMatrix.needsUpdate = sp[1].instanceMatrix.needsUpdate = true;
  return <><color attach="background" args={["#0B1E46"]} /><fog attach="fog" args={["#0B1E46", 20, 50]} /><hemisphereLight args={["#E2ECFF", "#3A5A90", 1.5]} /><directionalLight position={[6, 14, 8]} intensity={2.6} color="#FFF1D6" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} shadow-bias={-0.0006} shadow-normalBias={0.02} />
    <group position={[0, 1.6, -4]}><mesh position={[0, -0.16, 0]} receiveShadow castShadow><boxGeometry args={[5, 0.3, 6]} /><Mat c="#5A6FA8" /></mesh><primitive object={sp[0]} /><primitive object={sp[1]} /></group>
    <group position={[0, -1.2, 1.6]}><mesh position={[0, -0.16, 0]} receiveShadow castShadow><boxGeometry args={[5, 0.3, 2.6]} /><Mat c="#1F7FC0" /></mesh>{Array.from({ length: 27 }, (_, i) => { const a = clamp01((k - 0.55) * 5 - i * 0.05), x = (i % 9 - 4) * 0.48, z = Math.floor(i / 9) * 0.65 - 0.6; return a > 0 ? <group key={i} position={[x, Math.abs(Math.sin(t * 4 + i)) * 0.04, z]} scale={a * 1.35}><mesh position={[0, 0.17, 0]} castShadow><capsuleGeometry args={[0.085, 0.15, 4, 12]} /><Mat c="#FFC21F" /></mesh><Ball p={[0, 0.4, 0]} a={0.085} c="#FFC9A0" seg={14} /></group> : null; })}</group></>;
};
/** 海溝の底の小さなあかり。 */
export const Trench: React.FC<{ t: number; d: number; p: number }> = ({ t, d, p }) => (
  <><Water d={d} near={14} far={150} lamp={1.8} /><Snow t={t} v={-0.7} o={0.6} n={700} box={[40, 50, 40]} /><Floor />
    {[-1, 1].flatMap((s) => [0, 1, 2].map((i) => <group key={`${s}${i}`} position={[s * (9 + i * 6.5), -1, -8 - i * 5]} rotation={[0, s * -0.5, 0]}><Crag p={[0, 0, 0]} w={16} h={13 + i * 13} d={7} n={7} seed={i * 4 + (s > 0 ? 1 : 11)} c="#4E5F82" c2="#34446A" rough={1} /></group>))}
    <Crag p={[0, -1, -34]} w={60} h={34} d={8} n={12} seed={31} c="#33456C" c2="#263659" rough={1} />
    <Sub p={[0, 1.9 + p * 7, 0]} r={[-0.12 * p, 0.35, 0]} t={t} lamp={1} wow={0} /><Halo p={[0, 2 + p * 7, 0.6]} s={9} c="#FFE2A0" o={0.35} /><Bubbles p={[0, 3 + p * 7, -1]} t={t} n={14} h={10} w={1} /><Halo p={[0, 62, -60]} s={[70, 46, 1]} c="#2E7FE0" o={0.55 * p} /></>
);
