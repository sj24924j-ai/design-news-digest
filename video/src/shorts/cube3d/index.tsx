import type * as THREE from "three";
import type { Timeline } from "../../types";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Stage, mixV, project, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { useTextures } from "../moon/globe";
import { clamp01 } from "../kit";
import { ease, lerp, smooth } from "../util";
import { Clay, Climb, CubeEarth, Dark, Peak, Plane, Potato, Ridge, Rocket, Shore, hop } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const SUN: V3 = [-0.55, 0.6, 0.75];
const back = (x: number) => { const q = clamp01(x) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
const make = (day: THREE.Texture): ToyDef => ({
  dir: "cube3d",
  rows: ["もしも*地球*が", "*四角かったら*？"],
  note: "※今の地球と同じ体積・重さの立方体で考えています",
  build: ({ t, at }) => {
    const cSea = (p: number) => cam([0, 0.2, 9.6], [0, 0.2, 8.4], [0, -0.42, 0], [0, -0.42, 0], p, 42), cAir = (p: number) => cam([0, 0.3, 8.8], [0.2, 0.3, 8.2], [0, -0.45, 0], [0, -0.45, 0], p, 42), cTop = (p: number) => cam([0, 1.6, 10.2], [0, 2.0, 9.4], [0, -0.35, 0], [0, -0.3, 0], p, 42), cEdge = (p: number) => cam([5.4, 1.5, 6.2], [5.7, 1.3, 5.7], [0.3, -0.35, 0.3], [0.3, -0.35, 0.3], p, 42);
    return {
      title: at("sea") - 0.4, hits: [], clock: null,
      shots: [
        { from: 0, place: "宇宙から見た地球", view: (_, p) => { const g = t - at("go") - 0.2, k = 1 - (g > 0 ? back(g / 0.55) : 0); return <Stage {...cam([0, 0.6, 9.8], [0, 0.6, 8.6], [0, -0.2, 0], [0, -0.2, 0], p, 42)}><Dark><CubeEarth t={t} k={Math.min(1, Math.max(-0.08, k))} r={[0.42, -0.9 + t * 0.25, 0.08]} s={1.06 + 0.12 * Math.max(0, 1 - Math.abs(g - 0.2) * 4)} sun={SUN} day={day} /></Dark></Stage>; } },
        { from: at("sea") - 0.2, place: "四角い地球", view: (u, p) => <Stage {...cSea(p)}><Dark><CubeEarth t={t} r={[0.5, 0.42 + u * 0.16, 0]} s={1.02} sun={SUN} day={day} air={0.6} /></Dark></Stage> },
        { from: at("air") - 0.2, place: "四角い地球", view: (u, p) => <Stage {...cAir(p)}><Dark><CubeEarth t={t} r={[0.32, 0.78 - u * 0.05, 0]} s={1.02} sun={SUN} day={day} air={0.7 + 0.8 * smooth(u, 0.2, 0.9)} /></Dark></Stage>, over: (u, p) => { const [x, y] = project(cAir(p), [-1.0, -0.1, 0.95]), [x2, y2] = project(cAir(p), [1.42, 0.98, 0]); return <><Tag x={x} y={y} dx={-50} dy={-190} o={inOut(u, 0.5, 99)} color="#8FD8FF">空気</Tag><Tag x={x2} y={y2} dx={-150} dy={-120} o={inOut(u, 1.1, 99)}>角は、空気の外</Tag></>; } },
        { from: at("land") - 0.2, place: "海のまわりの岸辺", view: (u, p) => <Stage {...cam([0.6, 6.6, 9.6], [-0.4, 5.2, 8.6], [0, -0.6, 0], [0, -0.5, 0], p, 42)} fog={["#A8D4F2", 14, 40]}><Shore t={t} /></Stage> },
        { from: at("slope") - 0.2, place: "ふちへ向かう道", view: (u, p) => <Stage {...cam([0.2, 1.4, 7.4], [0, 1.4, 6.8], [0, 0.75, 0], [0, 0.75, 0], p, 42)}><Climb t={t} u={u} a={lerp(0.05, 0.56, smooth(u, 0.2, 3.6))} /></Stage>, over: (u) => { const d = lerp(0.05, 0.56, smooth(u, 0.2, 3.6)) * 57.3; return <Gauge label="足もとのかたむき" k={d / 45} value={`${Math.round(d)}度`} o={inOut(u, 0.2, 99)} top={330} color="#FFB347" />; } },
        { from: at("edge") - 0.2, place: "面と面のさかい目", view: (u, p) => <Stage {...cam([1.8, 2.2, 8.8], [1.4, 2.0, 8.0], [0.1, 0.4, 0], [0.15, 0.35, 0], p, 42)}><Ridge t={t} q={u - 1.7} /></Stage>, over: (u) => <Gauge label="足もとのかたむき" k={1} value="45度" o={inOut(u, 0, 99)} top={330} color="#FF6A4A" /> },
        { from: at("top") - 0.2, place: "四角い地球の角", view: (u, p) => <Stage {...cTop(p)}><Dark><group rotation={[0, 0.25 + u * 0.1, 0]}><group rotation={[-0.9553, 0, 0]}><group rotation={[0, Math.PI / 4, 0]}><CubeEarth t={t} s={1.02} sun={SUN} day={day} /></group></group></group></Dark></Stage>, over: (u, p) => { const [x, y] = project(cTop(p), [0, 1.76, 0]); return <Tag x={x} y={y} dx={90} dy={-70} o={inOut(u, 0.3, 99)} color="#FFB347">高さ 約3700km</Tag>; } },
        { from: at("light") - 0.2, place: "角のてっぺん", view: (u, p) => <Stage {...cam([0.4, 1.3, 7.4], [0.1, 1.5, 6.6], [0, 0.85, 0], [0, 0.85, 0], p, 42)}><Peak t={t} u={u} /></Stage>, over: (u) => { const k = smooth(u, 0.3, 1.4); return <Gauge label="60kgの人の体重" k={lerp(1, 0.643, k)} value={`${Math.round(lerp(60, 38.6, k))}kg`} o={inOut(u, 0.1, 99)} top={330} color="#7FD0FF" />; } },
        { from: at("morning") - 0.2, place: "日の出の瞬間", view: (u, p) => <Stage {...cam([0, 0.6, 9.2], [0, 0.6, 8.6], [0, -0.42, 0], [0, -0.42, 0], p, 42)}><Dark sun={[-7, 2, 1]} amb={0.25}><CubeEarth t={t} r={[0.36, -0.75 - u * 0.02, 0]} s={1.02} sun={[lerp(-0.78, -0.35, smooth(u, 0.5, 2.6)), 0.12, lerp(-0.78, 0.8, smooth(u, 0.5, 2.6))]} day={day} air={1.1} /></Dark></Stage> },
        { from: at("plane") - 0.2, place: "となりの面へ", view: (u, p) => { const h = hop(ease(u, 1.0, 2.0)); return <Stage {...cEdge(p)}><Dark sun={[2, 6, 8]}><CubeEarth t={t} sun={[0.45, 0.5, 0.75]} day={day} air={1.2} /><Plane p={[Math.cos(t * 1.1) * 0.3, Math.sin(t * 1.1) * 0.3, 1.14]} r={[-Math.PI / 2, t * 1.1 + Math.PI, 0]} s={0.17} /><Rocket p={h.p} r={[0, h.a, 0]} s={0} t={t} /><group position={h.p} rotation={[0, h.a, 0]}><group rotation={[0, 0, -Math.PI / 2 + lerp(0.9, -0.9, ease(u, 1.0, 2.0))]}><Rocket p={[0, 0, 0]} s={0.42} t={t} o={u > 1 ? 1 : 0.3} /></group></group></Dark></Stage>; } },
        { from: at("fall") - 0.2, place: "四角い地球", view: (u, p) => <Stage {...cam([0, 0.8, 8.6], [0, 0.7, 7.8], [0, -0.42, 0], [0, -0.42, 0], p, 42)}><Dark><CubeEarth t={t} k={0.14 * smooth(u, 0.4, 3)} r={[0.5 + Math.sin(t * 40) * 0.006, 0.6 + u * 0.1, Math.sin(t * 47) * 0.006]} s={1.02} sun={SUN} day={day} crumb={smooth(u, 0.2, 1)} /></Dark></Stage> },
        { from: at("round") - 0.2, place: "長い時間のあと", view: (u, p) => <Stage {...cam([0, 0.7, 8.4], [0, 0.6, 9.2], [0, -0.42, 0], [0, -0.42, 0], p, 42)}><Dark><CubeEarth t={t} k={lerp(0.14, 1, smooth(u, 0.2, 3))} r={[0.5 - 0.15 * smooth(u, 0, 3), 0.93 + u * 0.35, 0]} s={1.02} sun={SUN} day={day} crumb={1 - smooth(u, 0.8, 2.2)} /></Dark></Stage> },
        { from: at("potato") - 0.2, place: "小さな星（小惑星）", view: (_, p) => <Stage {...cam([0.4, 0.3, 8.6], [0, 0.2, 7.4], [0, -0.42, 0], [0, -0.42, 0], p, 42)}><Potato t={t} /></Stage> },
        { from: at("you") - 0.2, place: "家の食卓", view: (u, p) => <Stage {...cam([0.4, 1.8, 6.2], [0.1, 1.7, 5.4], [0, 1.0, 0.5], [0, 1.0, 0.5], p, 42)}><Clay t={t} k={smooth(u, 0.3, 3.0)} day={day} /></Stage> },
      ],
    };
  },
});
export const Cube3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => { const tex = useTextures(["earth-blue-marble.jpg"]); return tex ? <Toy def={make(tex[0])} timeline={timeline} /> : null; };
