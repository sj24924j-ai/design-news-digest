import { useMemo } from "react";
import * as THREE from "three";
import { Phone } from "../friction3d/world";
import { GIRL, PAPA } from "../gravity3d/world";
import { Ball, Box, Dog, Doll, Halo, Mat, Puff, Rod, SkyDome, Stars, stand, type Pose, type V3 } from "../../toy/kit";
import { Fire, Lantern } from "../../toy/camp";
import { Car, Clouds, Daylight, Lamp, Lawn, RoundTree, Shop, Tower } from "../../toy/town";
import { clamp01 } from "../kit";
import { lerp, rand, smooth } from "../util";

/** 夜の明かり。glow: 町の光で空が明るい度合い(0〜1)。 */
export const Night: React.FC<{ glow: number; area?: number; at?: V3; milky?: THREE.Texture | null; k?: number }> = ({ glow, area = 14, at = [0, 0, 0], milky, k = 1 }) => {
  const target = useMemo(() => new THREE.Object3D(), []);
  target.position.set(...at); target.updateMatrixWorld();
  const sky = useMemo(() => { if (!milky) return null; const m = milky.clone(); m.colorSpace = THREE.SRGBColorSpace; m.needsUpdate = true; return m; }, [milky]);
  const g = glow > 0.5;
  return (
    <>
      <SkyDome top={g ? "#141E48" : "#060B22"} mid={g ? "#33386E" : "#0E1840"} low={g ? "#7A5C80" : "#1B2A58"} />
      <Stars n={2600} size={4} o={0.12 + 0.88 * (1 - glow)} seed={5} />
      {sky ? <mesh position={[10, 215, -470]} rotation={[0.42, 0, 0]} renderOrder={-9}><planeGeometry args={[430, 695]} /><meshBasicMaterial map={sky} color={new THREE.Color(1.15, 1.15, 1.3)} transparent opacity={1 - glow} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} /></mesh> : null}
      <hemisphereLight args={["#8FA6E8", "#3A3F66", (0.5 + 0.8 * glow) * k]} /><primitive object={target} />
      <directionalLight target={target} position={[at[0] - 8, at[1] + 16, at[2] + 11]} color="#A9C0FF" intensity={(0.85 + 0.4 * glow) * k} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-area} shadow-camera-right={area} shadow-camera-top={area} shadow-camera-bottom={-area} shadow-camera-near={1} shadow-camera-far={70} shadow-bias={-0.0006} shadow-normalBias={0.03} />
    </>
  );
};
const BASE = -19;
const TOWERS = (() => { const R = rand(19); return Array.from({ length: 24 }, (_, i) => { const row = Math.floor(i / 6), c = i % 6; return { x: (c - 2.5) * 13 + (R() - 0.5) * 4 + (row % 2 ? 5 : 0), z: -30 - row * 20 - R() * 6, f: 4 + Math.floor(R() * 6) + row * 2, cols: 2 + Math.floor(R() * 2), w: ["#F1E3CF", "#DDE7EE", "#E9D8D0", "#D9E3D3"][i % 4], s: i }; }); })();
/** 屋上から見る町。off: 明かりが消えてからの秒（負なら点いている）。 */
export const City: React.FC<{ t: number; off: number; milky?: THREE.Texture | null; girl: Pose; papa: Pose; face?: number }> = ({ t, off, milky, girl, papa, face = 0 }) => {
  const lit = (d: number) => (off < d ? 1 : 0), glow = 1 - smooth(off, 0.35, 1.3);
  return (
    <>
      <Night glow={glow} area={9} milky={milky} />
      {TOWERS.map((b, i) => { const on = lit(0.75 - (-b.z - 30) / 110); return <group key={i}><Tower glass="#1B2542" p={[b.x, BASE, b.z]} floors={b.f} cols={b.cols} wall={b.w} lit={0.72 * on} seed={b.s} />{on ? <Halo p={[b.x, BASE + b.f * 1.6, b.z + 2]} s={b.f * 3.4} c="#FFC878" o={0.2} /> : null}</group>; })}
      {[-9, -3, 3, 9].map((x, i) => <group key={x}><Lamp p={[x * 1.6, -9, -20]} h={7} k={lit(0.62 + i * 0.03)} /></group>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, BASE, -60]}><planeGeometry args={[400, 240]} /><Mat c="#3C4660" rough={1} /></mesh>
      {/* 屋上 */}
      <Box p={[0, -0.25, 1.5]} a={[11, 0.5, 9]} k={0.06} c="#C9BFAE" />{Array.from({ length: 9 }, (_, i) => <Box key={i} p={[(i - 4) * 1.2, 0.006, 1.5]} a={[0.03, 0.01, 8.6]} k={0.003} c="#A79C8A" />)}
      <Box p={[0, 1.02, -2.6]} a={[10.6, 0.09, 0.12]} k={0.03} c="#F3F0EA" />{Array.from({ length: 27 }, (_, i) => <Rod key={i} a={[(i - 13) * 0.4, 0, -2.6]} b={[(i - 13) * 0.4, 1, -2.6]} r={0.018} c="#F3F0EA" />)}
      <Doll p={[-0.8, 0, -0.9]} ry={face} s={0.78} look={GIRL} pose={girl} t={t} /><Doll p={[0.8, 0, -1.0]} ry={-face} look={PAPA} pose={papa} t={t + 1} /><Dog p={[0.02, 0, -0.5]} ry={off < 0.6 ? 0 : 0.5} t={t} alert={off > 0.6 && off < 3 ? 0.8 : 0.2} />
      {lit(0.7) ? <pointLight position={[0, 3.2, 2.4]} intensity={22} color="#FFD9A0" distance={11} /> : null}
    </>
  );
};

