import { useMemo } from "react";
import * as THREE from "three";
import { GIRL, PAPA } from "../gravity3d/world";
import { Ball, Box, Dog, Doll, Mat, Puff, Rod, stand, type Pose, type V3 } from "../../toy/kit";
import { Berg, Crag, Gull, Penguin, Post, Raft, Sea } from "../../toy/sea";
import { Bench, Car, Clouds, Daylight, Home, Lamp, RoundTree, Tower } from "../../toy/town";
import { clamp01 } from "../kit";
import { rand, smooth } from "../util";

const cheer = (t: number, k = 0): Pose => ({ ...stand(t, k), lh: [0.42, 1.75 + Math.sin(t * 7 + k) * 0.08, 0.12], mouth: "open", eyes: 1.2 });
export const wow = (t: number, k = 0): Pose => ({ ...stand(t, k), lh: [0.42, 1.28, 0.26], rh: [-0.42, 1.28, 0.26], mouth: "open", eyes: 1.45, brow: 1.5 });
/** ボートに乗った3人。 */
const seated = (t: number, k = 0): Pose => ({ hip: 0.3, lh: [0.42, 0.62 + Math.sin(t * 2 + k) * 0.03, 0.2], rh: [-0.42, 0.62, 0.2], lf: [0.16, 0.1, 0.5], rf: [-0.16, 0.1, 0.5], turn: Math.sin(t * 0.9 + k) * 0.5, nod: -0.08, mouth: "open", eyes: 1.3, brow: 1.2 });
export const Crew: React.FC<{ p: V3; ry?: number; t: number; s?: number }> = ({ p, ry = 0, t, s = 1 }) => (
  <Raft p={p} ry={ry} t={t} s={s}><Doll p={[-0.3, 0.12, 0.45]} s={0.72} look={GIRL} pose={seated(t)} t={t} /><Doll p={[0.25, 0.12, -0.55]} s={0.9} look={PAPA} pose={seated(t, 2)} t={t + 1} /><Dog p={[0.36, 0.14, 0.72]} s={0.72} t={t} alert={0.6} /></Raft>
);

/** 南極の海岸。k: とけた度合い。 */
export const Polar: React.FC<{ t: number; k: number; q?: number; happy?: boolean }> = ({ t, k, q = 0, happy }) => (
  <>
    <Daylight area={11} at={[0, 0, -2]} top="#3E8FE0" mid="#92CBF5" low="#EAF6FD" k={0.92} /><Clouds t={t} seed={9} y={50} />
    <Sea t={t} y={-0.75} c="#2E8FD2" amp={0.1} size={160} at={[0, -40]} />
    {/* 氷の崖 */}
    <Crag p={[0, -0.9, -17]} w={52} h={9} d={5} n={22} seed={3} k={k * 0.75} /><Crag p={[-9, -0.9, -11]} w={16} h={5.4} d={3} n={8} seed={8} k={k} /><Crag p={[11, -0.9, -12]} w={16} h={6} d={3} n={8} seed={21} k={k} />
    <Crag p={[0, -0.9, -34]} w={90} h={15} d={8} n={22} seed={14} k={k * 0.5} c="#F4FBFF" />
    <Berg p={[-3.6, -0.7, -6.4]} s={1.1} t={t} seed={4} /><Berg p={[5.4, -0.7, -6]} s={0.8} t={t} seed={7} />
    {/* くずれ落ちる氷 */}
    {q > 0 ? Array.from({ length: 16 }, (_, i) => { const s = q - (i % 8) * 0.14, x = (i - 7.5) * 1.35, y = 4.6 - (i % 3) - 4.9 * s * s; if (s < 0) return null; return y > -0.8 ? <mesh key={i} position={[x, y, -9.2 + (i % 3) * 0.5]} rotation={[s * 2 + i, s * 1.5, i]} castShadow><dodecahedronGeometry args={[0.45 + (i % 4) * 0.16, 0]} /><Mat c={i % 2 ? "#DDF2FF" : "#A9DAF5"} rough={0.4} flat /></mesh> : <group key={i}>{[0, 1, 2].map((j) => <Puff key={j} p={[x + (j - 1) * 0.5, -0.5 + smooth(s, 1, 1.5) * 0.9, -9 + j * 0.2]} s={1.6} c="#fff" o={0.8 * (1 - smooth(s, 1.3, 2.2))} />)}</group>; }) : null}
    {/* 手前の雪の岸 */}
    <mesh position={[0, -2.35, 3.2]} scale={[1.9, 0.62, 1]} castShadow receiveShadow><sphereGeometry args={[4, 40, 24]} /><Mat c="#F7FBFF" rough={0.95} /></mesh>
    {([[-1.5, 0.05, 2.5, 0.5, 1], [-0.45, 0.1, 3.0, 0.1, 1.08], [0.75, 0.08, 2.6, -0.3, 0.95], [1.75, 0.0, 2.2, -0.5, 1.05], [0.2, 0.12, 3.9, 0, 0.6], [-0.95, 0.1, 3.9, 0.3, 0.55]] as const).map(([x, y, z, r, s], i) => <Penguin key={i} p={[x, y - 0.05 + (happy ? Math.abs(Math.sin(t * 5 + i)) * 0.12 : 0), z]} ry={q > 0.4 && i < 4 ? r + 2.6 : r} s={s} t={t} k={i * 1.7} flap={happy ? 0.7 : q > 0.3 ? 1 : 0} />)}
  </>
);

