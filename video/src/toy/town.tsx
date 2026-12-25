import { useMemo } from "react";
import * as THREE from "three";
import { rand } from "../shorts/util";
import { Ball, Box, Halo, Mat, Rod, SkyDome, type V3 } from "./kit";

/** 昼の空と日ざし。area: 影を落とす範囲(m)、at: その中心。 */
export const Daylight: React.FC<{ area?: number; at?: V3; top?: string; mid?: string; low?: string; k?: number }> = ({ area = 12, at = [0, 0, 0], top = "#2C78D6", mid = "#6FB6F2", low = "#D5EEFB", k = 1 }) => {
  const target = useMemo(() => new THREE.Object3D(), []);
  target.position.set(...at);
  target.updateMatrixWorld();
  return (
    <>
      <SkyDome top={top} mid={mid} low={low} />
      <hemisphereLight args={["#DDEEFF", "#8FA58A", 1.55 * k]} />
      <primitive object={target} />
      <directionalLight key={area} target={target} position={[at[0] + 9, at[1] + 18, at[2] + 12]} color="#FFF1D6" intensity={2.5 * k} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-area} shadow-camera-right={area} shadow-camera-top={area} shadow-camera-bottom={-area} shadow-camera-near={1} shadow-camera-far={70} shadow-bias={-0.0006} shadow-normalBias={0.03} />
    </>
  );
};
/** もくもくの雲。 */
export const Clouds: React.FC<{ t?: number; y?: number; z?: number; n?: number; seed?: number }> = ({ t = 0, y = 62, z = -190, n = 7, seed = 4 }) => {
  const list = useMemo(() => { const R = rand(seed); return Array.from({ length: n }, () => ({ x: (R() - 0.5) * 230, y: y + R() * 70, z: z - R() * 60, b: Array.from({ length: 6 }, (_, j) => [(j - 2.5) * 7 + R() * 3, R() * 5 - Math.abs(j - 2.5) * 1.6, R() * 4, 6 + R() * 4 - Math.abs(j - 2.5)]) })); }, [n, seed, y, z]);
  return <>{list.map((c, i) => <group key={i} position={[c.x + t * 0.9, c.y, c.z]}>{c.b.map(([x, yy, zz, r], j) => <mesh key={j} position={[x, yy, zz]} scale={[1.15, 0.8, 1]}><sphereGeometry args={[r, 20, 16]} /><meshStandardMaterial color="#fff" emissive="#CFE2F5" emissiveIntensity={0.45} roughness={1} fog={false} /></mesh>)}</group>)}</>;
};
/** 広葉樹。 */
export const RoundTree: React.FC<{ p: V3; h?: number; c?: string; sway?: number }> = ({ p, h = 4, c = "#5DB04E", sway = 0 }) => (
  <group position={p} rotation={[0, p[0] * 3, sway]} scale={h / 4}>
    <Rod a={[0, 0, 0]} b={[0, 2, 0]} r={0.2} r2={0.13} c="#8A5E3C" /><Rod a={[0, 1.3, 0]} b={[0.55, 2.1, 0.1]} r={0.08} r2={0.05} c="#8A5E3C" />
    <Ball p={[0, 2.95, 0]} a={1.05} c={c} rough={0.95} seg={20} /><Ball p={[0.72, 2.45, 0.2]} a={0.72} c={c} rough={0.95} seg={18} /><Ball p={[-0.7, 2.5, -0.1]} a={0.75} c={c} rough={0.95} seg={18} /><Ball p={[0.05, 2.4, 0.62]} a={0.68} c={c} rough={0.95} seg={18} />
  </group>
);
/** 乗用車。前が +z、長さ約4.1、車輪の底が y=0。drop: 車輪が車体から下がる量。 */
export const Car: React.FC<{ p: V3; r?: V3; c?: string; spin?: number; drop?: number; steer?: number; lights?: boolean }> = ({ p, r, c = "#EF5B4C", spin = 0, drop = 0, steer = 0, lights }) => (
  <group position={p} rotation={r}>
    <Box p={[0, 0.62, 0]} a={[1.72, 0.55, 4.1]} k={0.2} c={c} rough={0.35} />
    <Box p={[0, 1.12, -0.25]} a={[1.5, 0.66, 2.25]} k={0.24} c={c} rough={0.35} />
    <Box p={[0, 1.13, -0.25]} a={[1.53, 0.4, 1.75]} k={0.12} c="#26344E" rough={0.15} />
    <Box p={[0, 1.12, -0.25]} a={[1.28, 0.42, 2.29]} k={0.12} c="#26344E" rough={0.15} />
    <Box p={[0, 0.42, 2.0]} a={[1.66, 0.2, 0.2]} k={0.08} c="#E9EDF3" rough={0.4} /><Box p={[0, 0.42, -2.0]} a={[1.66, 0.2, 0.2]} k={0.08} c="#E9EDF3" rough={0.4} />
    <Box p={[0, 0.6, 2.05]} a={[0.42, 0.14, 0.04]} k={0.02} c="#fff" />
    {[1, -1].map((d) => <group key={d}>
      <Ball p={[d * 0.6, 0.7, 1.98]} s={[1, 0.8, 0.5]} a={0.15} c="#FFF7DC" rough={0.2} glow="#FFE9A8" gi={lights ? 2.5 : 0.25} />{lights ? <Halo p={[d * 0.6, 0.7, 2.15]} s={1.4} c="#FFE9A8" o={0.8} /> : null}
      <Box p={[d * 0.66, 0.72, -2.03]} a={[0.26, 0.14, 0.06]} k={0.025} c="#C9252B" glow="#FF3030" gi={0.4} />
      {[1.25, -1.25].map((z) => <group key={z} position={[d * 0.78, 0.36 - drop, z]} rotation={[spin, z > 0 ? steer : 0, 0]}><mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.36, 0.36, 0.26, 28]} /><Mat c="#262A33" rough={0.9} /></mesh><mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.2, 0.28, 6]} /><Mat c="#D8DEE8" rough={0.35} metal={0.4} /></mesh></group>)}
    </group>)}
  </group>
);
/** 一戸建て。 */
export const Home: React.FC<{ p: V3; ry?: number; wall?: string; roof?: string; s?: number; lit?: number }> = ({ p, ry = 0, wall = "#F4E8D2", roof = "#C8553D", s = 1, lit = 0 }) => {
  const g = useMemo(() => { const h = new THREE.Shape(); h.moveTo(-3.5, 0); h.lineTo(0, 2.1); h.lineTo(3.5, 0); h.lineTo(-3.5, 0); return new THREE.ExtrudeGeometry(h, { depth: 6.2, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 }); }, []);
  const win = (x: number, y: number, z: number, w = 1.1, h = 1.1) => <Box key={`${x}${y}`} p={[x, y, z]} a={[w, h, 0.12]} k={0.04} c={lit ? "#FFE6A8" : "#8FC3E6"} rough={0.2} glow={lit ? "#FFC860" : undefined} gi={lit * 1.4} />;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <Box p={[0, 2.4, 0]} a={[6, 4.8, 5.4]} k={0.08} c={wall} /><mesh geometry={g} position={[0, 4.75, -3.1]} castShadow receiveShadow><Mat c={roof} rough={0.85} /></mesh>
      <Box p={[0, 1.05, 2.72]} a={[1.05, 2.1, 0.14]} k={0.05} c="#7A4B30" />{win(-1.9, 1.5, 2.72)}{win(1.9, 1.5, 2.72)}{win(-1.6, 3.7, 2.72)}{win(1.6, 3.7, 2.72)}
      <Box p={[0, 2.35, 3.05]} a={[1.7, 0.14, 0.9]} k={0.05} c={roof} />
    </group>
  );
};
/** ベランダのあるマンション。1階3m。lit: 部屋の明かり(0〜1)。 */
export const Tower: React.FC<{ p: V3; ry?: number; floors?: number; cols?: number; wall?: string; lit?: number; seed?: number; glass?: string }> = ({ p, ry = 0, floors = 10, cols = 4, wall = "#F1E3CF", lit = 0, seed = 1, glass = "#7FB2D6" }) => {
  const W = cols * 3.2, H = floors * 3;
  const on = useMemo(() => { const R = rand(seed * 31 + 5); return Array.from({ length: floors * cols }, () => R()); }, [floors, cols, seed]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <Box p={[0, H / 2, -3.5]} a={[W + 0.6, H + 0.6, 7]} k={0.12} c={wall} /><Box p={[0, H + 0.55, -3.5]} a={[W + 1, 0.5, 7.4]} k={0.12} c="#C9B79C" />
      {Array.from({ length: floors }, (_, f) => (
        <group key={f} position={[0, f * 3, 0]}>
          {Array.from({ length: cols }, (_, c) => { const g = on[f * cols + c] < lit; return <mesh key={c} position={[(c - (cols - 1) / 2) * 3.2, 1.35, 0.03]}><boxGeometry args={[2.3, 2.1, 0.06]} /><Mat c={g ? "#FFE6A8" : glass} rough={0.2} glow={g ? "#FFC860" : undefined} gi={1.2} /></mesh>; })}
          <Box p={[0, 0.02, 0.65]} a={[W + 0.4, 0.16, 1.3]} k={0.04} c="#E2D2BA" /><Box p={[0, 0.62, 1.25]} a={[W + 0.4, 0.95, 0.1]} k={0.04} c="#FFFDF7" />
        </group>
      ))}
    </group>
  );
};
export const Bench: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>{[-0.18, 0, 0.18].map((z) => <Box key={z} p={[0, 0.45, z]} a={[1.7, 0.07, 0.15]} k={0.025} c="#B9783F" />)}{[0.68, 0.88].map((y) => <Box key={y} p={[0, y, -0.32]} a={[1.7, 0.14, 0.06]} k={0.025} c="#B9783F" />)}{[-0.7, 0.7].map((x) => <group key={x}><Box p={[x, 0.22, 0]} a={[0.08, 0.44, 0.5]} k={0.03} c="#46505E" /><Box p={[x, 0.65, -0.29]} a={[0.08, 0.6, 0.06]} k={0.025} c="#46505E" /></group>)}</group>
);
export const Lamp: React.FC<{ p: V3; h?: number; k?: number }> = ({ p, h = 4.2, k = 0 }) => (
  <group position={p}><Rod a={[0, 0, 0]} b={[0, h, 0]} r={0.07} r2={0.05} c="#46505E" /><mesh position={[0, h + 0.2, 0]}><sphereGeometry args={[0.26, 20, 20]} /><meshStandardMaterial color="#FFF8E4" emissive="#FFDF9A" emissiveIntensity={0.15 + 2 * k} /></mesh><Halo p={[0, h + 0.2, 0]} s={3.4} c="#FFD890" o={0.7 * k} /></group>
);
/** ふるふる揺れる水の玉。 */
export const WaterBall: React.FC<{ p: V3; a: number; t: number; k?: number; o?: number; c?: string; children?: React.ReactNode }> = ({ p, a, t, k = 0, o = 0.62, c = "#4DB8F2", children }) => {
  const w = 0.07 * Math.sin(t * 4.2 + k * 1.7), q = 0.05 * Math.sin(t * 3.1 + k * 2.9);
  return (
    <group position={p}>
      {children}
      <mesh scale={[1 + w, 1 - w + q, 1 - q]} castShadow renderOrder={3}><sphereGeometry args={[a, 32, 24]} /><meshStandardMaterial color={c} roughness={0.08} transparent opacity={o} emissive="#2A8ED0" emissiveIntensity={0.18} depthWrite={false} /></mesh>
      {a > 0.12 ? <><mesh position={[a * 0.36, a * 0.5, a * 0.66]} scale={[1, 0.62, 0.4]} rotation={[-0.5, 0.4, -0.5]} renderOrder={4}><sphereGeometry args={[a * 0.2, 14, 12]} /><meshBasicMaterial color="#fff" transparent opacity={0.85} depthWrite={false} /></mesh><mesh position={[-a * 0.4, -a * 0.5, a * 0.6]} scale={[1.4, 0.4, 0.4]} rotation={[0.5, -0.4, 0.6]} renderOrder={4}><sphereGeometry args={[a * 0.16, 12, 10]} /><meshBasicMaterial color="#CFF1FF" transparent opacity={0.5} depthWrite={false} /></mesh></> : null}
    </group>
  );
};
export const Goldfish: React.FC<{ t: number; s?: number; ry?: number }> = ({ t, s = 1, ry = 0 }) => (
  <group scale={s} rotation={[Math.sin(t * 1.3) * 0.25, ry, Math.sin(t * 1.7) * 0.2]}>
    <Ball s={[0.62, 0.78, 1.15]} a={0.13} c="#FF7A2E" rough={0.5} glow="#FF5A10" gi={0.25} />
    <group position={[0, 0.01, -0.14]} rotation={[0, Math.sin(t * 9) * 0.5, 0]}>{[0.5, -0.5].map((d) => <Ball key={d} p={[0, d * 0.09, -0.09]} r={[d * 1.5, 0, 0]} s={[0.18, 0.6, 1.2]} a={0.1} c="#FFA04A" rough={0.5} />)}</group>
    {[1, -1].map((d) => <group key={d}><Ball p={[d * 0.066, 0.025, 0.085]} a={0.028} c="#fff" /><Ball p={[d * 0.085, 0.027, 0.093]} a={0.016} c="#141414" /><Ball p={[d * 0.09, -0.03, 0]} r={[0, 0, d * (0.6 + Math.sin(t * 8) * 0.4)]} s={[1, 0.2, 0.7]} a={0.055} c="#FFA04A" /></group>)}
  </group>
);
/** 草地。holes を避けたいときは、上に道や広場を重ねる。 */
export const Lawn: React.FC<{ c?: string; tuft?: number; seed?: number; clear?: number; y?: number }> = ({ c = "#7CC25A", tuft = 900, seed = 8, clear = 4, y = 0 }) => {
  const m = useMemo(() => {
    const R = rand(seed), o = new THREE.Object3D(), k = new THREE.Color(), inst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.03, 0.18, 4), new THREE.MeshStandardMaterial({ roughness: 1 }), tuft);
    for (let i = 0; i < tuft; i++) { const a = R() * 6.283, r = clear + R() ** 0.7 * 16; o.position.set(Math.cos(a) * r, 0.07, Math.sin(a) * r); o.rotation.set((R() - 0.5) * 0.6, R() * 6, (R() - 0.5) * 0.6); o.scale.setScalar(0.7 + R()); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); inst.setColorAt(i, k.set(["#6DB34C", "#8FD068", "#5FA544"][i % 3])); }
    inst.frustumCulled = false;
    return inst;
  }, [tuft, seed, clear]);
  return <group position={[0, y, 0]}><mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[400, 400]} /><Mat c={c} rough={1} /></mesh><primitive object={m} /></group>;
};
/** 商店。icon: 看板の飾り。 */
export const Shop: React.FC<{ p: V3; ry?: number; wall?: string; awn?: string; icon?: "bread" | "flower" | "fish" | "fruit" | "cup"; h?: number }> = ({ p, ry = 0, wall = "#F6E6CB", awn = "#E8604A", icon = "bread", h = 5.2 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Box p={[0, h / 2, -2.5]} a={[6, h, 5]} k={0.08} c={wall} /><Box p={[0, h + 0.1, -2.5]} a={[6.3, 0.3, 5.3]} k={0.08} c="#FFFDF7" />
    <Box p={[-1.05, 1.25, 0.02]} a={[3.2, 1.9, 0.12]} k={0.05} c="#A9DBF2" rough={0.15} /><Box p={[-1.05, 0.2, 0.05]} a={[3.4, 0.4, 0.2]} k={0.05} c="#B9783F" /><Box p={[1.85, 1.15, 0.03]} a={[1.3, 2.3, 0.12]} k={0.05} c="#8A5432" /><Box p={[1.85, 1.45, 0.1]} a={[0.9, 1.2, 0.06]} k={0.04} c="#BFE6F6" rough={0.15} />
    {[-1.7, 1.7].map((x) => <Box key={x} p={[x, 4.1, 0.03]} a={[1.2, 1.1, 0.12]} k={0.05} c="#A9DBF2" rough={0.15} />)}
    <group position={[0, 2.75, 0.62]} rotation={[0.42, 0, 0]}>{Array.from({ length: 10 }, (_, i) => <Box key={i} p={[(i - 4.5) * 0.6, 0, 0]} a={[0.6, 0.08, 1.5]} k={0.02} c={i % 2 ? "#FFFDF7" : awn} />)}</group>
    <Box p={[0, 3.35, 0.16]} a={[2.1, 0.8, 0.16]} k={0.08} c={awn} />
    <group position={[0, 3.35, 0.32]} scale={0.95}>
      {icon === "bread" ? <><Ball s={[1.7, 0.85, 0.5]} a={0.26} c="#F0B565" />{[-0.2, 0, 0.2].map((x) => <Rod key={x} a={[x - 0.05, -0.08, 0.12]} b={[x + 0.05, 0.1, 0.12]} r={0.02} c="#B87734" />)}</> : null}
      {icon === "flower" ? <>{[0, 1, 2, 3, 4].map((i) => <Ball key={i} p={[Math.cos(i * 1.257) * 0.17, Math.sin(i * 1.257) * 0.17, 0]} s={[1, 1, 0.5]} a={0.12} c="#FF9FC0" />)}<Ball s={[1, 1, 0.8]} a={0.1} c="#FFD84D" /></> : null}
      {icon === "fish" ? <><Ball s={[1.7, 0.8, 0.5]} a={0.22} c="#BFE0F5" /><Ball p={[0.42, 0, 0]} s={[0.7, 1.3, 0.4]} a={0.13} c="#BFE0F5" /><Ball p={[-0.22, 0.04, 0.1]} a={0.035} c="#1A1A1A" /></> : null}
      {icon === "fruit" ? <><Ball p={[0, -0.03, 0]} a={0.24} c="#F2483A" /><Ball p={[0.12, 0.24, 0]} r={[0, 0, 0.6]} s={[1.6, 0.6, 0.6]} a={0.07} c="#5DB04E" /></> : null}
      {icon === "cup" ? <><mesh><cylinderGeometry args={[0.2, 0.14, 0.34, 24]} /><Mat c="#FFFDF7" /></mesh><mesh position={[0.22, 0, 0]}><torusGeometry args={[0.09, 0.03, 8, 20]} /><Mat c="#FFFDF7" /></mesh></> : null}
    </group>
  </group>
);