/** ビルの断面とエレベーター。y: かごの高さ。 */
export const LiftShaft: React.FC<{ t: number; y: number; on: boolean; panic: number }> = ({ t, y, on, panic }) => (
  <>
    <color attach="background" args={[on ? "#3A4468" : "#0B1026"]} /><hemisphereLight args={["#AEBEF0", "#4A4C70", on ? 1.5 : 0.7]} /><directionalLight position={[-4, 8, 10]} intensity={on ? 1.6 : 0.65} color="#C8D6FF" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-normalBias={0.03} />
    <Box p={[0, 3, -1.6]} a={[3.1, 22, 0.2]} k={0.02} c="#5A6382" />
    {[-1, 0, 1, 2, 3].map((f) => <group key={f} position={[0, f * 3, 0]}>{[-1, 1].map((d) => <group key={d}><Box p={[d * 4.1, -0.12, -0.3]} a={[5, 0.24, 2.8]} k={0.03} c="#D8CDBB" /><Box p={[d * 4.1, 1.4, -1.6]} a={[5, 2.8, 0.15]} k={0.02} c={f % 2 ? "#E8D9BE" : "#DCE4EA"} /><Box p={[d * 1.62, 1.4, -0.3]} a={[0.12, 2.8, 2.6]} k={0.03} c="#8E97B0" /><Box p={[d * 1.7, 1.05, 0.4]} a={[0.06, 2.1, 1.0]} k={0.02} c="#B9C3D6" /><mesh position={[d * 2.3, 2.62, 0.1]}><boxGeometry args={[0.7, 0.07, 0.2]} /><meshStandardMaterial color="#FFF6DC" emissive="#FFE3A6" emissiveIntensity={on ? 2 : 0} /></mesh>{on ? <pointLight position={[d * 2.3, 2.2, 0.8]} intensity={5} distance={5} color="#FFE0AC" /> : null}</group>)}</group>)}
    {[-0.5, 0.5].map((x) => <Rod key={x} a={[x, y + 2.6, -0.4]} b={[x, 15, -0.4]} r={0.03} c="#C3CAD8" />)}
    <group position={[0, y, 0]}>
      <Box p={[0, -0.06, -0.3]} a={[2.7, 0.14, 2.3]} k={0.03} c="#A98A5E" /><Box p={[0, 2.62, -0.3]} a={[2.7, 0.16, 2.3]} k={0.03} c="#C3CAD8" /><Box p={[0, 1.28, -1.4]} a={[2.7, 2.6, 0.1]} k={0.02} c={on ? "#F0E3C8" : "#9A94A0"} />{[-1, 1].map((d) => <Box key={d} p={[d * 1.32, 1.28, -0.3]} a={[0.08, 2.6, 2.3]} k={0.02} c="#C3CAD8" />)}
      <mesh position={[0, 2.5, -0.2]}><boxGeometry args={[1.3, 0.06, 0.6]} /><meshStandardMaterial color="#FFF6DC" emissive={on ? "#FFE3A6" : "#FF6A3A"} emissiveIntensity={on ? 2.4 : 0.9} /></mesh><pointLight position={[0, 2.1, 0.5]} intensity={on ? 9 : 5} distance={6} color={on ? "#FFE0AC" : "#FF8A55"} />
      <Box p={[1.24, 1.3, 0.2]} a={[0.06, 0.6, 0.3]} k={0.02} c="#3A4256" />{[0, 1, 2].map((i) => <Ball key={i} p={[1.2, 1.13 + i * 0.17, 0.2]} a={0.045} c="#FFD04D" glow={on ? "#FFC23A" : undefined} gi={1.5} />)}
      <Doll p={[0.32, 0, -0.1]} ry={lerp(0, 0.7, panic)} look={PAPA} t={t} pose={panic > 0 ? { ...stand(t), lh: [0.55, 1.28 + 0.06 * Math.sin(t * 16), 0.4], rh: [-0.42, 1.55, 0.1], mouth: "open", eyes: 1.4, brow: 1.5 } : stand(t)} />
      <Doll p={[-0.62, 0, 0.05]} ry={0.2} s={0.78} look={GIRL} t={t} pose={panic > 0 ? { ...stand(t), lh: [0.3, 1.3, 0.3], rh: [-0.3, 1.3, 0.3], nod: -0.15, mouth: "open", eyes: 1.45, brow: 1.5 } : stand(t)} />
    </group>
  </>
);