/** 電波塔（高さ h）。氷の厚さくらべに使う。 */
const Radio: React.FC<{ y: number; h: number; c: string }> = ({ y, h, c }) => (
  <group position={[0, y, 0]}>
    <mesh position={[0, h * 0.37, 0]} castShadow><cylinderGeometry args={[h * 0.035, h * 0.075, h * 0.74, 10]} /><Mat c={c} rough={0.6} flat /></mesh>
    {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[0, h * (0.05 + i * 0.075), 0]}><cylinderGeometry args={[h * (0.074 - i * 0.004), h * (0.076 - i * 0.004), h * 0.012, 10]} /><Mat c="#fff" /></mesh>)}
    {[0.55, 0.7].map((a) => <mesh key={a} position={[0, h * a, 0]} castShadow><cylinderGeometry args={[h * 0.075, h * 0.045, h * 0.055, 24]} /><Mat c="#F5F8FC" /></mesh>)}
    <Rod a={[0, h * 0.73, 0]} b={[0, h * 0.985, 0]} r={h * 0.014} r2={h * 0.005} c={c} />
  </group>
);
/** 氷の厚さの断面模型。1 = 100m。k: 塔が積み上がる度合い(0→3)。 */
export const ThickCut: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const specks = useMemo(() => { const R = rand(12); return Array.from({ length: 60 }, () => [(R() - 0.5) * 11, R() * 18, 0.06 + R() * 0.16] as const); }, []);
  return (
    <>
      <Daylight area={20} at={[0, 8, 0]} top="#3E8FE0" mid="#92CBF5" low="#EAF6FD" k={0.9} /><Clouds t={t} seed={9} y={46} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.2, 0]} receiveShadow><planeGeometry args={[500, 500]} /><Mat c="#DCEBF6" rough={1} /></mesh>
      <Box p={[0, -1.6, -3]} a={[12, 3.2, 6]} k={0.15} c="#8A6B52" rough={1} />{Array.from({ length: 14 }, (_, i) => <Ball key={i} p={[(i - 6.5) * 0.85, -0.7 - (i % 4) * 0.5, 0]} s={[1.3, 0.8, 0.4]} a={0.26} c={i % 2 ? "#6E5340" : "#A48468"} seg={8} />)}
      <Box p={[0, 9.5, -3]} a={[12, 19, 6]} k={0.2} c="#BFE6FA" rough={0.35} />{[4, 8, 12, 16].map((y) => <Box key={y} p={[0, y, 0.02]} a={[11.8, 0.09, 0.04]} k={0.01} c="#8CCBEE" />)}
      {specks.map(([x, y, a], i) => <Ball key={i} p={[x, y + 0.4, 0]} s={[1, 1, 0.3]} a={a} c="#EAF8FF" seg={10} />)}
      <Box p={[0, 19.25, -3]} a={[12.3, 0.6, 6.3]} k={0.25} c="#FFFFFF" rough={1} />
      {[-4.4, -3.4, 4.2].map((x, i) => <Penguin key={x} p={[x, 19.5, -0.8]} s={0.95} t={t} k={i} flap={0.5} />)}
      {[0, 1, 2].map((i) => { const a = clamp01(k - i); return a > 0 ? <group key={i} position={[0, i * 6.34, 1.5]} scale={[1, Math.max(0.01, a), 1]}><Radio y={0} h={6.34} c={["#5AA0D8", "#EF7A5A", "#F2B63E"][i]} /></group> : null; })}
    </>
  );
};

