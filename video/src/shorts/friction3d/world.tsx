import { useMemo } from "react";
import * as THREE from "three";
import { GIRL, PAPA } from "../gravity3d/world";
import { Ball, Box, Dog, Doll, Mat, Puff, Rod, stand, type Pose, type V3 } from "../../toy/kit";
import { Bench, Car, Clouds, Daylight, Home, Lamp, Lawn, RoundTree, Shop, Tower } from "../../toy/town";
import { clamp01 } from "../kit";
import { lerp, rand, smooth } from "../util";

const SHOPS = (["bread", "flower", "fruit", "cup", "fish"] as const).map((icon, i) => ({ icon, wall: ["#F9E4C4", "#DDEAF2", "#FBEFD8", "#EFE3F3", "#E3F0DC"][i], awn: ["#E8604A", "#E07AA6", "#4C9F70", "#8A5E3C", "#3E7FB8"][i] }));
/** 商店街。x=0 が道の真ん中、カメラは -z を見る。 */
export const Street: React.FC<{ t: number; center?: V3; children?: React.ReactNode }> = ({ t, center = [0, 0, 0], children }) => (
  <>
    <Daylight area={13} at={center} /><Clouds t={t} seed={7} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow><planeGeometry args={[400, 400]} /><Mat c="#8CC46A" rough={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]} receiveShadow><planeGeometry args={[7, 130]} /><Mat c="#C9CDD4" rough={1} /></mesh>
    {[-1, 1].map((d) => <mesh key={d} rotation={[-Math.PI / 2, 0, 0]} position={[d * 5, 0.005, -20]} receiveShadow><planeGeometry args={[3.4, 130]} /><Mat c="#EAD9B8" rough={1} /></mesh>)}
    {Array.from({ length: 40 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 20 - i * 2.4]}><planeGeometry args={[7, 0.05]} /><Mat c="#B4B9C2" rough={1} /></mesh>)}
    {Array.from({ length: 9 }, (_, i) => [-1, 1].map((d) => { const s = SHOPS[(i * 2 + (d > 0 ? 1 : 0)) % 5]; return <Shop key={`${i}${d}`} p={[d * 6.6, 0, 9 - i * 6.6]} ry={-d * Math.PI / 2} icon={s.icon} wall={s.wall} awn={s.awn} h={5 + ((i * 3 + (d > 0 ? 1 : 0)) % 3) * 0.7} />; }))}
    {Array.from({ length: 6 }, (_, i) => <group key={i}><Lamp p={[-3.7, 0, 6 - i * 9]} h={3.6} /><RoundTree p={[3.9, 0, 2 - i * 9]} h={3.2} sway={Math.sin(t + i) * 0.012} /></group>)}
    <Tower p={[-9, 0, -62]} floors={9} cols={3} /><Tower p={[8, 0, -66]} floors={7} cols={3} wall="#DDE7EE" seed={4} />
    {children}
  </>
);
/** 商店街を歩く（すべる）親子と犬。z: 女の子の位置。 */
export const Family: React.FC<{ t: number; z: number; girl: Pose; papa: Pose; turn?: number; dog?: number }> = ({ t, z, girl, papa, turn = 0, dog = 0 }) => (
  <>
    <Doll p={[-0.75, 0, z]} ry={turn * 0.9} s={0.78} look={GIRL} pose={girl} t={t} />
    <Doll p={[0.7, 0, z - 0.35]} ry={-turn * 0.7} look={PAPA} pose={papa} t={t + 1} />
    <group position={[0, 0.02, z + 0.95]} rotation={[-dog * 0.35, turn * 2.2, dog * 0.25]}><Dog p={[0, 0, 0]} t={t} alert={dog} /></group>
    {dog > 0.5 ? Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[((i * 0.61) % 2) * 1.3 - 1.3, 0.1 + ((i * 0.37) % 1) * 1.3, z - 1.2 - ((i * 0.7 + t * 5) % 2.4)]} rotation={[Math.PI / 2, 0, 0]}><capsuleGeometry args={[0.014, 0.8, 4, 6]} /><meshBasicMaterial color="#fff" transparent opacity={0.7} toneMapped={false} /></mesh>) : null}
  </>
);
/** 積んだ段ボール。q: ぶつかってからの秒。 */
export const Cartons: React.FC<{ p: V3; q: number }> = ({ p, q }) => {
  const list = useMemo(() => { const R = rand(4), out: { x: number; y: number; z: number; v: V3; w: number }[] = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4 - r; c++) for (let d = 0; d < 2; d++) out.push({ x: (c - (3 - r) / 2) * 0.82, y: 0.4 + r * 0.78, z: d * 0.8, v: [(c - (3 - r) / 2) * 1.8 + (R() - 0.5) * 2, 2.6 + r * 1.2 + R() * 1.5, 6 + R() * 4], w: (R() - 0.5) * 9 }); return out; }, []);
  return <group position={p}>{list.map((b, i) => { const s = Math.max(0, q), y = Math.max(0.4, b.y + b.v[1] * s - 4.9 * s * s); return <group key={i} position={[b.x + b.v[0] * s, y, b.z + b.v[2] * s]} rotation={[b.w * s, b.w * 0.6 * s, 0]}><Box a={[0.78, 0.76, 0.76]} k={0.03} c="#D7A566" /><Box a={[0.16, 0.77, 0.77]} k={0.01} c="#F1D9A8" /></group>; })}</group>;
};