/** 消えた信号機。 */
const Signal: React.FC<{ p: V3; ry: number }> = ({ p, ry }) => <group position={p} rotation={[0, ry, 0]}><Rod a={[0, 0, 0]} b={[0, 4.6, 0]} r={0.09} c="#8A93A6" /><Rod a={[0, 4.4, 0]} b={[2.2, 4.4, 0]} r={0.06} c="#8A93A6" /><Box p={[2.3, 4.4, 0.05]} a={[1.7, 0.62, 0.32]} k={0.12} c="#E3E8F0" />{["#24483F", "#4A4220", "#4A2422"].map((c, i) => <Ball key={i} p={[1.78 + i * 0.52, 4.4, 0.2]} s={[1, 1, 0.45]} a={0.2} c={c} rough={0.3} />)}</group>;
export const Crossing: React.FC<{ t: number; u: number }> = ({ t, u }) => {
  const honk = (k: number) => Math.sin(t * 26 + k) * 0.012 * (Math.sin(t * 3 + k * 2) > 0.2 ? 1 : 0), go = smooth(u, 0, 1.5);
  const cars: [V3, number, string][] = [[[lerp(-9, -2.3, go), 0, 1.5], Math.PI / 2, "#EF5B4C"], [[1.6, 0, lerp(9.5, 3.6, go)], Math.PI, "#F2C23E"], [[lerp(10, 3.4, go), 0, -1.7], -Math.PI / 2, "#3E9BE0"], [[-1.6, 0, lerp(-10, -4.4, go)], 0, "#F3F5FA"], [[lerp(-15, -7.4, go), 0, 1.6], Math.PI / 2, "#5DB04E"], [[lerp(16, 8.3, go), 0, -1.6], -Math.PI / 2, "#F59A3C"], [[1.7, 0, lerp(15, 8.6, go)], Math.PI, "#7D68A8"], [[-1.7, 0, lerp(-15, -9.4, go)], 0, "#E07AA6"]];
  return (
    <>
      <Night glow={0} area={15} k={1.5} /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow><planeGeometry args={[200, 200]} /><Mat c="#7F8898" rough={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[7.4, 200]} /><Mat c="#4A5266" rough={1} /></mesh><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} receiveShadow><planeGeometry args={[200, 7.4]} /><Mat c="#4A5266" rough={1} /></mesh>
      {[0, 1, 2, 3].map((k) => <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>{Array.from({ length: 7 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[(i - 3) * 0.95, 0.012, 5.2]}><planeGeometry args={[0.5, 1.9]} /><Mat c="#D8DEEA" rough={1} /></mesh>)}{Array.from({ length: 6 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 8 + i * 3]}><planeGeometry args={[0.14, 1.6]} /><Mat c="#D8DEEA" rough={1} /></mesh>)}<Signal p={[-4.4, 0, 4.4]} ry={0} /></group>)}
      {[[-13, -14], [12, -13], [-16, 9], [16, 9]].map(([x, z], i) => <Tower key={i} p={[x, 0, z]} floors={5 + i} cols={3} wall={["#DDE7EE", "#F1E3CF", "#E9D8D0", "#D9E3D3"][i]} seed={i + 2} ry={z > 0 ? (x > 0 ? -0.8 : 0.8) : 0} />)}
      {cars.map(([p, ry, c], i) => <group key={i}><Car p={[p[0], p[1] + Math.abs(honk(i)), p[2]]} r={[0, ry + honk(i), 0]} c={c} lights /><mesh position={[p[0] + Math.sin(ry) * 4.4, 0.03, p[2] + Math.cos(ry) * 4.4]} rotation={[-Math.PI / 2, 0, -ry]}><circleGeometry args={[1.7, 24]} /><meshBasicMaterial color="#FFE6AE" transparent opacity={0.16} depthWrite={false} toneMapped={false} /></mesh></group>)}
    </>
  );
};