/** 58m の水の柱とビルの模型。h: 水の高さ(m)。 */
export const ColumnTown: React.FC<{ t: number; h: number }> = ({ t, h }) => (
  <>
    <Daylight area={48} at={[0, 25, 0]} /><Clouds t={t} seed={15} y={60} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow><planeGeometry args={[700, 700]} /><Mat c="#9CCB78" rough={1} /></mesh>
    <Box p={[0, 0.1, 6]} a={[60, 0.4, 44]} k={0.15} c="#C9CDD4" rough={1} />
    <Tower p={[-9, 0.3, -4]} floors={22} cols={4} /><Tower p={[16, 0.3, -10]} floors={9} cols={3} wall="#DDE7EE" seed={3} /><Home p={[16, 0.3, 8]} s={1.1} /><RoundTree p={[7, 0.3, 14]} h={7} /><RoundTree p={[24, 0.3, 14]} h={6} c="#73BE55" /><Car p={[6, 0.3, 22]} r={[0, 1.5, 0]} />
    <Post p={[2.6, 0.3, 1.5]} h={60} step={5} w={1.4} />
    {h > 0.05 ? <mesh position={[4, 0.3 + h / 2, 4]} renderOrder={6}><boxGeometry args={[52, h, 34]} /><meshStandardMaterial color="#2FA0E6" transparent opacity={0.46} roughness={0.15} depthWrite={false} /></mesh> : null}
    {h > 0.05 ? <Sea t={t} y={0.35 + h} at={[4, 4]} size={34} amp={0.25} seg={24} c="#6CC6F5" o={0.7} /> : null}
    <Crew p={[13, h + 0.6, 14]} ry={-0.6} t={t} s={3} />
  </>
);

