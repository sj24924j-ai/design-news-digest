import type * as THREE from "three";
import type { Timeline } from "../../types";
import { Earth, useTextures } from "../moon/globe";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Puff, Stage, Stars, mixPose, mixV, project, stand, type Pose, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { ease, lerp, smooth } from "../util";
import { City, Crossing, DryTap, Hospital, Kitchen, LiftShaft, Month, Signalless, Store } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const TEX = ["earth-blue-marble.jpg", "earth-night.jpg", "earth-topology.png", "earth-water.png", "clouds.png"];
/** 夜の地球。lit: 町の明かり、dark: 北海道を暗くする度合い。 */
const SPIN = 2.32;
const onGlobe = (lat: number, lon: number, r: number): V3 => { const a = (lat * Math.PI) / 180, f = ((lon + 180) / 360) * Math.PI * 2, x = -Math.cos(f) * Math.cos(a), z = Math.sin(f) * Math.cos(a), c = Math.cos(SPIN), s = Math.sin(SPIN); return [(x * c + z * s) * r, Math.sin(a) * r, (-x * s + z * c) * r]; };
const NightGlobe: React.FC<{ c: ReturnType<typeof cam>; lit: number; dark?: number; bright?: number }> = ({ c, lit, dark = 0, bright = 3.2 }) => {
  const tex = useTextures(TEX);
  if (!tex) return null;
  return <Stage {...c}><Stars n={1500} full size={4} /><Earth tex={tex} pos={[0, 0, 0]} r={2} tilt={0} spin={SPIN} drift={0.35} sun={[-0.8, 0.5, 0.35]} sunI={0.07} split={1 - lit} bright={bright} />{dark > 0 ? [[43.2, 141.6, 0.17], [43.4, 143.2, 0.15], [42.2, 140.6, 0.09], [44.3, 142.3, 0.11]].map(([a, o, s], i) => <Puff key={i} p={onGlobe(a, o, 2.03)} s={s * 1.9} c="#050A1C" o={0.97 * dark} />) : null}</Stage>;
};
const Milky: React.FC<{ children: (m: THREE.Texture) => React.ReactNode }> = ({ children }) => { const tex = useTextures(["milkyway.jpg"]); return tex ? <>{children(tex[0])}</> : null; };