/** 台所。mode: 蛇口・冷蔵庫・備えの確認。 */
export const Kitchen: React.FC<{ t: number; mode: "tap" | "fridge" | "check"; k: number; milky?: THREE.Texture | null }> = ({ t, mode, k, milky }) => {
  const lit = mode === "check", door = mode === "fridge" ? 1.75 * smooth(k, 0, 0.6) : 0;
  const food: [number, number, string, "box" | "ball" | "milk"][] = [[-0.3, 2.02, "#F3F5FA", "milk"], [0.05, 1.98, "#E8604A", "box"], [0.33, 2.0, "#F2C23E", "ball"], [-0.28, 1.4, "#5DB04E", "ball"], [0.05, 1.38, "#F59AA8", "box"], [0.33, 1.4, "#EF5B4C", "ball"], [-0.2, 0.72, "#8FD4F2", "box"], [0.22, 0.74, "#F0B565", "ball"]];
  return (
    <>
      {milky ? null : null}<color attach="background" args={["#0B1026"]} />
      <hemisphereLight args={[lit ? "#FFF0D8" : "#90A4E4", lit ? "#C9A67A" : "#40446A", lit ? 1.35 : 0.85]} /><directionalLight position={[-3, 6, 6]} intensity={lit ? 1.7 : 0.8} color={lit ? "#FFE6BE" : "#A9C0FF"} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-normalBias={0.03} />
      <Box p={[0, 2.4, -0.7]} a={[12, 6.6, 0.2]} k={0.02} c="#D9E6E2" /><Box p={[0, -0.08, 2]} a={[12, 0.16, 7]} k={0.02} c="#C79A62" />{Array.from({ length: 8 }, (_, i) => <Box key={i} p={[0, 0.004, -0.2 + i * 0.7]} a={[12, 0.01, 0.025]} k={0.002} c="#A67C48" />)}
      {/* 窓 */}
      <Box p={[-1.0, 2.55, -0.58]} a={[1.9, 1.5, 0.08]} k={0.03} c="#FFFDF7" /><mesh position={[-1.0, 2.55, -0.53]}><planeGeometry args={[1.7, 1.3]} /><meshBasicMaterial color={lit ? "#2B3A78" : "#0A1238"} toneMapped={false} /></mesh>{Array.from({ length: 16 }, (_, i) => <mesh key={i} position={[-1.8 + ((i * 0.618) % 1) * 1.6, 1.98 + ((i * 0.37) % 1) * 1.14, -0.525]}><circleGeometry args={[0.009 + (i % 3) * 0.004, 8]} /><meshBasicMaterial color="#fff" toneMapped={false} /></mesh>)}<Box p={[-1.0, 2.55, -0.51]} a={[0.05, 1.4, 0.04]} k={0.01} c="#FFFDF7" />
      {/* 流し台 */}
      <Box p={[-1.0, 0.45, -0.1]} a={[2.7, 0.9, 1.0]} k={0.04} c="#F6F1E6" />{[-1.8, -1.0, -0.2].map((x) => <group key={x}><Box p={[x, 0.45, 0.42]} a={[0.74, 0.76, 0.04]} k={0.02} c="#8FC7B8" /><Box p={[x, 0.75, 0.46]} a={[0.3, 0.04, 0.04]} k={0.015} c="#fff" /></group>)}<Box p={[-1.0, 0.93, -0.08]} a={[2.8, 0.08, 1.08]} k={0.03} c="#C9D0DA" rough={0.35} /><Box p={[-1.0, 0.965, 0.02]} a={[1.1, 0.03, 0.6]} k={0.01} c="#7D8798" rough={0.3} />
      <Rod a={[-1.0, 0.95, -0.42]} b={[-1.0, 1.45, -0.42]} r={0.045} c="#E9EDF3" rough={0.25} /><Rod a={[-1.0, 1.45, -0.42]} b={[-1.0, 1.45, -0.02]} r={0.04} c="#E9EDF3" rough={0.25} /><Rod a={[-1.0, 1.45, -0.02]} b={[-1.0, 1.34, -0.02]} r={0.045} c="#E9EDF3" rough={0.25} /><Box p={[-1.0, 1.53, -0.42]} r={[0, mode === "tap" ? 0.6 * Math.sin(t * 9) : 0, 0]} a={[0.3, 0.06, 0.07]} k={0.02} c="#3E9BE0" />
      {mode === "tap" ? <>{k < 0.35 ? <Rod a={[-1.0, 1.3, -0.02]} b={[-1.0, 1.0, -0.02]} r={0.028 * (1 - k / 0.35) + 0.004} c="#8FD8FF" /> : null}{[0.9, 1.6].map((s) => { const q = (k - s) * 1; return q > 0 && q < 0.27 ? <Ball key={s} p={[-1.0, 1.3 - 4.9 * q * q, -0.02]} s={[1, 1.4, 1]} a={0.035} c="#8FD8FF" /> : null; })}</> : null}
      {/* 冷蔵庫 */}
      <group position={[1.35, 0, -0.1]}>
        <Box p={[0, 1.35, -0.42]} a={[1.15, 2.7, 0.1]} k={0.04} c="#E9EDF3" /><Box p={[-0.55, 1.35, 0]} a={[0.08, 2.7, 0.9]} k={0.03} c="#E9EDF3" /><Box p={[0.55, 1.35, 0]} a={[0.08, 2.7, 0.9]} k={0.03} c="#E9EDF3" />{[0.04, 0.55, 1.18, 1.8, 2.66].map((y) => <Box key={y} p={[0, y, 0]} a={[1.1, 0.05, 0.86]} k={0.015} c="#D5E3EE" />)}
        {food.map(([x, y, c, s], i) => { const sag = mode === "fridge" ? 0.12 * smooth(k, 0.8, 2.4) : 0; return s === "ball" ? <Ball key={i} p={[x, y - sag * 0.12, 0.1]} s={[1 + sag, 1 - sag, 1 + sag]} a={0.14} c={c} /> : <Box key={i} p={[x, y, 0.08]} r={[0, i, 0]} a={s === "milk" ? [0.18, 0.4, 0.18] : [0.28, 0.24, 0.26]} k={0.03} c={c} />; })}
        <group position={[0.58, 0, 0.45]} rotation={[0, door, 0]}><Box p={[-0.58, 1.35, 0.05]} a={[1.16, 2.7, 0.1]} k={0.04} c="#BFE0F0" rough={0.35} /><Box p={[-1.02, 1.5, 0.14]} a={[0.05, 0.6, 0.06]} k={0.02} c="#fff" /></group>
        {mode === "fridge" ? Array.from({ length: 7 }, (_, i) => { const q = (i / 7 + t * 0.4) % 1; return <Puff key={i} p={[-0.3 + (i % 3) * 0.3, 1.2 + (i % 4) * 0.4 - q * 0.5, 0.5 + q * 0.5]} s={0.5 + q * 0.5} c="#CFE6FF" o={0.28 * (1 - q) * (1 - smooth(k, 0.5, 2.2))} />; }) : null}
      </group>
      {mode === "check" ? <>
        <pointLight position={[0, 3.6, 1.6]} intensity={12} color="#FFDFA8" distance={9} />
        <Box p={[0, 0.78, 1.7]} a={[2.3, 0.1, 1.0]} k={0.04} c="#B9783F" />{[-1, 1].map((d) => <Box key={d} p={[d * 1.0, 0.38, 1.7]} a={[0.1, 0.76, 0.8]} k={0.03} c="#8A5432" />)}
        {[-0.75, -0.5, -0.25].map((x, i) => <group key={x} position={[x, 0.83, 1.65 + (i % 2) * 0.16]}><mesh position={[0, 0.2, 0]} castShadow><cylinderGeometry args={[0.095, 0.095, 0.4, 20]} /><meshStandardMaterial color="#9ADCFF" roughness={0.15} transparent opacity={0.85} /></mesh><mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.098, 0.098, 0.13, 20]} /><Mat c="#3E9BE0" /></mesh><mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.045, 0.07, 0.1, 16]} /><Mat c="#fff" /></mesh></group>)}
        <Lantern p={[0.12, 0.83, 1.75]} k={1} s={1.15} /><group position={[0.6, 0.93, 1.85]} rotation={[0, 0, Math.PI / 2]}><mesh castShadow><cylinderGeometry args={[0.06, 0.06, 0.34, 18]} /><Mat c="#E8604A" /></mesh><mesh position={[0, -0.22, 0]}><cylinderGeometry args={[0.06, 0.1, 0.12, 18]} /><Mat c="#F2C23E" /></mesh></group>
        <Doll p={[-0.62, 0, 0.85]} ry={0.15} s={0.92} look={GIRL} t={t} pose={{ ...stand(t), lh: [0.2, 1.16, 0.36], rh: [-0.42, 1.55 + 0.05 * Math.sin(t * 5), 0.25], nod: 0.12 }} /><Doll p={[0.68, 0, 0.8]} ry={-0.2} look={PAPA} t={t + 1} pose={{ ...stand(t, 2), lh: [0.3, 1.02, 0.4], rh: [-0.25, 1.02, 0.42], nod: 0.18 }} />
      </> : mode === "tap" ? <>
        <Doll p={[-0.35, 0.0, 0.85]} ry={-2.45} s={0.9} look={GIRL} t={t} pose={{ ...stand(t), rh: [-0.1, 1.42, 0.55], lh: [0.35, 1.2, 0.3], turn: 0.9, mouth: "open", eyes: 1.3, brow: 1.5 }} /><Lantern p={[-1.95, 0.97, 0.05]} k={1} s={1.2} /><pointLight position={[-1.9, 1.35, 0.5]} intensity={5} distance={5} color="#FFC070" />
      </> : <><Doll p={[-0.15, 0, 1.15]} ry={1.75} look={PAPA} t={t} pose={{ ...stand(t), lh: [0.34, 0.95, 0.2], rh: [-0.2, 1.52, 0.3], turn: -0.5, mouth: "flat", brow: 1.6, eyes: 1.2, nod: 0.1 }} /><Lantern p={[-0.75, 0.97, 0.1]} k={1} s={1.3} /><pointLight position={[0.6, 2.2, 1.9]} intensity={3.5} distance={5} color="#FFC070" /></>}
    </>
  );
};

