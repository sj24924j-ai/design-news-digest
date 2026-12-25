import { useMemo } from "react";
import * as THREE from "three";
import { rand } from "../shorts/util";
import type { V3 } from "./kit";

/** 群衆の1人。p: 足もと、up: 頭の向き（省くと真上）、face: 正面の向き(ラジアン)、s: 大きさ、k: 個人差の種(0〜1) */
export type Man = { p: V3; up?: V3; face?: number; s?: number; k: number };
const SHIRT = ["#EF5B4C", "#F6B93B", "#4C9F70", "#4A78C2", "#F7F4EA", "#9B6BC4", "#EF8FA8", "#3FB1B5"], PANTS = ["#39435C", "#4A6FA8", "#6B5644", "#2E3A4E"], SKIN = ["#F7D0AC", "#E9B083", "#B97F55", "#8A5A3C", "#F2C49B"], HAIR = ["#2A201C", "#4A2E1E", "#171417", "#8A5A2E", "#C8C2BA"];
/** まるい人たちの大群。hop(m, i): 足が地面から離れる高さ、arms: 腕の上げぐあい(0→1)、squat: しゃがみ(0→1) */
export const People: React.FC<{ men: Man[]; hop?: (m: Man, i: number) => number; arms?: number; squat?: number; shadow?: boolean }> = ({ men, hop, arms = 0, squat = 0, shadow = true }) => {
  const n = men.length;
  const parts = useMemo(() => {
    const cap = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 4, 10), ball = (r: number) => new THREE.SphereGeometry(r, 12, 10);
    const hair = new THREE.SphereGeometry(0.315, 14, 8, 0, 6.2832, 0, 1.5); hair.rotateX(-0.42);
    const def: [THREE.BufferGeometry, string[], number][] = [[cap(0.095, 0.55), PANTS, 1.7], [cap(0.095, 0.55), PANTS, 1.7], [cap(0.24, 0.3), SHIRT, 1], [cap(0.075, 0.42), SHIRT, 1], [cap(0.075, 0.42), SHIRT, 1], [ball(0.29), SKIN, 2.3], [hair, HAIR, 3.1], [ball(0.036), ["#1A1210"], 1], [ball(0.036), ["#1A1210"], 1]];
    const c = new THREE.Color();
    return def.map(([g, pal, q]) => { const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.8, side: g === hair ? THREE.DoubleSide : THREE.FrontSide }), n); m.frustumCulled = false; men.forEach((x, i) => m.setColorAt(i, c.set(pal[Math.floor(((x.k * 97.13 * q) % 1) * pal.length)]))); return m; });
  }, [men, n]);
  const A = new THREE.Matrix4(), B = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), F = new THREE.Quaternion(), U = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), E = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), w = new THREE.Vector3();
  men.forEach((m, i) => {
    U.set(...(m.up ?? [0, 1, 0])).normalize(); Q.setFromUnitVectors(Y, U); F.setFromAxisAngle(Y, m.face ?? 0); Q.multiply(F);
    const h = hop ? hop(m, i) : 0, s = m.s ?? 1, sq = h > 0.02 ? 0 : squat, d = -0.2 * sq;
    A.compose(v.set(...m.p).addScaledVector(U, h), Q, w.setScalar(s));
    const set = (j: number, x: number, y: number, z: number, rx = 0, rz = 0) => { B.compose(v.set(x, y, z), q.setFromEuler(E.set(rx, 0, rz)), one).premultiply(A); parts[j].setMatrixAt(i, B); };
    set(0, 0.12, 0.38 + d * 0.4, 0.06 * sq, -0.35 * sq); set(1, -0.12, 0.38 + d * 0.4, 0.06 * sq, -0.35 * sq); set(2, 0, 1.0 + d, 0, 0.25 * sq);
    const a = 0.25 + arms * 2.45, ay = 1.2 + d - Math.cos(a) * 0.26, ax = 0.24 + Math.sin(a) * 0.26; set(3, ax, ay, 0, 0.5 * sq, a); set(4, -ax, ay, 0, 0.5 * sq, -a);
    set(5, 0, 1.56 + d, 0.06 * sq); set(6, 0, 1.572 + d, -0.012 + 0.06 * sq); set(7, 0.105, 1.565 + d, 0.27 + 0.06 * sq); set(8, -0.105, 1.565 + d, 0.27 + 0.06 * sq);
  });
  parts.forEach((m) => { m.instanceMatrix.needsUpdate = true; m.castShadow = m.receiveShadow = shadow; });
  return <>{parts.map((m, i) => <primitive key={i} object={m} />)}</>;
};
/** 四角く並んだ群衆。gap: 1人の間隔、clear: 手前の人形を置くためにあける場所 [x, z, 半径] */
export const block = (cols: number, rows: number, gap: number, z0: number, seed = 1, clear: [number, number, number][] = [], face = 0): Man[] => { const R = rand(seed), o: Man[] = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = (c - (cols - 1) / 2 + (r % 2) * 0.5) * gap + (R() - 0.5) * gap * 0.25, z = z0 - r * gap * 0.92 + (R() - 0.5) * gap * 0.2, k = R(); if (clear.some(([a, b, q]) => Math.hypot(x - a, z - b) < q)) continue; o.push({ p: [x, 0, z], face: face + (R() - 0.5) * 0.35, s: 0.86 + R() * 0.2, k }); } return o; };
/** 球の上に立つ人たち。 */
export const onBall = (n: number, r: number, s: number, seed = 1): Man[] => { const R = rand(seed); return Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y), u: V3 = [Math.cos(a) * q, y, Math.sin(a) * q]; return { p: [u[0] * r, u[1] * r, u[2] * r], up: u, face: R() * 6, s: s * (0.9 + R() * 0.2), k: R() }; }); };
