import type { Timeline } from "../../types";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Stage, mixV, project, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { lerp, smooth } from "../util";
import { After, Arrive, Flowers, Fly, Hook, Horns, Impact, North, Now, Orion, Run, Small, Still, Stomp, Sunset } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov = 46) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const HELL = "6600万年前の北アメリカ";
const def: ToyDef = {
  dir: "dinoday3d",
  rows: ["もしも*恐竜の時代*に", "*1日だけ行けたら*？"],
  note: "※生き物の色や行動、道のりは想像です",
  build: ({ t, at }) => {
    const S = (c: string) => at(c) - 0.2, hit = at("rock") + 1.4;
    const H: [string, number][] = [["arrive", 6], ["flower", 7], ["quetz", 9.5], ["tri", 11], ["rex", 13], ["run", 13.05], ["north", 13.2], ["short", 17.6], ["orion", 20], ["small", 22]];
    const now = t < at("arrive") ? 6 : H.reduce((a, [c, h], i) => { const n = H[i + 1]; return t >= S(c) ? lerp(h, h + (n && n[1] - h < 0.3 ? 0.05 : 0.35), Math.min(1, (t - S(c)) / 3.4)) : a; }, 6);
    const hh = Math.floor(now), mm = Math.floor((now - hh) * 60), on = t >= at("arrive") - 0.2 && t < S("rock") && !(t >= S("north") && t < S("short"));
    return {
      title: at("arrive") - 0.5, hits: [at("go") + 1.1, at("rex") + 0.3, hit], flash: [hit],
      clock: on ? { label: "森の時刻", value: `${hh}:${String(mm).padStart(2, "0")}`, unit: "" } : null,
      shots: [
        { from: 0, place: "恐竜の時代（想像図）", view: (_, p) => <Stage {...cam([0.2, 1.75, 8.2], [0.1, 1.7, 7.2], [0.1, 1.55, 0], [0.15, 1.6, 0], p, 48)}><Hook t={t} k={smooth(t, at("go") + 0.1, at("go") + 1.5)} /></Stage> },
        { from: S("arrive"), place: HELL, view: (_, p) => <Stage {...cam([0.4, 5.2, 10.8], [0.1, 3.4, 9.0], [0, 0.55, -1], [0, 0.75, -1], p, 48)}><Arrive t={t} /></Stage> },
        { from: S("flower"), place: HELL, view: (u, p) => <Stage {...cam([0.5, 1.5, 4.3], [0.4, 1.35, 3.7], [0.12, 0.5, 0], [0.15, 0.55, 0], p, 46)}><Flowers t={t} u={u} /></Stage> },
        { from: S("quetz"), place: HELL, view: (u, p) => <Stage {...cam([0.3, 1.0, 7.6], [0.2, 0.9, 7.2], [0, 2.3, -4], [0, 2.2, -4], p, 56)}><Fly t={t} u={u} /></Stage>, over: (u, p) => { const [x, y] = project(cam([0.3, 1.0, 7.6], [0.2, 0.9, 7.2], [0, 2.3, -4], [0, 2.2, -4], p, 56), [lerp(3.0, -1.2, u / 3.6), 5.0, lerp(-10, -4.6, u / 3.6)]); return <Tag x={x} y={y + 20} dx={-190} dy={170} o={inOut(u, 1.2, 99)}>つばさ 約10m</Tag>; } },
        { from: S("tri"), place: HELL, view: (_, p) => <Stage {...cam([0.8, 1.8, 9.4], [0.6, 1.7, 8.6], [0.15, 1.45, 0], [0.15, 1.45, 0], p, 46)}><Horns t={t} /></Stage>, over: (u) => { const k = smooth(u, 0.2, 1.8); return <Gauge label="体重（推定）" k={k} value={k > 0.99 ? "6〜12トン" : `${(6 * k).toFixed(1)}トン`} o={inOut(u, 0.1, 99)} top={480} w={560} color="#BFE07A" />; } },
        { from: S("rex"), place: HELL, view: (u, p) => { const sh = Math.exp(-((u * 1.66) % 1) * 5) * 0.05 * (u < 2 ? 1 : 0); return <Stage pos={mixV([-0.5, 1.4 + sh, 8.6], [-0.3, 1.4 + sh, 7.9], p)} look={[0, 2.0 + sh, 0]} fov={50}><Stomp t={t} u={u} /></Stage>; } },
        { from: S("still"), place: HELL, view: (u, p) => <Stage {...cam([-0.2, 1.7, 7.9], [-0.15, 1.6, 7.1], [0.1, 1.35, 0], [0.1, 1.2, 0], p, 46)}><Still t={t} u={u} /></Stage> },
        { from: S("run"), place: HELL, view: (u, p) => <Stage {...cam([-0.5, 1.6, 8.6], [-0.3, 1.5, 8.2], [0.05, 1.4, 0], [0.05, 1.3, 0], p, 48)}><Run t={t} u={u} /></Stage>, over: (u) => { const k = smooth(u, 0.2, 1.4); return <Gauge label="推定の速さ" k={k * 0.5} value={`時速${Math.round(18 * k)}km`} o={inOut(u, 0.1, 99)} top={480} w={560} color="#FFB43A" />; } },
        { from: S("north"), place: "北極に近い森（想像図）", view: (_, p) => <Stage {...cam([0.6, 1.8, 9.0], [0.4, 1.7, 8.0], [0.1, 1.4, 0], [0.1, 1.4, 0], p, 46)}><North t={t} /></Stage> },
        { from: S("short"), place: HELL, view: (u, p) => <Stage {...cam([0.2, 1.9, 8.2], [0.1, 1.8, 7.5], [0, 1.35, 0], [0, 1.35, 0], p, 48)}><Sunset t={t} u={u} /></Stage>, over: (u) => { const k = smooth(u, 0.2, 1.7); return <Gauge label="1日の長さ" k={(23.5 / 24) * k} value={`約${(23.5 * k).toFixed(1)}時間`} o={inOut(u, 0.1, 99)} top={480} w={560} color="#FFC23A" />; } },
        { from: S("orion"), place: HELL, view: (u, p) => <Stage {...cam([0.2, 1.2, 7.4], [0.1, 1.15, 7.0], [0, 2.6, 0], [0, 2.7, 0], p, 52)}><Orion t={t} k={smooth(u, 0.7, 1.7)} /></Stage>, over: (u) => <Tag x={590} y={800} dx={190} dy={-170} o={inOut(u, 1.5, 99)}>今はある場所</Tag> },
        { from: S("small"), place: HELL, view: (u, p) => <Stage {...cam([0.5, 1.05, 3.9], [0.45, 0.9, 3.2], [0.05, 0.32, 0], [0.12, 0.3, 0], p, 44)}><Small t={t} u={u} /></Stage> },
        { from: S("rock"), place: "この時代の終わり（想像図）", view: (u, p) => { const q = t - hit, sh = q > 0 ? Math.exp(-q * 2) * 0.09 : 0; return <Stage pos={mixV([0.1 + Math.sin(t * 71) * sh, 1.8 + Math.cos(t * 83) * sh, 8.4], [0.1 + Math.sin(t * 71) * sh, 1.7, 7.8], p)} look={[0, 2.0, 0]} fov={50}><Impact t={t} u={u} hit={q} /></Stage>; } },
        { from: S("gone"), place: "隕石のあと（想像図）", view: (u, p) => <Stage {...cam([0.3, 1.5, 5.6], [0.2, 1.2, 4.8], [0, 0.62, 0], [0, 0.6, 0], p, 46)}><After t={t} u={u} /></Stage> },
        { from: S("you"), place: "現代の公園", view: (_, p) => <Stage {...cam([0, 1.5, 5.4], [0, 1.7, 6.8], [0, 1.0, 0], [0, 1.15, 0], p, 46)}><Now t={t} /></Stage> },
      ],
    };
  },
};
export const DinoDay3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