/** 昼の町はずれ。基地局のあかりが切れて、スマホが圏外になる。 */
export const Signalless: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <>
    <Daylight area={9} /><Clouds t={t} seed={21} /><Lawn clear={2} tuft={700} seed={5} />
    <group position={[2.6, 0, -12]} scale={0.62}>{[-1, 1].map((d) => <group key={d}><Rod a={[d * 0.9, 0, 0]} b={[d * 0.12, 9.6, 0]} r={0.07} c="#E8604A" />{[1, 2.6, 4.2, 5.8, 7.4].map((y, i) => <Rod key={i} a={[d * (0.9 - y * 0.081), y, 0]} b={[-d * (0.9 - (y + 1.6) * 0.081), y + 1.6, 0]} r={0.045} c={i % 2 ? "#E8604A" : "#F3F0EA"} />)}</group>)}{[-0.4, 0, 0.4].map((x) => <Box key={x} p={[x, 9.4, 0.15]} a={[0.24, 1.3, 0.18]} k={0.05} c="#F3F5FA" />)}<Ball p={[0, 10.4, 0]} a={0.18} c="#FF5A4A" glow={k < 1 ? "#FF3A2A" : undefined} gi={2} />{k < 1 ? [0, 1, 2].map((i) => { const q = (i / 3 + t * 0.8) % 1; return <mesh key={i} position={[0, 9.6, 0.3]}><ringGeometry args={[0.6 + q * 2, 0.7 + q * 2, 40]} /><meshBasicMaterial color="#7FE9FF" transparent opacity={0.8 * (1 - q) * (1 - k)} toneMapped={false} side={THREE.DoubleSide} /></mesh>; }) : null}</group>
    <RoundTree p={[-4, 0, -7]} h={4} /><RoundTree p={[6.4, 0, -11]} h={4.6} />
    <Doll p={[-0.3, 0, 0.4]} ry={0.35} s={0.9} look={GIRL} t={t} pose={{ ...stand(t), rh: [-0.34 + 0.12 * Math.sin(t * 2.2), 1.98, 0.22], lh: [0.42, 1.0, 0.25], nod: -0.22, turn: -0.15, mouth: "open", eyes: 1.3, brow: 1.5 }} />
    <Phone p={[-0.52 + 0.1 * Math.sin(t * 2.2), 1.95, 0.76]} r={[0.05, 0.1, 0]} s={1.5} />
  </>
);