/** スマホ。 */
export const Phone: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r, s = 1 }) => <group position={p} rotation={r} scale={s}><Box a={[0.17, 0.33, 0.026]} k={0.012} c="#2B3350" rough={0.3} /><mesh position={[0, 0, 0.0145]}><planeGeometry args={[0.15, 0.3]} /><meshStandardMaterial color="#7FE0FF" emissive="#4FC3FF" emissiveIntensity={0.8} /></mesh>{[0, 1, 2, 3].map((i) => <mesh key={i} position={[-0.035 + (i % 2) * 0.07, 0.06 - Math.floor(i / 2) * 0.08, 0.016]}><planeGeometry args={[0.045, 0.045]} /><meshBasicMaterial color={["#FF7A5A", "#FFD04D", "#7BD46A", "#fff"][i]} toneMapped={false} /></mesh>)}</group>;

const tube = (pts: V3[], r: number, c: string, key: string | number) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, r, 8); return <mesh key={key} geometry={g} castShadow><Mat c={c} rough={0.85} /></mesh>; };
/** 大きく映す靴。k: ひものほどけ具合(0→1)。 */
export const Sneaker: React.FC<{ p: V3; ry?: number; k: number; t: number }> = ({ p, ry = 0, k, t }) => {
  const m = (a: V3, b: V3): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], wig = Math.sin(t * 14) * 0.02 * k * (1 - k) * 4;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <Box p={[0, 0.1, 0.12]} a={[0.86, 0.2, 2.1]} k={0.1} c="#FFFDF7" /><Ball p={[0, 0.3, 0.72]} s={[0.86, 0.62, 1]} a={0.46} c="#E8503E" /><Ball p={[0, 0.34, -0.5]} s={[0.84, 0.9, 0.95]} a={0.46} c="#E8503E" /><Rod a={[0, 0.42, -0.4]} b={[0, 0.36, 0.55]} r={0.36} c="#E8503E" /><Ball p={[0, 0.24, 1.0]} s={[0.84, 0.5, 0.5]} a={0.42} c="#FFFDF7" />
      <mesh position={[0, 0.86, -0.5]} rotation={[Math.PI / 2 - 0.12, 0, 0]} castShadow><torusGeometry args={[0.3, 0.1, 12, 32]} /><Mat c="#C93C2E" /></mesh><Rod a={[0, 0.85, -0.5]} b={[0, 2.6, -0.62]} r={0.27} c="#fff" /><Rod a={[0, 1.55, -0.56]} b={[0, 3, -0.66]} r={0.36} c="#4A78C2" />
      <Box p={[0, 0.72, 0.12]} r={[0.36, 0, 0]} a={[0.3, 0.09, 0.9]} k={0.04} c="#FFE3DC" />
      {[0, 1, 2].map((i) => tube([[-0.24, 0.84 - i * 0.12, -0.1 + i * 0.22], [0, 0.9 - i * 0.12 + 0.05 * k, -0.02 + i * 0.22], [0.24, 0.84 - i * 0.12, 0.06 + i * 0.22]], 0.035, "#FFFDF7", `x${i}`))}
      {[-1, 1].map((d) => <group key={d}>
        {tube([[0, 0.95, -0.14], m([d * 0.26, 1.2, -0.1], [d * 0.3, 0.86, 0.02]), m([d * 0.56, 1.16, 0], [d * 0.56, 0.5, 0.16]), m([d * 0.5, 0.94, 0.05], [d * 0.7, 0.1, 0.4]), m([d * 0.2, 0.94, -0.04], [d * (0.86 + wig), 0.05, 0.75]), m([0, 0.96, -0.1], [d * 1.05, 0.04, 1.15])], 0.04, "#FFFDF7", "loop")}
        {tube([[0, 0.94, -0.12], m([d * 0.2, 0.86, 0.12], [d * 0.24, 0.78, 0.24]), m([d * 0.4, 0.62, 0.34], [d * 0.44, 0.36, 0.5]), m([d * 0.5, 0.4, 0.46], [d * 0.62, 0.05, 0.95])], 0.036, "#FFFDF7", "end")}
      </group>)}
      <Ball p={[0, 0.97, -0.1]} s={1 - k} a={0.085} c="#FFFDF7" />
    </group>
  );
};
/** 物干しのTシャツ。1本ずつの糸でできていて、k が進むとほどけて落ちる。 */
export const Shirt: React.FC<{ p: V3; k: number; t: number; c: string; c2: string }> = ({ p, k, t, c, c2 }) => {
  const N = 46, H = 1.7;
  return (
    <group position={p}>
      {Array.from({ length: N }, (_, i) => {
        const v = i / (N - 1), y = -v * H, sleeve = v < 0.3, half = v < 0.05 ? 0.42 + v * 4 : sleeve ? 1.0 - (v - 0.05) * 0.5 : 0.56;
        const s = Math.max(0, k * 3.4 - (1 - v) * 2.1 - ((i * 7) % 5) * 0.05), fall = 1.1 * s * s + 0.15 * s, lim = p[1] + y - 0.05, d = Math.min(fall, lim), side = Math.sin(i * 12.9) * 0.55 * Math.min(1, s), sway = Math.sin(t * 1.4 + v * 1.2) * 0.05 * v;
        const bendy = Math.min(1, s * 1.6), col = i % 9 > 5 ? c2 : c, neck = v < 0.08;
        const pts: V3[] = [-1, -0.5, 0, 0.5, 1].map((x, j) => [x * half * (1 - 0.35 * bendy) + side, y - d + Math.sin(j * 2.2 + i) * 0.13 * bendy, sway + Math.cos(j * 1.7 + i) * 0.2 * bendy]);
        return neck ? <group key={i}>{tube([pts[0], pts[1]], 0.022, col, "a")}{tube([pts[3], pts[4]], 0.022, col, "b")}</group> : tube(pts, 0.022, col, i);
      })}
    </group>
  );
};
export const Yard: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <>
    <Daylight area={9} /><Clouds t={t} seed={5} /><Lawn clear={3} tuft={700} />
    <Home p={[-1.5, 0, -9]} wall="#F9E4C4" roof="#D8604A" /><RoundTree p={[4.6, 0, -4.5]} h={4.4} /><RoundTree p={[-6, 0, -4]} h={3.8} c="#73BE55" />
    <Rod a={[-2.6, 0, 0]} b={[-2.6, 2.9, 0]} r={0.06} c="#8A9099" /><Rod a={[2.6, 0, 0]} b={[2.6, 2.9, 0]} r={0.06} c="#8A9099" /><Rod a={[-2.9, 2.75, 0]} b={[2.9, 2.75, 0]} r={0.035} c="#C9D2DC" />
    <Shirt p={[0, 2.62, 0.02]} k={k} t={t} c="#E8503E" c2="#FFFDF7" />
    {[-0.36, 0.36].map((x) => <Box key={x} p={[x, 2.72, 0.02]} a={[0.07, 0.2, 0.09]} k={0.02} c="#FFC23A" />)}
    <Doll p={[-1.55, 0, 0.9]} ry={0.75} s={0.78} look={GIRL} pose={k > 0.18 ? { ...stand(t), lh: [0.4, 1.3, 0.3], rh: [-0.4, 1.3, 0.3], mouth: "open", eyes: 1.45, brow: 1.5, turn: 0.4, nod: -0.15 } : { ...stand(t), turn: 0.3 }} t={t} />
    {k > 0.6 ? Array.from({ length: 16 }, (_, i) => tube([0, 1, 2, 3, 4].map((j): V3 => [Math.sin(i * 3.1 + j) * 0.75, 0.05 + ((i * 3 + j) % 5) * 0.035 * clamp01((k - 0.6) * 4), Math.cos(i * 1.7 + j * 1.3) * 0.38]), 0.022, i % 3 ? "#E8503E" : "#FFFDF7", `p${i}`)) : null}
  </>
);