/** 砂浜。h: 海面の上昇(m)。 */
export const Beach: React.FC<{ t: number; h: number; mode?: "rise" | "now" }> = ({ t, h, mode = "rise" }) => {
  const sand = useMemo(() => { const g = new THREE.PlaneGeometry(90, 60, 60, 60).rotateX(-Math.PI / 2), p = g.attributes.position, R = rand(4); for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setY(i, -z * 0.115 + (R() - 0.5) * 0.05 + (z < -14 ? (-14 - z) * 0.16 : 0)); } g.computeVertexNormals(); return g; }, []);
  const y = -0.72 + h * 1.15 + Math.sin(t * 1.1) * 0.035, back = mode === "rise" ? smooth(h, 0.25, 0.8) : 0;
  const sy = (z: number) => -z * 0.115;
  return (
    <>
      <Daylight area={10} /><Clouds t={t} seed={7} y={48} />
      <mesh geometry={sand} receiveShadow><Mat c="#F3DDA8" rough={1} /></mesh>
      <Sea t={t} y={y} at={[0, 32]} size={84} amp={0.07} freq={1.2} c="#36A8E4" o={0.8} />
      {/* 波打ちぎわの白い線 */}
      <mesh rotation={[-Math.PI / 2 + 0.115, 0, 0]} position={[0, y + 0.06, -y / 0.115 + 0.1]}><planeGeometry args={[80, 0.34 + 0.12 * Math.sin(t * 2)]} /><meshBasicMaterial color="#fff" transparent opacity={0.85} /></mesh>
      {mode === "rise" ? <>
        <group position={[2.5, sy(-2.6) - 0.05 + h * 0.4, -2.6]} rotation={[0.1 + h * 0.2, 0, 0.12 + h * 0.35]}><Rod a={[0, 0, 0]} b={[0, 2.3, 0]} r={0.035} c="#fff" />{Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[0, 2.15, 0]} rotation={[0, i * 0.785, 0]} castShadow><coneGeometry args={[1.35, 0.5, 8, 1, true, 0, 0.785]} /><meshStandardMaterial color={i % 2 ? "#fff" : "#F2583E"} side={THREE.DoubleSide} roughness={0.8} /></mesh>)}</group>
        <group position={[-0.1, Math.max(sy(2.6) + 0.16, y + 0.1), 2.6]} rotation={[t * h, t * 0.5 * h, 0.2]}><Ball a={0.28} c="#FFD84D" rough={0.4} /><mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.275, 0.03, 8, 30]} /><Mat c="#F2583E" /></mesh></group>
        <Doll p={[-0.95, sy(0.9 - back * 3.2), 0.9 - back * 3.2]} ry={0.15} s={0.78} look={GIRL} pose={back > 0.05 ? wow(t) : stand(t)} t={t} /><Doll p={[0.6, sy(0.5 - back * 3.2), 0.5 - back * 3.2]} ry={-0.15} look={PAPA} pose={back > 0.05 ? wow(t, 2) : stand(t, 2)} t={t + 1} /><Dog p={[-0.15, sy(1.4 - back * 3.1), 1.4 - back * 3.1]} t={t} alert={back} />
      </> : <>
        <Post p={[0.75, -0.6, 2.2]} h={1.9} step={0.19} w={0.24} c="#3E7FB8" /><Doll p={[-0.35, sy(0.7), 0.7]} ry={0.55} s={0.78} look={GIRL} pose={{ ...stand(t), hip: 0.62, lean: 0.3, nod: 0.12, turn: 0.25, lf: [0.16, 0.06, 0.12], rf: [-0.16, 0.06, 0.02], lh: [0.42, 0.82, 0.5], rh: [-0.28, 0.6, 0.35], mouth: "open", eyes: 1.2 }} t={t} /><Doll p={[2.0, sy(-0.6), -0.6]} ry={-0.5} look={PAPA} pose={stand(t, 2)} t={t + 1} /><Dog p={[-1.4, sy(0.4), 0.4]} ry={0.7} t={t} alert={0.3} />
      </>}
      <Gull p={[-3 + Math.sin(t * 0.5), 4.2, -6]} ry={1.2} t={t} s={0.9} /><Gull p={[3.4 - Math.sin(t * 0.4), 5.1, -9]} ry={-1} t={t} k={2} s={0.9} />
      {[-9, -4.6, 4.8, 9.4].map((x, i) => <RoundTree key={x} p={[x, 2.4 + (i % 2) * 0.3, -20 - (i % 2) * 3]} h={4.6} c={i % 2 ? "#4FA64A" : "#5DB04E"} />)}<Home p={[0.6, 3.6, -26]} s={0.9} />
    </>
  );
};

