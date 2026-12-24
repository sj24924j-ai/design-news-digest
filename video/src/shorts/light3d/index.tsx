import type { Timeline } from "../../types";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Stage, floaty, mixV, project, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { Space, Station } from "../space3d/world";
import { Astro } from "../cube3d/world";
import { clamp01 } from "../kit";
import { lerp, smooth } from "../util";
import { AirWall, Boom, Clock, DarkLight, Globe, Laps, Morning, Proxima, Race, Return, Reunion, Runner, StarField, Start, Tint, Trail, TwoClocks } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const White: React.FC<{ o: number }> = ({ o }) => (o > 0.004 ? <div style={{ position: "absolute", inset: 0, background: "#FFF8E8", opacity: o }} /> : null);
const def: ToyDef = {
  dir: "light3d",
  rows: ["もしも*光の速さ*で", "*走れたら*？"],
  note: "※重い物は光の速さになれないので「光の99.99％」で考えています",
  build: ({ t, at }) => {
    const cR = (p: number) => cam([0.5, 1.4, 7.0], [0.2, 1.3, 6.2], [0, 0.8, 0], [0, 0.8, 0], p, 42), cA = (p: number) => cam([0.8, 1.4, 6.4], [0.4, 1.3, 5.6], [0, 0.8, 0], [0.05, 0.85, 0], p, 42), cT = (p: number) => cam([0.2, 1.1, 6.8], [0, 1.0, 6.2], [0, 0.55, 0], [0, 0.55, 0], p, 42), cC = (p: number) => cam([0, 1.3, 7.2], [0, 1.3, 6.8], [0, 0.95, 0], [0, 0.95, 0], p, 42), cP = (p: number) => cam([0.5, 1.5, 6.8], [0.2, 1.5, 6.2], [0, 1.0, 0], [0, 1.0, 0], p, 42);
    const bq = t - at("boom") - 0.45;
    return {
      title: at("limit") - 0.4, hits: [], clock: null,
      shots: [
        { from: 0, place: "いつもの商店街", view: (_, p) => <Stage {...cam([0.5, 1.5, 7.2], [0.1, 1.5, 6.2], [0, 1.0, 0], [0, 1.0, 0], p, 42)}><Start t={t} q={t - at("go") - 0.05} /></Stage> },
        { from: at("limit") - 0.2, place: "光との競走", view: (u, p) => <Stage {...cR(p)}><Race t={t} gap={lerp(0.55, 1.15, smooth(u, 0.2, 2.4))} k={0.4} /></Stage>, over: (u, p) => { const [x, y] = project(cR(p), [lerp(0.55, 1.15, smooth(u, 0.2, 2.4)), 1.3, 0]); return <Tag x={x} y={y} dx={-110} dy={-190} o={inOut(u, 0.4, 99)} color="#FFE27A">光</Tag>; } },
        { from: at("near") - 0.2, place: "光との競走", view: (u, p) => <Stage {...cam([0.2, 1.3, 6.4], [-0.1, 1.2, 5.4], [0, 0.85, 0], [-0.05, 0.88, 0], p, 42)}><Race t={t} gap={lerp(1.15, 0.62, smooth(u, 0.2, 2.0))} k={1} /></Stage>, over: (u) => { const k = smooth(u, 0.2, 2.0); return <Gauge label="光の速さの" k={0.5 + 0.4999 * k} value={`${(90 + 9.99 * k).toFixed(2)}%`} o={inOut(u, 0.1, 99)} top={330} color="#FFE27A" />; } },
        { from: at("laps") - 0.2, place: "地球のまわり（スロー）", view: (u, p) => <Globe c={cam([0, 2.0, 12.6], [0.4, 2.0, 12.0], [0, -0.75, 0], [0, -0.75, 0], p, 42)} t={t} sun={[-0.5, 0.45, 0.8]} lon={138 + u * 3} grow={0}><Laps k={7.48 * clamp01((u - 0.25) / 2.3)} /></Globe>, over: (u) => { const k = clamp01((u - 0.25) / 2.3); return <Gauge label="1秒間に" k={k} value={`${(7.5 * k).toFixed(1)}周`} o={inOut(u, 0.1, 99)} top={330} color="#FFC94A" />; } },
        { from: at("air") - 0.2, place: "いつもの道（超スロー）", view: (u, p) => <Stage {...cA(p)}><AirWall t={t} u={u} /></Stage>, over: (u, p) => { const [x, y] = project(cA(p), [0.75, 1.9, 0]); return <Tag x={x} y={y} dx={-130} dy={-150} o={inOut(u, 0.3, 99)} color="#8FD8FF">空気の粒</Tag>; } },
        { from: at("boom") - 0.2, place: "町の模型", view: (_, p) => { const s = bq > 0 ? 0.09 * Math.exp(-bq * 2.2) : 0; return <Stage {...cam([0.4 + Math.sin(t * 61) * s, 6.2 + Math.cos(t * 53) * s, 11.6], [0, 6.0, 12.6], [0, -0.1, 0], [0, 0.1, 0], p, 42)}><Boom t={t} q={bq} /></Stage>; }, over: () => <White o={bq > 0 ? Math.exp(-bq * 5) : 0} /> },
        { from: at("space") - 0.2, place: "宇宙", view: (_, p) => <Stage {...cam([0.6, 1.3, 6.6], [0.2, 1.2, 5.8], [0, 0.7, 0], [0, 0.72, 0], p, 42)}><StarField beta={0} tint={0} /><DarkLight /><Runner t={t} ry={0.75} p={[0.05, Math.sin(t * 3) * 0.05, 0]} /><group rotation={[0, -0.8, 0]}><Trail t={t} p={[-0.1, 0, 0]} len={1.8} n={12} o={0.7} /></group></Stage> },
        { from: at("stars") - 0.2, place: "走る人の見ている星空", view: (u, p) => <Stage {...cam([0.3, 2.0, 5.2], [0.1, 1.9, 4.9], [0, 1.4, -4], [0, 1.4, -4], p, 62)}><StarField beta={0.94 * smooth(u, 0.3, 2.4)} tint={0} /><DarkLight /><Runner t={t} ry={Math.PI} p={[0, 0.7, 0]} s={0.85} /></Stage> },
        { from: at("color") - 0.2, place: "走る人の見ている星空", view: (u, p) => <Stage {...cT(p)}><Tint t={t} k={smooth(u, 0.1, 1.2)} /></Stage>, over: (u) => <><Tag x={860} y={620} dx={-110} dy={-130} o={inOut(u, 0.3, 99)} color="#7FB0FF">前の星</Tag><Tag x={170} y={760} dx={20} dy={-150} o={inOut(u, 0.8, 99)} color="#FF8A7A">後ろの星</Tag></> },
        { from: at("time") - 0.2, place: "2つの時計", view: (u, p) => <Stage {...cam([0.2, 1.1, 7.4], [0, 1.1, 6.8], [0, 0.65, 0], [0, 0.65, 0], p, 42)}><TwoClocks t={t} u={u} /></Stage> },
        { from: at("year") - 0.2, place: "進み方のちがい", view: (u, p) => <Space t={t} c={cC(p)} earth={[24, -26, -110]}><TwoClocks t={t} u={u} labels /></Space>, over: (u) => { const k = clamp01((u - 0.3) / 1.8); return <><Tag x={275} y={835} dx={-60} dy={90} o={inOut(u, 0.1, 99)} color="#FF9A8A">{`あなた ${k.toFixed(1)}年`}</Tag><Tag x={805} y={835} dx={-60} dy={90} o={inOut(u, 0.3, 99)} color="#7FC8FF">{`地球 ${Math.round(70 * k)}年`}</Tag></>; } },
        { from: at("star") - 0.2, place: "いちばん近い恒星へ", view: (u, p) => <Stage {...cP(p)}><Proxima t={t} k={smooth(u, 0.2, 2.6)} /></Stage>, over: (u) => { const k = smooth(u, 0.2, 2.4); return <Gauge label="本人の時計" k={k} value={`${(3 * k).toFixed(1)}週間`} o={inOut(u, 0.1, 99)} top={330} color="#FF9A6A" />; } },
        { from: at("home") - 0.2, place: "家", view: (u, p) => <Stage {...cam([0.4, 1.5, 6.8], [0.1, 1.5, 6.0], [0, 1.0, 0], [0, 1.05, 0], p, 42)}><Return t={t} u={u} /></Stage> },
        { from: at("old") - 0.2, place: "家", view: (u, p) => <Stage {...cam([0.4, 1.7, 6.4], [0.1, 1.6, 5.3], [0, 1.0, 0], [0, 1.05, 0], p, 42)}><Reunion t={t} u={u} /></Stage> },
        { from: at("real") - 0.2, place: "宇宙ステーション", view: (_, p) => <Space t={t} c={cam([0.8, 0.8, 14.6], [0.4, 0.6, 13.2], [0, -0.2, 0], [0, -0.2, 0], p, 44)}><Station p={[3.4, 0.6, -1.6]} ry={-0.2} t={t} open={0} /></Space> },
        { from: at("iss") - 0.2, place: "宇宙ステーション", view: (_, p) => <Space t={t} c={cam([0.4, 0.8, 7.4], [0.1, 0.7, 6.6], [0, 0.45, 0], [0, 0.45, 0], p, 42)}><Station p={[3.0, 2.0, -9]} ry={-0.3} t={t} open={0} /><Astro p={[0.55, -0.45 + Math.sin(t * 1.3) * 0.05, 0]} ry={-0.2} pose={{ ...floaty(t * 0.5), rh: [-0.42, 1.62 + Math.sin(t * 6) * 0.06, 0.25], mouth: "smile" }} t={t} /><Clock p={[-0.8, 0.6 + Math.sin(t) * 0.05, 0]} r={[0, 0.2, 0.06]} s={0.52} h={10.15 + t * 0.03} c="#3E9BE0" /></Space>, over: (u) => { const k = smooth(u, 0.4, 2.0); return <Gauge label="時計のおくれ" k={k} value={`${(0.005 * k).toFixed(3)}秒`} o={inOut(u, 0.1, 99)} top={330} color="#7FD0FF" />; } },
        { from: at("you") - 0.2, place: "朝の公園", view: (_, p) => <Stage {...cam([0.3, 1.4, 7.0], [0, 1.4, 6.0], [0, 0.95, 0], [0, 0.98, 0], p, 42)}><Morning t={t} /></Stage> },
      ],
    };
  },
};
export const Light3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
