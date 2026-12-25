import type * as THREE from "three";
import type { Timeline } from "../../types";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { EARTH_TEX } from "../../toy/globe";
import { inSky } from "../../toy/jupiter";
import { Halo, Stage, mixV, project, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { useTextures } from "../moon/globe";
import { clamp01 } from "../kit";
import { ease, smooth } from "../util";
import { Bulge, Eclipse, Erupt, Flood, HillNight, IoShot, Orbit, Ray, Read, Scope, Tonight, orbit } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const make = (tex: THREE.Texture[]): ToyDef => ({
  dir: "jupiter3d",
  rows: ["もしも*月の場所*に", "*木星があったら*？"],
  note: "※空の木星の大きさは、計算した見かけの大きさに合わせています",
  build: ({ t, at }) => {
    const hill = (p: number) => cam([0, 1.5, 8.4], [0, 1.45, 7.6], [0, 2.05, 0], [0, 2.0, 0], p, 48), cO = (p: number) => cam([0, 5.0, 8.6], [0, 4.4, 8.6], [0, -0.35, 0], [0, -0.35, 0], p, 42), cI = (p: number) => cam([0, 0.4, 7.6], [0, 0.3, 6.8], [0.1, -0.4, 0], [0.1, -0.35, 0], p, 42), cPl = (p: number) => cam([0, 0.6, 8.0], [0, 0.6, 7.2], [0, -0.35, 0], [0, -0.3, 0], p, 42), cF = (p: number) => cam([0, 4.6, 12.0], [0, 4.2, 11.2], [0, 1.5, 0], [0, 1.5, 0], p, 42);
    return {
      title: at("size") - 0.5, hits: [], clock: null,
      shots: [
        { from: 0, place: "いつもの夜空", view: (_, p) => { const c = hill(p), q = t - at("go") - 0.15; return <Stage {...c}><HillNight t={t} tex={tex} k={ease(q, 0, 0.8)} eye={c.pos} />{q > -0.1 && q < 0.6 ? <Halo p={inSky(c.pos, 0, 13.5, 1, 290).p} s={240 * Math.max(0.1, 1 - Math.abs(q - 0.15) * 1.6)} c="#FFF3D8" o={Math.max(0, 1 - Math.abs(q - 0.15) * 2.2)} /> : null}</Stage>; } },
        { from: at("size") - 0.2, place: "大きさくらべ", view: (_, p) => { const c = hill(p); return <Stage {...c}><HillNight t={t} tex={tex} k={1} eye={c.pos} both pose="hand" /></Stage>; }, over: (u, p) => { const c = hill(p), [x, y] = project(c, inSky(c.pos, -10.5, 6, 0.5, 300).p); return <Tag x={x} y={y} dx={10} dy={-170} o={inOut(u, 0.3, 99)}>いつもの月</Tag>; } },
        { from: at("bright") - 0.2, place: "真夜中の公園", view: (_, p) => { const c = cam([0.3, 1.4, 6.8], [0, 1.4, 6.0], [0, 1.25, 0], [0, 1.25, 0], p, 48); return <Stage {...c}><Read t={t} eye={c.pos} /></Stage>; } },
        { from: at("dark") - 0.2, place: "昼の丘", view: (u, p) => { const c = hill(p); return <Stage {...c}><Eclipse t={t} k={smooth(u, 0.1, 2.9)} eye={c.pos} /></Stage>; } },
        { from: at("orbit") - 0.2, place: "宇宙から見た模型", view: (u, p) => <Stage {...cO(p)}><Orbit t={t} tex={tex} a={-0.9 + u * 0.75} /></Stage>, over: (u, p) => { const [x, y] = project(cO(p), orbit(-0.9 + u * 0.75)); return <Tag x={x} y={y} dx={x > 540 ? -230 : 60} dy={-150} o={inOut(u, 0.2, 99)} color="#7FC8FF">地球</Tag>; } },
        { from: at("pull") - 0.2, place: "引っぱられる海（模型）", view: (u, p) => <Stage {...cam([0, 0.3, 7.6], [0, 0.3, 6.9], [0, -0.05, 0], [0, -0.05, 0], p, 42)}><Bulge t={t} tex={tex} k={smooth(u, 0.3, 2.4)} /></Stage>, over: (u) => { const k = smooth(u, 0.3, 2.2); return <Gauge label="海を引く力" k={k} value={`${Math.round(1 + 2.5 * k * k * 10000 - (k > 0.999 ? 1 : 0)).toLocaleString()}倍`} o={inOut(u, 0.1, 99)} top={330} color="#7FD0FF" />; } },
        { from: at("wave") - 0.2, place: "海沿いの町（模型）", view: (u, p) => { const c = cF(p); return <Stage {...c} fog={["#C9C9D0", 18, 60]}><Flood t={t} u={u} eye={c.pos} /></Stage>; } },
        { from: at("volcano") - 0.2, place: "世界中の火山", view: (u, p) => { const c = cam([0.2, 1.8, 7.6], [0, 1.7, 6.6], [0, 1.9, 0], [0, 1.9, 0], p, 48); return <Stage {...c} fog={["#8A4A34", 16, 80]}><Erupt t={t} u={u} eye={c.pos} /></Stage>; } },
        { from: at("io") - 0.2, place: "木星のそば", view: (u, p) => <Stage {...cI(p)}><IoShot t={t} mode="who" u={u} /></Stage> },
        { from: at("name") - 0.2, place: "木星のそば", view: (u, p) => <Stage {...cI(1)}><IoShot t={t} mode="name" u={u} /></Stage>, over: (u) => { const [x, y] = project(cI(1), [0.75, 0.55, 0.4]); return <Tag x={x} y={y} dx={20} dy={-190} o={inOut(u, 0.2, 99)} color="#FFE27A">イオ</Tag>; } },
        { from: at("plume") - 0.2, place: "イオの火山", view: (u, p) => <Stage {...cPl(p)}><IoShot t={t} mode="plume" u={u} /></Stage>, over: (u, p) => { const [x, y] = project(cPl(p), [-0.4, 0.95, 0]); return <Tag x={x} y={y} dx={150} dy={-140} o={inOut(u, 0.4, 99)} color="#FFB347">高さ 数百km</Tag>; } },
        { from: at("ray") - 0.2, place: "イオの地面", view: (u, p) => { const c = cam([0.3, 1.4, 6.8], [0, 1.4, 6.0], [0, 1.2, 0], [0, 1.2, 0], p, 46); return <Stage {...c}><Ray t={t} u={u} eye={c.pos} /></Stage>; }, over: (u) => <Gauge label="放射線" k={smooth(u, 0.1, 1.2) * (0.97 + 0.03 * Math.sin(t * 17))} value="危険" o={inOut(u, 0.1, 99)} top={330} color="#B6FF6A" /> },
        { from: at("far") - 0.2, place: "本当の夜空", view: (_, p) => { const c = hill(p); return <Stage {...c}><Scope t={t} eye={c.pos} /></Stage>; }, over: (u, p) => { const c = hill(p), [x, y] = project(c, inSky(c.pos, 4, 15, 0.4).p); return <Tag x={x} y={y} dx={-230} dy={-90} o={inOut(u, 0.4, 99)} color="#FFE0B0">本物の木星</Tag>; } },
        { from: at("you") - 0.2, place: "今夜の丘", view: (_, p) => { const c = cam([0, 1.5, 7.6], [0, 1.45, 8.8], [0, 2.0, 0], [0, 2.2, 0], p, 48); return <Stage {...c}><Tonight t={t} tex={tex} eye={c.pos} /></Stage>; } },
      ],
    };
  },
});
export const Jupiter3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => { const tex = useTextures([...EARTH_TEX, "moon_color.jpg", "moon_bump.jpg"]); return tex ? <Toy def={make(tex)} timeline={timeline} /> : null; };
void clamp01;
