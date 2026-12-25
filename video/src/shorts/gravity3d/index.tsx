import * as THREE from "three";
import type { Timeline } from "../../types";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Halo, Stage, Stars, floaty, mixPose, mixV, project, sitDown, stand, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { Bench } from "../../toy/town";
import { Earth, Moon, useTextures } from "../moon/globe";
import { GOLD, Label } from "../moon/hud";
import { ease, smooth } from "../util";
import { CAR_V, GHOST_AT, Harbor, Park, lift, type Cast } from "./world";

const TEX = ["earth-blue-marble.jpg", "earth-night.jpg", "earth-topology.png", "earth-water.png", "clouds.png", "moon_color.jpg", "moon_bump.jpg"];
/** 地球と月。shift: 本来の軌道からのずれ（見せるために大きく描く）。 */
const EarthMoon: React.FC<{ t: number; moon?: boolean; orbit?: number; spin?: number }> = ({ t, moon = true, orbit = 0, spin = 0.8 }) => {
  const tex = useTextures(TEX);
  if (!tex) return null;
  const sun: V3 = [0.5, 0.45, 0.75];
  return (
    <>
      <Stars n={1500} full size={4} />
      <Earth tex={tex} pos={[0, 0, 0]} r={2} spin={spin + t * 0.05} sun={sun} bright={0.9} />
      {moon ? <><Moon tex={tex} pos={[3.1, 3.5, -3]} r={0.62} spin={t * 0.03} sun={sun} />
        {orbit ? <mesh rotation={[1.15, 0.5, 0]}><torusGeometry args={[5.55, 0.012, 8, 160]} /><meshBasicMaterial color="#9FC4FF" transparent opacity={0.5 * orbit} toneMapped={false} /></mesh> : null}</> : null}
      <Halo p={[13, 12, 20]} s={3} c="#FFE7B0" o={0.4} />
    </>
  );
};

