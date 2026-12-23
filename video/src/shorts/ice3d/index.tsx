import type { Timeline } from "../../types";
import { EARTH_TEX, facing, globeAt } from "../../toy/globe";
import { Tag, inOut } from "../../toy/hud";
import { Halo, Stage, Stars, mixV, project, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { Earth, useTextures } from "../moon/globe";
import { ease, lerp, smooth } from "../util";
import { Bare, Beach, ColumnTown, HillHome, Polar, Pull, RoofTop, Station, Sunk, ThickCut } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const CITIES: [string, number, number][] = [["ニューヨーク", 40.7, -74], ["ロンドン", 51.5, 0], ["上海", 31.2, 121.5]];
const spinAt = (u: number) => { const a = smooth(u, 0.75, 1.25), b = smooth(u, 1.7, 2.25); return facing(-62 + 66 * a + 112 * b); };
const World: React.FC<{ u: number; c: ReturnType<typeof cam> }> = ({ u, c }) => {
  const tex = useTextures(EARTH_TEX), spin = spinAt(u);
  if (!tex) return null;
  return <Stage {...c}><Stars n={1500} full size={4} /><Earth tex={tex} pos={[0, 0, 0]} r={2} tilt={0} spin={spin} drift={0.4} sun={[0.4, 0.6, 1]} bright={1.15} />{CITIES.map(([n, a, o]) => { const [x, y, z] = globeAt(a, o, 2.02, spin); return z > 0.3 ? <Halo key={n} p={[x, y, z]} s={0.75} c="#3FC0FF" o={0.9} /> : null; })}</Stage>;
};

const def: ToyDef = {
  dir: "ice3d",
  rows: ["もしも*南極の氷*が", "全部*とけたら*？"],
  note: "※もしもの話です。海面の高さは、世界の平均のめやすです",
  build: ({ t, at }) => {
    const M = at("melt"), up = smooth(t, at("up") + 0.3, at("up") + 2.6) * 58;
    const lv = t < at("station") - 0.2 ? smooth(t, at("beach") + 0.3, at("beach") + 2.6) : t < at("twenty") - 0.2 ? lerp(1, 5, smooth(t, at("station") - 0.1, at("station") + 2.4)) : t < at("full") - 0.2 ? lerp(5, 20, smooth(t, at("twenty") - 0.1, at("twenty") + 1.6)) : lerp(20, 58, smooth(t, at("full") - 0.1, at("full") + 2.3));
    const tk = 3 * smooth(t, at("thick") + 0.9, at("thick") + 2.8), pk = 1 - smooth(t, at("drop") - 0.1, at("drop") + 1.0);
    const thC = (p: number) => cam([9, 5, 36], [5, 11, 47], [0, 6, 0], [0, 6.5, 0], ease(p, 0, 0.8), 42), coC = (p: number) => cam([34, 20, 92], [26, 34, 104], [2, 22, 0], [2, 23, 0], ease(p, 0, 0.9), 46);
    const nowC = (p: number) => cam([1.5, 1.6, 7.6], [1.1, 1.4, 6.8], [0.3, -0.25, 1], [0.3, -0.25, 1], p, 40), wC = (p: number) => cam([0, 1.4, 7.7], [0, 1.4, 7.3], [0, -0.1, 0], [0, -0.1, 0], p, 42);
    return {
      title: at("thick") - 0.45, hits: [M + 0.35],
      clock: t >= at("beach") - 0.2 && t < at("odd") - 0.2 ? { label: "海面の高さ", value: `+${lv < 9.95 ? lv.toFixed(1) : Math.round(lv)}`, unit: "m" } : t >= at("up") + 0.2 && t < at("beach") - 0.2 ? { label: "海面の高さ", value: `+${Math.round(up)}`, unit: "m" } : null,
      shots: [
        { from: 0, place: "南極の海岸", view: (_, p) => <Stage {...cam([-1.2, 1.7, 9.4], [-0.6, 1.5, 8.2], [0, 1.0, -2], [0, 1.0, -2], p, 46)}><Polar t={t} k={0} /></Stage> },
        { from: M - 0.1, place: "南極の海岸", view: (u, p) => <Stage {...cam([0.6, 1.5, 8.6], [0.2, 1.8, 10.4], [0, 1.3, -3], [0, 1.4, -3], p, 48)}><Polar t={t} k={smooth(u, 0.3, 2.4)} q={u - 0.1} /></Stage> },
        { from: at("thick") - 0.3, place: "南極大陸の断面（模型）", view: (_, p) => <Stage {...thC(p)}><ThickCut t={t} k={tk} /></Stage>,
          over: (u, p) => { const [x, y] = project(thC(p), [3.6, 19.2, 0]); return <Tag x={x} y={y} dx={-20} dy={-150} o={inOut(u, 2.7, 99)} color="#FFC23A">約1900m</Tag>; } },
        { from: at("up") - 0.3, place: "ある町の模型", view: (_, p) => <Stage {...coC(p)}><ColumnTown t={t} h={up} /></Stage> },
        { from: at("beach") - 0.25, place: "ある町の砂浜", view: (_, p) => <Stage {...cam([-0.6, 2.3, 8.0], [-0.2, 2.7, 9.0], [0, 0.2, 0], [0, 0.35, -1], p, 44)}><Beach t={t} h={lv} /></Stage> },
        { from: at("station") - 0.25, place: "東京駅の前", view: (_, p) => <Stage {...cam([3.5, 3.4, 27], [1.5, 7.2, 27], [0, 4.4, 0], [0, 5.6, 4], p, 50)}><Station t={t} h={lv} /></Stage> },
        { from: at("twenty") - 0.25, place: "大きな駅の前の町", view: (_, p) => <Stage {...cam([8, 13, 30], [5, 29, 33], [0, 10, -14], [0, 17, -14], ease(p, 0, 0.7), 52)}><Sunk t={t} h={lv} boat={[0.8, 0, 6]} /></Stage> },
        { from: at("full") - 0.25, place: "関東平野の町", view: (_, p) => <Stage {...cam([-9, 46, 46], [-4, 78, 52], [0, 24, -24], [0, 52, -30], ease(p, 0, 0.8), 52)}><Sunk t={t} h={lv} boat={[1.5, 0, 0]} o={0.8} /></Stage> },
        { from: at("tops") - 0.25, place: "ビルの屋上", view: (_, p) => <Stage {...cam([1.2, 2.7, 9.2], [0.5, 3.8, 11.4], [0, 1.5, 0], [0, 1.7, -2], p, 46)}><RoofTop t={t} /></Stage> },
        { from: at("world") - 0.25, place: "世界の大都市", view: (u, p) => <World u={u} c={wC(p)} />,
          over: (u, p) => <>{CITIES.map(([n, a, o], i) => { const [x, y] = project(wC(p), globeAt(a, o, 2.02, spinAt(u))); return <Tag key={n} x={x} y={y} dx={[120, -230, 60][i]} dy={[-190, 190, -190][i]} o={inOut(u, [0.15, 1.05, 2.05][i], [0.9, 1.85, 99][i], 0.15)} color="#7FE0FF">{n}</Tag>; })}</> },
        { from: at("odd") - 0.25, place: "南極のそばの海（模型）", view: (_, p) => <Stage {...cam([4, 6.4, 22.5], [3, 5.8, 21], [0, 2.4, 0], [0, 2.4, 0], p, 44)}><Pull t={t} k={1} /></Stage> },
        { from: at("drop") - 0.15, place: "南極のそばの海（模型）", view: (_, p) => <Stage {...cam([3, 5.8, 21], [2, 5.2, 19.5], [0, 2.4, 0], [0, 1.6, 0], p, 44)}><Pull t={t} k={pk} /></Stage> },
        { from: at("rock") - 0.25, place: "氷が消えた南極", view: (_, p) => <Stage {...cam([-2.4, 3.4, 13.6], [0, 5.6, 15.4], [0, -0.9, 0], [0, -1.9, -1], p, 48)}><Bare t={t} /></Stage> },
        { from: at("safe") - 0.25, place: "いまの南極", view: (_, p) => <Stage {...cam([1.2, 1.7, 10.6], [0.3, 1.5, 9.4], [0, 0.0, 0], [0, 0.0, 0], p, 46)}><Polar t={t} k={0} happy /></Stage> },
        { from: at("now") - 0.25, place: "いまの砂浜", view: (_, p) => <Stage {...nowC(p)}><Beach t={t} h={0.45} mode="now" /></Stage>,
          over: (u, p) => { const [x, y] = project(nowC(p), [0.75, -0.18, 2.25]); return <Tag x={x} y={y} dx={40} dy={-560} o={inOut(u, 1.2, 99)} color="#7FE0FF">1年で 約4ミリ</Tag>; } },
        { from: at("you") - 0.25, place: "海の見える丘", view: (_, p) => <Stage {...cam([-0.8, 1.7, 7.6], [-0.4, 3.4, 11.5], [0, 0.6, 0], [0, 0.0, -3], smooth(p, 0, 1), 46)}><HillHome t={t} /></Stage> },
      ],
    };
  },
};
export const Ice3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
