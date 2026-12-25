import type { Timeline } from "../../types";
import { FONT } from "../../shorts/moon/hud";
import { lerp, smooth } from "../../shorts/util";
import { Gauge, inOut } from "../../toy/hud";
import { Stage, project } from "../../toy/kit";
import { cam, tag } from "../cam";
import { Film, type FilmDef } from "../Film";
import * as W from "./world";

const def: FilmDef = {
  dir: "island",
  rows: ["もしも*無人島*に", "*1人で流されたら*？"],
  note: "※実話と研究をもとにした想像です。危険なので、まねしないでください",
  build: ({ t, at }) => {
    const F = (c: string) => at(c) - 0.2;
    /** 人が主役の、ふつうの画 */
    const c1 = (p: number, x = 0) => cam([x, 1.75, 8.2], [x, 1.65, 7.4], [x, 1.35, 0], [x, 1.35, 0], p, 40), low = (p: number, x = 0) => cam([x, 1.35, 6.6], [x, 1.3, 5.9], [x, 0.75, 0], [x, 0.75, 0], p, 40), st = (p: number) => cam([0, 2.5, 9.6], [0, 2.4, 9], [0, 1.25, 0], [0, 1.25, 0], p, 40);
    const D: [string, number][] = [["wake", 1], ["thirst", 3], ["rain", 4], ["nofire", 7], ["fire", 9], ["fish", 12], ["hut", 13], ["alone", 30], ["plane", 33]], off = [["real", "wake"], ["eat", "hut"], ["selkirk", "friend"], ["help", "mirror"]].some(([a, b]) => t >= F(a) && t < F(b)) || t < F("wake") || t >= F("slow");
    const day = D.filter(([c]) => t >= F(c)).pop()?.[1] ?? 1;
    return {
      title: [at("cast") - 0.1, at("real") - 0.2], count: off ? null : { label: "無人島", value: `${day}`, unit: "日目", hot: day === 3 },
      shots: [
        { from: 0, place: null, view: (_, p) => <Stage {...cam([0, 2.5, 9.6], [0, 2.3, 9], [0, 0.35, 0], [0, 0.35, 0], p)} fog={["#4A5670", 14, 70]}><W.Wreck t={t} u={t} /></Stage> },
        { from: F("cast"), place: null, view: (_, p) => <Stage {...cam([60, 330, 780], [30, 270, 640], [0, 118, 0], [0, 108, 0], p)}><W.Far t={t} /></Stage> },
        { from: F("real"), place: "2021年・バハマの島（イメージ）", view: (_, p) => <Stage {...c1(p)}><W.Three33 t={t} /></Stage> },
        { from: F("ask"), place: "夕方の砂浜", view: (_, p) => <Stage {...c1(p)}><W.Behind t={t} /></Stage> },
        { from: F("wake"), place: "どこかの島の砂浜", view: (u, p) => <Stage {...low(p)}><W.Wake t={t} u={u} /></Stage> },
        { from: F("japan"), place: "日本の島を100にすると（イメージ）", view: (u, p) => <Stage {...cam([0, 8.6, 15.5], [0, 8, 14.8], [0, -0.75, 0], [0, -0.75, 0], p, 36)}><W.Hundred t={t} u={u} /></Stage>, over: (u) => <Gauge label="無人島" k={0.97 * smooth(u, 2.2, 3.4)} value={`約${Math.round(97 * smooth(u, 2.2, 3.4))}％`} o={inOut(u, 2.0, 99)} top={130} color="#7FE9A8" /> },
        { from: F("limit"), place: "生きられる日数の目安", view: (u, p) => <Stage {...cam([0.8, 2.6, 11.4], [0.8, 2.5, 10.8], [0.8, 1.15, 0], [0.8, 1.15, 0], p, 38)}><W.Days u={u} /></Stage>, over: (u, p) => { const c = cam([0.8, 2.6, 11.4], [0.8, 2.5, 10.8], [0.8, 1.15, 0], [0.8, 1.15, 0], p, 38); return <>{tag(c, [3.6, 2.55, -1], 60, -110, inOut(u, 1.4, 99), "食べ物なし　数週間", "#F2A03A")}{tag(c, [-2.05, 0.35, 0.6], 330, -40, inOut(u, 3.0, 99), "水なし　約3日", "#7FDCFF")}</>; } },
        { from: F("first"), place: "島の林の前", view: (u, p) => <Stage {...cam([0.6, 1.75, 8.4], [0.6, 1.7, 7.8], [0.6, 1.5, 0], [0.6, 1.5, 0], p)}><W.Think t={t} u={u} /></Stage> },
        { from: F("sea"), place: "波うちぎわ", view: (u, p) => <Stage {...cam([0.5, 1.5, 4.2], [0.5, 1.4, 3.6], [0.5, 0.7, -2.4], [0.5, 0.7, -2.4], p)}><W.NoSea t={t} u={u} /></Stage> },
        { from: F("why"), place: "体の中の水（イメージ）", view: (u, p) => <Stage {...st(p)}><W.Salt t={t} u={u} /></Stage>, over: (u, p) => <>{tag(st(p), [-3.6, 1.3, 0.3], -60, -290, inOut(u, 0.5, 99), "飲んだ海水", "#7FDCFF")}{tag(st(p), [3.6, 2.0, 0.3], 60, -210, inOut(u, 2.2, 99), "出ていく水", "#F2CE4A")}</> },
        { from: F("shade"), place: "昼の日かげ", view: (u, p) => { const c = cam([0.4, 1.7, 7.6], [0.4, 1.6, 7], [0.4, 1.25, 0], [0.4, 1.25, 0], p, 42); return <Stage {...c}><W.Shade t={t} u={u} eye={c.pos} /></Stage>; } },
        { from: F("night"), place: "1日目の夜", view: (_, p) => <Stage {...cam([0, 1.8, 7.6], [0, 1.9, 8.6], [0, 1.6, 0], [0, 1.9, 0], p, 44)}><W.Dark t={t} /></Stage> },
        { from: F("thirst"), place: "昼の砂浜", view: (u, p) => { const c = c1(p); return <Stage {...c} roll={Math.sin(t * 1.3) * 0.025}><W.Thirst t={t} u={u} eye={c.pos} /></Stage>; }, over: (u) => <Gauge label="体の水分" k={lerp(0.6, 0.24, smooth(u, 0.4, 3))} value="危険" o={inOut(u, 0.3, 99)} top={130} color="#FF7A5C" /> },
        { from: F("coco"), place: "林の中", view: (u, p) => <Stage {...cam([0.4, 1.7, 6.8], [0.4, 1.6, 6.2], [0.4, 1.0, 0], [0.4, 1.0, 0], p, 42)}><W.Nut t={t} u={u} /></Stage>, over: (u) => { const k = smooth(u, 2.1, 3.4); return <Gauge label="1個分の水" k={k} value={`${Math.round(300 * k)}mL`} o={inOut(u, 1.8, 99)} top={130} color="#7FDCFF" />; } },
        { from: F("ten"), place: "必要な数", view: (u, p) => <Stage {...cam([-0.6, 2.4, 8.2], [-0.6, 2.2, 7.6], [-0.6, 0.95, 0], [-0.6, 0.95, 0], p, 40)}><W.Ten t={t} u={u} /></Stage>, over: (u) => { const n = Math.min(10, Math.max(0, Math.floor((u - 0.7) / 0.2) + 1)); return <Gauge label="1日分の水" k={n / 10} value={`${(n * 0.3).toFixed(1)}L`} o={inOut(u, 0.4, 99)} top={130} color="#7FDCFF" />; } },
        { from: F("belly"), place: "林の中", view: (_, p) => <Stage {...c1(p)}><W.Belly t={t} /></Stage> },
        { from: F("rain"), place: "雨の砂浜", view: (u, p) => <Stage {...c1(p)} fog={["#B4BEC9", 14, 90]}><W.Rain t={t} u={u} /></Stage> },
        { from: F("cloth"), place: "雨をためる布", view: (u, p) => <Stage {...cam([0.2, 3.3, 6.6], [0.2, 3.0, 6.0], [0.2, 1.0, 0], [0.2, 1.05, 0], p, 42)} fog={["#B4BEC9", 14, 60]}><W.Cloth t={t} u={u} /></Stage>, over: (u, p) => <>{tag(cam([0.2, 3.3, 6.6], [0.2, 3.0, 6.0], [0.2, 1.0, 0], [0.2, 1.05, 0], p, 42), [-1.0, 1.8, 1.87], -330, 130, inOut(u, 0.4, 99), "1m × 1m")}<Gauge label="たまった水" k={smooth(u, 0.4, 3.6)} value={`${Math.round(10 * smooth(u, 0.4, 3.6))}L`} o={inOut(u, 0.3, 99)} top={130} color="#7FDCFF" /></> },
        { from: F("boil"), place: "火があれば（想像）", view: (u, p) => <Stage {...cam([0.5, 1.75, 6.6], [0.4, 1.65, 6], [0.5, 1.0, 0], [0.4, 1.0, 0], p, 42)}><W.Boil t={t} u={u} /></Stage>, over: (u) => <Gauge label="ふっとう" k={smooth(u, 0.8, 4.2)} value={`${Math.round(60 * smooth(u, 0.8, 4.2))}秒`} o={inOut(u, 0.4, 99)} top={130} color="#FFB43A" /> },
        { from: F("nofire"), place: "夜の林の前", view: (_, p) => <Stage {...low(p)}><W.NoFire t={t} /></Stage> },
        { from: F("rub"), place: "火おこし", view: (u, p) => <Stage {...cam([0.2, 1.5, 5.0], [0.2, 1.4, 4.4], [0.2, 0.65, 0.4], [0.2, 0.65, 0.4], p, 40)}><W.Rub t={t} u={u} /></Stage>, over: (u) => { const k = smooth(u, 0.4, 3.6); return <Gauge label="木の温度" k={k * 0.95} value={k > 0.97 ? "約400度" : `${Math.round((30 + 365 * k) / 10) * 10}度`} o={inOut(u, 0.3, 99)} top={130} color="#FF9A4A" />; } },
        { from: F("damp"), place: "しめった木", view: (u, p) => <Stage {...cam([0.2, 1.5, 5.8], [0.2, 1.4, 5.2], [0.2, 0.8, 0.4], [0.2, 0.8, 0.4], p, 40)}><W.Damp t={t} u={u} /></Stage> },
        { from: F("fire"), place: "夕方の砂浜", view: (u, p) => <Stage {...cam([0.2, 1.7, 7.2], [0.2, 1.6, 6.4], [0.2, 1.15, 0], [0.2, 1.15, 0], p, 42)}><W.Lit t={t} u={u} /></Stage> },
        { from: F("uses"), place: "夜のたき火", view: (_, p) => <Stage {...cam([0.4, 1.7, 6.8], [0.4, 1.6, 6.2], [0.4, 0.95, 0], [0.4, 0.95, 0], p, 42)}><W.Uses t={t} /></Stage> },
        { from: F("fish"), place: "サンゴの海", view: (u, p) => <Stage {...cam([0, 2.2, 8], [0, 2.1, 7.4], [0, 1.6, 0], [0, 1.6, 0], p)}><W.Poison t={t} u={u} /></Stage>, over: (u, p) => tag(cam([0, 2.2, 8], [0, 2.1, 7.4], [0, 1.6, 0], [0, 1.6, 0], p), [0.3, 2.3, 0.6], 420, -190, inOut(u, 2.2, 99), "焼いても残る毒", "#FF7A5C") },
        { from: F("eat"), place: "33日間の食べ物（イメージ）", view: (u, p) => <Stage {...cam([0, 2.6, 6.6], [0, 2.4, 6.1], [0, 0.4, 0.4], [0, 0.4, 0.4], p, 40)}><W.Menu t={t} u={u} /></Stage> },
        { from: F("hut"), place: "高い場所の寝床", view: (u, p) => <Stage {...cam([0.2, 2.9, 7.8], [0.2, 2.7, 7.2], [0.2, 0.85, 0], [0.2, 0.85, 0], p, 42)}><W.Hut t={t} u={u} /></Stage>, over: (u, p) => tag(cam([0.2, 2.9, 7.8], [0.2, 2.7, 7.2], [0.2, 0.85, 0], [0.2, 0.85, 0], p, 42), [5.0, -0.5, -4.4], 0, -130, inOut(u, 2.6, 99), "満ち潮の波", "#7FDCFF") },
        { from: F("alone"), place: "30日目の夕方", view: (_, p) => <Stage {...cam([0.2, 1.35, 6.2], [0.2, 1.5, 7.6], [0.2, 0.75, 0], [0.2, 1.2, 0], p, 40)}><W.Alone t={t} /></Stage> },
        { from: F("selkirk"), place: "約300年前・南太平洋の島（想像図）", view: (_, p) => <Stage {...c1(p)}><W.Selkirk t={t} /></Stage> },
        { from: F("words"), place: "約300年前・助けられた日（想像図）", view: (_, p) => <Stage {...cam([0.4, 1.75, 7.8], [0.4, 1.65, 7.2], [0.4, 1.35, 0], [0.4, 1.35, 0], p, 40)}><W.Words t={t} /></Stage>, over: (u, p) => { const c = cam([0.4, 1.75, 7.8], [0.4, 1.65, 7.2], [0.4, 1.35, 0], [0.4, 1.35, 0], p, 40); return <>{tag(c, [-1.25, 1.85, 0.7], -60, -120, inOut(u, 0.8, 99), "た……す……", "#FFD24A")}{tag(c, [1.35, 1.9, 0.8], 90, -110, inOut(u, 1.9, 99), "？")}</>; } },
        { from: F("friend"), place: "ヤシの実の相棒", view: (u, p) => <Stage {...cam([0.6, 1.5, 6.4], [0.6, 1.4, 5.8], [0.6, 0.85, 0], [0.6, 0.85, 0], p, 42)}><W.Friend t={t} u={u} /></Stage> },
        { from: F("plane"), place: "砂浜", view: (u, p) => <Stage {...cam([0, 1.3, 7.6], [0, 1.2, 7.2], [0, 2.1, 0], [0, 2.1, 0], p, 46)}><W.Spot t={t} u={u} /></Stage> },
        { from: F("small"), place: "高さ300mから見た島", view: (_, p) => { const c = cam([4, 303, 95], [4, 303, 95], [4, 0, 48], [4, 0, 48], p, lerp(42, 38, p)); return <Stage {...c}><W.Above t={t} /></Stage>; }, over: (u, p) => { const c = cam([4, 303, 95], [4, 303, 95], [4, 0, 48], [4, 0, 48], p, lerp(42, 38, p)), [x, y] = project(c, W.HERE, [1920, 1080]), k = 1 - smooth(u, 0.5, 1.2); return <><div style={{ position: "absolute", left: x - 34 - 160 * k, top: y - 34 - 160 * k, width: 68 + 320 * k, height: 68 + 320 * k, borderRadius: "50%", border: "6px solid #FF5A3C", boxSizing: "border-box", opacity: inOut(u, 0.5, 99) }} />{tag(c, [W.HERE[0], W.HERE[1], W.HERE[2]], 260, -120, inOut(u, 1.3, 99), "ここに人がいる", "#FF7A5C")}</>; } },
        { from: F("help"), place: "2024年・ピケロット島（想像図）", view: (u, p) => <Stage {...cam([4, 46, 92], [4, 36, 87], [4, 3, 63], [4, 3, 63], p, 40)}><W.Above t={t} sign={smooth(u, 0.6, 3.6)} people={3} /></Stage> },
        { from: F("mirror"), place: "鏡で合図", view: (u, p) => <Stage {...cam([-0.2, 1.75, 6.2], [0, 1.7, 5.6], [0.7, 1.35, 0], [0.8, 1.35, 0], p, 44)}><W.Mirror t={t} u={u} /></Stage>, over: (u) => <Gauge label="届く距離" k={smooth(u, 0.9, 3)} value="15km以上" o={inOut(u, 0.8, 99)} top={130} color="#FFE27A" /> },
        { from: F("three"), place: "3つの火", view: (_, p) => <Stage {...cam([0, 3.6, 9.4], [0, 4.2, 10.2], [0, 0.9, 0], [0, 0.9, 0], p, 42)}><W.Trio t={t} /></Stage> },
        { from: F("rescue"), place: "33日目の砂浜", view: (u, p) => <Stage {...cam([0, 1.7, 9.4], [0, 1.6, 8.8], [0, 2.35, 0], [0, 2.3, 0], p, 44)}><W.Rescue t={t} u={u} /></Stage> },
        { from: F("slow"), place: "病院", view: (_, p) => <Stage {...cam([0.4, 1.8, 6.2], [0.3, 1.7, 5.6], [0.4, 1.0, 0], [0.3, 1.0, 0], p, 42)}><W.Bowl t={t} /></Stage> },
        { from: F("call"), place: "家族の家（想像図）", view: (_, p) => <Stage {...cam([-0.4, 1.8, 6.0], [-0.4, 1.7, 5.4], [-0.4, 1.05, 0], [-0.4, 1.05, 0], p, 42)}><W.Call t={t} /></Stage> },
        { from: F("tell"), place: "出発の前", view: (_, p) => <Stage {...cam([0.2, 1.8, 7.4], [0.2, 1.7, 6.8], [0.2, 1.1, 0], [0.2, 1.1, 0], p, 42)}><W.Pier t={t} /></Stage>, over: (u, p) => { const c = cam([0.2, 1.8, 7.4], [0.2, 1.7, 6.8], [0.2, 1.1, 0], [0.2, 1.1, 0], p, 42); return <>{tag(c, [0.78, 1.0, 0.75], 360, 60, inOut(u, 1.4, 99), "ライフジャケット", "#FFB04A")}{tag(c, [0.66, 1.5, 1.1], 330, -150, inOut(u, 2.1, 99), "防水した携帯電話", "#7FDCFF")}</>; } },
        { from: F("emer"), place: "海の緊急通報", view: (_, p) => <Stage {...cam([0, 1.9, 8.8], [0, 1.9, 8.4], [0, 1.35, 0], [0, 1.35, 0], p, 40)}><W.Dial t={t} /></Stage>, over: (u, p) => { const c = cam([0, 1.9, 8.8], [0, 1.9, 8.4], [0, 1.35, 0], [0, 1.35, 0], p, 40), [x, y] = project(c, [-1.75, 2.0, 1.72], [1920, 1080]); return <div style={{ position: "absolute", left: x - 200, top: y - 80, width: 400, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 118, color: "#10264E", letterSpacing: 4 }}>{"118".slice(0, Math.max(0, Math.min(3, Math.floor((u - 1.2) / 0.2))))}</div>; } },
        { from: F("end"), place: "家族のいる砂浜", view: (_, p) => <Stage {...cam([0, 1.7, 7.0], [0, 1.9, 9.0], [0, 1.2, 0], [0, 1.6, 0], p, 42)}><W.Home t={t} /></Stage> },
      ],
    };
  },
};
export const Castaway: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Film def={def} timeline={timeline} />;
