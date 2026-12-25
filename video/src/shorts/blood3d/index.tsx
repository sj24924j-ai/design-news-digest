import type { Timeline } from "../../types";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Stage, mixV, project, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { lerp, smooth } from "../util";
import { BodyMap, Cap, Compare, HairScene, HeartScene, Loop, Lung, Park, Rider, Tunnel, Vein, White, beatOf, legAt, path, ride } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov = 46) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** 進む道にそって、女の子(d)を見るカメラ。a: 前後の距離（＋は前から） */
const along = (d: number, a: number, off: V3, look: V3, fov = 50) => ({ pos: add(path(d + a), off), look: add(path(d), look), fov });

const def: ToyDef = {
  dir: "blood3d",
  rows: ["もしも*赤血球*に", "*乗れたら*？"],
  note: "※時間と速さは平均的な目安です。人の大きさは想像です",
  build: ({ t, at, end }) => {
    // 映像の秒 → 血がまわる秒（血液の量の割合から計算した目安）
    const K: [number, number][] = [[at("heart"), 0], [at("speed"), 1], [at("foot"), 4], [at("squeeze"), 8], [at("slow"), 9], [at("give"), 10.5], [at("dark"), 11.6], [at("valve"), 13], [at("calf"), 18], [at("long"), 24], [end("long"), 50], [at("lung"), 50.5], [at("red"), 55], [at("goal"), 56], [at("goal") + 1.6, 60]];
    const i = K.findLastIndex(([s]) => t >= s), a = K[Math.max(0, i)], b = K[Math.min(K.length - 1, i + 1)], lap = i < 0 ? 0 : i === K.length - 1 ? 60 : lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0]));
    const life = at("life") - 0.2, days = 120 * smooth(t, life + 0.3, life + 2.9);
    const clock = t < at("heart") - 0.2 || t >= life ? null : { label: "心臓を出てから", value: `${Math.floor(lap + 0.001)}`, since: lap >= 60 ? t - (at("goal") + 1.6) : undefined };
    const cMap = (x: number) => ({ pos: [x, 1.0, 5.0] as V3, look: [x, 0.62, 0] as V3, fov: 46 });
    return {
      title: at("size") - 0.5, hits: [at("heart"), at("heart") + 0.9], flash: [at("go") + 0.05, at("goal") + 1.6], clock,
      shots: [
        { from: 0, place: "血管の中", view: (u, p) => { const d = 6 + u * 16, c = along(d, lerp(6.6, 5.4, p), [0.7, 1.3, 0], [0, 1.0, 0]); return <Stage {...c}><Tunnel t={t} d={d}><Rider t={t} p={path(d)} ry={Math.PI} r={[-0.16, 0, 0.1 * Math.sin(t * 2.4)]} /><White p={add(path(d - 16), [-2.6, 1.6, 0])} t={t} /></Tunnel></Stage>; } },
        { from: at("go") - 0.2, place: "血管の中", view: (u, p) => { const d = 60 + u * 26, c = along(d, lerp(-7.2, -6.2, p), [1.4, 2.2, 0], [0, 0.7, 0], 56); return <Stage {...c}><Tunnel t={t} d={d} streak={0.5}><Rider t={t} p={path(d)} ry={-0.5} r={[-0.1, 0, 0.14 * Math.sin(t * 3)]} /></Tunnel></Stage>; } },
        { from: at("size") - 0.2, place: "大きさくらべ", view: (u) => { const k = smooth(u, 0.2, 1.7), z = lerp(7.5, 60, k) + u * 0.4; return <Stage pos={[0, 1 + 3 * k, z]} look={[0, 0.3 - 2.6 * k, 0]} fov={46}><HairScene t={t} /></Stage>; }, over: (u) => <><Tag x={640} y={700} dx={150} dy={-230} o={inOut(u, 1.7, 99)}>髪の毛</Tag><Tag x={545} y={880} dx={-190} dy={170} o={inOut(u, 1.9, 99)} color="#FF8A78">赤血球</Tag></> },
        { from: at("heart") - 0.2, place: "心臓（模型）", view: (u, p) => <Stage {...cam([0.2, 0.5, 11.4], [0.1, 0.4, 10.4], [0.1, 0.05, 0], [0.1, 0.05, 0], p)}><HeartScene t={t} b={beatOf(t, [at("heart"), at("heart") + 0.9, at("heart") + 1.8, at("heart") + 2.7])} flow={0.24 * (smooth(u, 0.2, 0.8) + smooth(u, 1.1, 1.7) + smooth(u, 2.0, 2.6) + smooth(u, 2.9, 3.4))} /></Stage> },
        { from: at("speed") - 0.2, place: "大動脈", view: (u, p) => { const d = 6 + u * u * 6 + u * 22, c = along(d, lerp(-6.4, -7.6, p), [-1.4 + p * 2.4, 1.9, 0], [0, 0.55, 0], lerp(50, 68, p)); return <Stage {...c}><Tunnel t={t} d={d} streak={smooth(u, 0.2, 1)}><Rider t={t} p={path(d)} ry={lerp(-0.6, 0.4, p)} r={[-0.12, 0, 0.18 * Math.sin(t * 3)]} /></Tunnel></Stage>; }, over: (u) => { const k = smooth(u, 0.2, 1.8); return <Gauge label="体感スピード" k={k * (0.97 + 0.03 * Math.sin(t * 19))} value={`秒速${Math.round(97 * k)}km`} o={inOut(u, 0.1, 99)} w={660} color="#FFC23A" />; } },
        { from: at("foot") - 0.2, place: "体の地図（模型）", view: (u) => <Stage {...cMap(-0.14)}><BodyMap t={t} k={smooth(u, 0.1, 1.9)} /></Stage>, over: (u) => { const [x, y] = project(cMap(-0.14), legAt(1, false)); return <Tag x={x} y={y} dx={230} dy={-120} o={inOut(u, 0.5, 99)} color="#FFD26A">ここまで</Tag>; } },
        { from: at("squeeze") - 0.2, place: "足の先の毛細血管", view: (u, p) => { const x = lerp(-5.2, 2.6, smooth(u, 0.0, 3.0)); return <Stage {...cam([x - 0.4, 1.0, 8.6], [x - 1.0, 0.6, 7.6], [x - 0.3, -0.35, 0], [x - 0.9, -0.35, 0], p)}><Cap t={t} u={u} x={x} o={1} /></Stage>; } },
        { from: at("slow") - 0.2, place: "足の先の毛細血管", view: (u, p) => { const x = 5 + u * 0.32; return <Stage {...cam([5.0, 0.8, 12.6], [5.4, 0.6, 11.4], [5.0, -0.6, 0], [5.4, -0.6, 0], p)}><Cap t={t} u={u} x={x} o={1} gap={3.9} /></Stage>; }, over: (u) => { const k = 1 - smooth(u, 0.3, 1.7), v = 300 * 0.001 ** (1 - k); return <Gauge label="実際の速さ" k={Math.max(0.012, k)} value={v > 10 ? `秒速${Math.round(v / 10)}cm` : `秒速${v.toFixed(1)}mm`} o={inOut(u, 0.1, 99)} w={620} color="#7FE9FF" />; } },
        { from: at("give") - 0.2, place: "足の先の毛細血管", view: (u, p) => { const x = 7 + u * 0.3; return <Stage {...cam([x - 0.95, 0.5, 8.4], [x - 0.95, 0.4, 7.6], [x - 0.95, -0.3, 0], [x - 0.95, -0.3, 0], p)}><Cap t={t} u={u} x={x} o={1 - 0.6 * smooth(u, 0.4, 2.3)} mode="give" gap={4.2} /></Stage>; }, over: (u, p) => { const x = 7 + u * 0.3, [a, b] = project(cam([x - 0.95, 0.5, 8.4], [x - 0.95, 0.4, 7.6], [x - 0.95, -0.3, 0], [x - 0.95, -0.3, 0], p), [x + 0.9, 2.1, 0.8]); return <Tag x={a} y={b} dx={90} dy={-110} o={inOut(u, 0.9, 99)} color="#7FE3FF">酸素</Tag>; } },
        { from: at("dark") - 0.2, place: "帰り道の血管", view: (u, p) => { const d = 30 + u * 5; return <Stage {...along(d, 0, [0, 0.2, lerp(11, 10.2, p)], [0, -0.5, 0], 46)}><Tunnel t={t} d={d} o={0} c="#C9707C" fog="#5C1428" n={90}><Compare t={t} u={u} at={d} /></Tunnel></Stage>; }, over: (u) => <><Tag x={690} y={600} dx={-270} dy={50} o={inOut(u, 0.4, 99)} color="#FF8A78">酸素あり</Tag><Tag x={600} y={1090} dx={190} dy={-170} o={inOut(u, 0.8, 99)} color="#E08AA0">酸素を渡したあと</Tag></> },
        { from: at("valve") - 0.2, place: "ふくらはぎの静脈", view: (u, p) => { const y = u < 0.95 ? lerp(-3.6, 3.1, smooth(u, 0, 0.95)) : lerp(3.1, 2.3, smooth(u, 0.95, 1.45)); return <Stage {...cam([0, 1.4, 11.4], [0, 1.4, 10.4], [0, 1.15, 0], [0, 1.2, 0], p)}><Vein t={t} y={y} c={smooth(u, 1.0, 1.4)} /></Stage>; }, over: (u, p) => { const [x, y] = project(cam([0, 1.4, 11.4], [0, 1.4, 10.4], [0, 1.15, 0], [0, 1.2, 0], p), [1.5, 0.75, 0]); return <Tag x={x} y={y} dx={60} dy={150} o={inOut(u, 1.0, 99)}>弁</Tag>; } },
        { from: at("calf") - 0.2, place: "ふくらはぎの静脈", view: (u, p) => { const s = beatHold(u, [0.45, 1.25, 2.05]), y = -3.2 + 2.3 * (smooth(u, 0.45, 0.85) + smooth(u, 1.25, 1.65)) - 0.25 * (smooth(u, 0.9, 1.2) + smooth(u, 1.7, 2)); return <Stage {...cam([0, 1.2, 18.6], [0, 1.1, 17.4], [0, -0.9, 0], [0, -0.9, 0], p)}><Vein t={t} y={y} c={1 - s} sq={s} muscle /></Stage>; }, over: (u) => <Tag x={900} y={760} dx={-50} dy={-190} o={inOut(u, 0.3, 99)} color="#FFB0A0">筋肉</Tag> },
        { from: at("long") - 0.2, place: "体の地図（模型）", view: (u) => <Stage {...cMap(-0.32)}><BodyMap t={t} k={smooth(u, 0.2, 3.1) * 0.98} back /></Stage>, over: (u) => <Gauge label="静脈にいる血液" k={0.64 * smooth(u, 0.4, 1.6)} value="約6割" o={inOut(u, 0.3, 99)} top={500} w={430} color="#E0567A" /> },
        { from: at("lung") - 0.2, place: "肺の奥（模型）", view: (u, p) => <Stage {...cam([0, 0.6, 11], [0, 0.4, 9.6], [0, -0.1, 0], [0, -0.25, 0], p)}><Lung t={t} k={lerp(0.16, 0.74, Math.min(1, u / 2.4))} /></Stage>, over: (u) => <Tag x={690} y={690} dx={150} dy={-130} o={inOut(u, 0.4, 99)} color="#BDEBFF">空気の小部屋</Tag> },
        { from: at("red") - 0.2, place: "肺の毛細血管", view: (u, p) => { const x = 3 + u * 0.7; return <Stage {...cam([x - 0.95, 0.5, 8.4], [x - 0.95, 0.4, 7.4], [x - 0.95, -0.1, 0], [x - 0.95, -0.1, 0], p)}><Cap t={t} u={u - 0.3} x={x} o={smooth(u, 0.8, 1.9)} mode="take" gap={4.2} /></Stage>; } },
        { from: at("goal") - 0.2, place: "心臓（模型）", view: (u, p) => <Stage {...cam([0.1, 0.4, 9.2], [0, 0.35, 8.0], [0.1, 0.05, 0], [0, 0, 0], p)}><HeartScene t={t} b={beatOf(t, [at("goal"), at("goal") + 0.9, at("goal") + 1.6, at("goal") + 2.5])} flow={u * 0.2} arrive={smooth(u, 0.1, 1.8)} /></Stage> },
        { from: life, place: "まわり続ける毎日", view: (u, p) => <Stage {...cam([0, 0.4, 9.4], [0, 0.3, 8.6], [0, -0.35, 0], [0, -0.35, 0], p)}><Loop t={t} a={0.6 + u * 3 + 2.4 * u * u} old={days / 120} /></Stage>, over: (u) => <Gauge label="まわった回数" k={days / 120} value={days >= 119.9 ? "約17万周" : `${(Math.round(days * 14.4) * 100).toLocaleString()}周`} o={inOut(u, 0.1, 99)} top={330} w={620} color="#FFC23A" /> },
        { from: at("you") - 0.2, place: "いつもの公園", view: (_, p) => <Stage {...cam([0, 1.5, 6.6], [0, 1.45, 5.7], [0, 0.95, 0], [0, 0.98, 0], p)}><Park t={t} /></Stage> },
      ],
    };
  },
};
/** ぎゅっと縮んで、ゆるむ。 */
const beatHold = (u: number, b: number[]) => b.reduce((a, h) => Math.max(a, smooth(u, h, h + 0.22) * (1 - smooth(u, h + 0.4, h + 0.68))), 0);
export const Blood3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
void ride;