/** 部屋の棚。q: ゆるみ始めてからの秒。ネジが抜け、棚が落ちる。 */
export const ShelfRoom: React.FC<{ t: number; q: number }> = ({ t, q }) => {
  const out = clamp01(q / 1.7), s = Math.max(0, q - 1.75), tilt = Math.min(1.15, 2.6 * s * s + 0.4 * s), dropY = Math.min(1.62, 4.9 * Math.max(0, s - 0.35) ** 2);
  const items: [number, number, string, V3][] = [[-0.8, 0.36, "#E8604A", [0.13, 0.5, 0.34]], [-0.65, 0.4, "#3E7FB8", [0.13, 0.58, 0.34]], [-0.5, 0.34, "#F2C23E", [0.13, 0.46, 0.34]], [-0.34, 0.38, "#4C9F70", [0.14, 0.54, 0.34]]];
  const screw = (x: number, y: number, k: number) => { const f = Math.max(0, out - 0.94) * 16 * 0.2 + s, yy = Math.max(0.05, y - 4.9 * f * f * (out >= 0.94 ? 1 : 0)); return <group key={k} position={[x, yy, 0.05 + out * 0.42]} rotation={[Math.PI / 2 + f * 5, 0, 0]}><group rotation={[0, -out * 34, 0]}><mesh castShadow><cylinderGeometry args={[0.095, 0.095, 0.06, 24]} /><Mat c="#D9DEE8" rough={0.3} metal={0.5} /></mesh><Box p={[0, 0.035, 0]} a={[0.13, 0.02, 0.028]} k={0.004} c="#5A6478" /><Box p={[0, 0.035, 0]} a={[0.028, 0.02, 0.13]} k={0.004} c="#5A6478" /><mesh position={[0, -0.22, 0]} castShadow><cylinderGeometry args={[0.045, 0.02, 0.4, 14]} /><Mat c="#AEB6C6" rough={0.35} metal={0.5} /></mesh>{[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[0, -0.08 - i * 0.07, 0]} rotation={[Math.PI / 2 + 0.2, 0, 0]}><torusGeometry args={[0.046 - i * 0.004, 0.012, 6, 18]} /><Mat c="#E9EDF3" rough={0.3} metal={0.5} /></mesh>)}</group></group>; };
  return (
    <>
      <Daylight area={5} at={[0, 1.5, 0]} />
      <Box p={[0, 2.5, -0.2]} a={[12, 7, 0.3]} k={0.02} c="#BFE0D6" /><Box p={[0, 0.12, 0]} a={[12, 0.24, 0.12]} k={0.03} c="#FFFDF7" /><Box p={[0, -0.1, 3]} a={[12, 0.2, 7]} k={0.02} c="#D9A868" />{[0, 1, 2, 3, 4, 5].map((i) => <Box key={i} p={[0, 0.003, 0.6 + i]} a={[12, 0.01, 0.03]} k={0.002} c="#B98847" />)}
      {[-3, -2, -1, 0, 1, 2, 3].map((i) => <Box key={i} p={[i * 0.9, 2.5, -0.045]} a={[0.2, 7, 0.02]} k={0.002} c="#CDEAE1" />)}
      <group position={[0, 1.85 - dropY, 0.02]} rotation={[tilt * (1 - 0.75 * clamp01(dropY)), 0, s > 0.3 ? -0.16 * clamp01((s - 0.3) * 4) : 0]}>
        <Box p={[0, 0, 0.27]} a={[2.3, 0.1, 0.56]} k={0.03} c="#B9783F" />{[-0.85, 0.85].map((x) => <group key={x}><Box p={[x, -0.26, 0.03]} a={[0.16, 0.5, 0.05]} k={0.015} c="#5A6478" /><Rod a={[x, -0.45, 0.05]} b={[x, -0.07, 0.42]} r={0.03} c="#5A6478" /></group>)}
      </group>
      {[-0.85, 0.85].flatMap((x, i) => [screw(x, 1.7, i * 2), screw(x, 1.44, i * 2 + 1)])}
      {/* 上の物 */}
      {items.map(([x, y, c, a], i) => { const f = Math.max(0, s - 0.22 - i * 0.03); return <Box key={i} p={[x + f * (i - 1.5) * 0.5, Math.max(0.12, 1.85 + y - 4.9 * f * f), 0.3 + Math.min(1.3, f * 1.9 + tilt * 0.3)]} r={[Math.min(1.5, f * 5), f * (i - 1), Math.min(1.4, f * 3)]} a={a} k={0.02} c={c} />; })}
      {(() => { const f = Math.max(0, s - 0.2), y = Math.max(0.16, 2.06 - 4.9 * f * f), br = y <= 0.17; return <group position={[0.15 + f * 0.3, y, 0.32 + Math.min(1.2, f * 2)]} rotation={[Math.min(1.5, f * 4), 0, -f]}><mesh castShadow><cylinderGeometry args={[0.17, 0.12, 0.3, 24]} /><Mat c="#E07A4A" /></mesh>{[0, 1, 2, 3, 4].map((i) => <Ball key={i} p={[Math.cos(i * 1.257) * 0.13, 0.32 + (i % 2) * 0.08, Math.sin(i * 1.257) * 0.13]} s={[0.7, 1.5, 0.7]} a={0.12} c="#5DB04E" />)}{br ? null : null}</group>; })()}
      {(() => { const f = Math.max(0, s - 0.25), y = Math.max(0.24, 2.14 - 4.9 * f * f); return <group position={[0.75 + f * 0.4, y, 0.32 + Math.min(1.4, f * 2.2)]} rotation={[Math.min(1.3, f * 3), 0, f * 1.4]}><mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.24, 0.24, 0.12, 32]} /><Mat c="#F2C23E" /></mesh><mesh position={[0, 0, 0.065]}><circleGeometry args={[0.2, 32]} /><Mat c="#fff" /></mesh><Box p={[0, 0.06, 0.075]} a={[0.02, 0.13, 0.01]} k={0.003} c="#222" /><Box p={[0.04, 0, 0.075]} a={[0.1, 0.02, 0.01]} k={0.003} c="#222" /></group>; })()}
      {s > 0.6 ? Array.from({ length: 12 }, (_, i) => { const a = clamp01((s - 0.6) * 1.2); return <Puff key={i} p={[(i - 5.5) * 0.28, 0.12 + a * 0.3, 1.0 + (i % 3) * 0.2]} s={0.4 + a * 0.6} c="#FFF4DE" o={0.7 * (1 - a)} />; }) : null}
      {/* 直そうとしている父 */}
      <Doll p={[1.75, 0, 1.35]} ry={-2.2 + (s > 0 ? 1.1 : 0) * smooth(s, 0, 0.3)} look={PAPA} pose={{ ...stand(t), lh: [0.3, 1.45, 0.45], rh: [-0.35, 1.5, 0.45], turn: 0.3, mouth: s > 0 ? "open" : "flat", eyes: s > 0 ? 1.45 : 1.2, brow: 1.4 }} t={t} />
    </>
  );
};