/** 空っぽになっていく店。k: 0→1。 */
export const Store: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const list = useMemo(() => { const R = rand(9), out: { p: V3; c: string; s: number; at: number }[] = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 11; c++) out.push({ p: [(c - 5) * 0.33, 0.52 + r * 0.62, -0.55], c: ["#EF5B4C", "#F2C23E", "#3E9BE0", "#5DB04E", "#F59A3C", "#E07AA6", "#F3F5FA"][Math.floor(R() * 7)], s: c % 3, at: R() * 0.86 }); return out; }, []);
  return (
    <>
      <color attach="background" args={["#3E4560"]} /><hemisphereLight args={["#DCE6FF", "#8A7F78", 0.95]} /><directionalLight position={[5, 6, 7]} intensity={1.6} color="#FFEBC8" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-normalBias={0.03} />
      <Box p={[0, 2.4, -1.2]} a={[12, 6.6, 0.2]} k={0.02} c="#EADFCB" /><Box p={[0, -0.08, 2]} a={[12, 0.16, 7]} k={0.02} c="#C9CDD4" />
      <Box p={[0, 1.45, -1.0]} a={[4.1, 2.9, 0.1]} k={0.03} c="#A9B2C2" />{[-2, 2].map((x) => <Box key={x} p={[x, 1.45, -0.6]} a={[0.1, 2.9, 0.9]} k={0.03} c="#8E97AA" />)}{[0.3, 0.92, 1.54, 2.16].map((y) => <Box key={y} p={[0, y, -0.58]} a={[4, 0.07, 0.86]} k={0.02} c="#F3F5FA" />)}
      {list.map((o, i) => { const q = clamp01((k - o.at) * 9); return q >= 1 || (i === 17 && false) ? null : <group key={i} position={[o.p[0], o.p[1] + q * 0.3, o.p[2] + q * 0.9]} scale={1 - q}>{o.s === 0 ? <mesh castShadow><cylinderGeometry args={[0.11, 0.11, 0.32, 18]} /><Mat c={o.c} /></mesh> : o.s === 1 ? <Box a={[0.25, 0.36, 0.2]} k={0.03} c={o.c} /> : <Ball a={0.15} c={o.c} />}</group>; })}
      {k > 0.8 ? <Ball p={[0.9, 1.72, -0.5]} a={0.13} c="#5DB04E" /> : null}
      <Doll p={[-1.15, 0, 0.9]} ry={2.6} s={0.95} look={{ ...PAPA, top: "#E8604A", hair: "#8A8F98" }} t={t} pose={{ ...stand(t), lh: [0.3, 1.0, 0.25], rh: [-0.34, 1.5, 0.12], turn: 0.7, eyes: 1.3, brow: 1.5, mouth: "open" }} /><Doll p={[0.75, 0, 1.0]} ry={-2.5} s={0.8} look={GIRL} t={t + 2} pose={{ ...stand(t), lh: [0.4, 1.3, 0.2], rh: [-0.4, 1.3, 0.2], turn: -0.9, eyes: 1.4, brow: 1.5, mouth: "open" }} />
      <group position={[-0.2, 0, 1.3]}><Box p={[0, 0.62, 0]} a={[0.6, 0.4, 0.42]} k={0.03} c="#C3CAD8" />{[-0.22, 0.22].map((x) => <Ball key={x} p={[x, 0.08, 0.1]} a={0.07} c="#333" />)}<Rod a={[-0.25, 0.4, 0]} b={[-0.22, 0.1, 0]} r={0.02} c="#8E97AA" /><Rod a={[0.25, 0.4, 0]} b={[0.22, 0.1, 0]} r={0.02} c="#8E97AA" /></group>
    </>
  );
};

