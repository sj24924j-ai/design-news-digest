import type { Timeline } from "../../types";
import { facing, globeAt } from "../../toy/globe";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Halo, Stage, mixV, project, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { ease, lerp, smooth } from "../util";
import { Ancient, Arch, Breakup, Equator, Globe, Inside, Launch, NightHill, Pole, Saturn, Winter } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const SUN: V3 = [0.62, 0.34, 0.78], WINTER: V3 = [0.25, -0.41, 0.88];

/** 真夜中からの時間。影のふちが通る所をゆっくり見せる。 */
const hour = (u: number) => { const s = Math.max(-1, Math.min(1, (u - 1.75) / 1.85)); return 5 * Math.sign(s) * Math.abs(s) ** 0.62; };
const def: ToyDef = {
  dir: "ring3d",
  rows: ["もしも地球に", "*土星のような輪*があったら？"],
  note: "※土星の輪を、地球の大きさに縮めて描いています",
  build: ({ t, at }) => {
    const R = at("ring"), shC = (p: number) => cam([1.6, 1.2, 12.4], [0.9, 1.6, 11.2], [0, -0.35, 0], [0, -0.35, 0], p, 42), hill = (p: number) => cam([0.5, 1.15, 5.4], [0.2, 1.0, 4.8], [0, 1.75, 0], [0, 1.8, 0], p, 66);
    return {
      title: at("equator") - 0.45, hits: [],
      clock: null,
      shots: [
        { from: 0, place: "土星", view: (_, p) => <Stage {...cam([0, 2.6, 13.4], [0.4, 2.2, 11.8], [0, -0.5, 0], [0, -0.5, 0], p, 44)}><Saturn t={t} /></Stage> },
        { from: 1.75, place: "地球", view: (u, p) => <Globe c={cam([0, 3.6, 12.6], [1.2, 2.9, 11.6], [0, -0.5, 0], [0, -0.5, 0], p, 44)} t={t} sun={SUN} lon={138 - u * 3} grow={smooth(t, R - 0.35, R + 1.15)} /> },
        { from: at("equator") - 0.2, place: "赤道の島", view: (_, p) => <Stage {...cam([0.3, 1.1, 6.4], [0.1, 0.95, 5.4], [0, 1.9, 0], [0, 2.2, 0], p, 64)}><Equator t={t} glow={1} /></Stage> },
        { from: at("japan") - 0.2, place: "日本（東京あたり）", view: (u, p) => <Stage {...hill(p)}><Arch t={t} op={smooth(u, 0.1, 0.9)} /></Stage> },
        { from: at("pole") - 0.2, place: "北極", view: (_, p) => <Stage {...cam([0.8, 1.7, 9.4], [0.3, 1.5, 8.2], [0, 1.5, 0], [0, 1.5, 0], p, 50)}><Pole t={t} /></Stage> },
        { from: at("bright") - 0.2, place: "夜の丘", view: (_, p) => <Stage {...hill(p)}><NightHill t={t} h={-5.2 + p * 0.5} /></Stage> },
        { from: at("shadow") - 0.2, place: "夜の丘", view: (u, p) => <Stage {...hill(1 - p)} fov={78}><NightHill t={t} h={hour(u)} /></Stage>,
          over: (u) => { const h = 24 + hour(u), H = Math.floor(h) % 24, m = Math.floor((h % 1) * 6) * 10; return <Gauge label="時刻" k={(hour(u) + 5) / 10} value={`${H}:${String(m).padStart(2, "0")}`} o={inOut(u, 0.1, 99)} top={330} color="#FFE08A" />; } },
        { from: at("winter") - 0.2, place: "日本の冬", view: (_, p) => <Stage {...cam([0.7, 1.5, 7.4], [0.3, 1.4, 6.6], [0, 0.6, 0], [0, 0.6, 0], p, 48)}><Winter t={t} lit={0.85} /></Stage> },
        { from: at("shade") - 0.2, place: "冬至のころの地球", view: (u, p) => <Globe c={shC(p)} t={t} sun={WINTER} lon={138} shade={0.86 * smooth(u, 0.2, 1.1)} bright={1.2} ringBright={0.8}>{(() => { const [x, y, z] = globeAt(36, 138, 2.04, facing(138)); return <Halo p={[x, y, z]} s={0.5} c="#FFC23A" o={0.8} />; })()}</Globe>,
          over: (u, p) => { const [x, y] = project(shC(p), globeAt(36, 138, 2.04, facing(138))); return <Tag x={x} y={y} dx={190} dy={-260} o={inOut(u, 0.6, 99)} color="#FFC23A">日本は影の中</Tag>; } },
        { from: at("dim") - 0.2, place: "冬至の昼の町", view: (u, p) => <Stage {...cam([0.4, 1.15, 6.2], [0.2, 1.05, 5.6], [0, 2.1, 0], [0, 2.1, 0], p, 66)}><Winter t={t} lit={lerp(1, 0.22, smooth(u, 0.15, 1.3))} sky /></Stage>,
          over: (u) => { const k = lerp(1, 0.3, smooth(u, 0.15, 1.3)); return <Gauge label="日ざし" k={k} value={`${Math.round(k * 100)}%`} o={inOut(u, 0.05, 99)} top={330} color="#FFD84D" />; } },
        { from: at("rocket") - 0.2, place: "ロケットの発射場", view: (u, p) => <Stage {...cam([-3.4, 1.4, 17], [-2.6, 1.4, 16], [0, 6.0, 0], [0, 6.6, 0], p, 60)}><Launch t={t} u={u} /></Stage> },
        { from: at("fast") - 0.2, place: "輪の中", view: (u, p) => <Stage {...cam([1.6, 0.6, 9.4], [0.8, 0.3, 8.4], [0, -0.9, 0], [0, -0.9, 0], p, 50)}><Inside t={t} u={u} /></Stage>,
          over: (u) => <Gauge label="氷の速さ" k={smooth(u, 0.1, 1.0)} value={`秒速${(7 * smooth(u, 0.1, 1.0)).toFixed(0)}km`} o={inOut(u, 0.1, 99)} top={330} color="#8FE0FF" /> },
        { from: at("melt") - 0.2, place: "長い年月のあと", view: (u, p) => <Globe c={cam([1.4, 3.4, 12.6], [0.6, 3.0, 11.8], [0, -0.5, 0], [0, -0.5, 0], p, 44)} t={t} sun={SUN} lon={110 - u * 8} melt={smooth(u, 0.5, 3.3)}><Halo p={[36, 26, -60]} s={42} c="#FFE9B0" o={1} /></Globe> },
        { from: at("stone") - 0.2, place: "岩でできた輪", view: (u, p) => <Stage {...cam([1.6, 0.9, 9.4], [0.4, 0.5, 8.4], [0, -0.7, 0], [0, -0.7, 0], p, 50)}><Inside t={t} u={u} rock /></Stage> },
        { from: at("past") - 0.2, place: "4億6600万年前の海", view: (u, p) => <Stage {...cam([1.0, 2.0, 10.6], [0.3, 1.8, 9.4], [0, 0.3, 0], [0, 0.4, 0], p, 58)}><Ancient t={t} op={smooth(u, 1.6, 2.9)} /></Stage> },
        { from: at("theory") - 0.2, place: "そのころの地球", view: (u, p) => <Globe c={cam([1.6, 4.4, 13.4], [0.4, 4.0, 12.4], [0, -0.6, 0], [0, -0.6, 0], p, 44)} t={t} sun={SUN} lon={20 - u * 6} grow={1} op={smooth(u, 1.6, 3.5)} rock={0.75}><Breakup t={t} u={u} /></Globe> },
        { from: at("if") - 0.2, place: "今夜の空", view: (_, p) => <Stage {...cam([0.4, 1.5, 6.6], [0.2, 1.2, 5.6], [0, 1.3, 0], [0, 1.6, 0], p, 60)}><NightHill t={t} h={-5.0} home op={0} /></Stage> },
        { from: at("you") - 0.2, place: "もし輪が残っていたら", view: (u, p) => <Stage {...cam([0.2, 1.15, 5.4], [0.5, 1.9, 7.8], [0, 1.75, 0], [0, 2.0, 0], smooth(p, 0, 1), 66)}><NightHill t={t} h={-5.0 + p * 0.6} home op={smooth(u, 0.15, 1.2)} /></Stage> },
      ],
    };
  },
};
export const Ring3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
