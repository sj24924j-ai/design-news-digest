import { useMemo } from "react";
import * as THREE from "three";
import { rand } from "../shorts/util";
import { Ball, Mat, Rod, v, type V3 } from "./kit";

/** マッコウクジラと、そのえさのイカ。 */
const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(60).map((q) => new THREE.Vector2(Math.max(0, q.x), q.y)), 44).rotateX(Math.PI / 2);
/** マッコウクジラ。頭が +z、長さ約10。open: 下あごの開き(0→1)、ghost: すけて見える体 */
export const Sperm: React.FC<{ p?: V3; r?: V3; s?: number; t: number; open?: number; ghost?: number; c?: string; still?: boolean }> = ({ p, r = [0, 0, 0], s = 1, t, open = 0.12, ghost, c = "#5B6B82", still }) => {
  const w = still ? 0 : Math.sin(t * 1.5) * 0.14, g = useMemo(() => [lathe([[0, -4.7], [0.2, -4.4], [0.42, -3.4], [0.85, -1.8], [1.2, 0], [1.38, 1.8], [1.4, 3.6], [1.28, 4.7], [0.85, 5.15], [0, 5.25]]), lathe([[0, 1.15], [0.2, 1.3], [0.33, 2.2], [0.27, 3.6], [0.16, 4.45], [0, 4.55]])], []);
  const skin = ghost !== undefined ? <meshStandardMaterial color="#8FC6F2" transparent opacity={ghost} roughness={0.3} depthWrite={false} side={THREE.DoubleSide} /> : <Mat c={c} rough={0.62} />, cast = ghost === undefined;
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh geometry={g[0]} scale={[0.86, 1, 1]} castShadow={cast} receiveShadow={cast}>{skin}</mesh>
      {ghost === undefined ? <><Ball p={[0, -1.02, 2.75]} s={[0.36, 0.28, 1.75]} a={1} c="#F3D7D8" />{Array.from({ length: 15 }, (_, i) => [-1, 1].map((d) => <Ball key={`${i}${d}`} p={[d * (1.0 - i * 0.045), 0.45 - (i % 3) * 0.42, 0.7 - i * 0.24]} s={[0.12, 0.16, 1.5]} a={0.26} c="#4F5E74" seg={8} />))}</> : null}
      <group position={[0, -1.12, 1.5]} rotation={[open * 0.62, 0, 0]}><group position={[0, 0, -1.5]}><mesh geometry={g[1]} castShadow={cast}>{skin}</mesh>{ghost === undefined ? <><Ball p={[0, 0.16, 3.0]} s={[0.2, 0.16, 1.25]} a={1} c="#F3D7D8" />{Array.from({ length: 13 }, (_, i) => [-1, 1].map((d) => <Rod key={`${i}${d}`} a={[d * (0.22 - i * 0.008), 0.2, 1.95 + i * 0.19]} b={[d * (0.23 - i * 0.008), 0.44, 1.97 + i * 0.19]} r={0.055} r2={0.018} c="#FFF8E6" rough={0.4} />))}</> : null}</group></group>
      {ghost === undefined ? [-1, 1].map((d) => <group key={d}><Ball p={[d * 1.06, -0.62, 1.35]} s={[0.6, 1, 1.2]} a={0.17} c="#445066" /><Ball p={[d * 1.14, -0.6, 1.38]} a={0.1} c="#fff" /><Ball p={[d * 1.205, -0.6, 1.41]} a={0.066} c="#10131C" /></group>) : null}
      {[-1, 1].map((d) => <group key={d} position={[d * 1.05, -0.8, 0.5]} rotation={[0.2, d * -0.5, d * (-0.5 + w)]}><mesh position={[d * 0.6, 0, -0.2]} scale={[1.6, 0.2, 0.8]} castShadow={cast}><sphereGeometry args={[0.48, 20, 14]} />{skin}</mesh></group>)}
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0, 1.02 - i * 0.17, -1.2 - i * 0.55]} scale={[0.4, 0.7, 1.3]}><sphereGeometry args={[0.26 - i * 0.03, 14, 10]} />{skin}</mesh>)}
      <group position={[0, 0, -4.4]} rotation={[w * 1.6, 0, 0]}>{[-1, 1].map((d) => <mesh key={d} position={[d * 0.75, 0.02, -0.4]} rotation={[0, d * 0.5, 0]} scale={[1.6, 0.16, 0.78]} castShadow={cast}><sphereGeometry args={[0.62, 22, 14]} />{skin}</mesh>)}</group>
    </group>
  );
};
/** 大きなイカ。頭のとがった先が +y、長さ約4。 */
export const Squid: React.FC<{ p?: V3; r?: V3; s?: number; t: number; c?: string }> = ({ p, r, s = 1, t, c = "#E2574A" }) => <group position={p} rotation={r} scale={s}><Ball p={[0, 1.1, 0]} s={[0.62, 1.6, 0.6]} a={0.62} c={c} /><mesh position={[0, 1.95, 0]} castShadow><coneGeometry args={[0.36, 0.7, 24]} /><Mat c={c} /></mesh>{[-1, 1].map((d) => <Ball key={d} p={[d * 0.36, 1.75, 0]} r={[0, 0, d * -0.6]} s={[1.2, 0.8, 0.16]} a={0.36} c="#F0796A" />)}<Ball p={[0, 0.1, 0]} s={[1, 0.8, 0.95]} a={0.33} c={c} />{[-1, 1].map((d) => <group key={d}><Ball p={[d * 0.27, 0.12, 0.16]} a={0.14} c="#FFF6DA" /><Ball p={[d * 0.31, 0.12, 0.26]} a={0.075} c="#15100C" rough={0.2} /></group>)}{Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.283 + 0.3, L = i % 4 === 1 ? 2.3 : 1.45, k = new THREE.CatmullRomCurve3([0, 1, 2, 3].map((j) => { const q = j / 3, rr = 0.16 + q * 0.42 + Math.sin(t * 2.6 + i * 1.3 + q * 4) * 0.13 * q; return v([Math.cos(a) * rr, -0.08 - q * L, Math.sin(a) * rr]); })); return Array.from({ length: 15 }, (_, j) => { const q = k.getPoint(j / 14); return <Ball key={`${i}${j}`} p={[q.x, q.y, q.z]} a={j > 11 && L > 2 ? 0.1 : 0.095 - j * 0.0045} c={j % 5 ? c : "#F0897A"} seg={10} />; }); })}</group>;
/** イカのくちばし。高さ約0.5。 */
export const Beak: React.FC<{ p?: V3; r?: V3; s?: number }> = ({ p, r, s = 1 }) => <group position={p} rotation={r} scale={s}><mesh castShadow rotation={[0.5, 0, 0]}><sphereGeometry args={[0.24, 22, 14, 0, 6.2832, 0, 1.7]} /><meshStandardMaterial color="#4A2E22" roughness={0.35} side={THREE.DoubleSide} /></mesh><Rod a={[0, 0.12, 0.12]} b={[0, -0.05, 0.42]} r={0.13} r2={0.012} c="#23140F" rough={0.3} /></group>;

/** ひだのある内がわの壁（のど・胃）。半径1の球を引きのばして使う。in: 内側へのしぼり */
const BASE = new THREE.SphereGeometry(1, 120, 72).rotateX(Math.PI / 2);
export const Belly: React.FC<{ s?: V3; t: number; squeeze?: number; c?: string; fold?: number; seed?: number }> = ({ s = [3, 2.6, 6], t, squeeze = 0, c = "#C9525E", fold = 9 }) => {
  const g = useMemo(() => BASE.clone(), []), P0 = BASE.attributes.position, P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i), a = Math.atan2(y, x), wave = Math.sin(z * 7 - t * 2.4); const k = 1 - 0.07 * Math.abs(Math.sin(a * fold * 0.5 + Math.sin(z * 4) * 0.8)) - 0.035 * wave - squeeze * (0.3 + 0.12 * Math.sin(a * 3 + z * 3)); P.setXYZ(i, x * k, y * k, z * (1 - squeeze * 0.12)); }
  P.needsUpdate = true; g.computeVertexNormals();
  return <mesh geometry={g} scale={s} receiveShadow frustumCulled={false}><meshStandardMaterial color={c} roughness={0.38} side={THREE.BackSide} /></mesh>;
};
export { rand };