/** 公園の大きな蛇口と、バケツの列。 */
export const DryTap: React.FC<{ t: number; u: number }> = ({ t, u }) => {
  const flow = 1 - smooth(u, 0.2, 1.1), drop = ((u - 1.2) % 1.0 + 1) % 1.0, looks = [GIRL, PAPA, { ...GIRL, top: "#E8604A", hair: "#2B2320", long: false }, { ...PAPA, top: "#7D68A8", hair: "#8A8F98" }, { ...PAPA, top: "#3E7FB8" }];
  return (
    <>
      <Daylight area={9} /><Clouds t={t} seed={23} /><Lawn clear={3} tuft={600} seed={13} /><Tower p={[-9, 0, -20]} floors={6} cols={3} /><Tower p={[7, 0, -24]} floors={8} cols={3} wall="#DDE7EE" seed={5} /><RoundTree p={[4, 0, -6]} h={4} /><RoundTree p={[-4.6, 0, -7]} h={3.6} c="#73BE55" />
      <Box p={[-0.95, 0.55, 0.6]} a={[0.42, 1.1, 0.42]} k={0.06} c="#C9BFAE" /><Rod a={[-0.75, 0.9, 0.6]} b={[-0.4, 0.9, 0.6]} r={0.06} c="#D9A83E" rough={0.3} /><Rod a={[-0.4, 0.9, 0.6]} b={[-0.4, 0.78, 0.6]} r={0.065} c="#D9A83E" rough={0.3} /><Box p={[-0.58, 1.03, 0.6]} r={[0, t * 0.6, 0]} a={[0.28, 0.05, 0.06]} k={0.02} c="#E8604A" /><Rod a={[-0.58, 0.9, 0.6]} b={[-0.58, 1.02, 0.6]} r={0.025} c="#D9A83E" />
      {flow > 0.02 ? <Rod a={[-0.4, 0.72, 0.6]} b={[-0.4, 0.3, 0.6]} r={0.045 * flow} c="#7CD0FF" rough={0.15} /> : drop < 0.3 ? <Ball p={[-0.4, 0.72 - 4.9 * drop * drop, 0.6]} s={[1, 1.4, 1]} a={0.04} c="#7CD0FF" /> : null}
      {looks.map((l, i) => { const x = 0.25 + i * 0.4, z = 0.3 - i * 1.15; return <group key={i}><Doll p={[x + (i ? 0.25 : 0.08), 0, z]} ry={i ? 0.1 - (i % 2) * 0.3 : -0.9} s={i === 0 || i === 2 ? 0.8 : 1} look={l} t={t + i} pose={{ ...stand(t, i), mouth: "flat", brow: 1.5, eyes: 1.2, turn: i ? -0.35 : -0.1, nod: i ? 0.05 : 0.25, ...(i ? { rh: [-0.3, 0.78, 0.2] as V3 } : { rh: [-0.1, 0.95, 0.4] as V3, lh: [0.35, 1.3, 0.25] as V3 }) }} /><group position={i ? [x - 0.12, 0.42, z + 0.25] : [-0.4, 0, 0.6]} scale={i ? 0.8 : 1}><mesh position={[0, 0.17, 0]} castShadow><cylinderGeometry args={[0.2, 0.15, 0.34, 24]} /><meshStandardMaterial color={["#3E9BE0", "#F2C23E", "#E07AA6", "#5DB04E", "#F59A3C"][i]} side={THREE.DoubleSide} /></mesh></group></group>; })}
    </>
  );
};

