import type { Timeline } from "../../types";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Stage, mixV, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { smooth } from "../util";
import { Atom, Crowd, GlobeCrowd, NoSignal, Push, Quakes, Queue, Tokyo, WaterCube } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov = 46) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
/** とんで落ちる高さ。d: とんでいる長さ */
const arc = (u: number, d: number, h: number) => (u > 0 && u < d ? 4 * h * (u / d) * (1 - u / d) : 0);
const def: ToyDef = {
  dir: "jump3d",
  rows: ["もしも*世界中の人*が", "*同時にジャンプしたら*？"],
  note: "※体重60kg・高さ30cmとして計算しています",
  build: ({ t, at }) => {
    const S = (c: string) => at(c) - 0.2, land = at("land") + 0.35;
    return {
      title: at("meet") - 0.5, hits: [at("go") + 1.4, land], flash: [], clock: null,
      shots: [
        { from: 0, place: "地球（模型）", view: (_, p) => { const g = at("go"), q = t - g; return <GlobeCrowd c={cam([0, 0.7, 7.8], [0, 0.6, 6.6], [0, -0.15, 0], [0, -0.1, 0], p)} t={t} hop={arc(q - 0.45, 0.95, 0.55)} squat={smooth(q, 0.0, 0.35) * (1 - smooth(q, 0.4, 0.5))} arms={arc(q - 0.45, 0.95, 1)} />; } },
        { from: S("meet"), place: "集合場所（想像図）", view: (_, p) => <Stage {...cam([0.2, 2.1, 7.4], [0, 5.6, 10.2], [0, 1.0, 0], [0, 0.4, -1], p, 48)}><Crowd t={t} mood="gather" stream={1} /></Stage>, over: (u) => { const k = smooth(u, 0.2, 2.4); return <Gauge label="集まった人" k={k} value={`${Math.round(82 * k)}億人`} o={inOut(u, 0.1, 99)} top={330} color="#FFC23A" />; } },
        { from: S("tokyo"), place: "東京都の大きさ（模型）", view: (u, p) => <Stage {...cam([0.2, 9.6, 9.0], [0.1, 9.0, 8.2], [0.05, -0.95, 0.2], [0.05, -0.9, 0.2], p)}><Tokyo t={t} k={smooth(u, 0.1, 2.1)} /></Stage>, over: (u) => <Tag x={560} y={800} dx={-120} dy={-240} o={inOut(u, 1.0, 99)} color="#BFF0A0">東京都</Tag> },
        { from: S("ready"), place: "集合場所（想像図）", view: (u, p) => <Stage {...cam([0.1, 1.5, 6.9], [0, 1.2, 5.6], [0, 1.0, 0], [0, 0.85, 0], p, 48)}><Crowd t={t} squat={smooth(u, 1.6, 2.4)} /></Stage>, over: (u) => { const k = smooth(u, 0.2, 1.8); return <Gauge label="全員の体重" k={k} value={`約${(5 * k).toFixed(k > 0.99 ? 0 : 1)}億トン`} o={inOut(u, 0.1, 99)} top={330} w={560} color="#FFC23A" />; } },
        { from: S("jump"), place: "集合場所（想像図）", view: (u, p) => { const y = arc(u - 0.45, 1.5, 0.62); return <Stage {...cam([0, 0.95, 5.8], [0, 1.0, 5.4], [0, 1.0, 0], [0, 1.25, 0], p, 50)}><Crowd t={t} squat={u < 0.45 ? 1 : 0} y={y} /></Stage>; } },
        { from: S("push"), place: "地球（大げさな模型）", view: (u, p) => { const y = 0.42 * smooth(u, 0.3, 1.4), d = -0.34 * smooth(u, 0.5, 2.2); return <Push c={cam([0, 1.5, 9.4], [0, 1.4, 8.7], [0, 0.15, 0], [0, 0.15, 0], p)} t={t} y={y} dy={d} arrow={smooth(u, 0.5, 1.2)} />; } },
        { from: S("atom"), place: "原子（模型）", view: (u, p) => <Stage {...cam([0, 0.3, 9.4], [0, 0.2, 8.7], [0, -0.35, 0], [0, -0.35, 0], p)}><Atom t={t} k={smooth(u, 1.3, 1.8)} /></Stage>, over: (u) => <><Tag x={760} y={470} dx={150} dy={-60} o={inOut(u, 0.3, 99)}>原子1個</Tag><Tag x={790} y={1145} dx={60} dy={-150} o={inOut(u, 1.4, 99)} color="#FF9A7A">動いた分</Tag></> },
        { from: S("back"), place: "地球（大げさな模型）", view: (u, p) => { const k = smooth(u, 0.4, 1.5); return <Push c={cam([0, 1.4, 8.7], [0, 1.4, 9.1], [0, 0.15, 0], [0, 0.15, 0], p)} t={t} y={0.42 * (1 - k)} dy={-0.34 * (1 - k)} arrow={smooth(u, 0.1, 0.5) * (1 - smooth(u, 1.5, 1.9))} back />; } },
        { from: S("land"), place: "集合場所（想像図）", view: (u) => { const q = t - land, y = q < 0 ? 0.5 * (1 - (u / (land - S("land"))) ** 2) : 0, sh = q > 0 ? Math.exp(-q * 3) * 0.09 : 0, dx = Math.sin(t * 71) * sh, dy = Math.cos(t * 83) * sh; return <Stage pos={[dx, 1.15 + dy, 6.4]} look={[dx * 0.6, 1.0 + dy, 0]} fov={48}><Crowd t={t} y={y} squat={q > 0 ? 1 - smooth(q, 0.2, 0.8) : 0} dust={q > 0 ? Math.min(1, q / 1.5) : 0} /></Stage>; } },
        { from: S("mag"), place: "東京都の大きさ（模型）", view: (u, p) => <Stage {...cam([0.1, 9.2, 8.3], [0, 9.8, 9.0], [0.05, -0.9, 0.2], [0.05, -0.9, 0.2], p)}><Tokyo t={t} k={1} wave={u} /></Stage>, over: (u) => { const k = smooth(u, 0.2, 1.4); return <Gauge label="マグニチュード" k={(4.9 * k) / 9} value={`最大 ${(4.9 * k).toFixed(1)}`} o={inOut(u, 0.1, 99)} top={330} w={620} color="#FF9A5A" />; } },
        { from: S("year"), place: "1年の地震", view: (u, p) => <Quakes c={cam([0, 0.5, 8.4], [0, 0.4, 7.6], [0, -0.15, 0], [0, -0.15, 0], p)} t={t} k={smooth(u, 0.1, 3.6)} />, over: (u) => { const k = smooth(u, 0.1, 3.0); return <Gauge label="マグニチュード5台" k={k} value={k > 0.995 ? "約1300回" : `${Math.round((1300 * k) / 10) * 10}回`} o={inOut(u, 0.1, 99)} top={330} w={680} color="#FFB43A" />; } },
        { from: S("home"), place: "ジャンプのあと（想像図）", view: (_, p) => <Stage {...cam([0, 1.9, 6.4], [0, 6.4, 10.4], [0, 1.0, 0], [0, 0.2, -1.5], p, 48)}><Crowd t={t} mood="lost" stream={0.6} /></Stage> },
        { from: S("phone"), place: "ジャンプのあと（想像図）", view: (_, p) => <Stage {...cam([0, 1.7, 5.4], [0, 1.6, 4.8], [0, 1.15, 0], [0, 1.15, 0], p, 48)}><NoSignal t={t} /></Stage> },
        { from: S("water"), place: "飲み水の量（模型）", view: (u, p) => <Stage {...cam([1.2, 3.4, 12.8], [0.8, 3.0, 11.8], [-0.1, 0.95, 0], [-0.1, 0.95, 0], p)}><WaterCube t={t} k={smooth(u, 0.2, 1.7)} /></Stage>, over: (u) => <Tag x={845} y={640} dx={-10} dy={-150} o={inOut(u, 0.5, 99)} color="#FFB09A">東京タワー</Tag> },
        { from: S("wait"), place: "羽田空港（想像図）", view: (u, p) => <Stage {...cam([0.2, 2.6, 8.6], [0, 3.1, 9.2], [0, 1.25, 0], [0, 1.2, 0], p, 48)}><Queue t={t} u={u} /></Stage>, over: (u) => { const k = smooth(u, 0.2, 2.8); return <Gauge label="最後の1人が帰るまで" k={k} value={k > 0.995 ? "約190年" : `${Math.round(190 * k)}年`} o={inOut(u, 0.1, 99)} top={330} w={680} color="#FFC23A" />; } },
        { from: S("you"), place: "地球（模型）", view: (u, p) => { const q = (u + 0.4) % 1.25; return <GlobeCrowd c={cam([0, 0.6, 6.2], [0, 0.8, 7.6], [0, -0.3, 0], [0, -0.3, 0], p)} t={t} hop={arc(q - 0.2, 0.8, 0.25)} squat={0} arms={1} />; } },
      ],
    };
  },
};
export const Jump3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
