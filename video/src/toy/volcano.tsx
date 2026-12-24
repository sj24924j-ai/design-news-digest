import { useMemo } from "react";
import * as THREE from "three";
import { clamp01 } from "../shorts/kit";
import { lerp, rand } from "../shorts/util";
import { Halo, Mat, type V3 } from "./kit";

/** もくもくと立ちのぼる噴煙。at から噴き出して、wind の向きへ流れる。q: 噴き出してからの秒（大きいほど遠くまで届く）。 */
export const Plume: React.FC<{ at: V3; t: number; q: number; h?: number; w?: number; wind?: V3; n?: number; c?: [string, string]; life?: number; glow?: number; seed?: number }> = ({ at, t, q, h = 9, w = 1, wind = [9, 0, 0], n = 230, c = ["#3A3633", "#9A928C"], life = 7, glow = 1, seed = 2 }) => {
  const e = useMemo(() => { const R = rand(seed); return Array.from({ length: n }, (_, i) => ({ f: i / n, a: R() * 6.283, r: Math.sqrt(R()), s: 0.7 + R() * 0.7, k: R(), y: R() })); }, [n, seed]);
  const m = useMemo(() => { const g = new THREE.IcosahedronGeometry(1, 3), P = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const b = 1 + 0.16 * Math.sin(v.x * 5 + 1) * Math.sin(v.y * 6) * Math.sin(v.z * 5 + 2); P.setXYZ(i, v.x * b, v.y * b, v.z * b); } g.computeVertexNormals(); const x = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 1, color: "#fff" }), n); x.frustumCulled = false; for (let i = 0; i < n; i++) x.setColorAt(i, new THREE.Color("#fff")); return x; }, [n]);
  const d = new THREE.Object3D(), a = new THREE.Color(c[0]), b = new THREE.Color(c[1]), C = new THREE.Color(), hot = new THREE.Color("#FF7A2E");
  e.forEach((p, i) => {
    const age = (((t / life + p.f) % 1) + 1) % 1, sec = age * life, on = sec < q;
    const up = 1 - Math.exp(-age * 5.2), far = Math.max(0, age - 0.16), spread = w * (0.16 + up * 0.75 + far * 1.9);
    d.position.set(at[0] + Math.cos(p.a) * p.r * spread + wind[0] * far * far * 1.25, at[1] + h * up * (0.93 + 0.14 * p.y) + (p.y - 0.5) * far * h * 0.3 + wind[1] * far, at[2] + Math.sin(p.a) * p.r * spread + wind[2] * far * far * 1.25);
    d.rotation.set(p.a + t * 0.3, p.k * 6 + t * 0.4, 0); d.scale.setScalar(on ? w * p.s * (0.2 + up * 0.62 + far * 0.95) * clamp01((1 - age) * 7) * clamp01((q - sec) * 3 + 0.25) : 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    C.copy(a).lerp(b, clamp01(p.k * 0.55 + up * 0.35)); if (glow > 0) C.lerp(hot, clamp01(0.75 - age * 11) * glow); m.setColorAt(i, C);
  });
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  return <><primitive object={m} />{glow > 0 && q > 0 ? <Halo p={[at[0], at[1] + h * 0.04, at[2]]} s={w * 3.4 * (0.9 + 0.12 * Math.sin(t * 31))} c="#FF8A3A" o={0.85 * glow * clamp01(q * 3)} /> : null}</>;
};
/** 富士山。高さ約5.4。横腹（南東側）に宝永の火口がある。 */
/** 富士山の高さ（中心からの距離 r=0.72〜13）。 */
export const fujiY = (r: number) => 5.5 * Math.max(0, 1 - (r - 0.72) / 12.3) ** 2.5;
export const HOEI: V3 = [2.35, 3.55, 1.7];
export const Fuji: React.FC<{ p?: V3; s?: number; t: number; q?: number; snow?: number; hole?: boolean; plume?: Partial<React.ComponentProps<typeof Plume>>; low?: string; mid?: string }> = ({ p, s = 1, t, q = 0, snow = 1, hole = true, plume, low = "#6FA36A", mid = "#5F7FA8" }) => {
  const g = useMemo(() => {
    const N = 220, M = 70, geo = new THREE.PlaneGeometry(1, 1, N, M), P = geo.attributes.position, col = new Float32Array(P.count * 3), C = new THREE.Color(), W = new THREE.Color("#FFFFFF"), A = new THREE.Color(low), B = new THREE.Color(mid), D = new THREE.Color("#3C3A44");
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
      const k = j * (N + 1) + i, a = (i / N) * Math.PI * 2, v = j / M, r = 0.72 + v ** 1.35 * 12.3, ridge = Math.sin(a * 17) * 0.5 + Math.sin(a * 31 + 1) * 0.3 + Math.sin(a * 53 + 2) * 0.2;
      let y = 5.5 * (1 - (r - 0.72) / 12.3) ** 2.5 + ridge * 0.07 * Math.min(1, v * 5) * (1 - v); if (j === 0) y = 5.1; else if (j === 1) y += Math.sin(a * 5) * 0.09;
      let x = Math.cos(a) * r, z = Math.sin(a) * r; const dx = x - HOEI[0] * 0.94, dz = z - HOEI[2] * 0.94, dd = Math.hypot(dx, dz); if (hole && dd < 0.85) { y -= 0.42 * (1 - (dd / 0.85) ** 2); }
      if (j === 0) { x *= 0.5; z *= 0.5; }
      P.setXYZ(k, x, y, z); const line = 3.45 + ridge * 0.75 + (1 - snow) * 3;
      C.copy(B).lerp(A, clamp01((1.7 - y) / 1.5)); if (y > line) C.copy(W); else if (y > line - 0.12) C.lerp(W, 0.5); if (hole && dd < 0.7) C.lerp(D, 0.85); C.toArray(col, k * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); return geo;
  }, [low, mid, snow, hole]);
  return <group position={p} scale={s}><mesh geometry={g}><meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide} /></mesh>{q > 0 ? <Plume at={hole ? HOEI : [0, 5, 0]} t={t} q={q} {...plume} /> : null}</group>;
};
/** 灰の層。 */
export const AshLayer: React.FC<{ h: number; w?: number; d?: number; p?: V3; c?: string }> = ({ h, w = 60, d = 60, p = [0, 0, 0], c = "#8D8984" }) => <mesh position={[p[0], p[1] + h / 2, p[2]]} receiveShadow castShadow><boxGeometry args={[w, h, d]} /><Mat c={c} rough={1} /></mesh>;
void lerp;
