import type { Timeline } from "../../types";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Halo, Stage, floaty, mixPose, mixV, project, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { ease, lerp, smooth } from "../util";
import { Airlock, Balloon, Chamber, Fizz, Floater, Gust, IceBlock, Lungs, Meadow, Rescue, Space, Station, Suited, Voice, burnt, checkSelf, limp, panic, ready } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });


const def: ToyDef = {
  dir: "space3d",
  rows: ["もしも*宇宙服なし*で", "*宇宙に出たら*？"],
  note: "※もしもの話です。はっきり分かっていないこともあります",
  build: ({ t, at }) => {
    const O = at("out") + 0.3, pop = at("boom") + 0.85, crack = at("freeze") + 1.35;
    const K: [number, number][] = [[O, 0], [at("boom"), 1], [at("freeze"), 2], [at("voice"), 4], [at("breath"), 5], [at("boil"), 9], [at("swell"), 10], [at("burn"), 12], [at("faint"), 14], [at("faint") + 0.7, 15], [at("ninety"), 15], [at("saved") - 0.2, 60], [at("saved") + 0.6, 80]];
    let s = 0; for (let i = 0; i < K.length; i++) if (t >= K[i][0]) s = i + 1 < K.length ? lerp(K[i][1], K[i + 1][1], Math.min(1, (t - K[i][0]) / (K[i + 1][0] - K[i][0]))) : K[i][1];
    const suC = (p: number) => cam([1.0, 0.6, 7.6], [0.2, 0.3, 6.8], [0, -0.35, 0], [0, -0.35, 0], p, 42);
    return {
      title: at("boom") - 0.45, hits: [pop], flash: [],
      clock: t >= at("out") && t < at("nasa") - 0.2 ? { label: "外に出てから", value: String(Math.floor(s + 1e-6)), unit: "秒" } : null,
      shots: [
        { from: 0, place: "宇宙ステーションの外", view: (_, p) => <Space t={t} c={cam([1.0, 0.9, 13.4], [0.5, 0.7, 12.2], [0, 0.3, 0], [0, 0.2, 0], p, 44)}><Station p={[1.35, 0.3, -1.6]} ry={-0.2} t={t} open={smooth(t, 0.3, 1.4)} /><Floater p={[1.0, 0.15, -0.3]} r={[0, 0.1, 0]} t={t} pose={ready(t)} /></Space> },
        { from: at("out") - 0.05, place: "宇宙ステーションの外", view: (u, p) => { const q = ease(u, 0.35, 1.5); return <Space t={t} c={cam([0.5, 0.7, 12.2], [0.4, 0.5, 10.4], [0, 0.2, 0], [0.1, 0.0, 0], p, 44)}><Station p={[1.35 - q * 0.5, 0.3 + q * 0.4, -1.6 - q * 2.2]} ry={-0.2} t={t} wow={q} /><Gust p={[0.4, 0.3, -1.2]} u={u - 0.3} /><Floater p={[lerp(1.0, 0.75, q), lerp(0.15, -0.35, q) + Math.sin(q * 3.14) * 0.5, lerp(-0.3, 1.6, q)]} r={[q * 0.2 - Math.sin(q * 3.14) * 0.6, 0.1 - q * 0.3, -Math.sin(q * 3.14) * 0.7]} t={t} pose={mixPose(ready(t), panic(t), Math.min(1, q * 3))} /></Space>; } },
        { from: at("boom") - 0.2, place: "宇宙空間", view: (u, p) => <Space t={t} c={cam([0.6, 0.5, 7.4], [0.2, 0.3, 6.6], [0, -0.25, 0], [0, -0.25, 0], p, 42)}><Station p={[-1.6, 1.4, -9]} ry={-0.3} t={t} wow={1} /><Floater p={[-0.45, 0, 0]} r={[0, 0.25, 0]} t={t} pose={checkSelf(t)} /><Balloon p={[1.0, 0.45, 0.2]} k={smooth(u, 0.1, 1.0)} q={t - pop} t={t} /></Space> },
        { from: at("freeze") - 0.2, place: "宇宙空間", view: (u, p) => <Space t={t} c={cam([-0.9, 0.5, 8.0], [-0.3, 0.3, 7.0], [0, -0.25, 0], [0, -0.25, 0], p, 42)}><Station p={[-1.6, 1.4, -9]} ry={-0.3} t={t} wow={1} /><Floater p={[0, 0, 0]} r={[0, -0.1, 0]} t={t} pose={t < crack && u > 0.8 ? { ...floaty(0.2), eyes: 1.4 } : checkSelf(t)} /><IceBlock k={ease(u, 0.35, 0.4)} q={t - crack} t={t} /></Space>,
          over: (u) => <Gauge label="体温" k={0.72} value="ほぼそのまま" o={inOut(u, crack - at("freeze") + 0.4, 99)} top={500} color="#FF9A7A" /> },
        { from: at("voice") - 0.2, place: "宇宙空間", view: (_, p) => <Space t={t} c={cam([1.4, 0.5, 8.0], [0.8, 0.4, 7.2], [-0.1, -0.05, 0], [-0.1, -0.05, 0], p, 44)}><Station p={[1.95, 0.75, -3.6]} ry={-0.1} t={t} wow={0.3} /><Floater p={[0.75, -0.25, 0.4]} r={[0, -0.5, 0.06]} t={t} pose={{ ...panic(t), lh: [0.26, 1.62, 0.36], rh: [-0.26, 1.62, 0.36], turn: 0, tilt: 0, nod: -0.05 }} /><Voice p={[0.62, 0.36, 0.62]} t={t} /></Space> },
        { from: at("breath") - 0.2, place: "宇宙空間", view: (u, p) => <Space t={t} c={cam([0.4, 0.6, 5.6], [0.1, 0.45, 4.7], [0, 0.12, 0], [0, 0.14, 0], p, 42)}><Floater t={t} r={[0, -0.1, 0]} pose={{ ...panic(t), lh: [0.52, 0.86, 0.12], rh: [-0.52, 0.86, 0.12], turn: 0, tilt: Math.sin(t * 24) * 0.02, nod: 0, mouth: "flat", eyes: 1.4, brow: 1.8 }} hold={<Lungs t={t} k={smooth(u, 0.2, 1.7)} />} /></Space> },
        { from: at("boil") - 0.2, place: "宇宙空間", view: (u, p) => <Space t={t} c={cam([-0.35, 0.95, 3.5], [-0.1, 0.85, 2.7], [0, 0.44, 0], [0, 0.46, 0], p, 42)}><Floater t={t} r={[0, 0.05, 0]} pose={{ ...panic(t), turn: 0, tilt: 0, nod: 0, eyes: 1.35, brow: 1.7 }} look={burnt(0.12)} fat={0.08} hold={<Fizz t={t} k={smooth(u, 0.25, 0.9)} />} /></Space> },
        { from: at("swell") - 0.2, place: "宇宙空間", view: (u, p) => <Space t={t} c={cam([0.8, 0.5, 7.6], [0.3, 0.35, 7.0], [0, -0.25, 0], [0, -0.25, 0], p, 42)}><Station p={[-1.6, 1.4, -9]} ry={-0.3} t={t} wow={1} /><Floater t={t} r={[0, -0.1, Math.sin(t * 1.4) * 0.1]} pose={{ ...panic(t), lh: [0.62, 1.1 + Math.sin(t * 6) * 0.06, 0.2], rh: [-0.62, 1.1 - Math.sin(t * 6) * 0.06, 0.2] }} look={burnt(0.15)} fat={smooth(u, 0.3, 2.0) + Math.sin(t * 9) * 0.02} /></Space> },
        { from: at("burn") - 0.2, place: "日なた", view: (u, p) => <Space t={t} sun={[0.72, 0.5, -0.28]} c={cam([-0.7, 0.4, 7.6], [-0.3, 0.3, 6.8], [0, -0.15, 0], [0, -0.15, 0], p, 44)}><Halo p={[6, 9.5, -30]} s={26} c="#FFE2A0" o={1} /><Halo p={[6, 9.5, -29]} s={9} c="#FFFDF2" o={1} /><directionalLight position={[8, 7, 10]} intensity={1.6 + Math.sin(t * 8) * 0.15} color="#FFE6B8" /><Floater t={t} p={[-0.2, 0, 0]} r={[0, 0.35, 0]} pose={{ ...panic(t), lh: [0.4, 1.78, 0.36], turn: 0.1 }} look={burnt(0.12 + 0.75 * smooth(u, 0.3, 1.7))} fat={0.6} /></Space>,
          over: (u) => <Gauge label="日焼け" k={smooth(u, 0.3, 1.7)} value={u < 1.0 ? "じりじり" : "ひどい"} o={inOut(u, 0.1, 99)} top={500} color="#FF6A4A" /> },
        { from: at("faint") - 0.2, place: "宇宙空間", view: (u, p) => <Space t={t} c={cam([0.3, 0.5, 6.0], [0.1, 0.7, 8.0], [0, 0.0, 0], [0, -0.3, 0], p, 42)}><Floater t={t} r={[0.1 * smooth(u, 0.4, 2.4), -0.1 - 0.3 * smooth(u, 0.4, 3), 0.3 * smooth(u, 0.5, 2.4)]} pose={mixPose(panic(t * 0.6), limp(t), smooth(u, 0.3, 1.1))} look={burnt(0.55)} fat={0.55} /></Space>,
          over: (u) => <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 42%, transparent 26%, rgba(2,4,14,.86) 74%)", opacity: 0.85 * smooth(u, 0.5, 1.8) }} /> },
        { from: at("ninety") - 0.2, place: "宇宙空間", view: (u, p) => <Space t={t} c={cam([0.8, 0.6, 8.4], [0.2, 0.4, 7.6], [-0.2, 0.25, 0], [-0.2, 0.15, 0], p, 44)}><Station p={[-3.6, 0.6, -5]} ry={-0.3} t={t} wow={1} /><Rescue t={t} u={u} /></Space>,
          over: (u) => <Gauge label="残り時間" k={(90 - s) / 90} value={`約${Math.max(0, Math.round(90 - s))}秒`} o={inOut(u, 0.1, 99)} top={500} color="#FF7A5A" /> },
        { from: at("saved") - 0.2, place: "空気のある部屋", view: (u, p) => <Stage {...cam([0.8, 2.0, 8.4], [0.2, 1.6, 7.2], [0, 0.6, 0], [0, 0.4, 0], p, 42)}><Airlock t={t} u={u} /></Stage> },
        { from: at("nasa") - 0.2, place: "1966年 アメリカの実験室", view: (u, p) => <Stage {...cam([0.6, 2.2, 12.6], [0.1, 1.9, 11], [0, 1.0, 0], [0, 0.9, 0], p, 44)}><Chamber t={t} u={u} /></Stage>,
          over: (u) => <Gauge label="部屋の空気" k={u < 2 ? 1 - smooth(u, 0.1, 0.8) : smooth(u, 1.9, 2.9)} value={u < 0.5 ? "ある" : u < 2.2 ? "ほぼゼロ" : "もどった"} o={inOut(u, 0.1, 99)} top={330} color="#9FE8D0" /> },
        { from: at("suit") - 0.2, place: "宇宙空間", view: (_, p) => <Space t={t} c={suC(p)}><Station p={[-1.6, 1.4, -9]} ry={-0.3} t={t} /><Suited t={t} /></Space>,
          over: (u, p) => <>{([["空気", [-0.45, 0.62, 0.2], -170, -90], ["気圧", [0.3, 0.05, 0.3], 200, -40], ["温度", [-0.2, -0.45, 0.2], -210, 60]] as [string, V3, number, number][]).map(([n, q, dx, dy], i) => { const [x, y] = project(suC(p), q); return <Tag key={n} x={x} y={y} dx={dx} dy={dy} o={inOut(u, 0.5 + i * 0.35, 99)} color="#FFC23A">{n}</Tag>; })}</> },
        { from: at("you") - 0.2, place: "いつもの原っぱ", view: (u, p) => <Stage {...cam([0.5, 1.6, 7.4], [0.0, 2.2, 9.4], [0, 0.55, 0], [0, 0.6, 0], smooth(p, 0, 1), 42)}><Meadow t={t} k={smooth(u, 1.2, 2.6)} /></Stage> },
      ],
    };
  },
};
export const Space3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
