import { useMemo } from "react";
import * as THREE from "three";
import { rand, smooth } from "../shorts/util";
import { Rod, type V3 } from "./kit";

/** 台風の雲。北半球なので、上から見て反時計回り。 */
const puffs = (n: number) => { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ roughness: 1, emissive: "#B8CBE6", emissiveIntensity: 0.1 }), n); m.frustumCulled = false; m.receiveShadow = true; return m; };
/** 目を囲む雲の壁（スタジアム形）。中心の床が原点。cut: 手前を開いて断面にする、dark: 下の暗さ */
export const EyeWall: React.FC<{ t: number; r?: number; top?: number; h?: number; n?: number; cut?: boolean; thick?: number; dark?: string; spin?: number; size?: number }> = ({ t, r = 20, top = 30, h = 26, n = 1500, cut, thick = 5, dark = "#6E7F9C", spin = 0.05, size = 2.6 }) => {
  const m = useMemo(() => puffs(n), [n]), L = useMemo(() => { const R = rand(17); return Array.from({ length: n }, () => ({ a: R() * 6.2832, f: R(), d: R(), s: 0.65 + R() * 0.7 })); }, [n]);
  const o = useMemo(() => new THREE.Object3D(), []), c = useMemo(() => new THREE.Color(), []), lo = new THREE.Color(dark), hi = new THREE.Color("#FFFFFF");
  L.forEach((q, i) => { const rr = r + (top - r) * q.f ** 1.7 + q.d * thick, a = q.a + (t * spin * r) / rr, x = Math.cos(a) * rr, z = -Math.sin(a) * rr, hide = cut && z > r * 0.12; o.position.set(x, q.f * h, z); o.scale.setScalar(hide ? 0.0001 : q.s * size); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.copy(lo).lerp(hi, smooth(q.f, 0, 0.75))); });
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  return <primitive object={m} />;
};
/** 上から見た台風のうず。半径 R、目の半径 eye。中心が原点、上が +y。 */
export const Swirl: React.FC<{ t: number; R?: number; eye?: number; n?: number; spin?: number; arms?: number; fat?: number }> = ({ t, R = 6, eye = 0.5, n = 2400, spin = 0.16, arms = 5, fat = 1 }) => {
  const m = useMemo(() => { const x = puffs(n); x.castShadow = true; return x; }, [n]), L = useMemo(() => { const G = rand(29); return Array.from({ length: n }, (_, i) => { const f = G() ** 0.8, r = eye * 1.12 + (R - eye) * f, arm = i % arms, w = f < 0.3 ? G() * 6.283 : (G() - 0.5) * (0.62 - f * 0.2); return { r, f, a: (arm / arms) * 6.2832 + w - Math.log(1 + r / (R * 0.16)) * 1.65, y: G(), s: 0.7 + G() * 0.7 }; }); }, [n, R, eye, arms]);
  const o = useMemo(() => new THREE.Object3D(), []), c = useMemo(() => new THREE.Color(), []);
  L.forEach((q, i) => { const a = q.a + t * spin, k = R * (0.05 - 0.02 * q.f) * q.s * fat * (eye > R * 0.2 ? 1.25 : 1); o.position.set(Math.cos(a) * q.r, R * 0.055 * (1 - q.f) * (0.4 + q.y), -Math.sin(a) * q.r); o.scale.set(k * 1.5, k * 0.65, k * 1.5); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setHSL(0.6, 0.35, 0.74 + 0.24 * q.y)); });
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  return <primitive object={m} />;
};
/** 太い矢印。a から b へ。 */
export const Arrow: React.FC<{ a: V3; b: V3; r?: number; c: string; gi?: number }> = ({ a, b, r = 0.1, c, gi = 0.35 }) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), L = d.length(); if (L < 0.02) return null; const e = p.clone().addScaledVector(d, Math.max(0, 1 - (r * 3.6) / L)); return <><Rod a={a} b={[e.x, e.y, e.z]} r={r} c={c} glow={c} gi={gi} /><Rod a={[e.x, e.y, e.z]} b={b} r={r * 2.4} r2={0.005} c={c} glow={c} gi={gi} /></>; };