const def: ToyDef = {
  dir: "gravity3d",
  rows: ["もしも*重力*が", "*10秒だけ*消えたら？"],
  note: "※もしもの話です。地面は動かないものとします",
  build: ({ t, at, end, dur }) => {
    const T0 = at("float") - 0.3, T1 = end("back") - 0.15, rate = 10 / (T1 - T0), w = (t - T0) * rate;
    const PARK = "ある町の公園　昼3時", cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
    const f = ease(t, T0 + 0.1, 0.35), cast: Cast = { girl: mixPose(stand(t), floaty(t), f), papa: mixPose(stand(t, 2), floaty(t, 2), ease(t, T0 + 0.2, 0.35)) };
    const fell = (h: number) => ease(t, T1 + Math.sqrt(h / 4.9) / rate - 0.12, 0.2);
    const down: Cast = { girl: mixPose(cast.girl, sitDown(t), fell(1.45)), papa: mixPose(cast.papa, sitDown(t, 1), fell(1.4)) };
    const calm: Cast = { girl: { ...stand(t), eyes: 1 }, papa: stand(t, 2) };
    const jumpY = 30 * ease(t, at("high") - 0.1, 2.1);
    const moonTag = cam([-1.4, 1.2, 9.2], [-1.2, 1.4, 8.6], [0.9, 0.7, 0], [1.0, 0.8, 0], 0.5, 42);
    return {
      title: T0 - 0.75,
      hits: [T1],
      clock: t < T0 ? { label: "重力が消えるまで", value: (T0 - t).toFixed(2) } : t < T1 ? { label: "重力が消えてから", value: Math.min(10, w).toFixed(2), tag: `スロー ×${rate.toFixed(2)}`, since: t - T0 } : t < at("safe") - 0.3 ? { label: "重力が戻ってから", value: (w - 10).toFixed(2), tag: `スロー ×${rate.toFixed(2)}`, since: t - T1 } : null,
      shots: [
        { from: 0, place: PARK, view: (_, p) => <Stage {...cam([3.0, 2.9, 14.2], [1.4, 2.1, 11.4], [0, 1.35, 0.8], [0, 1.0, 0.8], ease(p, 0, 1.1), 40)} exposure={0.86}><Park t={t} w={-1} t0={T0} cast={calm} /></Stage> },
        { from: at("vanish") - 0.1, place: PARK, view: (_, p) => <Stage {...cam([-0.4, 1.3, 8.6], [0, 1.25, 7.9], [0, 0.5, 2.8], [0, 0.5, 2.8], p, 42)} exposure={0.86}><Park t={t} w={-1} t0={T0} cast={calm} /></Stage> },
        { from: T0 - 0.55, place: PARK, view: (u) => <Stage {...cam([0.2, 0.5, 7.4], [-0.1, 0.55, 7.0], [-0.55, 0.42, 2.8], [-0.55, 0.45, 2.8], smooth(u, 0, 2.6), 40)} exposure={0.86}><Park t={t} w={w} t0={T0} cast={cast} /></Stage> },
        { from: at("meter") - 0.15, place: PARK, view: (u, p) => <Stage {...cam([-0.2, 1.5, 11.4], [-0.5, 1.6, 10.9], [-0.7, 1.4, 2.7], [-0.75, 1.45, 2.7], p, 42)} exposure={0.86}><Park t={t} w={w} t0={T0} cast={cast} ruler dots={smooth(u, 0.7, 1.7)} /></Stage>,
          over: (u, p) => { const c = cam([-0.2, 1.5, 11.4], [-0.5, 1.6, 10.9], [-0.7, 1.4, 2.7], [-0.75, 1.45, 2.7], p, 42), [x, y] = project(c, [-2.0, 1, 2.9]); const [a, b] = project(c, [-1.05, 2.65, 2.8]); return <><Label x={x - 60} y={y} o={inOut(u, 0.3, 9)} size={46} align="right">1m</Label><Label x={a + 34} y={b} o={inOut(u, 1.5, 9)} size={52} color={GOLD} align="left">10秒後はここまで</Label></>; } },
        { from: at("ball") - 0.2, place: PARK, view: (_, p) => <Stage {...cam([0.5, 1.4, 5.4], [0.2, 1.4, 5.0], [-0.1, 0.78, 1.4], [-0.1, 0.86, 1.4], p, 42)} exposure={0.86}><Park t={t} w={w + 0.4} t0={T0} cast={cast} girlAt={[-3.4, 0, 1.2]} papaAt={[3.6, 0, 1.0]} dogAt={[-3, 0, -1]} /></Stage> },
        { from: at("car") - 0.2, place: PARK, view: (_, p) => <Stage {...cam([8.9, 0.75, -4.2], [8.5, 0.7, -4.3], [3.4, 0.95, -6.7], [3.4, 1.1, -6.7], p, 54)} exposure={0.86}><Park t={t} w={w} t0={T0} cast={cast} girlAt={[-3.4, 0, 1.2]} papaAt={[9, 0, 2]} /></Stage>,
          over: (u, p) => { const c = cam([8.9, 0.75, -4.2], [8.5, 0.7, -4.3], [3.4, 0.95, -6.7], [3.4, 1.1, -6.7], p, 54), [x, y] = project(c, [4.65, lift(w, 0.1, CAR_V) + 0.42, -5.92]); return <Tag x={x} y={y} dx={-150} dy={170} o={inOut(u, 0.7, 9)} color="#FFC23A">のびたバネ</Tag>; } },
        { from: at("jump") - 0.2, place: PARK, view: (_, p) => <Stage {...cam([0.7, 1.3, 7.7], [0.9, 1.3, 7.1], [1.05, 0.85, 2.7], [1.05, 0.9, 2.7], p, 42)} exposure={0.86}><Park t={t} w={w} t0={T0} cast={{ ...cast, papa: { ...cast.papa, lh: [0.3, 1.32 + Math.sin(t * 14) * 0.05, 0.42], rh: [-0.3, 1.32 - Math.sin(t * 14) * 0.05, 0.42], turn: 0.2 } }} /></Stage> },
        { from: at("high") - 0.25, place: PARK, view: () => <Stage {...cam([3.4, 3.2, 15], [3.4, 10, 20], [6.2, 2.5, -14], [6.2, 23.5, -14], jumpY / 30, 56)} exposure={0.86}><Park t={t} w={w} t0={T0} cast={cast} ghost={jumpY} /></Stage>,
          over: (u) => { const c = cam([3.4, 3.2, 15], [3.4, 10, 20], [6.2, 2.5, -14], [6.2, 23.5, -14], jumpY / 30, 56), [x, y] = project(c, [GHOST_AT[0], jumpY + 1.2, GHOST_AT[2]]); return <Label x={x - 90} y={y} size={92} color={GOLD} align="right" o={inOut(u, 0.2, 9)}>{Math.round(jumpY)}m</Label>; } },
        { from: at("air") - 0.2, place: PARK, view: (_, p) => <Stage {...cam([-0.2, 0.8, 9.0], [0, 0.9, 8.3], [0, 2.0, 2], [0, 2.2, 2], p, 50)} exposure={0.86}><Park t={t} w={w} t0={T0} cast={cast} /><Updraft t={t} /></Stage>,
          over: (u) => <Gauge label="気圧" k={air(w)} value={`${Math.round(air(w) * 100)}%`} o={inOut(u, 0.2, 9)} /> },
        { from: at("ear") - 0.15, place: PARK, view: (u, p) => { const e = ease(u, 1.7, 0.22), c: Cast = { ...cast, girl: mixPose(cast.girl, { ...floaty(t), lh: [0.33, 1.57, 0.05], rh: [-0.33, 1.57, 0.05], mouth: "flat", eyes: 0.4, brow: 1.5, turn: Math.sin(t * 2) * 0.1 }, e) }, y = lift(w); return <Stage {...cam([-0.4, y + 1.15, 6.6], [-0.5, y + 1.15, 6.1], [-1.15, y + 1.05, 2.8], [-1.18, y + 1.08, 2.8], p, 40)} exposure={0.86}><Park t={t} w={w} t0={T0} cast={c} /><Updraft t={t} /></Stage>; },
          over: () => <Gauge label="気圧" k={air(w)} value={`${Math.round(air(w) * 100)}%`} o={1} color="#FFB43A" /> },
        { from: at("sea") - 0.25, place: "ある港　同じころ", view: (_, p) => <Stage {...cam([-2, 5.4, 15], [-1, 6.4, 12], [1, 5.4, -30], [1, 6.0, -30], p, 50)} exposure={0.86}><Harbor t={t} w={w} /></Stage> },
        { from: at("moon") - 0.25, place: "地球から38万km", view: (u, p) => <Stage {...cam([-1.4, 1.2, 9.2], [-1.2, 1.4, 8.6], [0.9, 0.7, 0], [1.0, 0.8, 0], p, 42)} exposure={1}><EarthMoon t={t} orbit={smooth(u, 0.3, 1)} /></Stage>,
          over: (u) => { const [x, y] = project(moonTag, [3.1, 3.5, -3]); return <Tag x={x - 40} y={y + 60} dx={-190} dy={110} o={inOut(u, 0.3, 9)}>月</Tag>; } },
        { from: at("cm") - 0.15, place: "地球から38万km", view: (_, p) => <Stage {...cam([2.7, 3.1, 0.4], [2.75, 3.15, 0.1], [3.1, 3.25, -3], [3.1, 3.25, -3], p, 34)} exposure={1}><EarthMoon t={t} /></Stage>,
          over: (u) => <><Label x={540} y={1130} size={150} color={GOLD} o={ease(u, 0.35, 0.25)}>14cm</Label></> },
        { from: at("back") - 0.25, place: PARK, view: (_, p) => <Stage {...cam([3.4, 6.2, 13.0], [2.6, 5.2, 11.8], [0, 0.5, 1.6], [0, 0.5, 1.6], p, 42)} exposure={0.86}><Park t={t} w={w} t0={T0} cast={down} /></Stage> },
        { from: at("sit") - 0.2, place: PARK, view: (_, p) => <Stage {...cam([-0.3, 1.2, 9.4], [-0.2, 1.1, 8.9], [0, 0.75, 2.7], [0, 0.35, 2.7], p, 42)} exposure={0.86}><Park t={t} w={w} t0={T0} cast={down} /></Stage> },
        { from: at("crash") - 0.2, place: PARK, view: (u, p) => { const hit = w > CAR_DOWN ? Math.exp(-(w - CAR_DOWN) * 6) : 0; return <Stage {...cam([9.6, 1.6, -4.0], [9.3, 1.5, -4.0], [3.4, 2.4, -6.7], [3.4, 0.1, -6.7], ease(p, 0, 0.7), 54)} roll={Math.sin(t * 60) * 0.015 * hit} exposure={0.86}><Park t={t} w={w} t0={T0} cast={down} papaAt={[9, 0, 4]} girlAt={[-3, 0, 3]} /><Crash s={w - CAR_DOWN} /></Stage>; } },
        { from: at("wave") - 0.2, place: "ある港　同じころ", view: (u, p) => <Stage {...cam([-3, 7.5, 16], [-2, 8.2, 18], [2, 3.4, -30], [2, 4.2, -30], p, 50)} exposure={0.86}><Harbor t={t} w={10.75 + u * 0.62} /></Stage> },
        { from: at("safe") - 0.3, place: "いつもの公園", view: (_, p) => <Stage {...cam([2.4, 2.2, 11.6], [1.4, 2.0, 10.6], [0, 1.0, 1.2], [0, 0.95, 1.2], p, 42)} exposure={0.86}><Park t={t} w={-1} t0={9999} cast={calm} /></Stage> },
        { from: at("you") - 0.3, place: "いつもの公園", view: (_, p) => <Stage {...cam([-0.9, 1.35, 7.0], [-0.5, 1.3, 6.5], [0, 0.5, 2.2], [0, 0.48, 2.2], p, 42)} exposure={0.86}><Park t={t} w={-1} t0={9999} cast={{ girl: onBench(t), papa: onBench(t, 2) }} girlAt={[-0.45, 0.1, 2.3]} papaAt={[0.42, 0, 2.3]} dogAt={[1.25, 0, 2.7]} /><Bench p={[0, 0, 2.3]} /></Stage> },
        { from: at("earth") - 0.15, place: null, view: (u) => <Stage pos={mixV([-0.6, 0.6, 7.2], [-0.2, 0.3, 11.5], smooth(u, 0, dur - at("earth")))} look={[0, -0.35, 0]} fov={42} exposure={1}><EarthMoon t={t} moon={false} spin={-0.3} /></Stage> },
      ],
    };
  },
};
/** 車が地面に落ちる時刻(w)。 */
const CAR_DOWN = Array.from({ length: 300 }, (_, i) => 10 + i / 100).find((w) => w > 10.2 && lift(w, 0.1, CAR_V) <= 0)!;
/** 気圧の残り。地面が動かないとしたときの概算（10秒で約67%）。 */
const air = (w: number) => Math.exp(-0.04 * Math.min(10, Math.max(0, w)));
const onBench = (t: number, k = 0) => ({ ...sitDown(t, k), hip: 0.55, lean: -0.04, lh: [0.3, 0.62, 0.3] as V3, rh: [-0.3, 0.62, 0.3] as V3, lf: [0.13, 0.12, 0.42] as V3, rf: [-0.13, 0.12, 0.42] as V3, mouth: "smile" as const, eyes: 1, brow: 0, turn: Math.sin(t * 0.9 + k) * 0.3 });
/** 空へのぼる空気の筋。 */
const Updraft: React.FC<{ t: number }> = ({ t }) => (
  <>{Array.from({ length: 44 }, (_, i) => { const y = ((i * 0.37 + t * (2.4 + (i % 4) * 0.7)) % 9) - 0.5, x = Math.sin(i * 12.9) * 4.6, z = -1.5 - ((i * 7) % 6); return <mesh key={i} position={[x + Math.sin(y + i) * 0.12, y, z]}><capsuleGeometry args={[0.028, 0.9 + (i % 3) * 0.5, 4, 8]} /><meshBasicMaterial color={new THREE.Color("#FFFFFF")} transparent opacity={0.75 * Math.sin((Math.min(9, y + 0.5) / 9) * Math.PI)} depthWrite={false} toneMapped={false} /></mesh>; })}</>
);
const Crash: React.FC<{ s: number }> = ({ s }) => (s < 0 ? null : <>{Array.from({ length: 22 }, (_, i) => { const a = i * 2.4, r = 1.6 + s * (3 + (i % 4)), y = 0.3 + (2 + (i % 5)) * s - 4.9 * s * s; return y < 0 ? null : <mesh key={i} position={[3.4 + Math.cos(a) * r * 1.3, y, -6.7 + Math.sin(a) * r]} rotation={[s * 20 + i, i, 0]} castShadow><boxGeometry args={[0.16, 0.05, 0.12]} /><meshStandardMaterial color={["#EF5B4C", "#D8DEE8", "#26344E"][i % 3]} /></mesh>; })}</>);

export const Gravity3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