/** 砂場の山。k: くずれ具合。体積を保って広がる。 */
export const SandBox: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const H = lerp(1.25, 0.07, k), R = Math.sqrt((1.25 * 1.05 ** 2) / H) * 0.98, g = useMemo(() => new THREE.LatheGeometry(Array.from({ length: 22 }, (_, i) => { const x = 1 - i / 21; return new THREE.Vector2(x, (1 - x) * (1 - 0.25 * x)); }), 60), []);
  return (
    <>
      <Daylight area={8} /><Clouds t={t} seed={9} /><Lawn clear={4.2} tuft={700} seed={3} />
      <Home p={[-6, 0, -13]} /><Home p={[4, 0, -14]} wall="#DDEAF2" roof="#4E7FB0" />{[[-6, -6], [6.4, -5.6], [0.6, -8]].map(([x, z], i) => <RoundTree key={i} p={[x, 0, z]} h={4 + i * 0.3} />)}
      {[[0, 3, 6.2, 0.3], [0, -3, 6.2, 0.3], [3, 0, 0.3, 6.2], [-3, 0, 0.3, 6.2]].map(([x, z, w, d], i) => <Box key={i} p={[x, 0.16, z]} a={[w, 0.34, d]} k={0.08} c="#B9783F" />)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow><planeGeometry args={[5.9, 5.9]} /><Mat c="#EBCB8C" rough={1} /></mesh>
      <mesh geometry={g} position={[0, 0.06, 0]} scale={[Math.min(2.85, R), H, Math.min(2.85, R)]} castShadow receiveShadow><Mat c="#F2D596" rough={1} /></mesh>
      <group position={[0, 0.06 + H * 0.98, 0]} rotation={[0, 0, k * 1.45]}><Rod a={[0, 0, 0]} b={[0, 0.55, 0]} r={0.018} c="#fff" /><Box p={[0.16, 0.45, 0]} a={[0.3, 0.2, 0.02]} k={0.005} c="#E8503E" /></group>
      {Array.from({ length: 70 }, (_, i) => { const a = i * 2.4, p = (i * 0.618 + t * 0.9) % 1, r = lerp(0.2, Math.min(2.8, R), p); return k < 0.02 || k > 0.97 ? null : <Ball key={i} p={[Math.cos(a) * r, 0.1 + H * (1 - r / R), Math.sin(a) * r]} a={0.032} seg={6} c="#D9B36A" />; })}
      <Doll p={[-1.75, 0.06, 1.5]} ry={0.85} s={0.78} look={GIRL} pose={k > 0.12 ? { ...stand(t), hip: 0.5, lf: [0.2, 0.08, 0.32], rf: [-0.2, 0.08, 0.32], lh: [0.45, 0.95, 0.35], rh: [-0.45, 0.95, 0.35], mouth: "open", eyes: 1.45, brow: 1.5, nod: 0.15 } : { ...stand(t), hip: 0.5, lf: [0.2, 0.08, 0.32], rf: [-0.2, 0.08, 0.32], lh: [0.25, 0.6, 0.5], rh: [-0.25, 0.6, 0.5], nod: 0.1 }} t={t} />
      <group position={[1.7, 0.06, 1.6]}><mesh position={[0, 0.17, 0]} castShadow><cylinderGeometry args={[0.2, 0.15, 0.34, 24]} /><Mat c="#3E9BE0" /></mesh><mesh position={[0, 0.36, 0]}><torusGeometry args={[0.19, 0.016, 8, 24, Math.PI]} /><Mat c="#fff" /></mesh></group>
    </>
  );
};

