import { useMemo } from "react";
import * as THREE from "three";
import { clamp01 } from "../shorts/kit";
import { rand, smooth } from "../shorts/util";
import type { V3 } from "./kit";

const CR = new THREE.Color("#2B1A18"), OR = new THREE.Color("#FF5A14"), YE = new THREE.Color("#FFD45A");
const H = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
const V = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b); return (H(i, j) * (1 - p) + H(i + 1, j) * p) * (1 - q) + (H(i, j + 1) * (1 - p) + H(i + 1, j + 1) * p) * q; };
/** 流れる溶岩。at(u,v): 流れの中の場所（u=0が元、1が先、v=-1〜1が横）。k: 先頭がどこまで来たか */
export const Lava: React.FC<{ at: (u: number, v: number) => V3; k?: number; t: number; h?: number; speed?: number; cool?: number; scale?: number }> = ({ at, k = 1, t, h = 0.35, speed = 1, cool = 0, scale = 1 }) => {
  const N = 200, M = 44, g = useMemo(() => { const m = new THREE.BufferGeometry(), id: number[] = []; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; id.push(a, b, a + 1, a + 1, b, b + 1); } m.setIndex(id); return m; }, []);
  const p = new Float32Array((N + 1) * (M + 1) * 3), c = new Float32Array((N + 1) * (M + 1) * 3), C = new THREE.Color();
  if (k <= 0.004) return null;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const v = (j / M) * 2 - 1, edge = 1 - 0.05 * (0.5 + 0.5 * Math.sin(v * 9 + 1)) - 0.12 * v * v, u = (i / N) * k * edge, o = (i * (M + 1) + j) * 3, q = at(u, v), d = clamp01((k * edge - u) / 0.045), th = h * Math.sqrt(Math.max(0, 1 - v * v)) * Math.sqrt(d);
    p.set([q[0], q[1] + th * (1 + 0.45 * (V(u * 24 * scale - t * speed * 0.9, v * 3.1 + 40) - 0.5)), q[2]], o);
    const x = u * 24 * scale - t * speed * 0.9, y = v * 3.1 + 40, n = V(x, y) * 0.62 + V(x * 2.3 + 9, y * 2.3) * 0.38, hot = Math.min(1, 1 - smooth(Math.abs(n - 0.5), 0.015, 0.13) + 0.5 * smooth(V(x * 0.5 + 5, y * 0.6), 0.5, 0.85)) * (1 - cool);
    C.copy(CR).lerp(OR, clamp01(hot * 1.5)).lerp(YE, clamp01(hot * 2 - 1.1)); if (d < 0.6) C.lerp(OR, 0.55 * (1 - cool)); c.set([C.r, C.g, C.b], o);
  }
  g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return <mesh geometry={g} frustumCulled={false}><meshBasicMaterial vertexColors toneMapped={false} side={THREE.DoubleSide} /></mesh>;
};
/** 地面をはう、もくもくの雲（火砕流など）。at(u): 通り道。k: 先頭の位置 */
export const Surge: React.FC<{ at: (u: number) => V3; side: V3; k: number; t: number; w?: number; s?: number; n?: number; c?: [string, string] }> = ({ at, side, k, t, w = 1, s = 1, n = 190, c = ["#4A423E", "#A79A8E"] }) => {
  const e = useMemo(() => { const R = rand(9); return Array.from({ length: n }, () => [R(), R() * 2 - 1, R(), R(), R()]); }, [n]);
  const m = useMemo(() => { const g = new THREE.IcosahedronGeometry(1, 3), P = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const b = 1 + 0.2 * Math.sin(v.x * 5 + 1) * Math.sin(v.y * 6) * Math.sin(v.z * 5 + 2); P.setXYZ(i, v.x * b, v.y * b, v.z * b); } g.computeVertexNormals(); const x = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 1, color: "#fff" }), n); x.frustumCulled = false; x.castShadow = true; for (let i = 0; i < n; i++) x.setColorAt(i, new THREE.Color("#fff")); return x; }, [n]);
  const d = new THREE.Object3D(), A = new THREE.Color(c[0]), B = new THREE.Color(c[1]), C = new THREE.Color();
  e.forEach(([f, v, y, z, q0], i) => { const u = k * f ** 0.6, q = at(u), a = s * (0.22 + 0.5 * z) * (0.45 + u) * smooth(k - u, -0.02, 0.05), rise = y * s * (0.45 + 1.5 * (k - u)); d.position.set(q[0] + side[0] * v * w * (0.4 + u), q[1] + a * 0.4 + rise * (1 - 0.5 * v * v) + Math.sin(t * 3 + i * 1.7) * 0.08, q[2] + side[2] * v * w * (0.4 + u)); d.rotation.set(i + t * 0.7, i * 2 + t * 0.9, 0); d.scale.setScalar(Math.max(0.0001, a)); d.updateMatrix(); m.setMatrixAt(i, d.matrix); C.copy(A).lerp(B, clamp01(q0 * 0.5 + y * 0.6)); m.setColorAt(i, C); });
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  return <primitive object={m} />;
};