/** 病院。fuel: 残り(1→0)。0で窓の明かりが消える。 */
export const Hospital: React.FC<{ t: number; fuel: number }> = ({ t, fuel }) => {
  const on = fuel > 0.01, fl = on && fuel < 0.18 ? (Math.sin(t * 40) > 0 ? 1 : 0.25) : on ? 1 : 0;
  return (
    <>
      <Night glow={0} area={13} k={1.35} /><mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[200, 200]} /><Mat c="#6E7C74" rough={1} /></mesh>
      <Box p={[0, 4.5, -8]} a={[11, 9, 6]} k={0.12} c="#F3F5FA" /><Box p={[0, 9.2, -8]} a={[11.4, 0.5, 6.4]} k={0.1} c="#C9D2DE" />
      {[0, 1, 2].map((f) => [-2, -1, 0, 1, 2].map((c) => <mesh key={`${f}${c}`} position={[c * 2, 1.7 + f * 2.7, -4.96]}><boxGeometry args={[1.35, 1.35, 0.06]} /><meshStandardMaterial color={fl ? "#FFF0C4" : "#46557A"} emissive="#FFD67A" emissiveIntensity={1.3 * fl} /></mesh>))}
      {fl ? <Halo p={[0, 4.6, -4]} s={15} c="#FFD68A" o={0.3 * fl} /> : null}
      <group position={[0, 9.9, -5.4]}><Box p={[0, 0.8, 0]} a={[2.2, 2.2, 0.3]} k={0.1} c="#fff" /><Box p={[0, 0.8, 0.2]} a={[1.5, 0.46, 0.12]} k={0.03} c="#E8503E" glow={on ? "#FF3A2A" : undefined} gi={0.8 * fl} /><Box p={[0, 0.8, 0.2]} a={[0.46, 1.5, 0.12]} k={0.03} c="#E8503E" glow={on ? "#FF3A2A" : undefined} gi={0.8 * fl} /></group>
      <group position={[1.5, on ? Math.sin(t * 60) * 0.012 : 0, -1.2]}><Box p={[0, 0.85, 0]} a={[2.6, 1.5, 1.3]} k={0.1} c="#F2A33C" />{[0, 1, 2, 3].map((i) => <Box key={i} p={[-0.7 + i * 0.22, 0.95, 0.67]} a={[0.1, 0.8, 0.05]} k={0.02} c="#8A5432" />)}<Ball p={[0.7, 1.2, 0.68]} a={0.12} c={on ? "#7CF08A" : "#FF5A4A"} glow={on ? "#4CFF6A" : "#FF2A1A"} gi={1.6} /><Rod a={[0.9, 1.6, 0]} b={[0.9, 2.3, 0]} r={0.1} c="#5A6478" />{[-0.9, 0.9].map((x) => <Box key={x} p={[x, 0.08, 0]} a={[0.2, 0.16, 1.4]} k={0.04} c="#5A6478" />)}{on ? Array.from({ length: 8 }, (_, i) => { const q = (i / 8 + t * 0.7) % 1; return <Puff key={i} p={[0.9 + q * 0.6, 2.4 + q * 1.8, 0]} s={0.4 + q * 0.9} c="#A9B4CC" o={0.5 * (1 - q)} />; }) : null}</group>
      <Doll p={[-1.35, 0, 0.1]} ry={0.75} look={{ ...PAPA, top: "#FFFFFF", top2: "#BFD8EE", pants: "#5B8FB8" }} t={t} pose={{ ...stand(t), lh: [0.4, 1.45, 0.3], rh: [-0.4, 1.45, 0.3], mouth: on ? "flat" : "open", eyes: 1.35, brow: 1.6, turn: 0.1 }} />
    </>
  );
};

/** 1か月後。明かりの消えた町と、たき火。 */
export const Month: React.FC<{ t: number; milky?: THREE.Texture | null }> = ({ t, milky }) => {
  const seat = (k: number, h: number): Pose => ({ hip: 0.4, lh: [0.2, 0.75 + 0.02 * Math.sin(t * 2 + k), 0.42], rh: [-0.2, 0.75 + 0.02 * Math.sin(t * 2 + k), 0.42], lf: [0.17, 0.08, 0.5], rf: [-0.17, 0.08, 0.46], lean: 0.12, nod: 0.05, turn: h, mouth: "smile" });
  return (
    <>
      <Night glow={0} area={8} milky={milky} k={0.75} /><mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[300, 300]} /><Mat c="#5E6B58" rough={1} /></mesh>
      {[[-13, -26, 9, "#DDE7EE"], [0, -34, 12, "#F1E3CF"], [13, -27, 8, "#E9D8D0"], [24, -40, 11, "#D9E3D3"], [-25, -40, 12, "#F1E3CF"]].map(([x, z, f, w], i) => <Tower key={i} p={[x as number, 0, z as number]} floors={f as number} cols={3} wall={w as string} seed={i} />)}
      <RoundTree p={[-4.2, 0, -5]} h={3.6} /><RoundTree p={[4.4, 0, -6]} h={4} c="#73BE55" />
      <Fire t={t} q={-1} />
      {([[-1.45, 0.25, 1.35, GIRL, 0.78], [1.45, 0.2, -1.35, PAPA, 0.95], [0.75, -1.45, -0.45, { ...PAPA, top: "#7D68A8", hair: "#C3C6CC" }, 0.92], [-0.75, -1.4, 0.45, { ...GIRL, top: "#E8604A", hair: "#2B2320" }, 0.88]] as [number, number, number, typeof GIRL, number][]).map(([x, z, ry, l, s], i) => <group key={i}><Rod a={[x - Math.cos(ry) * 0.35, 0.16, z + Math.sin(ry) * 0.35 - 0.02]} b={[x + Math.cos(ry) * 0.35, 0.16, z - Math.sin(ry) * 0.35 - 0.02]} r={0.16} c="#8A5E3C" /><Doll p={[x, 0, z]} ry={ry} s={s} look={l} t={t + i} pose={seat(i, i % 2 ? 0.2 : -0.2)} /></group>)}
      <Dog p={[1.15, 0, 1.25]} ry={-2.4} t={t} alert={0.1} />
    </>
  );
};
export { Shop };