/** 赤れんがの大きな駅。 */
const Brick: React.FC = () => (
  <group>
    <Box p={[0, 5, -4]} a={[44, 10, 8]} k={0.1} c="#B5533F" />{[2.2, 5.4, 9.2].map((y) => <Box key={y} p={[0, y, 0.05]} a={[44.2, 0.34, 0.2]} k={0.05} c="#F4EBDD" />)}<Box p={[0, 11, -4]} a={[43, 2.2, 6.6]} k={0.5} c="#4A5568" />
    {Array.from({ length: 15 }, (_, i) => [3.8, 7.3].map((y) => Math.abs((i - 7) * 2.8) < 3.4 || Math.abs(Math.abs((i - 7) * 2.8) - 14.5) < 3 ? null : <Box key={`${i}${y}`} p={[(i - 7) * 2.8, y, 0.06]} a={[1.15, 2.0, 0.16]} k={0.06} c="#DCEEF9" rough={0.2} />))}
    {[-14.5, 0, 14.5].map((x) => <group key={x} position={[x, 0, 0]}><Box p={[0, 6, -2.8]} a={[7, 12, 7.4]} k={0.1} c="#BF5B45" />{[2.2, 5.4, 9.2, 11.8].map((y) => <Box key={y} p={[0, y, 0.95]} a={[7.2, 0.34, 0.2]} k={0.05} c="#F4EBDD" />)}{[-1.9, 0, 1.9].map((d) => [3.8, 7.3].map((y) => <Box key={`${d}${y}`} p={[d, y, 0.95]} a={[1.15, 2.0, 0.16]} k={0.06} c="#DCEEF9" rough={0.2} />))}<mesh position={[0, 12, -2.8]} scale={[1, 0.85, 1]} castShadow><sphereGeometry args={[3.4, 8, 12, 0, 6.2832, 0, Math.PI / 2]} /><Mat c="#4A5568" flat /></mesh><Rod a={[0, 14.6, -2.8]} b={[0, 16.6, -2.8]} r={0.12} c="#F2C23E" /></group>)}
    <mesh position={[0, 10.4, 1.05]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.95, 0.95, 0.12, 30]} /><Mat c="#FFFDF7" /></mesh><Rod a={[0, 10.4, 1.15]} b={[0, 11.0, 1.15]} r={0.05} c="#26344E" /><Rod a={[0, 10.4, 1.15]} b={[0.42, 10.2, 1.15]} r={0.05} c="#26344E" />
  </group>
);
/** 駅前広場。h: 水の深さ(m)。 */
export const Station: React.FC<{ t: number; h: number }> = ({ t, h }) => (
  <>
    <Daylight area={24} at={[0, 0, 4]} /><Clouds t={t} seed={3} y={48} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[400, 400]} /><Mat c="#CFCABC" rough={1} /></mesh>
    <Brick />{[-26, -14, 9, 24].map((x, i) => <Tower key={x} p={[x, 0, -30 - (i % 2) * 8]} floors={11 + (i * 5) % 7} cols={3} wall={["#DDE7EE", "#F1E3CF"][i % 2]} seed={i + 2} />)}
    {[-7.5, 7.5].map((x) => <group key={x}><Lamp p={[x, 0, 8]} h={5} /><RoundTree p={[x * 1.35, 0, 5]} h={5} /></group>)}
    {([[-4.2, 9, 0.5, "#F2C23E"], [5.4, 11, -0.9, "#3E7FB8"], [-7.6, 14, 1.2, "#EF5B4C"]] as const).map(([x, z, r, c], i) => <Car key={i} p={[x + Math.sin(t * 0.6 + i) * 0.3 * clamp01(h), Math.max(0, h - 0.75) + Math.sin(t * 1.5 + i) * 0.06 * clamp01(h - 0.5), z]} r={[0.07 * clamp01(h) * Math.sin(t + i), r + 0.1 * Math.sin(t * 0.5 + i) * clamp01(h), 0.06 * clamp01(h) * Math.sin(t * 1.2 + i)]} c={c} />)}
    {h > 0.02 ? <Sea t={t} y={h} size={150} at={[0, 0]} amp={0.09} c="#3AA2DE" o={0.72} seg={110} /> : null}
    <Crew p={[0.6, h + 0.02, 15.5]} ry={0.35 + Math.sin(t * 0.5) * 0.12} t={t} s={1.05} />
    <Gull p={[-5 + t % 9, 9, 6]} ry={1.4} t={t} s={1.3} />
  </>
);