const def: ToyDef = {
  dir: "blackout3d",
  rows: ["もしも世界中の*電気*が", "*一瞬*で止まったら？"],
  note: "※もしもの話です。世界中の発電が一度に止まり、直らないとします",
  build: ({ t, at }) => {
    const T0 = at("off") - 0.1, q = t - T0;
    const keys: [number, number][] = [[T0, 0], [at("lift") - 0.3, at("lift") - 0.3 - T0], [at("cross") - 0.2, 60], [at("tap") - 0.3, 600], [at("fridge") - 0.3, 3600], [at("fridge") + 0.4, 14400], [at("fridge") + 2.7, 17900], [at("phone") - 0.3, 80000], [at("phone") + 0.4, 86400], [at("shop") + 1, 129600], [at("water") + 0.6, 180000], [at("hospital") + 0.5, 259200], [at("fire") - 0.5, 300000], [at("fire") + 0.6, 2592000], [at("safe") - 0.3, 2620000]];
    let e = 0, rate = 1;
    for (let i = 0; i < keys.length - 1; i++) { const [a, x] = keys[i], [b, y] = keys[i + 1]; if (t >= a) { e = x + ((Math.min(t, b) - a) / (b - a)) * (y - x); rate = (y - x) / (b - a); } }
    const [val, unit] = e < 60 ? [e.toFixed(e < 20 ? 1 : 0), "秒"] : e < 3600 ? [String(Math.floor(e / 60)), "分"] : e < 86400 ? [String(Math.floor(e / 3600)), "時間"] : [String(Math.floor(e / 86400)), "日"];
    const wow = (k: number): Pose => ({ ...stand(t, k), lh: [0.4, 1.35, 0.25], rh: [-0.4, 1.35, 0.25], mouth: "open", eyes: 1.45, brow: 1.5 }), up = (k: number): Pose => ({ ...stand(t, k), nod: -0.42, mouth: "open", eyes: 1.25, brow: 1.2, lh: k ? [0.34, 0.86, 0.06] : [0.3, 1.9, 0.35], rh: [-0.34, 0.86, 0.06] });
    const ROOF = "ある町の屋上　夜8時", stopY = 1.75, liftU = t - at("lift") + 0.3, liftY = lerp(-0.6, stopY, smooth(liftU, -0.6, 1.0)) + (liftU > 1.0 ? 0.09 * Math.exp(-(liftU - 1.0) * 5) * Math.sin((liftU - 1.0) * 30) : 0);
    const fuel = Math.max(0, 1 - ease(t, at("hospital") - 0.1, 1.75)), gC = (p: number) => cam([0, 4.0, 8.8], [0.2, 3.8, 7.9], [0, -0.15, 0], [0, -0.15, 0], p, 42);
    const hC = (p: number) => cam([0.1, 3.5, 4.8], [0.16, 2.95, 3.1], [0, 0.85, 1.0], [0.1, 1.2, 1.4], 0.75 * ease(p, 0, 0.5) + 0.25 * p, 34);
    return {
      title: T0 - 0.65, hits: [T0 + 0.25],
      clock: t < T0 ? null : t < at("safe") - 0.3 ? { label: "電気が止まってから", value: val, unit, tag: rate < 1.5 ? "▶ ×1" : "▶▶ 早送り", since: q } : null,
      shots: [
        { from: 0, place: "宇宙から見た夜の日本", view: (_, p) => <NightGlobe c={cam([0.5, 3.6, 5.6], [0.2, 4.2, 8.4], [0, 0.3, 0], [0, 0.0, 0], ease(p, 0, 1.1), 42)} lit={1} /> },
        { from: at("globe") - 0.1, place: ROOF, view: (_, p) => <Stage {...cam([0.6, 1.9, 7.2], [0.2, 1.7, 6.4], [0, 0.95, -2], [0, 0.9, -2], p, 46)}><City t={t} off={-1} girl={{ ...stand(t), turn: 0.2 }} papa={{ ...stand(t, 2), turn: -0.2 }} face={0.35} /></Stage> },
        { from: T0 - 0.35, place: ROOF, view: (_, p) => <Milky>{(m) => <Stage {...cam([0.2, 2.0, 7.4], [0, 2.2, 8.0], [0, 1.0, -4], [0, 1.1, -4], p, 50)}><City t={t} off={q} milky={m} girl={mixPose(stand(t), wow(0), ease(q, 0.9, 0.25))} papa={mixPose(stand(t, 2), wow(2), ease(q, 1.0, 0.25))} face={0.35} /></Stage>}</Milky> },
        { from: at("sky") - 0.15, place: ROOF, view: (_, p) => <Milky>{(m) => <Stage {...cam([0.3, 0.7, 5.4], [0.1, 0.55, 5.0], [0, 1.6, -2], [0, 2.9, -3], smooth(p, 0, 0.9), 56)}><City t={t} off={9} milky={m} girl={up(0)} papa={up(2)} face={0.3} /></Stage>}</Milky> },
        { from: at("lift") - 0.3, place: "あるビルの中", view: (_, p) => <Stage {...cam([1.8, 3.0, 14.6], [1.1, 2.8, 13.2], [0, 1.7, -0.3], [0, 1.85, -0.3], p, 42)}><LiftShaft t={t} y={liftY} on={liftU < 0.98} panic={ease(liftU, 1.05, 0.25)} /></Stage>,
          over: (u, p) => { const c = cam([1.8, 3.0, 14.6], [1.1, 2.8, 13.2], [0, 1.7, -0.3], [0, 1.85, -0.3], p, 42), [x, y] = project(c, [1.2, stopY - 0.06, 0.85]); return <Tag x={x} y={y} dx={90} dy={100} o={inOut(u, 1.4, 9)} color="#FFC23A">階と階のあいだ</Tag>; } },
        { from: at("cross") - 0.2, place: "町の交差点", view: (u, p) => <Stage {...cam([7, 17, 21], [5, 15.5, 19.5], [0, -1.2, 0], [0, -1.2, 0], p, 42)}><Crossing t={t} u={u} /></Stage>,
          over: (u, p) => { const c = cam([7, 17, 21], [5, 15.5, 19.5], [0, -1.2, 0], [0, -1.2, 0], p, 42), [x, y] = project(c, [4.4, 4.7, 2.1]); return <Tag x={x} y={y} dx={-90} dy={-200} o={inOut(u, 0.5, 9)} color="#FFC23A">信号は真っ暗</Tag>; } },
        { from: at("tap") - 0.3, place: "マンションの7階", view: (u, p) => <Stage {...cam([-2.2, 2.1, 4.6], [-1.9, 2.0, 4.0], [-0.62, 0.95, 0], [-0.66, 1.0, 0], p, 42)}><Kitchen t={t} mode="tap" k={u} /></Stage> },
        { from: at("fridge") - 0.2, place: "マンションの7階　深夜0時", view: (u, p) => <Stage {...cam([-0.3, 1.9, 6.8], [0.1, 1.8, 6.2], [0.6, 1.2, 0], [0.65, 1.2, 0], p, 42)}><Kitchen t={t} mode="fridge" k={u} /></Stage>,
          over: (u) => { const c = lerp(1, 0.12, smooth(u, 0.5, 2.6)); return <Gauge label="冷たさの残り" k={c} value={c < 0.35 ? "あぶない" : ""} o={inOut(u, 0.3, 99)} top={490} color={c < 0.35 ? "#FF8A5A" : "#7FE9FF"} />; } },
        { from: at("phone") - 0.3, place: "町はずれの広場", view: (u, p) => <Stage {...cam([0.9, 1.5, 6.4], [0.7, 1.4, 5.8], [0.35, 2.0, 0], [0.3, 1.95, 0], p, 46)} exposure={0.86}><Signalless t={t} k={u < 1 ? 0 : 1} /></Stage>,
          over: (u, p) => { const c = cam([0.9, 1.5, 6.4], [0.7, 1.4, 5.8], [0.35, 2.0, 0], [0.3, 1.95, 0], p, 46), [x, y] = project(c, [-0.5, 2.15, 0.8]); return u < 1 ? null : <Tag x={x} y={y} dx={-40} dy={-120} o={inOut(u, 1.0, 9, 0.12)} color="#FF6B4A">圏外</Tag>; } },
        { from: at("shop") - 0.15, place: "近所のスーパー", view: (u, p) => <Stage {...cam([0.6, 1.9, 6.4], [0.2, 1.8, 5.8], [0, 1.15, 0], [0, 1.15, 0], p, 44)}><Store t={t} k={smooth(u, 0.1, 1.7)} /></Stage> },
        { from: at("water") - 0.3, place: "公園の水くみ場", view: (u, p) => <Stage {...cam([-1.5, 1.5, 5.4], [-1.2, 1.35, 4.7], [0.1, 0.72, -0.4], [0.05, 0.7, -0.2], p, 44)} exposure={0.86}><DryTap t={t} u={u} /></Stage> },
        { from: at("hospital") - 0.2, place: "町の大きな病院", view: (_, p) => <Stage {...cam([-1.2, 2.4, 14.8], [-0.6, 2.2, 13.6], [0.2, 2.0, -4], [0.2, 1.9, -4], p, 46)}><Hospital t={t} fuel={fuel} /></Stage>,
          over: (u) => <Gauge label="発電機の燃料" k={fuel} value={`${Math.round(fuel * 100)}%`} o={inOut(u, 0.05, 99)} top={500} color={fuel < 0.25 ? "#FF8A5A" : "#FFD04D"} /> },
        { from: at("fire") - 0.3, place: "明かりの消えた町", view: (_, p) => <Milky>{(m) => <Stage {...cam([0.8, 1.7, 7.8], [0.3, 1.9, 8.8], [0, 0.75, -1], [0, 1.0, -1], p, 48)}><Month t={t} milky={m} /></Stage>}</Milky> },
        { from: at("safe") - 0.3, place: "いつもの夜", view: (_, p) => <NightGlobe c={gC(p)} lit={smooth(t, at("safe") - 0.2, at("safe") + 0.9)} /> },
        { from: at("hokkaido") - 0.2, place: "2018年9月　北海道", view: (u, p) => <NightGlobe c={hC(p)} lit={1} bright={5} dark={smooth(u, 2.0, 2.3)} />,
          over: (u, p) => { const [x, y] = project(hC(p), onGlobe(43.3, 142.4, 2.02)); return <Tag x={x} y={y} dx={-250} dy={-170} o={inOut(u, 0.7, 9)} color="#FFC23A">北海道</Tag>; } },
        { from: at("check") - 0.3, place: "いつものおうち", view: (_, p) => <Stage {...cam([0.7, 1.9, 6.6], [0.2, 1.75, 5.7], [0, 1.0, 1], [0, 0.95, 1], p, 42)}><Kitchen t={t} mode="check" k={0} /></Stage> },
      ],
    };
  },
};
export const Blackout3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