/** くずれる山。q: くずれ始めてからの秒。 */
const PEAK: V3 = [0, 0, -46];
const slopeY = (r: number) => 27 * Math.max(0, 1 - r / 34) ** 1.15;
export const Landslide: React.FC<{ t: number; q: number }> = ({ t, q }) => {
  const list = useMemo(() => { const R = rand(17); return Array.from({ length: 130 }, (_, i) => ({ a: (R() - 0.5) * 2.5, r: 5 + R() * 26, h: 2.4 + R() * 1.8, v: 0.6 + R() * 0.9, k: i, tilt: (R() - 0.5) * 2 })); }, []);
  const rocks = useMemo(() => { const R = rand(23); return Array.from({ length: 46 }, () => ({ a: (R() - 0.5) * 1.7, r: 6 + R() * 14, s: 0.5 + R() * 1.1, v: 1 + R() })); }, []);
  const go = (v: number) => v * (0.55 * q + 1.7 * q * q), scar = smooth(q, 0.2, 1.8);
  const mt = useMemo(() => { const g = new THREE.ConeGeometry(34, 27, 90, 30, true); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(x, z); p.setY(i, slopeY(r) + Math.sin(a * 9 + r * 0.4) * 0.45 * Math.min(1, r / 6)); } g.computeVertexNormals(); return g; }, []);
  const at = (a: number, r: number): V3 => [PEAK[0] + Math.sin(a) * r, slopeY(r), PEAK[2] + Math.cos(a) * r];
  return (
    <>
      <Daylight area={42} at={[0, 4, -26]} /><Clouds t={t} y={50} seed={3} /><mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[500, 500]} /><Mat c="#8CC46A" rough={1} /></mesh>
      <mesh geometry={mt} position={PEAK} castShadow receiveShadow><meshStandardMaterial color={new THREE.Color("#6FB25A").lerp(new THREE.Color("#A9794A"), scar * 0.9)} roughness={1} /></mesh>
      {list.map((o) => { const r = o.r + go(o.v), b = Math.min(1, q * 0.7) * o.tilt; if (r > 50) return null; const [x, y, z] = at(o.a, r); return <group key={o.k} position={[x, y - 0.1, z]} rotation={[b * 0.5, o.k, b]} scale={o.h / 4}><Rod a={[0, 0, 0]} b={[0, 1.2, 0]} r={0.22} r2={0.16} c="#7A5236" />{[0, 1, 2].map((i) => <mesh key={i} position={[0, 1.7 + i * 0.95, 0]} castShadow><coneGeometry args={[1.25 - i * 0.3, 1.6, 9]} /><Mat c={["#3F8A55", "#4E9C5F", "#38794B"][o.k % 3]} flat /></mesh>)}</group>; })}
      {rocks.map((o, i) => { const r = o.r + go(o.v) * 1.1; if (r > 52) return null; const [x, y, z] = at(o.a, r); return <mesh key={i} position={[x, y + o.s * 0.3, z]} rotation={[i, i * 2, 0]} scale={o.s * scar} castShadow><dodecahedronGeometry args={[1, 0]} /><Mat c={i % 2 ? "#9A6E45" : "#8A8F98"} flat /></mesh>; })}
      {q > 0.2 ? Array.from({ length: 40 }, (_, i) => { const r = 20 + go(0.75) + (i % 5), a = (i / 40 - 0.5) * 2.3, [x, y, z] = at(a, Math.min(46, r)); return <Puff key={i} p={[x, y + 1.2 + (i % 4) * 0.5, z + 1]} s={5 + (i % 4) * 1.4} c="#E3CBA0" o={0.6 * smooth(q, 0.2, 1)} />; }) : null}
      <Home p={[-6.5, 0, 4]} s={0.8} /><Home p={[3.4, 0, 2.5]} s={0.8} wall="#DDEAF2" roof="#4E7FB0" /><Home p={[10, 0, 5.5]} s={0.8} wall="#EFE3F3" roof="#7D68A8" />
    </>
  );
};

