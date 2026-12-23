import type { Timeline } from "../../types";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Stage, mixV, project, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { ease, lerp, smooth } from "../util";
import { Count, Cup, Dive, Finger, FishZone, Glow, Landing, Night, RedGone, Scuba, Shrimps, Surface, Tank, Trash, Trench, Twilight } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

const def: ToyDef = {
  dir: "deep3d",
  rows: ["もしも深海の", "*いちばん底*まで沈んだら？"],
  note: "※こわれない特別な潜水艇で、もぐるとします",
  build: ({ t, at }) => {
    const K: [number, number][] = [[at("sink") + 0.5, 0], [at("red") - 0.2, 5], [at("red") + 2.2, 10], [at("twilight") - 0.2, 60], [at("twilight") + 1.6, 200], [at("scuba") - 0.2, 280], [at("scuba") + 1.4, 332], [at("scuba") + 3.2, 332], [at("night") + 0.6, 1000], [at("glow"), 1100], [at("fuji") - 0.2, 2400], [at("fuji") + 1.6, 4000], [at("cup"), 4600], [at("fish") - 0.2, 7600], [at("fish") + 1.4, 8336], [at("fish") + 4.2, 8336], [at("everest"), 9200], [at("floor") - 0.2, 10500], [at("floor") + 1.75, 10920]];
    let d = 0; for (let i = 0; i < K.length; i++) { if (t >= K[i][0]) d = i + 1 < K.length ? lerp(K[i][1], K[i + 1][1], ease(t, K[i][0], K[i + 1][0] - K[i][0])) : K[i][1]; }
    const land = at("floor") + 1.75, atm = 1 + d / 10, gauge = (o: number) => <Gauge label="水圧" k={Math.min(1, atm / 1093)} value={`${atm > 999 ? "約1100" : atm > 100 ? `約${Math.round(atm / 10) * 10}` : Math.round(atm)}気圧`} o={o} top={500} color="#FF9A5A" />;
    const scC = (p: number) => cam([0.7, 1.7, 13], [0.4, 1.6, 12], [-0.1, 1.0, 0], [-0.1, 1.0, 0], p, 42), fuC = (p: number) => cam([-2.4, 0.4, 24], [-2.7, -0.4, 22], [-2.9, -2.1, 0], [-2.9, -2.4, 0], ease(p, 0, 0.9), 42), evC = (p: number) => cam([2.2, -1, 36], [1.6, -1.6, 34], [0.6, -7.4, 0], [0.6, -7.4, 0], p, 42), cnC = (p: number) => cam([1.6, 7.4, 15], [0.8, 7.8, 15.8], [0, -1.0, -1], [0, -1.0, -1], p, 40);
    return {
      title: at("red") - 0.45, hits: [land],
      clock: t >= at("sink") + 0.1 && t < at("few") - 0.25 ? { label: "深さ", value: fmt(d), unit: "m" } : null,
      shots: [
        { from: 0, place: "太平洋の海の上", view: (u, p) => <Stage {...cam([2.4, 2.4, 13], [1.6, 1.9, 11.5], [0, 1.0, 0], [0, 0.9, 0], p, 42)}><Surface t={t} y={lerp(1.0, 0.2, smooth(u, 0.8, 3.3))} /></Stage> },
        { from: at("sink") - 0.05, place: "海の中", view: (u, p) => <Stage {...cam([1.6, 0.8, 13.5], [1.0, 0.4, 13], [0, 2.4, 0], [0, 1.4, 0], p, 44)}><Dive t={t} u={u} /></Stage> },
        { from: at("red") - 0.2, place: "日の当たる海", view: (u, p) => <Stage {...cam([0.4, 0.6, 11.5], [0, 0.5, 10.6], [0, -0.75, 0], [0, -0.75, 0], p, 46)}><RedGone t={t} d={Math.max(12, d * 0.7)} k={smooth(u, 0.7, 2.3)} /></Stage> },
        { from: at("twilight") - 0.2, place: "うす暗い海", view: (u, p) => <Stage {...cam([1.6, -0.6, 15], [0.8, -1.0, 14], [0, 0.5, 0], [0, 0.7, 0], p, 48)}><Twilight t={t} u={u} d={Math.max(150, d)} /></Stage> },
        { from: at("scuba") - 0.2, place: "人の記録の深さ", view: (_, p) => <Stage {...scC(p)}><Scuba t={t} d={d + 120} /></Stage>,
          over: (u, p) => { const [x, y] = project(scC(p), [-1.2, 1.35, 1.2]); return <Tag x={x} y={y} dx={330} dy={-215} o={inOut(u, 0.8, 99)} color="#FFC23A">人の最深 332m</Tag>; } },
        { from: at("night") - 0.2, place: "真っ暗な海", view: (u, p) => <Stage {...cam([-1.6, 1.4, 14], [-0.6, 1.2, 11.8], [0, 1.0, 0], [0, 0.8, 0], p, 42)}><Night t={t} d={d} k={smooth(u, 0.75, 1.0) * (u > 0.85 && u < 0.95 ? 0.3 : 1)} /></Stage> },
        { from: at("glow") - 0.2, place: "真っ暗な海", view: (_, p) => <Stage {...cam([0.8, 1.5, 11.5], [-0.2, 1.4, 10], [0, 0.8, 0], [0, 0.9, 0], p, 46)}><Glow t={t} d={1200} /></Stage> },
        { from: at("fuji") - 0.2, place: "海の断面（模型）", view: (u, p) => <Stage {...fuC(p)}><Tank t={t} fuji={smooth(u, 0.1, 1.2)} sub={d / 1000} /></Stage>,
          over: (u, p) => { const [x, y] = project(fuC(p), [-3.5, -0.5, 0.3]), [a, b] = project(fuC(p), [-1.3, -4, 2.5]); return <><Tag x={x} y={y} dx={150} dy={-150} o={inOut(u, 1.2, 99)} color="#fff">富士山 3776m</Tag><Tag x={a} y={b} dx={120} dy={-150} o={inOut(u, 1.6, 99)} color="#FFC23A">4000m</Tag></>; } },
        { from: at("cup") - 0.2, place: "潜水艇の外", view: (u, p) => <Stage {...cam([0.8, 1.0, 12.5], [0.3, 0.6, 10.6], [0, -0.1, 0], [0, -0.25, 0], p, 42)}><Cup t={t} d={d} k={smooth(u, 0.6, 2.7)} /></Stage>, over: (u) => gauge(inOut(u, 0.1, 99)) },
        { from: at("fish") - 0.2, place: "魚がいる、いちばん深い所", view: (u, p) => <Stage {...cam([0.6, 0.7, 13], [0, 0.4, 11.4], [0, -0.1, 0], [0, -0.3, 0], p, 42)}><FishZone t={t} u={u} d={d} /></Stage>, over: (u) => gauge(inOut(u, 0.1, 99)) },
        { from: at("everest") - 0.2, place: "海の断面（模型）", view: (u, p) => <Stage {...evC(p)}><Tank t={t} fuji={1} ever={smooth(u, 0.05, 1.3)} sub={d / 1000} /></Stage>,
          over: (u, p) => { const [x, y] = project(evC(p), [1.5, -5, 1.2]), [a, b] = project(evC(p), [2.4, -1.05, 2.4]); return <><Tag x={x} y={y} dx={-250} dy={-60} o={inOut(u, 1.3, 99)} color="#fff">エベレスト 8849m</Tag><Tag x={a} y={b} dx={70} dy={-150} o={inOut(u, 1.9, 99)} color="#FFC23A">あと約2000m</Tag></>; } },
        { from: at("floor") - 0.2, place: "マリアナ海溝の底", view: (_, p) => <Stage {...cam([2.6, 4.2, 16], [1.6, 3.0, 13.2], [0, 3.0, 0], [0, 2.4, 0], ease(p, 0, 0.8), 42)}><Landing t={t} q={t - land} d={d} /></Stage>, over: (u) => gauge(inOut(u, 0.1, 99)) },
        { from: at("ton") - 0.2, place: "指先にかかる力", view: (_, p) => <Stage {...cam([1.6, 3.0, 13.5], [0.8, 2.6, 12], [-0.2, 2.2, 0], [-0.2, 2.1, 0], p, 42)}><Finger t={t} k={ease(t, at("ton") + 0.4, 0.75)} /></Stage> },
        { from: at("shrimp") - 0.2, place: "マリアナ海溝の底", view: (_, p) => <Stage {...cam([-1.0, 2.2, 11.6], [0, 1.9, 9.8], [0, 0.9, 0], [0, 0.65, 0], p, 42)}><Shrimps t={t} d={d} /></Stage> },
        { from: at("trash") - 0.2, place: "マリアナ海溝の底", view: (_, p) => <Stage {...cam([0.9, 2.2, 11.4], [0, 2.0, 10], [0, 0.9, 0], [0, 0.7, 0], p, 42)}><Trash t={t} d={d} /></Stage> },
        { from: at("few") - 0.2, place: "人の数くらべ", view: (u, p) => <Stage {...cnC(p)}><Count t={t} k={smooth(u, 0.1, 1.9)} /></Stage>,
          over: (u, p) => { const [x, y] = project(cnC(p), [-1.6, 1.4, -1.0]), [a, b] = project(cnC(p), [1.6, -0.75, 1.0]); return <><Tag x={x} y={y} dx={170} dy={80} o={inOut(u, 0.7, 99)} color="#CFE0FF">宇宙へ 600人以上</Tag><Tag x={a} y={b} dx={-170} dy={-90} o={inOut(u, 1.7, 99)} color="#FFC23A">海の底へ 27人（2022年まで）</Tag></>; } },
        { from: at("you") - 0.2, place: "海溝の底から", view: (_, p) => { const q = smooth(p, 0, 1); return <Stage {...cam([1.4, 2.2, 10], [0, 8, 46], [0, 1.0, 0], [0, 9, 0], q, 46)}><Trench t={t} d={10900} p={q} /></Stage>; } },
      ],
    };
  },
};
export const Deep3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
