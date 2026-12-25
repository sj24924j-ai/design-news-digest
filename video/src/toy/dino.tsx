import { useMemo } from "react";
import * as THREE from "three";
import { rand } from "../shorts/util";
import { Ball, Box, Mat, Rod, v, type V3 } from "./kit";

/** 恐竜の時代の生き物と森。どれも足もとが原点、頭が +z、1 = 約1メートル。 */
type P = { p?: V3; ry?: number; s?: number; t: number; c?: string };
/** 太さの変わる、しっぽや首。 */
const Chain: React.FC<{ pts: V3[]; a: number; b: number; c: string; n?: number }> = ({ pts, a, b, c, n = 26 }) => { const k = new THREE.CatmullRomCurve3(pts.map(v)); return <>{Array.from({ length: n }, (_, i) => { const q = k.getPoint(i / (n - 1)); return <Ball key={i} p={[q.x, q.y, q.z]} a={a + (b - a) * (i / (n - 1))} c={c} seg={16} />; })}</>; };
const Cone: React.FC<{ p: V3; to: V3; r: number; c?: string }> = ({ p, to, r, c = "#FFF6E0" }) => <Rod a={p} b={to} r={r} r2={r * 0.08} c={c} rough={0.5} />;
/** ティラノサウルス。頭までの高さ約4.6、長さ約10。step: 歩く速さ、open: 口、dip: 頭を下げる量 */
export const Rex: React.FC<P & { step?: number; open?: number; dip?: number; look?: number }> = ({ p, ry = 0, s = 1, t, c = "#8A6B4A", step = 0, open = 0.15, dip = 0, look = 0 }) => {
  const a = t * step, bob = step ? Math.abs(Math.sin(a)) * 0.12 : Math.sin(t * 1.6) * 0.03, hy = 4.15 + bob - dip * 1.7, hz = 2.45 + dip * 0.7, d2 = "#6E5238", belly = "#D9BE92", tail = Math.sin(t * 1.4) * 0.45;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <Ball p={[0, 2.75 + bob, 0]} r={[-0.22, 0, 0]} s={[0.86, 0.92, 1.45]} a={1.15} c={c} seg={32} /><Ball p={[0, 2.5 + bob, 0.32]} r={[-0.22, 0, 0]} s={[0.74, 0.84, 1.25]} a={1.12} c={belly} seg={28} />
      <Chain pts={[[0, 2.75 + bob, -1.0], [0, 2.75 + bob, -2.3], [tail * 0.5, 2.6, -3.7], [tail, 2.75, -5.2]]} a={0.86} b={0.08} c={c} n={30} />
      <Chain pts={[[0, 3.0 + bob, 0.9], [0, (3.2 + bob + hy) / 2, 1.6], [0, hy, hz - 0.35]]} a={0.86} b={0.6} c={c} n={12} />
      {[0, 1, 2, 3, 4, 5].map((i) => <Ball key={i} p={[0, 3.72 + bob - Math.abs(i - 1.2) * 0.12, 0.9 - i * 0.62]} s={[0.35, 0.7, 1]} a={0.24} c={d2} seg={12} />)}
      <group position={[0, hy, hz]} rotation={[dip * 0.35, look, 0]}>
        <Box p={[0, 0.12, 0.25]} a={[1.12, 0.95, 1.15]} k={0.36} c={c} /><Box p={[0, 0.02, 1.2]} a={[0.86, 0.62, 1.35]} k={0.26} c={c} />
        <group position={[0, -0.28, 0.1]} rotation={[open * 0.75, 0, 0]}><Box p={[0, -0.14, 0.85]} a={[0.76, 0.28, 1.75]} k={0.13} c={d2} /><Box p={[0, 0.02, 0.9]} a={[0.54, 0.08, 1.45]} k={0.03} c="#D9606A" />{Array.from({ length: 12 }, (_, i) => { const d = i % 2 ? 1 : -1, z = 0.7 + Math.floor(i / 2) * 0.17; return <Cone key={i} p={[d * 0.31, -0.02, z]} to={[d * 0.31, 0.16, z]} r={0.045} />; })}</group>
        {Array.from({ length: 14 }, (_, i) => { const d = i % 2 ? 1 : -1, z = 0.7 + Math.floor(i / 2) * 0.17; return <Cone key={i} p={[d * 0.36, -0.2, z]} to={[d * 0.35, -0.44, z]} r={0.055} />; })}
        {[-1, 1].map((d) => <group key={d}><Ball p={[d * 0.41, 0.42, 0.62]} a={0.17} c="#FFE27A" rough={0.3} /><Ball p={[d * 0.43, 0.43, 0.75]} s={[0.55, 1, 0.5]} a={0.1} c="#15100C" rough={0.2} /><Box p={[d * 0.41, 0.61, 0.6]} r={[0.25, 0, d * -0.35]} a={[0.38, 0.12, 0.5]} k={0.05} c={d2} /><Ball p={[d * 0.2, 0.22, 1.86]} a={0.055} c="#3A2A1E" seg={10} />
          <Rod a={[d * 0.72, -hy + 3.0 + bob, 1.15 - hz]} b={[d * 0.78, -hy + 2.62 + bob, 1.5 - hz]} r={0.12} c={c} /></group>)}
      </group>
      {[-1, 1].map((d) => { const g = a + (d > 0 ? Math.PI : 0), z = step ? -Math.cos(g) * 0.75 : d * 0.25, y = step ? Math.max(0, Math.sin(g)) * 0.45 : 0; return <group key={d}><Ball p={[d * 0.72, 2.25 + bob, -0.05 + z * 0.3]} r={[0.2, 0, 0]} s={[0.66, 1.2, 0.95]} a={0.78} c={c} /><Rod a={[d * 0.74, 1.75 + bob, 0.2 + z * 0.4]} b={[d * 0.74, 0.95 + y, -0.4 + z * 0.8]} r={0.33} r2={0.22} c={c} /><Rod a={[d * 0.74, 0.95 + y, -0.4 + z * 0.8]} b={[d * 0.74, 0.2 + y, z]} r={0.21} c={d2} />{[-0.24, 0, 0.24].map((e) => <group key={e}><Ball p={[d * 0.74 + e, 0.14 + y, z + 0.3]} s={[0.75, 0.75, 1.9]} a={0.19} c={d2} seg={14} /><Cone p={[d * 0.74 + e, 0.12 + y, z + 0.6]} to={[d * 0.74 + e * 1.1, 0.05 + y, z + 0.84]} r={0.07} /></group>)}</group>; })}
    </group>
  );
};
/** 角のある恐竜。高さ約3、長さ約7。horn: 目の上の角の長さ(0→こぶだけ) */
export const Tri: React.FC<P & { horn?: number; frill?: string; eat?: number; walk?: number }> = ({ p, ry = 0, s = 1, t, c = "#7E8F6A", horn = 1, frill = "#C77B4E", eat = 0, walk = 0 }) => {
  const n = Math.sin(t * 1.1) * 0.05 + eat * 0.32, d2 = "#66755A", a = t * walk;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <Ball p={[0, 1.8, -0.7]} s={[0.92, 0.86, 1.4]} a={1.28} c={c} seg={32} /><Ball p={[0, 1.55, -0.6]} s={[0.85, 0.74, 1.28]} a={1.26} c="#CFC79E" seg={28} />
      <Chain pts={[[0, 1.8, -2.0], [0, 1.4, -3.0], [Math.sin(t * 1.7) * 0.3, 1.0, -4.0]]} a={0.68} b={0.08} c={c} n={18} />
      {([[0.68, 0.35], [-0.68, 0.35], [0.7, -1.6], [-0.7, -1.6]] as const).map(([x, z], i) => { const g = a + (i === 1 || i === 2 ? Math.PI : 0), dz = walk ? -Math.cos(g) * 0.3 : 0, y = walk ? Math.max(0, Math.sin(g)) * 0.2 : 0; return <group key={i}><Rod a={[x, 1.5, z]} b={[x, 0.22 + y, z + dz]} r={0.36} r2={0.29} c={i % 2 ? d2 : c} /><Ball p={[x, 0.17 + y, z + dz + 0.08]} s={[1, 0.55, 1.15]} a={0.33} c={d2} /></group>; })}
      <group position={[0, 1.9, 0.8]} rotation={[n, Math.sin(t * 0.7) * 0.12, 0]}>
        <group position={[0, 0.55, 0.1]} rotation={[-0.5, 0, 0]}><Ball s={[1.12, 1.0, 0.2]} a={1.2} c={frill} seg={32} /><Ball p={[0, -0.05, 0.13]} s={[0.92, 0.82, 0.16]} a={1.12} c="#EBC48E" seg={28} />{Array.from({ length: 13 }, (_, i) => { const h = -0.35 + (i / 12) * 3.84; return <Ball key={i} p={[Math.cos(h) * 1.33, Math.sin(h) * 1.18, 0]} a={0.15} c="#F1E2BE" seg={12} />; })}</group>
        <Ball p={[0, 0, 0.75]} s={[0.78, 0.76, 1.15]} a={0.82} c={c} /><Ball p={[0, -0.18, 1.5]} s={[0.66, 0.74, 1]} a={0.55} c={c} /><Cone p={[0, -0.2, 1.85]} to={[0, -0.52, 2.3]} r={0.3} c="#5C5140" />
        {horn > 0.2 ? <Cone p={[0, 0.2, 1.7]} to={[0, 0.62, 1.95]} r={0.15} /> : <Ball p={[0, 0.3, 1.35]} s={[0.8, 0.6, 1.4]} a={0.36} c="#A8957A" />}
        {[-1, 1].map((d) => <group key={d}>{horn > 0.2 ? <Cone p={[d * 0.38, 0.45, 0.95]} to={[d * 0.62, 0.45 + 0.85 * horn, 0.95 + 1.1 * horn]} r={0.17} /> : null}<Ball p={[d * 0.55, 0.16, 1.12]} a={0.12} c="#fff" /><Ball p={[d * 0.6, 0.16, 1.18]} a={0.08} c="#1A1210" rough={0.25} /></group>)}
      </group>
    </group>
  );
};
/** 飛ぶ大きな翼竜。つばさの端から端まで約10。原点は胴。 */
export const Quetz: React.FC<{ p: V3; r?: V3; s?: number; t: number; c?: string }> = ({ p, r = [0, 0, 0], s = 1, t, c = "#E9D9BC" }) => {
  const f = Math.sin(t * 2.4) * 0.28, g = useMemo(() => [new THREE.BufferGeometry(), new THREE.BufferGeometry()], []);
  [-1, 1].forEach((d, k) => { const y1 = Math.sin(f) * 2.1, y2 = y1 + Math.sin(f * 0.4 - 0.12) * 2.9, a: V3 = [d * 0.2, 0.15, 0.7], b: V3 = [d * 2.2, y1 + 0.15, 1.05], e: V3 = [d * 5, y2, -0.6], h: V3 = [d * 2.3, y1 * 0.9, -0.75], i: V3 = [d * 0.2, 0, -1.3]; g[k].setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...i, ...b, ...h, ...i, ...b, ...e, ...h], 3)); g[k].computeVertexNormals(); });
  const y1 = Math.sin(f) * 2.1, y2 = y1 + Math.sin(f * 0.4 - 0.12) * 2.9;
  return <group position={p} rotation={r} scale={s}><Ball s={[0.75, 0.7, 1.7]} a={0.48} c={c} /><Rod a={[0, 0.1, 0.6]} b={[0, 0.45, 2.3]} r={0.21} r2={0.16} c={c} /><Ball p={[0, 0.52, 2.45]} s={[0.8, 0.9, 1.4]} a={0.26} c={c} /><Cone p={[0, 0.5, 2.6]} to={[0, 0.3, 4.4]} r={0.2} c="#D98A3E" /><Ball p={[0, 0.85, 2.35]} s={[0.25, 1, 1.1]} a={0.28} c="#D9503E" />{[-1, 1].map((d, k) => <group key={d}><Ball p={[d * 0.19, 0.58, 2.62]} a={0.06} c="#1A1210" seg={10} /><mesh geometry={g[k]} castShadow frustumCulled={false}><meshStandardMaterial color="#C9875A" roughness={0.8} side={THREE.DoubleSide} /></mesh><Rod a={[d * 0.2, 0.15, 0.7]} b={[d * 2.2, y1 + 0.15, 1.05]} r={0.13} r2={0.1} c={c} /><Rod a={[d * 2.2, y1 + 0.15, 1.05]} b={[d * 5, y2, -0.6]} r={0.09} r2={0.03} c={c} /><Rod a={[d * 0.18, -0.1, -0.7]} b={[d * 0.34, -0.15, -1.9]} r={0.07} c={c} /></group>)}</group>;
};
/** シダ。[x, z, 大きさ] の並びをまとめて描く。 */
export const Ferns: React.FC<{ at: [number, number, number][]; c?: string }> = ({ at, c = "#4E9A4C" }) => {
  const m = useMemo(() => { const N = 9, g = new THREE.ConeGeometry(0.13, 1, 5); g.scale(1, 1, 0.25); g.translate(0, 0.5, 0); const q = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true, side: THREE.DoubleSide }), at.length * N), o = new THREE.Object3D(), R = rand(at.length + 3), k = new THREE.Color(c), z = new THREE.Color(); o.rotation.order = "YXZ"; at.forEach(([x, w, h], i) => { const r0 = R() * 6; for (let j = 0; j < N; j++) { o.position.set(x, 0, w); o.rotation.set(j < 3 ? 0.35 : 0.95 + R() * 0.2, r0 + j * 2.1, 0); o.scale.set(h * 1.2, h * (0.8 + R() * 0.4), h * 1.2); o.updateMatrix(); q.setMatrixAt(i * N + j, o.matrix); q.setColorAt(i * N + j, z.copy(k).multiplyScalar(0.75 + R() * 0.5)); } }); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; return q; }, [at, c]);
  return <primitive object={m} />;
};
/** モクレンに似た、大きな白い花。 */
export const Bloom: React.FC<{ p: V3; r?: V3; s?: number; c?: string; open?: number }> = ({ p, r, s = 1, c = "#FFF3F0", open = 1 }) => <group position={p} rotation={r} scale={s}><Rod a={[0, -0.5, 0]} b={[0, 0, 0]} r={0.035} c="#5E8A48" />{Array.from({ length: 9 }, (_, i) => <group key={i} rotation={[0, i * 2.4, 0]}><group rotation={[(0.35 + (i % 3) * 0.28) * open + 0.12, 0, 0]}><Ball p={[0, 0.2, 0]} s={[0.62, 1.2, 0.2]} a={0.19} c={i % 3 ? c : "#FBD9DE"} /></group></group>)}<Ball p={[0, 0.09, 0]} s={[1, 1.4, 1]} a={0.075} c="#F2C14E" />{[0, 1, 2].map((i) => <group key={i} rotation={[0, i * 2.1 + 0.5, 0]}><Ball p={[0, -0.12, 0.3]} r={[-0.25, 0, 0]} s={[0.5, 0.12, 1.2]} a={0.26} c="#4C9148" /></group>)}</group>;
/** ネズミに似た、小さなほ乳類。体長約1（s で合わせる）。頭が +z。 */
export const Tiny: React.FC<P & { up?: number }> = ({ p, ry = 0, s = 1, t, c = "#A2744C", up = 0 }) => <group position={p} rotation={[0, ry, 0]} scale={s}><group rotation={[-up * 0.7, 0, 0]}><Ball p={[0, 0.27, 0]} s={[0.92, 0.95, 1.35]} a={0.27} c={c} /><Ball p={[0, 0.22, 0.07]} s={[0.76, 0.82, 1.2]} a={0.26} c="#F0DDBE" /><group position={[0, 0.42, 0.38]} rotation={[up * 0.5, Math.sin(t * 1.9) * 0.25, 0]}><Ball a={0.2} s={[1, 0.95, 1.05]} c={c} /><Ball p={[0, -0.05, 0.17]} s={[0.8, 0.75, 1.3]} a={0.1} c="#F0DDBE" /><Ball p={[0, -0.03 + Math.sin(t * 14) * 0.004, 0.31]} a={0.035} c="#D9707A" seg={10} />{[-1, 1].map((d) => <group key={d}><Ball p={[d * 0.15, 0.17, -0.02]} s={[1, 1.1, 0.4]} a={0.085} c="#E8B49C" /><Ball p={[d * 0.1, 0.05, 0.155]} a={0.048} c="#1A1210" rough={0.2} /><Ball p={[d * 0.1 + 0.015, 0.07, 0.197]} a={0.013} c="#fff" seg={8} /></group>)}</group>{[-1, 1].map((d) => <group key={d}><Rod a={[d * 0.12, 0.22, 0.24]} b={[d * 0.1, 0.05 + up * 0.12, 0.36]} r={0.045} c={c} /><Ball p={[d * 0.17, 0.07, -0.12]} s={[0.7, 0.6, 1.6]} a={0.09} c={c} /></group>)}</group><Chain pts={[[0, 0.2, -0.3], [0.1, 0.22, -0.6], [0.05 + Math.sin(t * 3) * 0.12, 0.42, -0.85]]} a={0.07} b={0.03} c={c} n={14} /></group>;
/** 羽の模様や木目のない、かたい体の点々。 */
export { Chain, Cone, Mat };
