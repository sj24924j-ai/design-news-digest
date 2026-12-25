import type { Timeline } from "../../types";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Stage, mixV, project, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { smooth } from "../util";
import { Clothes, Dusk, EyeCut, FILM, Frog, Meal, Mouse, Rain, Rainbow, Road, TwoFilms, Vanish, grope, think } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const def: ToyDef = {
  dir: "invisible3d",
  rows: ["もしも*透明人間*に", "*なれたら*？"],
  note: "※うすい線は、見えない体の目じるしです",
  build: ({ t, at }) => {
    const eye = (p: number) => cam([0.2, 0, 11.0], [0, 0, 10.2], [0, -1.15, 0], [0, -1.1, 0], p, 42);
    return {
      title: at("wear") - 0.4, hits: [], clock: null,
      shots: [
        { from: 0, place: "いつもの商店街", view: (_, p) => <Stage {...cam([0.6, 1.5, 7.2], [0.1, 1.35, 5.7], [0, 0.95, 0], [0, 0.9, 0], p, 42)}><Vanish t={t} q={t - at("go") - 0.25} /></Stage> },
        { from: at("wear") - 0.2, place: "いつもの商店街", view: (u, p) => <Stage {...cam([-0.6, 1.4, 6.8], [-0.1, 1.3, 6.0], [0, 0.8, 0], [0, 0.75, 0], p, 42)}><Clothes t={t} u={u} /></Stage> },
        { from: at("meal") - 0.2, place: "食卓", view: (u, p) => <Stage {...cam([0.5, 1.75, 6.2], [0.25, 1.6, 5.2], [0, 0.98, 0.4], [0.05, 0.98, 0.4], p, 42)}><Meal t={t} u={u} /></Stage> },
        { from: at("rain") - 0.2, place: "雨の道", view: (u, p) => <Stage {...cam([0.7, 1.5, 6.6], [0.3, 1.4, 5.7], [0, 0.85, 0], [0, 0.82, 0], p, 42)} fog={["#AFC0CC", 12, 46]}><Rain t={t} u={u} /></Stage> },
        { from: at("road") - 0.2, place: "横断歩道", view: (u, p) => <Stage {...cam([1.6, 2.1, 9.6], [0.8, 1.9, 8.6], [0, 0.7, 0], [0, 0.65, 0], p, 42)}><Road t={t} u={u} /></Stage> },
        { from: at("but") - 0.2, place: "夕方の公園", view: (_, p) => <Stage {...cam([0.6, 1.5, 5.6], [0.2, 1.5, 4.4], [0, 1.0, 0], [0, 1.1, 0], p, 42)}><Dusk t={t} k={0} pose={think(t)} /></Stage> },
        { from: at("dark") - 0.2, place: "見えない世界", view: (u, p) => <Stage {...cam([0.2, 1.5, 4.6], [0, 1.4, 6.0], [0, 1.05, 0], [0, 0.85, 0], p, 42)}><Dusk t={t} k={smooth(u, 0.15, 1.0)} pose={grope(t)} /></Stage> },
        { from: at("retina") - 0.2, place: "目の断面（模型）", view: (u, p) => <Stage {...eye(p)}><EyeCut t={t} u={u} /></Stage>, over: (u, p) => { const [x, y] = project(eye(p), FILM); return <Tag x={x} y={y} dx={-120} dy={-330} o={inOut(u, 1.1, 99)} color="#FF9A5A">光を受け止める膜</Tag>; } },
        { from: at("pass") - 0.2, place: "目の断面（模型）", view: (u, p) => <Stage {...eye(1 - p)}><EyeCut t={t} u={u} clear /></Stage>, over: (u, p) => { const [x, y] = project(eye(1 - p), FILM); return <Tag x={x} y={y} dx={-120} dy={-330} o={inOut(u, 0.5, 99)} color="#CFF3FF">透明な膜</Tag>; } },
        { from: at("two") - 0.2, place: "いつもの商店街", view: (u, p) => <Stage {...cam([0.2, 1.6, 6.6], [0.1, 1.6, 5.0], [0, 0.9, 0], [0, 1.0, 0], p, 42)}><TwoFilms t={t} u={u} /></Stage> },
        { from: at("frog") - 0.2, place: "中南米の森", view: (_, p) => <Stage {...cam([1.2, 1.9, 7.6], [0.5, 1.8, 6.6], [0, -0.6, 0], [0, -0.6, 0], p, 42)}><Frog t={t} sleep={0} /></Stage> },
        { from: at("blood") - 0.2, place: "中南米の森", view: (u, p) => <Stage {...cam([-0.8, 2.3, 6.6], [-0.3, 2.2, 6.0], [0, -0.75, 0], [0, -0.75, 0], p, 42)}><Frog t={t} sleep={smooth(u, 0.4, 2.6)} /></Stage>, over: (u) => <Gauge label="体をめぐる赤い血" k={1 - 0.9 * smooth(u, 0.4, 2.6)} value={`${Math.round(100 - 90 * smooth(u, 0.4, 2.6))}%`} o={inOut(u, 0.1, 99)} top={330} color="#FF6A6A" /> },
        { from: at("mouse") - 0.2, place: "アメリカの研究室", view: (u, p) => <Stage {...cam([0.9, 2.0, 7.0], [0.5, 1.8, 5.9], [0.1, 0.2, 0], [0.1, 0.25, 0], p, 42)}><Mouse t={t} u={u} /></Stage> },
        { from: at("you") - 0.2, place: "雨あがりの丘", view: (u, p) => <Stage {...cam([0.3, 1.4, 6.4], [0.1, 1.6, 7.8], [0, 1.3, 0], [0, 1.6, 0], p, 52)}><Rainbow t={t} k={smooth(u, 0.3, 1.8)} /></Stage> },
      ],
    };
  },
};
export const Invisible3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
