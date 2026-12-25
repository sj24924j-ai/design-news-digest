import type { Timeline } from "../../types";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Stage, mixV, project, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { Store } from "../blackout3d/world";
import { clamp01 } from "../kit";
import { lerp, smooth } from "../util";
import { Dim, Edo, FUJI, Grains, Hill, Melt, Model, Pile, Pole, Rail, Ready, Shelf, Stuck, TOKYO, Watch } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const def: ToyDef = {
  dir: "fuji3d",
  rows: ["もしも*富士山*が", "*噴火したら*？"],
  note: "※江戸時代の噴火と同じ規模を考えた、国の想定をもとにしています",
  build: ({ t, at }) => {
    const cM = (p: number) => cam([0.6, 7.6, 9.4], [0.2, 7.0, 8.6], [0, -0.8, -2.0], [0, -0.8, -2.1], p, 42), cG = (p: number) => cam([0, 0, 8.4], [0, 0, 7.2], [0, -0.5, 0], [0, -0.5, 0], p, 42), cW = (p: number) => cam([0.4, 1.7, 11.4], [0.1, 1.6, 10.6], [-0.1, 0.35, 0], [-0.1, 0.35, 0], p, 42), cP = (p: number) => cam([1.0, 1.5, 7.6], [0.5, 1.35, 6.8], [0.1, 0.9, 0], [0.1, 0.87, 0], p, 42);
    return {
      title: at("three") - 0.4, hits: [], clock: null,
      shots: [
        { from: 0, place: "富士山の見える丘", view: (_, p) => { const q = t - at("go") - 0.1; return <Stage {...cam([0, 1.7, 8.2], [0, 1.6, 7.4], [0, 1.9, 0], [0, 1.95, 0], p, 46)}><Hill t={t} q={Math.max(0, q * 2.4)} /></Stage>; } },
        { from: at("three") - 0.2, place: "富士山から東京を見る模型", view: (u, p) => <Stage {...cM(p)}><Model t={t} u={u} /></Stage>, over: (u, p) => { const [x, y] = project(cM(p), FUJI), [x2, y2] = project(cM(p), [TOKYO[0], TOKYO[1] + 0.3, TOKYO[2]]); return <><Gauge label="噴火からの時間" k={clamp01(u / 2.7)} value={`${(3 * clamp01(u / 2.7)).toFixed(1)}時間`} o={inOut(u, 0.1, 99)} top={330} color="#FFB347" /><Tag x={x} y={y + 60} dx={-330} dy={-60} o={inOut(u, 0.3, 99)}>富士山</Tag><Tag x={x2} y={y2} dx={230} dy={-10} o={inOut(u, 0.5, 99)} color="#FFB347">東京</Tag></>; } },
        { from: at("dark") - 0.2, place: "東京・昼の2時", view: (u, p) => <Stage {...cam([0.3, 1.5, 7.2], [0, 1.45, 6.2], [0, 0.95, 0], [0, 0.95, 0], p, 42)} fog={["#4A403A", 10, 60]}><Dim t={t} u={u} /></Stage> },
        { from: at("glass") - 0.2, place: "灰の粒を大きくした模型", view: (_, p) => <Stage {...cG(p)}><Grains t={t} /></Stage>, over: (u) => <Tag x={560} y={620} dx={-300} dy={-170} o={inOut(u, 0.4, 99)} color="#8FE0FF">とがった、ガラスの粒</Tag> },
        { from: at("train") - 0.2, place: "首都圏の線路", view: (u, p) => <Stage {...cam([3.0, 2.3, 9.6], [2.6, 2.1, 9.0], [0.3, 1.5, 0], [0.3, 1.45, 0], p, 42)} fog={["#B4B0AA", 14, 60]}><Rail t={t} u={u} /></Stage> },
        { from: at("car") - 0.2, place: "雨の住宅街", view: (_, p) => <Stage {...cW(p)} fog={["#8E9298", 12, 50]}><Stuck t={t} /></Stage>, over: (u, p) => { const [x, y] = project(cW(p), [1.25, 0.08, 1.4]); return <Tag x={x} y={y} dx={-90} dy={-420} o={inOut(u, 0.5, 99)} color="#FFB347">ぬれた灰 3cm</Tag>; } },
        { from: at("power") - 0.2, place: "電柱の上", view: (u, p) => <Stage {...cam([-1.2, 1.9, 8.0], [-0.8, 1.7, 6.8], [0, 0.35, 0], [0, 0.4, 0], p, 42)} fog={["#4E5260", 12, 46]}><Pole t={t} k={u - 1.0} /></Stage> },
        { from: at("shelf") - 0.2, place: "お店の棚", view: (u, p) => <Stage {...cam([0.2, 1.8, 8.0], [-0.1, 1.7, 7.0], [-0.15, 0.95, 0], [-0.15, 0.95, 0], p, 42)}><Store t={t} k={smooth(u, 0.1, 2.4)} /></Stage> },
        { from: at("two") - 0.2, place: "東京の都心", view: (u, p) => <Stage {...cP(p)} fog={["#A39C94", 10, 55]}><Pile t={t} h={lerp(0.004, 0.13, smooth(u, 0.3, 2.8))} /></Stage>, over: (u) => { const k = smooth(u, 0.3, 2.8); return <Gauge label={`${Math.max(1, Math.round(14 * k))}日目の灰`} k={k} value={`${Math.round(10 * k)}cm`} o={inOut(u, 0.1, 99)} top={330} color="#D8C7B0" />; } },
        { from: at("never") - 0.2, place: "日なたの庭", view: (u, p) => <Stage {...cam([0.2, 1.5, 7.4], [0, 1.4, 6.8], [0, 0.8, 0], [0, 0.8, 0], p, 42)}><Melt t={t} k={clamp01((u - 0.2) / 2.2)} /></Stage>, over: (u) => <><Tag x={250} y={1140} dx={160} dy={-360} o={inOut(u, 0.2, 99)}>雪</Tag><Tag x={800} y={800} dx={-170} dy={-250} o={inOut(u, 0.4, 99)} color="#FFB347">灰</Tag></> },
        { from: at("last") - 0.2, place: "1707年の江戸（想像図）", view: (_, p) => <Stage {...cam([0.3, 1.7, 7.2], [0, 1.6, 6.2], [0, 1.75, 0], [0, 1.8, 0], p, 42)} fog={["#7A6258", 20, 110]}><Edo t={t} /></Stage> },
        { from: at("unknown") - 0.2, place: "火山を見張る部屋（イメージ）", view: (_, p) => <Stage {...cam([0.6, 1.9, 6.6], [0.2, 1.8, 5.8], [0, 1.25, 0], [0, 1.25, 0], p, 42)}><Watch t={t} /></Stage> },
        { from: at("ready") - 0.2, place: "家の食卓", view: (u, p) => <Stage {...cam([0.4, 1.9, 7.2], [0.1, 1.8, 6.5], [0, 0.9, 0.5], [0, 0.9, 0.5], p, 42)}><Ready t={t} u={u} /></Stage> },
        { from: at("you") - 0.2, place: "家の棚", view: (u, p) => <Stage {...cam([0.2, 1.7, 7.0], [0.2, 1.65, 6.1], [0.15, 0.95, 0], [0.18, 0.95, 0], p, 42)}><Shelf t={t} u={u} /></Stage> },
      ],
    };
  },
};
export const Fuji3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
