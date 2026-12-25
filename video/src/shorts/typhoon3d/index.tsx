import type { Timeline } from "../../types";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Stage, mixV, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { lerp, smooth } from "../util";
import { Above, Birds, Brace, Calm, Float, Gale, Height, High, Pass, Rise, Rough, Sink, Sizes, Stay, Survey } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov = 46) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const def: ToyDef = {
  dir: "typhoon3d",
  rows: ["もしも*台風の目*に", "*入れたら*？"],
  note: "※目の様子は台風によって違います",
  build: ({ t, at }) => {
    const S = (c: string) => at(c) - 0.2, still = 1.25;
    return {
      title: at("wall") - 0.5, hits: [at("back") + 0.4], flash: [S("calm") + still], clock: null,
      shots: [
        { from: 0, place: "台風の上空（想像図）", view: (_, p) => <Stage {...cam([0, 9.4, 7.2], [0, 8.8, 6.6], [0, -3, -1.5], [0, -3, -1.5], p, 50)}><High t={t} k={p} /><Float t={t} p={[-0.8, 2.62 - p * 0.3, 3.0]} s={0.9} ry={0.1} tip={-0.62} /></Stage> },
        { from: S("wall"), place: "目の手前", view: (_, p) => { const s = 0.03; return <Stage pos={mixV([0.2 + Math.sin(t * 31) * s, 1.4 + Math.cos(t * 37) * s, 7.2], [0.1 + Math.sin(t * 31) * s, 1.35 + Math.cos(t * 37) * s, 6.3], p)} look={[0, 0.95, 0]} fov={46}><Gale t={t}><Brace t={t} p={[0.42, 0, 1.2]} /></Gale></Stage>; } },
        { from: S("calm"), place: "目の中", view: (u, p) => <Stage {...cam([0.1, 1.35, 6.3], [0, 1.3, 7.0], [0, 0.95, 0], [0, 1.2, 0], p, 46)}><Calm t={t} u={u} at={still} /></Stage> },
        { from: S("sky"), place: "目の中", view: (_, p) => <Stage {...cam([0.2, 0.1, 4.6], [0.1, 0.0, 4.6], [0.1, 6.6, 1.0], [0.0, 6.9, 1.0], p, 74)}><Above t={t} /></Stage> },
        { from: S("tower"), place: "台風の目（断面の模型）", view: (u, p) => <Stage {...cam([0.4, 3.6, 12.6], [0.2, 3.2, 11.6], [0, 1.6, 0], [0, 1.6, 0], p)}><Height t={t} k={smooth(u, 0.3, 1.7)} /></Stage>, over: (u) => <><Tag x={300} y={640} dx={-20} dy={-130} o={inOut(u, 1.4, 99)} color="#FFE27A">10km以上</Tag><Tag x={560} y={960} dx={190} dy={-120} o={inOut(u, 0.4, 99)}>富士山</Tag></> },
        { from: S("why"), place: "台風の目（断面の模型）", view: (_, p) => <Stage {...cam([-0.6, 3.0, 11.6], [-0.3, 3.2, 10.9], [0, 1.6, 0], [0, 1.6, 0], p)}><Sink t={t} /></Stage>, over: (u) => <Tag x={560} y={700} dx={0} dy={-190} o={inOut(u, 0.5, 99)} color="#FFC27A">下りる空気</Tag> },
        { from: S("warm"), place: "台風の目（断面の模型）", view: (u, p) => <Stage {...cam([0.6, 3.4, 11.0], [0.3, 3.4, 10.2], [0, 1.8, 0], [0, 1.8, 0], p)}><Sink t={t} warm={smooth(u, 0.2, 1.4)} /></Stage>, over: (u) => { const k = smooth(u, 0.2, 1.6); return <Gauge label="まわりとの差" k={k} value={k > 0.99 ? "+10℃以上" : `+${Math.round(10 * k)}℃`} o={inOut(u, 0.1, 99)} top={330} w={560} color="#FFF0A8" />; } },
        { from: S("size"), place: "目の大きさくらべ（模型）", view: (u, p) => <Stage {...cam([0.1, 8.4, 7.4], [0, 8.8, 7.6], [0, -0.7, 0.1], [0, -0.7, 0.1], p)}><Sizes t={t} k={smooth(u, 0.9, 1.9)} /></Stage>, over: (u) => <><Tag x={370} y={560} dx={250} dy={-60} o={inOut(u, 0.4, 99)}>目 20km</Tag><Tag x={600} y={880} dx={220} dy={220} o={inOut(u, 2.1, 99)} color="#FFE27A">目 200km</Tag></> },
        { from: S("bird"), place: "目の中", view: (_, p) => <Stage {...cam([0.2, 1.9, 8.2], [0.1, 1.9, 7.6], [0, 1.2, 0], [0, 1.3, 0], p, 50)}><Birds t={t} /></Stage> },
        { from: S("sea"), place: "目の中の海", view: (_, p) => <Stage {...cam([0.3, 2.3, 7.8], [0.1, 2.0, 7.2], [0, 0.55, 0], [0, 0.55, 0], p, 48)}><Rough t={t} /></Stage> },
        { from: S("rise"), place: "目の中の海（説明の模型）", view: (u, p) => <Stage {...cam([0.4, 1.7, 10.2], [0.3, 1.6, 9.7], [0.1, 0.66, 3], [0.1, 0.66, 3], p, 42)}><Rise t={t} k={smooth(u, 0.4, 1.9)} /></Stage>, over: (u) => { const k = smooth(u, 0.4, 1.9); return <Gauge label="海面の高さ" k={k} value={k > 0.99 ? "約+50cm" : `+${Math.round(50 * k)}cm`} o={inOut(u, 0.1, 99)} top={330} />; } },
        { from: S("plane"), place: "台風の目の上空（再現の想像図）", view: (u, p) => <Stage {...cam([0.4, 8.0, 8.4], [0.2, 7.8, 7.8], [0, -3.2, -3.6], [0, -3.2, -3.6], p, 50)}><Survey t={t} u={u} /></Stage> },
        { from: S("clock"), place: "目が通りすぎる（模型）", view: (u, p) => <Stage {...cam([0.2, 6.6, 7.2], [0.1, 6.2, 6.8], [0, -0.6, 0], [0, -0.6, 0], p)}><Pass t={t} x={lerp(-1.05, 1.05, smooth(u, 0.0, 2.6))} /></Stage>, over: (u) => { const k = smooth(u, 0.1, 1.8); return <Gauge label="静かな時間" k={k} value={k > 0.99 ? "約1時間" : `${Math.round(60 * k)}分`} o={inOut(u, 0.1, 99)} top={330} color="#FFC23A" />; } },
        { from: S("back"), place: "目を出たあと", view: (_, p) => { const s = 0.035; return <Stage pos={mixV([-0.1 + Math.sin(t * 31) * s, 1.35 + Math.cos(t * 37) * s, 6.4], [-0.1 + Math.sin(t * 31) * s, 1.4 + Math.cos(t * 37) * s, 7.2], p)} look={[0, 0.95, 0]} fov={46}><Gale t={t} dir={-1}><Brace t={t} dir={-1} p={[-0.42, 0, 1.2]} /></Gale></Stage>; }, over: (u) => <Tag x={640} y={560} dx={-130} dy={-60} o={inOut(u, 0.8, 99)} color="#FFB09A">← さっきと逆</Tag> },
        { from: S("stay"), place: "家の中", view: (_, p) => <Stage {...cam([0.2, 1.6, 6.8], [0.1, 1.5, 6.0], [0.05, 1.0, 0], [0.05, 1.0, 0], p, 46)}><Stay t={t} /></Stage> },
        { from: S("you"), place: "台風の上空（想像図）", view: (_, p) => <Stage {...cam([0, 8.8, 6.6], [0, 10.0, 7.8], [0, -3.4, -1.5], [0, -3.4, -1.5], p, 50)}><High t={t} k={1 - p} /><Float t={t} p={[-0.8, 3.0 + p * 0.4, 2.6]} s={0.86} ry={0.1} tip={-0.62} /></Stage> },
      ],
    };
  },
};
export const Typhoon3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
