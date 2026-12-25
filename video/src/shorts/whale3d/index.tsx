import type { Timeline } from "../../types";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Stage, mixV, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { smooth } from "../util";
import { Amber, Beaks, Bye, Click, Four, Hook, Meet, Narrow, NoAir, Plunge, Spit, Squeeze, Tale, Teeth, Throat } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov = 46) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const IN = "マッコウクジラの中（想像図）";
const def: ToyDef = {
  dir: "whale3d",
  rows: ["もしも泳いでいて", "*クジラに飲みこまれたら*？"],
  note: "※特別な装備があると仮定した想像です",
  build: ({ t, at }) => {
    const S = (c: string) => at(c) - 0.2, g = at("go");
    return {
      title: at("hump") - 0.5, hits: [g + 1.2], flash: [], clock: null,
      shots: [
        { from: 0, place: "海の中", view: (_, p) => <Stage {...cam([0.2, 0.7, 8.4], [0.1, 0.6, 7.6], [0, 0.5, 0], [0, 0.45, 0], p, 48)}><Hook t={t} k={smooth(t, 0.2, g + 1.6)} /></Stage> },
        { from: S("hump"), place: "ザトウクジラの口の中（想像図）", view: (u, p) => <Stage {...cam([0.3, 1.2, 6.2], [0.2, 1.2, 5.7], [0, 0.75, 0], [0, 0.75, 0], p, 50)}><Narrow t={t} u={u} /></Stage>, over: (u) => <Tag x={540} y={745} dx={250} dy={-190} o={inOut(u, 0.2, 99)}>せまい のど</Tag> },
        { from: S("man"), place: "アメリカの海（再現の想像図）", view: (u, p) => <Stage {...cam([0.2, 2.1, 8.2], [0.1, 2.0, 7.6], [0, 1.1, 0], [0, 1.1, 0], p, 48)}><Spit t={t} u={u} /></Stage>, over: (u) => { const k = smooth(u, 0.1, 1.0); return <Gauge label="口の中にいた時間" k={(40 / 60) * k} value={k > 0.99 ? "約30〜40秒" : `${Math.round(35 * k)}秒`} o={inOut(u, 0.1, 99)} top={330} w={640} color="#FFC23A" />; } },
        { from: S("sperm"), place: "深い海", view: (u, p) => <Stage {...cam([0.2, 0.7, 8.6], [0.1, 0.6, 8.0], [0.4, 0.0, 0], [0.4, 0.0, 0], p, 46)}><Meet t={t} u={u} /></Stage>, over: (u) => <><Tag x={380} y={730} dx={-60} dy={-230} o={inOut(u, 0.3, 99)}>マッコウクジラ</Tag><Tag x={740} y={920} dx={60} dy={190} o={inOut(u, 1.4, 99)} color="#FF9A8A">イカ</Tag></> },
        { from: S("teeth"), place: "口もと", view: (_, p) => <Stage {...cam([-0.3, 0.2, 7.6], [-0.2, 0.1, 6.9], [0, -0.1, 0], [0, -0.1, 0], p, 46)}><Teeth t={t} /></Stage>, over: (u) => { const k = smooth(u, 0.2, 1.8); return <Gauge label="下あごの歯" k={k} value={k > 0.99 ? "最大52本" : `${Math.round(52 * k)}本`} o={inOut(u, 0.1, 99)} top={330} color="#FFF0C0" />; } },
        { from: S("throat"), place: "のど（想像図）", view: (u, p) => <Stage {...cam([0.2, 0.5, 6.0], [0.1, 0.4, 5.4], [0, -0.35, 0], [0, -0.35, 0], p, 52)}><Throat t={t} u={u} /></Stage> },
        { from: S("air"), place: IN, view: (u, p) => <Stage {...cam([0.3, 1.1, 6.4], [0.2, 1.05, 5.4], [0, 0.45, 0], [0, 0.45, 0], p, 46)}><NoAir t={t} u={u} /></Stage>, over: (u) => { const k = 1 - smooth(u, 0.5, 1.9); return <Gauge label="吸える空気" k={k} value={k < 0.02 ? "なし" : `${Math.round(100 * k)}%`} o={inOut(u, 0.1, 99)} top={330} color={k < 0.4 ? "#FF7A6A" : "#7FE9FF"} />; } },
        { from: S("four"), place: "体のしくみ（模型）", view: (_, p) => <Stage {...cam([0.2, 1.0, 9.0], [0.1, 0.9, 8.2], [0, 0.1, 0], [0, 0.1, 0], p, 46)}><Four t={t} k={smooth(t - S("four"), 0.3, 2.2) * 4} /></Stage>, over: (u) => { const k = smooth(u, 0.3, 2.2) * 4; return <Gauge label="胃の数" k={k / 4} value={`${Math.min(4, Math.floor(k + 0.05))}つ`} o={inOut(u, 0.1, 99)} top={330} color="#FFC23A" />; } },
        { from: S("squeeze"), place: "1つ目の胃（想像図）", view: (_, p) => <Stage {...cam([0.3, 1.1, 6.2], [0.2, 1.05, 5.5], [0, 0.35, 0], [0, 0.35, 0], p, 46)}><Squeeze t={t} /></Stage> },
        { from: S("dive"), place: "深い海へ", view: (u, p) => { const d = 1500 * smooth(u, 0.2, 3.2); return <Stage {...cam([0.2, 0.6, 7.4], [0.1, 0.5, 6.9], [0, -0.35, 0], [0, -0.35, 0], p, 50)}><Plunge t={t} u={u} d={d * 0.45} /></Stage>; }, over: (u) => { const d = 1500 * smooth(u, 0.2, 3.2); return <Gauge label="深さ" k={d / 1500} value={`${(Math.round(d / 10) * 10).toLocaleString()}m`} o={inOut(u, 0.1, 99)} top={330} />; } },
        { from: S("click"), place: "まっ暗な深海", view: (u, p) => <Stage {...cam([0.2, 0.8, 8.4], [0.1, 0.7, 7.8], [0.35, 0.0, 0], [0.35, 0.0, 0], p, 46)}><Click t={t} u={u} /></Stage>, over: (u) => <Tag x={640} y={760} dx={150} dy={-230} o={inOut(u, 0.5, 99)} color="#8FF0FF">カチッ、という音</Tag> },
        { from: S("beak"), place: IN, view: (_, p) => <Stage {...cam([0.4, 1.5, 6.0], [0.3, 1.3, 5.2], [-0.1, 0.0, 0], [-0.1, 0.0, 0], p, 46)}><Beaks t={t} /></Stage> },
        { from: S("amber"), place: "ある日の浜辺", view: (u, p) => <Stage {...cam([0.2, 1.5, 6.4], [0.1, 1.4, 5.7], [0.05, 0.65, 0], [0.05, 0.65, 0], p, 46)}><Amber t={t} u={u} /></Stage>, over: (u) => <><Tag x={385} y={850} dx={-90} dy={200} o={inOut(u, 0.3, 99)}>竜ぜんこう</Tag><Tag x={840} y={620} dx={60} dy={-110} o={inOut(u, 1.4, 99)} color="#FFD8E8">香水</Tag></> },
        { from: S("truth"), place: "昔のうわさ話", view: (u, p) => <Stage {...cam([0.2, 2.1, 5.7], [0.2, 2.0, 5.0], [0.05, 0.85, 0], [0.05, 0.85, 0], p, 46)}><Tale t={t} u={u} /></Stage> },
        { from: S("you"), place: "海の上", view: (_, p) => <Stage {...cam([0.3, 2.0, 9.0], [0.3, 2.2, 9.8], [0.3, 0.75, 0], [0.3, 0.8, 0], p, 46)}><Bye t={t} /></Stage> },
      ],
    };
  },
};
export const Whale3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
