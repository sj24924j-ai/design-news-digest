import type { Timeline } from "../../types";
import { GIRL, PAPA } from "../gravity3d/world";
import { Family, Street } from "../friction3d/world";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Dog, Doll, Stage, mixPose, mixV, project, stand, walk, type V3 } from "../../toy/kit";
import { Tower } from "../../toy/town";
import { Toy, type ToyDef } from "../../toy/Toy";
import { ease, lerp, smooth } from "../util";
import { Big, Block, Bones, HeartUp, RicePile, Scale, Seesaw, Snap, Sweat, Thousand, Tiny, Topple, Under, lookSelf, proud } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });

const def: ToyDef = {
  dir: "giant3d",
  rows: ["もしも体が*10倍*に", "*巨大化*したら？"],
  note: "※もしもの話です。体の形はそのまま、10倍に大きくなるとします",
  build: ({ t, at }) => {
    const G = at("grow") + 0.1, s = 10 ** smooth(t, G, G + 1.35), hit = at("snap") + 1.55, back = at("safe") + 0.75;
    const small = 10 ** (1 - smooth(t, back, back + 0.7)), fallT = t - at("trip") - 0.55, ang = Math.min(1.5, 0.05 * Math.exp(Math.max(0, fallT) * 2.05) - 0.05), land = at("trip") + 0.55 + Math.log(31) / 2.05;
    const hC = (p: number) => cam([2.6, 2.4, 27], [1.8, 2.8, 25.5], [0.5, 8.9, 0], [0.5, 9.2, 0], p, 46), bC = (p: number) => cam([1.4, 5.0, 19.5], [0.9, 6.4, 27.5], [-0.1, 1.9, 0], [0.1, 3.0, 0], p, 40);
    const tC = (p: number) => cam([15, 10, 54], [11, 10.5, 50], [1.6, 4.4, 0], [1.4, 3.6, 0], p, 46);
    const wt = smooth(t, at("but") + 0.4, at("but") + 2.4), spd = Math.min(78, 78 * Math.sin(Math.min(ang, 1.5) / 2) / Math.sin(0.75));
    return {
      title: at("tall") - 0.45, hits: [at("tall") + 0.1, hit + 0.45, land], flash: [hit],
      clock: t >= G - 0.6 && t < at("but") - 0.2 ? { label: "パパの身長", value: s > 9.99 ? "17" : (1.7 * s).toFixed(1), unit: "m" } : t >= at("but") - 0.2 && t < at("bone") - 0.2 ? { label: "パパの体重", value: t < at("thousand") ? "???" : t < at("thousand") + 2.0 ? String(Math.round(lerp(65, 65000, smooth(t, at("thousand"), at("thousand") + 2.0)) / 10) * 10) : "65", unit: t < at("thousand") + 2.0 ? "kg" : "トン" } : null,
      shots: [
        { from: 0, place: "いつもの商店街", view: (_, p) => <Stage {...cam([0.9, 1.5, 7.0], [0.4, 1.4, 5.8], [0, 1.0, 0], [0, 1.0, 0], p, 44)}><Street t={t}><Family t={t} z={0.4} girl={walk(t, 1.1)} papa={walk(t, 1.0, 2)} /></Street></Stage> },
        { from: G - 0.4, place: "町の交差点", view: () => { const q = smooth(t, G, G + 1.5); return <Stage {...cam([1.4, 1.8, 9], [16, 10, 46], [0.4, 1.2, 0], [0, 8.2, 0], q, 44)}><Block t={t}><Big t={t} s={s} pose={lookSelf(t)} /><Tiny t={t} p={[-2.2 - 1.8 * q, 0, 2 + 4 * q]} ry={0.5} /></Block></Stage>; } },
        { from: at("tall") - 0.15, place: "6階建てのビルの前", view: (_, p) => <Stage {...cam([10, 8, 60], [5, 9, 56], [1.6, 3.9, 0], [1.6, 4.1, 0], p, 42)}><Block t={t} cars={false} near={false}><Big t={t} s={10} p={[-3.2, 0, 0]} pose={proud(t)} /><Tower p={[8.4, 0, 1]} floors={6} cols={3} wall="#F3E9C9" seed={61} /><Tiny t={t} p={[2.0, 0, 7]} ry={-0.4} s={1.6} /></Block></Stage> },
        { from: at("step") - 0.2, place: "町の大通り", view: (u) => { const z = -26 + u * 7.4; return <Stage pos={[-4.6 + u * 0.3, 2.0, 20]} look={[0, 6.4 + u * 0.2, -4]} fov={58}><Block t={t} at={[0, 4, z]} area={26} cars={false}><Big t={t} s={9.6} p={[0, 0.2 * Math.abs(Math.sin(u * 3.14)), z]} pose={{ ...walk(u, 0.5, 1.2), nod: 0.15 }} /><Tiny t={t} p={[-5.8, 0, 11.4]} ry={2.4} s={1.1} /></Block></Stage>; } },
        { from: at("but") - 0.25, place: "巨大な体重計", view: (_, p) => <Stage {...cam([6, 6.5, 48], [3, 5, 42], [0, 4.6, 0], [0, 4.0, 0], ease(p, 0.1, 0.8), 44)}><Scale t={t} k={wt} /></Stage> },
        { from: at("thousand") - 0.25, place: "体重を箱で表すと", view: (u, p) => <Stage {...cam([-8, 8.4, 30], [-5, 9.6, 33], [0.5, 1.6, -1], [0.7, 1.7, -1], p, 44)}><Thousand t={t} n={1060 * smooth(u, 0.2, 2.5)} /></Stage>,
          over: (u, p) => { const [x, y] = project(cam([-8, 8.4, 30], [-5, 9.6, 33], [0.5, 1.6, -1], [0.7, 1.7, -1], p, 44), [-5.6, 0.95, 2.6]); return <Tag x={x} y={y} dx={40} dy={-250} o={inOut(u, 0.4, 99)} color="#FFB43A">いつものパパ</Tag>; } },
        { from: at("elephant") - 0.25, place: "大きなシーソー", view: (u, p) => <Stage {...cam([6, 11, 76], [4, 11.6, 72], [0.4, 3.0, 0], [0.4, 3.2, 0], p, 46)}><Seesaw t={t} k={smooth(u, 0.1, 1.9)} /></Stage> },
        { from: at("bone") - 0.25, place: "足の骨くらべ", view: (_, p) => <Stage {...bC(p * 0.3)}><Bones t={t} load={0} crack={0} /></Stage>,
          over: (u, p) => <>{([[-2.35, 1.0, 1.95, 20, -330, "いつもの骨"], [2.0, 4.0, 0.6, 60, -330, "太さ 100倍"]] as const).map(([a, b, c, dx, dy, n], i) => { const [x, y] = project(bC(p * 0.3), [a, b, c]); return <Tag key={n} x={x} y={y} dx={dx} dy={dy} o={inOut(u, 0.5 + i * 0.6, 99)} color="#FFC23A">{n}</Tag>; })}</> },
        { from: at("load") - 0.2, place: "足の骨くらべ", view: (u, p) => <Stage {...bC(0.3 + 0.7 * ease(p, 0, 0.55))}><Bones t={t} load={Math.min(10, u * 7)} crack={smooth(u, 1.0, 2.1)} /></Stage> },
        { from: at("snap") - 0.2, place: "町の大通り", view: (_, p) => <Stage {...cam([6, 8, 40], [3.5, 6.6, 33], [0, 5.6, 0], [0, 2.4, 0], smooth(p, 0.3, 0.9), 46)}><Snap t={t} q={t - hit} /></Stage> },
        { from: at("heart") - 0.25, place: "巨大なパパの胸の中", view: (_, p) => <Stage {...hC(p)}><HeartUp t={t} /></Stage>,
          over: (u, p) => { const [x, y] = project(hC(p), [0.3, 13.6, 2.7]); return <Tag x={x} y={y} dx={-250} dy={-20} o={inOut(u, 0.7, 99)} color="#FF8A98">3m以上</Tag>; } },
        { from: at("rice") - 0.25, place: "1日分のごはん", view: (u, p) => <Stage {...cam([-0.8, 3.4, 15.5], [-0.2, 3.9, 16.6], [0.1, 1.5, 0], [0.1, 1.6, 0], p, 46)}><RicePile t={t} k={smooth(u, 0.0, 2.2)} /></Stage>,
          over: (u) => <Gauge label="おにぎり" k={smooth(u, 0, 2.2)} value={`${Math.round(2000 * smooth(u, 0, 2.2))}個`} o={inOut(u, 0.1, 99)} top={330} color="#FFD84D" /> },
        { from: at("sweat") - 0.25, place: "町の交差点", view: (_, p) => <Stage {...cam([-3.4, 2.6, 30], [-2.4, 2.4, 27.5], [-0.3, 4.6, 0], [-0.3, 4.6, 0], p, 54)}><Sweat t={t} /></Stage> },
        { from: at("trip") - 0.25, place: "町の交差点", view: (_, p) => <Stage {...tC(p)}><Topple t={t} a={ang} q={t - land} /></Stage>,
          over: (u) => <Gauge label="頭の速さ" k={spd / 80} value={`時速${Math.round(t > land ? 78 : spd)}km`} o={inOut(u, 0.4, 99)} top={330} color="#FF8A5A" /> },
        { from: at("sea") - 0.25, place: "広い海の中", view: (u, p) => <Stage {...cam([3, 1, 30], [1, 2.4, 27], [0, -0.4, 0], [0, -0.2, 0], p, 48)}><Under t={t} u={u} whale={false} /></Stage> },
        { from: at("whale") - 0.2, place: "広い海の中", view: (u, p) => <Stage {...cam([-6, 2, 27], [-4, 1.4, 29], [0.4, -1.4, 0], [0.4, -1.2, 0], p, 50)}><Under t={t} u={u} whale /></Stage> },
        { from: at("safe") - 0.25, place: "町の交差点", view: () => { const q = smooth(t, back, back + 0.9); return <Stage {...cam([12, 8, 46], [1.2, 1.6, 8.8], [0, 5.2, 0], [0, 0.3, 0], q, 44)}><Block t={t} cars={false}><Big t={t} s={small} pose={mixPose(proud(t), stand(t), q)} p={[0.6 * q, 0, 0]} /><Tiny t={t} p={[-4 + 3.5 * q, 0, 5 - 4.8 * q]} ry={0.4 - 0.2 * q} calm={q > 0.6} /></Block></Stage>; } },
        { from: at("you") - 0.25, place: "いつもの商店街", view: (_, p) => <Stage {...cam([0.3, 1.5, 6.0], [0.8, 1.9, 8.2], [0, 0.7, 0], [0, 0.6, 0], p, 44)}><Street t={t}><Doll p={[-0.72, 0, 0.4]} ry={0.15} s={0.78} look={GIRL} pose={{ ...stand(t), lh: [0.42, 1.75 + Math.sin(t * 7) * 0.08, 0.12] }} t={t} /><Doll p={[0.66, 0, 0.1]} ry={-0.15} look={PAPA} pose={{ ...stand(t, 2), rh: [-0.44, 1.0, 0.25] }} t={t + 1} /><Dog p={[0.02, 0, 1.25]} t={t} /></Street></Stage> },
      ],
    };
  },
};
export const Giant3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