const BL = (() => { const R = rand(27), o: { x: number; z: number; f: number; c: number; w: string; s: number }[] = []; for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 17 + (r % 2) * 4; if (r < 2 && Math.abs(x) < 9) continue; o.push({ x, z: -8 - r * 19, f: 4 + Math.floor(R() * 8) + (R() > 0.78 ? 12 : 0), c: 3, w: ["#F1E3CF", "#DDE7EE", "#E9D8D0", "#D9E3D3", "#F3E9C9"][(i + r * 2) % 5], s: o.length + 1 }); } return o; })();
/** ビルの町。h: 海面の高さ(m)。 */
export const Sunk: React.FC<{ t: number; h: number; boat?: V3; o?: number }> = ({ t, h, boat = [0, 0, 8], o = 0.62 }) => (
  <>
    <Daylight area={62} at={[0, h * 0.6, -30]} /><Clouds t={t} seed={5} y={62} n={9} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -40]} receiveShadow><planeGeometry args={[700, 700]} /><Mat c="#5C8F74" rough={1} /></mesh>
    {BL.map((b, i) => <Tower key={i} p={[b.x, 0, b.z]} floors={b.f} cols={b.c} wall={b.w} seed={b.s} />)}
    <Tower p={[-13, 0, -14]} floors={24} cols={3} wall="#F3E9C9" seed={71} /><Tower p={[17, 0, -46]} floors={27} cols={4} wall="#DDE7EE" seed={72} />
    <Sea t={t} y={h} size={520} at={[0, -120]} amp={0.35} freq={0.35} seg={130} c="#2C93D6" o={o} />
    <Crew p={[boat[0], h + 0.05, boat[2]]} ry={0.5 + Math.sin(t * 0.4) * 0.2} t={t} s={1.6} />
    {[0, 1, 2].map((i) => <Gull key={i} p={[-9 + i * 8 + Math.sin(t * 0.6 + i) * 3, h + 8 + i * 2, -6 - i * 6]} ry={1 + i} t={t} k={i} s={2} />)}
  </>
);
/** 屋上だけが残った町。 */
export const RoofTop: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Daylight area={13} at={[0, 1, 0]} top="#2C78D6" /><Clouds t={t} seed={5} y={40} />
    <Sea t={t} y={0} size={420} at={[0, -120]} amp={0.16} freq={0.5} seg={130} c="#2C93D6" />
    {([[-15, -26, 3, 3], [13, -22, 2, 3], [-3, -52, 4, 4], [27, -58, 5, 3], [-32, -64, 3, 4]] as const).map(([x, z, f, c], i) => <Tower key={i} p={[x, -4.4 + (i % 3), z]} floors={f} cols={c} wall={["#F1E3CF", "#DDE7EE", "#E9D8D0"][i % 3]} seed={i + 9} />)}
    <Box p={[0, 0.1, -0.5]} a={[9, 1.5, 7]} k={0.08} c="#E6D9C2" /><Box p={[0, 0.9, -0.5]} a={[8.6, 0.12, 6.6]} k={0.04} c="#CFC3AF" />
    <Box p={[2.6, 2.0, -2.4]} a={[2.4, 2.2, 1.8]} k={0.08} c="#F1E3CF" /><Box p={[2.3, 1.85, -1.48]} a={[0.85, 1.75, 0.08]} k={0.04} c="#6B8BA8" /><mesh position={[-3.0, 1.7, -2.6]} castShadow><cylinderGeometry args={[0.7, 0.7, 1.5, 24]} /><Mat c="#C7D3DE" /></mesh>
    <Rod a={[-2.0, 0.9, -0.9]} b={[-2.0, 2.6, -0.9]} r={0.04} c="#8A93A3" /><Rod a={[1.2, 0.9, -1.1]} b={[1.2, 2.6, -1.1]} r={0.04} c="#8A93A3" /><Rod a={[-2.0, 2.55, -0.9]} b={[1.2, 2.55, -1.1]} r={0.015} c="#fff" />{["#F2583E", "#fff", "#4DB8F2", "#FFD84D"].map((c, i) => <Box key={c} p={[-1.5 + i * 0.75, 2.1, -0.94]} r={[Math.sin(t * 2 + i) * 0.2, 0, 0]} a={[0.55, 0.8, 0.03]} k={0.012} c={c} />)}
    <Doll p={[-0.7, 0.96, 1.1]} ry={0.2} s={0.78} look={GIRL} pose={cheer(t)} t={t} /><Doll p={[0.75, 0.96, 0.8]} ry={-0.2} look={PAPA} pose={{ ...stand(t, 2), nod: -0.05, mouth: "flat", brow: 1.2 }} t={t + 1} /><Dog p={[0.05, 0.96, 1.7]} t={t} alert={0.3} />
    <Gull p={[-3.4, 1.35, 1.6]} ry={0.8} t={0} s={0.8} /><Gull p={[3 - t % 6, 4.4, -5]} ry={-1.4} t={t} s={1.2} />
  </>
);