/** 地面の断面。q: すべり出してからの秒、shake: ゆれの強さ。 */
export const Fault: React.FC<{ t: number; q: number; shake: number }> = ({ t, q, shake }) => {
  const s = 1.7 * smooth(q, 0, 2.6), jit = (k: number) => Math.sin(t * 47 + k) * 0.05 * shake;
  const layers: [number, number, string][] = [[0, 0.5, "#7CC25A"], [-0.5, 1.1, "#B98A55"], [-1.6, 1.3, "#9A6E45"], [-2.9, 1.5, "#7C5638"], [-4.4, 1.8, "#5E4230"]];
  const side = (d: 1 | -1) => layers.map(([y, h, c], i) => { const sh = new THREE.Shape(), f = (yy: number) => (yy + 3) * 0.62; const x1 = d * 9; sh.moveTo(f(y), y); sh.lineTo(x1, y); sh.lineTo(x1, y - h); sh.lineTo(f(y - h), y - h); sh.lineTo(f(y), y); return <mesh key={i} position={[0, 0, -7]} castShadow receiveShadow><extrudeGeometry args={[sh, { depth: 7, bevelEnabled: false }]} /><Mat c={c} rough={1} /></mesh>; });
  return (
    <>
      <Daylight area={11} at={[0, 0, -2]} /><Clouds t={t} seed={13} />
      <group position={[0.62 * s * 0.8 + jit(1), s * 0.8 + jit(2), 0]}>{side(1)}<Home p={[5.2, 0, -3.8]} s={0.52} wall="#DDEAF2" roof="#4E7FB0" /><RoundTree p={[7.6, 0, -2.4]} h={2.4} sway={jit(3) * 3} /><Lamp p={[3.1, 0, -1.2]} h={1.9} /></group>
      <group position={[-0.62 * s * 0.8 + jit(4), -s * 0.8 + jit(5), 0]}>{side(-1)}<Home p={[-1.9, 0, -4]} s={0.52} /><RoundTree p={[-4.3, 0, -2]} h={2.5} sway={jit(6) * 3} /><Car p={[-1.4, 0, -1.4]} r={[0, 1.57, 0]} c="#F2C23E" /></group>
      {/* すべる面の光と矢印 */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const y = -0.4 - i * 0.72; return <Rod key={i} a={[(y + 3) * 0.62, y, 0.05]} b={[(y - 0.44 + 3) * 0.62, y - 0.44, 0.05]} r={0.07} c="#FFD04D" glow="#FFB020" gi={1.3} />; })}
      {([[3.4, -2.3, 1], [-2.0, -2.6, -1]] as const).map(([x, y, d]) => <group key={d} position={[x + 0.3 * d * smooth(q, 0, 1), y + 0.5 * d * smooth(q, 0, 1), 0.25]} rotation={[0, 0, -0.55 + (d < 0 ? Math.PI : 0)]} scale={0.9 + 0.1 * Math.sin(t * 6)}><Box a={[0.4, 1.3, 0.2]} k={0.05} c="#fff" /><mesh position={[0, 1.0, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.62, 0.8, 4]} /><Mat c="#fff" /></mesh></group>)}
    </>
  );
};

