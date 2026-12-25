import type { Timeline } from "../../types";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Stage, floaty, mixV, project, stand, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { lerp, smooth } from "../util";
import { Above, Belts, CableModel, Crew, Falling, Iss, Lift, Nano, PlaneHigh, Port, Road, hop, hopPose } from "./world";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov = 46) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const def: ToyDef = {
  dir: "elev3d",
  rows: ["もしも*宇宙エレベーター*に", "*乗れたら*？"],
  note: "※時速200kmでのぼる構想をもとに計算しています",
  build: ({ t, at }) => {
    const S = (c: string) => at(c) - 0.2;
    // 時速200kmでのぼった時の経過
    const clock = t < S("plane") || t >= S("cable") ? null : t < S("space") ? { value: `${Math.round(3 * smooth(t, S("plane"), at("plane") + 0.7))}`, unit: "分" } : t < S("iss") ? { value: `${Math.round(lerp(3, 30, smooth(t, S("space"), at("space") + 0.7)))}`, unit: "分" } : t < S("mars") ? { value: "2", unit: "時間" } : t < S("moon") ? { value: `${Math.round(lerp(2, 20, smooth(t, S("mars"), at("mars") + 0.7)))}`, unit: "時間" } : t < S("zero") ? { value: "2", unit: "日" } : t < S("flip") ? { value: "7", unit: "日半" } : { value: "20", unit: "日" };
    const cl = clock ? { label: "出発してから", ...clock } : null;
    const inn = (p: number) => cam([0.1, 1.5, 7.7], [0, 1.4, 6.9], [0, 0.8, 0], [0, 0.8, 0], p);
    const kg = (v: number, u: number, from: number) => <Gauge label="体重60kgの人" k={lerp(from, v, smooth(u, 0.2, 1.2)) / 60} value={`${Math.round(lerp(from, v, smooth(u, 0.2, 1.2)))}kg`} o={inOut(u, 0.1, 99)} top={480} w={450} color="#FFC23A" />;
    const cE = (p: number) => cam([0, 0.4, 0], [0, 0.4, 0], [0, 0.4, -10], [0, 0.4, -10], p);
    return {
      title: at("plane") - 0.5, hits: [], flash: [at("zero") + 0.9], clock: cl,
      shots: [
        { from: 0, place: "赤道の海", view: (u, p) => <Stage {...cam([3.4, 0.4, 11.4], [2.8, 0.2, 10.4], [0, 1.9, 0], [0, 2.4, 0], p)}><Port t={t} y={0.35 * smooth(u, 0.7, 2.4)} /></Stage> },
        { from: S("go"), place: "赤道の海", view: (u) => { const y = 0.4 + u * u * 5.5 + u * 2; return <Stage pos={[2.6, y + 5.2, 9.4]} look={[0, y + 0.7, 0]} fov={52}><Port t={t} y={y} /></Stage>; } },
        { from: S("plane"), place: "高さ 10km", view: (u, p) => <Stage {...cam([0.6, 1.9, 10.4], [0.2, 1.7, 9.2], [0.3, 0.9, 0], [0.3, 0.9, 0], p)}><PlaneHigh t={t} u={u} /></Stage> },
        { from: S("space"), place: "高さ 100km", view: (_, p) => <Above c={cam([0.4, 2.1, 9.0], [0.1, 1.8, 7.8], [0, 0.8, 0], [0, 0.8, 0], p)} t={t} at={[3, -57, -34]} r={52}><Lift t={t} roll={9} night><Crew t={t} /></Lift></Above> },
        { from: S("iss"), place: "高さ 400km", view: (u, p) => <Above c={cam([0.2, 1.6, 10.4], [0, 1.6, 9.8], [0, 0.75, 0], [0, 0.75, 0], p)} t={t} at={[4, -50, -40]} r={44}><Lift t={t} p={[-0.9, 0, 0]} roll={9} night><Crew t={t} pose={{ ...stand(t), lh: [0.5, 1.5, 0.3], turn: 0.6, nod: -0.15, mouth: "open", eyes: 1.35, brow: 1 }} /></Lift><Iss p={[lerp(9, 2.5, smooth(u, 0, 2.4)) - u * 0.15, 2.7, -4.4]} r={[0.5, 0.35, 0.05]} s={0.62} /></Above> },
        { from: S("still"), place: "高さ 400km", view: (u, p) => { const y = hop(u - 0.3, 2.1, 0.885); return <Above c={inn(p)} t={t} at={[4, -50, -40]} r={44}><Lift t={t} roll={9} night><Crew t={t} y={Math.max(0, y)} dy={0} pose={y > 0.04 ? hopPose(t, y) : { ...stand(t), hip: 0.8, lh: [0.44, 0.9, 0.1], rh: [-0.44, 0.9, 0.1], mouth: "flat", brow: 1.4, nod: 0.12, eyes: 1.2 }} /></Lift></Above>; }, over: (u) => kg(53, u, 60) },
        { from: S("why"), place: "地球をまわる軌道（模型）", view: (u, p) => <Above c={cam([0, 1.7, 8.2], [0, 1.5, 7.4], [0, -0.2, 0], [0, -0.2, 0], p)} t={t} at={[0, 0, 0]} r={1.5}><Falling a={3.7 + u * 0.55} /></Above>, over: (u, p) => { const c = cam([0, 1.7, 8.2], [0, 1.5, 7.4], [0, -0.2, 0], [0, -0.2, 0], p), a = 3.7 + u * 0.55, [x, y] = project(c, [Math.cos(a) * 2.12, -Math.sin(a) * 2.12 * 0.34, -Math.sin(a) * 2.12 * 0.94]); return <Tag x={x} y={y} dx={620 - x} dy={-190} o={inOut(u, 0.3, 99)} color="#FFE27A">宇宙ステーション</Tag>; } },
        { from: S("mars"), place: "高さ 約3900km", view: (u, p) => { const y = hop(u - 0.2, 2.1, 0.38); return <Above c={inn(p)} t={t} at={[5, -15, -24]} r={13}><Lift t={t} roll={9} night><Crew t={t} y={y} dy={hop(u - 0.5, 1.4, 0.38)} pose={hopPose(t, y)} /></Lift></Above>; }, over: (u) => kg(23, u, 53) },
        { from: S("moon"), place: "高さ 約8900km", view: (u, p) => { const y = Math.min(1.35, hop(u - 0.1, 2.05, 0.167)); return <Above c={inn(p)} t={t} at={[5.5, -8.5, -26]} r={8.6}><Lift t={t} roll={9} night><Crew t={t} y={y} dy={hop(u - 0.5, 1.5, 0.167)} pose={hopPose(t, y)} /></Lift></Above>; }, over: (u) => kg(10, u, 23) },
        { from: S("belt"), place: "地球をかこむ帯（模型）", view: (u, p) => <Above c={cam([1.6, 3.4, 12.6], [1.2, 3.0, 11.6], [0.9, -0.4, 0], [0.9, -0.4, 0], p)} t={t} at={[0, 0, 0]} r={1}><Belts t={t} k={0.12 + u * 0.16} /></Above>, over: (u) => <Tag x={760} y={860} dx={-40} dy={-240} o={inOut(u, 0.4, 99)} color="#FF9AB0">放射線の帯</Tag> },
        { from: S("zero"), place: "高さ 3万6000km", view: (u, p) => { const k = smooth(u, 0.6, 2.2), a = stand(t), b = floaty(t * 0.6); return <Above c={inn(p)} t={t} at={[6.5, -4.2, -30]} r={4.9}><Lift t={t} night><group position={[0.42 + 0.1 * k, 1.05 * k, 0]} rotation={[0.25 * k, 0.2 * k, 0.45 * k]}><group position={[-0.42, 0, -0.35]}><CrewGirl t={t} pose={k < 0.05 ? a : { ...b, mouth: "smile", eyes: 1.1, brow: 0.6 }} /></group></group><DogFloat t={t} k={k} /></Lift></Above>; }, over: (u) => kg(0, u, 10) },
        { from: S("earth"), place: "静止軌道の駅の窓", view: (_, p) => <Above c={cE(p)} t={t} at={[0, 0.65, -60]} r={9.13} moon={[7.6, 10.4, -60]} moonR={0.27}><WindowGirl t={t} /></Above>, over: (u) => <><Tag x={826} y={582} dx={-90} dy={-235} o={inOut(u, 0.5, 99)} color="#FFF1C8">いつもの月の大きさ</Tag></> },
        { from: S("flip"), place: "高さ 約10万km", view: (u, p) => { const k = smooth(u, 0.4, 1.5); return <Above c={inn(p)} t={t} at={[4.5, -9.0, -60]} r={3.8}><Lift t={t} night><group position={[0, lerp(0, 3.1, k), 0]} rotation={[0, 0, Math.PI * k]}><Crew flip t={t} pose={k > 0.05 && k < 0.95 ? { ...floaty(t), eyes: 1.5 } : { ...stand(t), lh: [0.5, 1.3, 0.2], rh: [-0.5, 1.3, 0.2], mouth: "open", eyes: 1.35, brow: 1.2 }} /></group></Lift></Above>; }, over: (u) => <Tag x={540} y={470} dx={230} dy={-60} o={inOut(u, 1.4, 99)} color="#FFC23A">ここが床</Tag> },
        { from: S("cable"), place: "本当の比率の模型", view: (u) => { const k = smooth(u, 0.1, 1.4), z = lerp(8, 46, k); return <Above c={{ pos: [0, lerp(1, 4.9, k), z], look: [0, lerp(0.2, 4.9, k), 0], fov: 46 }} t={t} at={[0, 0, 0]} r={1}><CableModel t={t} k={k} /></Above>; }, over: (u) => <><Tag x={540} y={1185} dx={-250} dy={-60} o={inOut(u, 1.3, 99)} color="#7FC8FF">地球</Tag><Tag x={550} y={876} dx={240} dy={-40} o={inOut(u, 1.5, 99)} color="#FFC23A">駅</Tag><Tag x={550} y={418} dx={230} dy={60} o={inOut(u, 1.7, 99)}>おもり</Tag></> },
        { from: S("nano"), place: "研究室（想像図）", view: (u, p) => <Stage {...cam([0, 1.9, 5.4], [0, 1.75, 4.5], [0, 0.95, 0.4], [0, 0.93, 0.5], p)}><Nano t={t} k={smooth(u, 0.2, 1.6)} /></Stage>, over: (u) => <Tag x={560} y={1010} dx={200} dy={140} o={inOut(u, 1.3, 99)} color="#7FE9FF">約50cm</Tag> },
        { from: S("you"), place: "宇宙行きの道（想像図）", view: (u, p) => <Stage {...cam([0.1, 1.7, 8.6], [0, 1.6, 7.6], [0, 1.7, 0], [0.1, 2.0, 0], p, 50)}><Road t={t} u={u} /></Stage> },
      ],
    };
  },
};
import { Dog, Doll } from "../../toy/kit";
import type { Pose } from "../../toy/kit";
import { GIRL } from "../gravity3d/world";
const CrewGirl: React.FC<{ t: number; pose: Pose }> = ({ t, pose }) => <Doll p={[0.42, 0, 0.35]} ry={-0.12} s={0.84} look={GIRL} pose={pose} t={t} />;
const DogFloat: React.FC<{ t: number; k: number }> = ({ t, k }) => <group position={[-0.68, k * (0.6 + Math.sin(t * 1.3) * 0.08), 0.45]} rotation={[0.5 * k, -0.3, -0.5 * k + Math.sin(t) * 0.1 * k]}><Dog p={[0, 0, 0]} s={0.95} t={t} alert={k} /></group>;
/** 窓ぎわで地球をながめる、うしろ姿。カメラは原点。 */
const WindowGirl: React.FC<{ t: number }> = ({ t }) => <group position={[-0.55, -1.45, -5.2]}><Doll p={[0, 0.02 + Math.sin(t) * 0.05, 0]} ry={Math.PI - 0.25} s={0.84} look={GIRL} pose={{ ...floaty(t * 0.4), lh: [0.5, 1.45, 0.3], rh: [-0.4, 1.1, 0.3], nod: -0.2, turn: 0.1 }} t={t} /></group>;
export const Elev3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
