import { useMemo } from "react";
import * as THREE from "three";
import { rand } from "../shorts/util";
import { Ball, Box, Mat, Rod, type V3 } from "./kit";

/** 波うつ海面。o<1 で下が透ける。hole: まわりより手前に別の水面を置くときの、さざ波の細かさ。 */
export const Sea: React.FC<{ t: number; y?: number; size?: number; amp?: number; c?: string; o?: number; seg?: number; at?: [number, number]; freq?: number }> = ({ t, y = 0, size = 120, amp = 0.16, c = "#2F9FE0", o = 1, seg = 90, at = [0, 0], freq = 1 }) => {
  const g = useMemo(() => new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), [size, seg]);
  const m = useMemo(() => {
    const k = g.clone(), p = k.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) * freq, z = p.getZ(i) * freq; p.setY(i, amp * (Math.sin(x * 0.8 + t * 1.5) + 0.8 * Math.sin(z * 0.65 - t * 1.2 + x * 0.3) + 0.4 * Math.sin(x * 1.9 - z * 1.4 + t * 2.1))); }
    k.computeVertexNormals();
    return k;
  }, [g, t, amp, freq]);
  return <mesh geometry={m} position={[at[0], y, at[1]]} receiveShadow renderOrder={o < 1 ? 5 : 0}><meshStandardMaterial color={c} roughness={0.3} flatShading transparent={o < 1} opacity={o} depthWrite={o >= 1} side={THREE.DoubleSide} /></mesh>;
};
/** 皇帝ペンギン。高さ約1.1。 */
export const Penguin: React.FC<{ p: V3; ry?: number; s?: number; t: number; k?: number; flap?: number }> = ({ p, ry = 0, s = 1, t, k = 0, flap = 0 }) => {
  const w = Math.sin(t * 3 + k) * 0.06;
  return (
    <group position={p} rotation={[0, ry, w]} scale={s}>
      <Ball p={[0, 0.48, 0]} s={[0.86, 1.35, 0.8]} a={0.33} c="#262E45" /><Ball p={[0, 0.46, 0.07]} s={[0.76, 1.26, 0.72]} a={0.31} c="#FBFAF4" />
      <group position={[0, 0.98, 0.02]} rotation={[0, Math.sin(t * 1.2 + k) * 0.35, 0]}><Ball a={0.2} c="#262E45" /><Ball p={[0.11, -0.05, 0.08]} a={0.1} c="#FFC34A" /><Ball p={[-0.11, -0.05, 0.08]} a={0.1} c="#FFC34A" />
        <mesh position={[0, -0.02, 0.24]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.045, 0.17, 10]} /><Mat c="#F28A3A" /></mesh>{[-1, 1].map((d) => <group key={d}><Ball p={[d * 0.085, 0.045, 0.165]} a={0.032} c="#fff" seg={12} /><Ball p={[d * 0.088, 0.045, 0.19]} a={0.018} c="#111" seg={10} /></group>)}</group>
      {[-1, 1].map((d) => <group key={d}><group position={[d * 0.27, 0.72, 0]} rotation={[0, 0, d * (0.22 + flap * (0.8 + 0.5 * Math.sin(t * 16 + k)))]}><Ball p={[0, -0.22, 0]} s={[0.24, 1.25, 0.7]} a={0.2} c="#262E45" /></group><Ball p={[d * 0.12, 0.03, 0.12]} s={[1, 0.4, 1.4]} a={0.09} c="#F28A3A" /></group>)}
    </group>
  );
};
/** ゴムボート。長さ約3.4。上に人をのせる。 */
export const Raft: React.FC<{ p: V3; ry?: number; t: number; s?: number; c?: string; children?: React.ReactNode }> = ({ p, ry = 0, t, s = 1, c = "#F2583E", children }) => (
  <group position={[p[0], p[1] + Math.sin(t * 1.6) * 0.07, p[2]]} rotation={[Math.sin(t * 1.3) * 0.04, ry, Math.sin(t * 1.7) * 0.05]} scale={s}>
    <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.5, 1.1]} castShadow receiveShadow><torusGeometry args={[1.05, 0.27, 16, 48]} /><Mat c={c} rough={0.45} /></mesh>
    <mesh position={[0, 0.33, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.5, 0.5]}><torusGeometry args={[1.05, 0.12, 12, 48]} /><Mat c="#FFF4E2" rough={0.5} /></mesh>
    <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1.5, 1]} receiveShadow><circleGeometry args={[1.05, 40]} /><Mat c="#C9402C" /></mesh>
    {children}
  </group>
);
export const Gull: React.FC<{ p: V3; ry?: number; t: number; k?: number; s?: number }> = ({ p, ry = 0, t, k = 0, s = 1 }) => {
  const f = Math.sin(t * 5 + k) * 0.45;
  return <group position={p} rotation={[0, ry, 0]} scale={s}><Ball s={[0.7, 0.65, 1.5]} a={0.22} c="#fff" /><Ball p={[0, 0.1, 0.32]} a={0.13} c="#fff" /><mesh position={[0, 0.08, 0.5]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.04, 0.16, 8]} /><Mat c="#F6A93A" /></mesh>{[-1, 1].map((d) => <group key={d} rotation={[0, 0, d * f]}><Box p={[d * 0.45, 0.05, 0]} a={[0.8, 0.05, 0.34]} k={0.02} c="#E9EEF5" /><Box p={[d * 0.98, 0.05 + 0.1 * d * d * Math.sin(t * 5 + k), -0.05]} a={[0.42, 0.04, 0.24]} k={0.015} c="#4A5568" /></group>)}</group>;
};
/** 大きなクジラ。頭が +z、長さ約10。 */
export const Whale: React.FC<{ p: V3; r?: V3; s?: number; t: number; c?: string; belly?: string }> = ({ p, r = [0, 0, 0], s = 1, t, c = "#41699B", belly = "#DCE8F2" }) => {
  const w = Math.sin(t * 1.5) * 0.16, prof = useMemo(() => {
    const mk = (k: number) => { const g = new THREE.LatheGeometry(new THREE.SplineCurve([[0, -4.6], [0.28, -4.2], [0.55, -3], [1.1, -1], [1.42, 1], [1.4, 3], [1.05, 4.4], [0.5, 5.05], [0, 5.2]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(48).map((q) => new THREE.Vector2(Math.max(0, q.x) * k, q.y)), 40); g.rotateX(Math.PI / 2); return g; };
    return [mk(1), mk(0.985)];
  }, []);
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh geometry={prof[0]} castShadow receiveShadow scale={[1, 0.92, 1]}><Mat c={c} rough={0.6} /></mesh><mesh geometry={prof[1]} position={[0, -0.16, 0.06]} scale={[0.96, 0.9, 0.99]}><Mat c={belly} rough={0.7} /></mesh>
      {[-1, 1].map((d) => <group key={d}><Ball p={[d * 1.22, -0.1, 3.3]} a={0.13} c="#fff" /><Ball p={[d * 1.31, -0.1, 3.34]} a={0.085} c="#10131C" /><group position={[d * 1.2, -0.7, 1.4]} rotation={[0.2, d * -0.5, d * (-0.5 + w)]}><Ball p={[d * 0.9, 0, -0.3]} s={[1.9, 0.22, 0.7]} a={0.55} c={c} /></group></group>)}
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[(i - 2.5) * 0.28, -1.38 + Math.abs(i - 2.5) * 0.07, 2.6]} rotation={[Math.PI / 2, 0, 0]}><capsuleGeometry args={[0.025, 2.6, 4, 8]} /><Mat c="#9FB6CC" /></mesh>)}
      <Ball p={[0, 1.15, -1.8]} r={[-0.5, 0, 0]} s={[0.25, 0.8, 1]} a={0.35} c={c} />
      <group position={[0, 0, -4.3]} rotation={[w * 1.6, 0, 0]}>{[-1, 1].map((d) => <Ball key={d} p={[d * 0.75, 0.05, -0.45]} r={[0, d * 0.55, 0]} s={[1.6, 0.18, 0.75]} a={0.6} c={c} />)}</group>
    </group>
  );
};
/** ごつごつした氷・岩のかたまりの列。k: とけた度合い(0→1)で低くなる。 */
export const Crag: React.FC<{ p: V3; w: number; h: number; d?: number; n?: number; seed?: number; c?: string; c2?: string; k?: number; rough?: number }> = ({ p, w, h, d = 4, n = 14, seed = 3, c = "#E9F6FF", c2 = "#A9DAF5", k = 0, rough = 0.5 }) => {
  const list = useMemo(() => { const R = rand(seed); return Array.from({ length: n }, (_, i) => ({ x: ((i + 0.5) / n - 0.5) * w + (R() - 0.5) * 0.6 * (w / n), z: (R() - 0.5) * d, w: (w / n) * (1.2 + R() * 0.7), h: h * (0.72 + R() * 0.38), r: (R() - 0.5) * 0.5, t: (R() - 0.5) * 0.12, b: R() })); }, [n, w, h, d, seed]);
  return <group position={p}>{list.map((o, i) => { const hh = Math.max(0.01, o.h * (1 - k * (0.75 + o.b * 0.4))); return <mesh key={i} position={[o.x, hh / 2 - 0.3, o.z]} rotation={[o.t, o.r, o.t]} scale={[o.w, hh + 0.6, o.w * 1.1]} castShadow receiveShadow><cylinderGeometry args={[0.5, 0.62, 1, 6]} /><Mat c={o.b > 0.6 ? c2 : c} rough={rough} flat /></mesh>; })}</group>;
};
/** ただよう氷山。 */
export const Berg: React.FC<{ p: V3; s?: number; t: number; seed?: number }> = ({ p, s = 1, t, seed = 5 }) => {
  const g = useMemo(() => { const R = rand(seed), k = new THREE.IcosahedronGeometry(1, 1), q = k.attributes.position, seen = new Map<string, number>(); for (let i = 0; i < q.count; i++) { const key = [q.getX(i), q.getY(i), q.getZ(i)].map((x) => x.toFixed(3)).join(); if (!seen.has(key)) seen.set(key, 0.8 + R() * 0.45); const f = seen.get(key)!; q.setXYZ(i, q.getX(i) * f * 1.3, q.getY(i) * f, q.getZ(i) * f * 1.1); } k.computeVertexNormals(); return k; }, [seed]);
  return <mesh geometry={g} position={[p[0], p[1] + Math.sin(t * 0.9 + seed) * 0.08 * s, p[2]]} rotation={[0.05 * Math.sin(t * 0.7), seed, 0.05 * Math.sin(t * 0.8 + 1)]} scale={s} castShadow receiveShadow><Mat c="#DDF2FF" rough={0.45} flat /></mesh>;
};
/** 目盛り棒。1目盛り step、高さ h。 */
export const Post: React.FC<{ p: V3; h: number; step?: number; w?: number; c?: string }> = ({ p, h, step = 1, w = 0.3, c = "#F2583E" }) => <group position={p}>{Array.from({ length: Math.round(h / step) }, (_, i) => <Box key={i} p={[0, (i + 0.5) * step, 0]} a={[w, step, w * 0.4]} k={0.01} c={i % 2 ? "#fff" : c} />)}</group>;
/** 岸のヤシの木。 */
export const Palm: React.FC<{ p: V3; h?: number; t: number; lean?: number }> = ({ p, h = 4.5, t, lean = 0.12 }) => (
  <group position={p} rotation={[0, 0, lean + Math.sin(t * 1.1) * 0.015]}>
    {Array.from({ length: 7 }, (_, i) => <Rod key={i} a={[Math.sin(i * 0.35) * 0.12, (i * h) / 7, 0]} b={[Math.sin((i + 1) * 0.35) * 0.12, ((i + 1) * h) / 7, 0]} r={0.17 - i * 0.008} r2={0.14 - i * 0.008} c={i % 2 ? "#A9794C" : "#96683F"} />)}
    {Array.from({ length: 8 }, (_, i) => { const a = i * 0.785; return <group key={i} position={[0, h, 0]} rotation={[0, a, 0]}><Ball p={[0.85, 0.12, 0]} r={[0, 0, -0.18]} s={[1.7, 0.16, 0.5]} a={0.55} c="#4FA64A" /><Ball p={[1.75, -0.32, 0]} r={[0, 0, -0.85]} s={[1.4, 0.14, 0.4]} a={0.45} c="#5DB755" /></group>; })}
    {[0, 2.1, 4.2].map((a) => <Ball key={a} p={[Math.cos(a) * 0.2, h - 0.15, Math.sin(a) * 0.2]} a={0.14} c="#7A5230" />)}
  </group>
);