/** すり鉢のような谷。みんながすべって集まり、行ったり来たりする。k: 集まり具合。 */
export const Bowl: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const R0 = 19, f = (r: number) => (r / R0) ** 2 * 7.5;
  const g = useMemo(() => new THREE.LatheGeometry(Array.from({ length: 40 }, (_, i) => new THREE.Vector2((i / 39) * 34, f((i / 39) * 34))), 80), []);
  const list = useMemo(() => { const R = rand(31); return Array.from({ length: 30 }, (_, i) => ({ a: i * 2.4, r: 9 + R() * 9, w: 1.3 + R() * 0.25, ph: R() * 6.28, k: i })); }, []);
  const place = (o: { a: number; r: number; w: number; ph: number }, slot: number): V3 => {
    const e = clamp01(k * 1.25 - (slot % 6) * 0.05), far = 2.0 + 0.62 * Math.sqrt(slot) * 1.05, r = lerp(o.r, far, e * e * (3 - 2 * e)), wob = 0.5 * Math.sin(t * o.w * 1.4 + o.ph) * e;
    const x = Math.cos(o.a + 0.5 * e) * (r + wob), z = Math.sin(o.a + 0.5 * e) * (r + wob);
    return [x, f(Math.hypot(x, z)), z];
  };
  const people: Look[] = [GIRL, PAPA, { ...GIRL, top: "#E8604A", hair: "#2B2320" }, { ...PAPA, top: "#7D68A8", hair: "#8A8F98" }, { ...PAPA, top: "#3E7FB8", hair: "#5A3522" }, { ...GIRL, top: "#5DB04E", hair: "#C98A3E", long: false }];
  return (
    <>
      <Daylight area={20} /><mesh geometry={g} receiveShadow><meshStandardMaterial color="#86CB63" roughness={1} side={THREE.DoubleSide} /></mesh>
      {[4, 8, 12, 16, 20, 24].map((r) => <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, f(r) + 0.02, 0]}><ringGeometry args={[r - 0.05, r + 0.05, 90]} /><Mat c="#A5DC85" rough={1} /></mesh>)}
      {list.map((o, i) => {
        const p = i < 3 ? place({ ...o, a: i * 2.094 + 1.2 }, 0) : place(o, i), ry = Math.atan2(-p[0], -p[2]) + Math.sin(t * 0.7 + i) * 0.5, tilt = Math.min(0.5, (Math.hypot(p[0], p[2]) / R0 ** 2) * 15);
        const kind = i < 3 ? (i === 2 ? "dog" : "doll") : ["doll", "car", "doll", "bench", "tree", "doll", "box", "ball"][i % 8];
        return <group key={i} position={p} rotation={[0, Math.atan2(p[0], p[2]), 0]}><group rotation={[-tilt * 0.8, 0, 0]}><group rotation={[0, ry - Math.atan2(p[0], p[2]) + (i < 3 ? 0 : i * 0.7), 0]}>
          {kind === "doll" ? <Doll p={[0, 0, 0]} s={i === 0 ? 0.95 : 1.15} look={people[i % 6]} pose={{ hip: 0.22, lh: [0.45, 0.85 + Math.sin(t * 6 + i) * 0.08, 0.15], rh: [-0.45, 0.85 - Math.sin(t * 6 + i) * 0.08, 0.15], lf: [0.22, 0.14, 0.74], rf: [-0.22, 0.14, 0.74], lean: -0.15, turn: Math.sin(t * 2 + i) * 0.4, mouth: i % 2 ? "open" : "flat", eyes: 1.3, brow: 1.3 }} t={t + i} /> : null}
          {kind === "dog" ? <Dog p={[0, 0, 0]} s={1.3} t={t} alert={1} /> : null}{kind === "car" ? <Car p={[0, 0, 0]} c={["#EF5B4C", "#F2C23E", "#3E9BE0", "#fff"][i % 4]} spin={t * 3} /> : null}
          {kind === "bench" ? <Bench p={[0, 0, 0]} /> : null}{kind === "tree" ? <group rotation={[1.2, 0, 0]}><RoundTree p={[0, 0, 0]} h={3} /></group> : null}{kind === "box" ? <Box p={[0, 0.45, 0]} r={[0.2, 0.3, 0]} a={[0.9, 0.9, 0.9]} k={0.04} c="#D7A566" /> : null}{kind === "ball" ? <Ball p={[0, 0.35, 0]} a={0.35} c="#F2583E" /> : null}
        </group></group></group>;
      })}
    </>
  );
};
type Look = typeof GIRL;