/** 氷が海水を引っぱる断面模型。k: 残っている氷(1→0)。 */
export const Pull: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const g = useMemo(() => {
    const h = (x: number) => 2.3 + (1 - k) * 0.55 * smooth(Math.abs(x), 3.4, 6.4) + 1.75 * k * Math.exp(-Math.max(0, Math.abs(x) - 2.5) / 1.5) - (1 - k) * 0.55 * Math.exp(-Math.max(0, Math.abs(x) - 2.5) / 1.6) + 0.05 * Math.sin(x * 3 + t * 2.4);
    const s = new THREE.Shape(); s.moveTo(-7, 0); for (let i = 0; i <= 90; i++) { const x = -7 + (14 * i) / 90; s.lineTo(x, h(x)); } s.lineTo(7, 0); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 5, bevelEnabled: false });
  }, [k, t]);
  const H = 5.4 * k + 0.2;
  return (
    <>
      <Daylight area={10} at={[0, 2, 0]} top="#3E8FE0" mid="#92CBF5" low="#EAF6FD" k={0.92} /><Clouds t={t} seed={9} y={46} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]} receiveShadow><planeGeometry args={[500, 500]} /><Mat c="#DCEBF6" rough={1} /></mesh>
      <Box p={[0, -0.55, 0]} a={[14.4, 1.1, 5.4]} k={0.12} c="#8A6B52" rough={1} />
      <mesh position={[0, 0.8, 0]} castShadow receiveShadow scale={[1, 1, 0.8]}><cylinderGeometry args={[2.3, 3.1, 2.4, 9]} /><Mat c="#9A7A5E" rough={1} flat /></mesh>
      {k > 0.02 ? <Crag p={[0, 1.9, 0]} w={4.6} h={H} d={2.6} n={9} seed={6} /> : <Crag p={[0, 1.7, 0]} w={3.4} h={0.9} d={2} n={6} seed={6} c="#A4866A" c2="#8E7156" rough={1} />}
      <mesh geometry={g} position={[0, 0, -2.5]} renderOrder={5}><meshStandardMaterial color="#2FA0E6" roughness={0.2} transparent opacity={0.7} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      <Penguin p={[-0.5, 2 + H, 0.4]} s={0.8} t={t} flap={k < 0.98 ? 1 : 0.2} /><Penguin p={[0.6, 2 + H * 0.96, 0.5]} ry={-0.3} s={0.7} t={t} k={2} flap={k < 0.98 ? 1 : 0.2} />
      {/* 引っぱる力の矢印 */}
      {[-1, 1].map((d) => k > 0.5 ? [0, 1].map((j) => { const x = d * (4.5 - ((t * 0.9 + j * 0.5) % 1) * 1.3); return <group key={`${d}${j}`} position={[x, 4.7 - j * 0.75, 2.6]} rotation={[0, 0, d * Math.PI / 2]}><mesh><coneGeometry args={[0.28, 0.5, 4]} /><Mat c="#FFB43A" glow="#FFB43A" gi={0.4} /></mesh><mesh position={[0, -0.5, 0]}><boxGeometry args={[0.2, 0.6, 0.12]} /><Mat c="#FFB43A" glow="#FFB43A" gi={0.4} /></mesh></group>; }) : (() => { const y = 3.9 - ((t * 0.9) % 1) * 0.9; return <group key={d} position={[d * 3.5, y, 2.6]} rotation={[0, 0, Math.PI]}><mesh><coneGeometry args={[0.36, 0.6, 4]} /><Mat c="#FF6B4A" glow="#FF6B4A" gi={0.4} /></mesh><mesh position={[0, -0.6, 0]}><boxGeometry args={[0.24, 0.7, 0.12]} /><Mat c="#FF6B4A" glow="#FF6B4A" gi={0.4} /></mesh></group>; })())}
    </>
  );
};
/** 氷が消えた南極。 */
export const Bare: React.FC<{ t: number }> = ({ t }) => {
  const isl = useMemo(() => { const R = rand(33); return Array.from({ length: 11 }, (_, i) => ({ p: [(i % 4 - 1.5) * 15 + (R() - 0.5) * 9, -1, -12 - Math.floor(i / 4) * 17 - R() * 6] as V3, s: 3.4 + R() * 4.2, h: 0.5 + R() * 0.5, r: R() * 6 })); }, []);
  return (
    <>
      <Daylight area={30} at={[0, 0, -14]} top="#3E8FE0" mid="#92CBF5" low="#EAF6FD" /><Clouds t={t} seed={9} y={50} />
      <Sea t={t} y={0} size={320} at={[0, -90]} c="#2E8FD2" amp={0.14} freq={0.6} seg={110} />
      {isl.map((o, i) => <group key={i} position={o.p} rotation={[0, o.r, 0]} scale={o.s}><mesh scale={[1.3, o.h, 1]} castShadow receiveShadow><dodecahedronGeometry args={[1, 1]} /><Mat c={i % 2 ? "#8E7156" : "#A4866A"} rough={1} flat /></mesh><mesh position={[0.1, o.h * 0.75, 0]} scale={[0.42, 0.2, 0.34]}><dodecahedronGeometry args={[1, 1]} /><Mat c="#F7FBFF" rough={1} flat /></mesh></group>)}
      <mesh position={[0, -0.95, 4]} scale={[3.6, 1.5, 3]} castShadow receiveShadow><dodecahedronGeometry args={[1, 1]} /><Mat c="#97795D" rough={1} flat /></mesh>
      {([[-1.3, 4.6, 0.3], [0, 5.0, 0], [1.25, 4.5, -0.4], [-0.6, 3.6, 2.4], [0.7, 3.5, 2.9]] as const).map(([x, z, r], i) => <Penguin key={i} p={[x, 0.42 - Math.abs(x) * 0.12 - (i > 2 ? 0.04 : 0), z]} ry={r} s={i > 2 ? 0.9 : 1.05} t={t} k={i * 2} />)}
    </>
  );
};
/** 海の見える丘の家。 */
export const HillHome: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Daylight area={13} /><Clouds t={t} seed={4} y={46} />
    <Sea t={t} y={-7} size={420} at={[0, -150]} c="#36A0E2" amp={0.3} freq={0.35} seg={90} />
    <mesh position={[0, -11.8, 0]} scale={[1.7, 0.6, 1.1]} receiveShadow castShadow><sphereGeometry args={[20, 48, 32]} /><Mat c="#7CC25A" rough={1} /></mesh>
    <Home p={[2.6, 0.0, -4]} ry={-0.35} s={0.8} /><RoundTree p={[-3.4, 0, -3.2]} h={3.8} sway={Math.sin(t) * 0.012} /><Bench p={[-2.6, 0.1, -0.4]} ry={0.5} />
    <Doll p={[-0.7, 0.12, 1.8]} ry={0.2} s={0.78} look={GIRL} pose={cheer(t)} t={t} /><Doll p={[0.65, 0.12, 1.5]} ry={-0.15} look={PAPA} pose={stand(t, 2)} t={t + 1} /><Dog p={[0, 0.12, 2.5]} t={t} />
    <Gull p={[-5 + (t % 10), 4.4, -8]} ry={1.4} t={t} s={1.1} />
    {[-14, 9, 22].map((x, i) => <group key={x} position={[x, -7, -42 - i * 9]}><mesh scale={[7, 2.4, 5]} castShadow><dodecahedronGeometry args={[1, 1]} /><Mat c="#6DB26A" rough={1} flat /></mesh></group>)}
  </>
);
