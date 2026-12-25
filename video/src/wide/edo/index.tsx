import type { Timeline } from "../../types";
import { clamp01 } from "../../shorts/kit";
import { lerp, smooth } from "../../shorts/util";
import { Gauge, inOut } from "../../toy/hud";
import { Stage } from "../../toy/kit";
import { cam, tag, type C } from "../cam";
import { Film, type FilmDef } from "../Film";
import * as W from "./world";

/** 明るい場面で目盛りを読みやすくする、濃い板。 */
const G: React.FC<{ label: string; k: number; value: string; o: number; w?: number; color?: string }> = ({ w = 560, o, color = "#FFE45A", ...q }) => <><div style={{ position: "absolute", left: 40, top: 112, width: w + 48, height: 152, borderRadius: 18, background: "rgba(14,20,52,.82)", opacity: o }} /><Gauge {...q} w={w} o={o} top={130} color={color} /></>;
const def: FilmDef = {
  dir: "edo",
  rows: ["もしも*江戸時代*に", "*タイムスリップしたら*？"],
  note: "※町や人の様子は、分かりやすくした想像図です。数字はおよその値で、記録によってちがいます",
  build: ({ t, at }) => {
    const F = (c: string) => at(c) - 0.2;
    const home = (p: number): C => cam([0, 1.75, 6.2], [0, 1.65, 5.6], [0, 0.95, 0], [0, 0.95, 0], p, 42);
    const model = (z = 12.4, y = 0.3): ((p: number) => C) => (p) => cam([0, y + 1.1, z], [0, y + 1.0, z - 0.8], [0, y, 0], [0, y, 0], p, 40);
    const down = (z = 9.2, h = 7.6, y = -0.3): ((p: number) => C) => (p) => cam([0, h, z], [0, h - 0.4, z - 0.6], [0, y, -0.2], [0, y, -0.2], p, 40);
    const suido = model(12.6, 0.15), dense = down(9.4, 8.2, -0.7), toki = model(11.6, -0.25), bars = down(8.4, 7.2, -0.9), size = (p: number): C => cam([0, 2.9, 8.2], [0, 2.8, 7.6], [0, 0.75, 0], [0, 0.75, 0], p, 40), room = (p: number): C => cam([2.2, 6.2, 7.6], [1.6, 6.0, 7.2], [0, 0.35, 0], [0, 0.35, 0], p, 34), gap = down(9.2, 6.4, -0.5), well = (p: number): C => cam([0.2, 1.9, 5.9], [0.1, 1.85, 5.3], [0, 1.05, 0], [0, 1.05, 0], p, 42);
    return {
      title: [at("cast") - 0.1, at("big") - 0.2],
      count: null,
      shots: [
        { from: 0, place: null, view: (u, p) => <Stage {...cam([0.2, 1.7, 7.0], [0.4, 1.7, 5.9], [0.2, 1.35, 0], [0.6, 1.4, 0], p, 42)}><W.Hook t={t} k={1.35 * smooth(u, 0.5, 1.6)} /></Stage> },
        { from: F("cast"), place: null, view: (u, p) => <Stage {...cam([0.2, 1.75, 6.8], [0.1, 1.7, 6.2], [0, 2.1, 0], [0, 2.1, 0], p, 42)}><W.Arrive t={t} u={u} /></Stage> },
        { from: F("big"), place: "約200年前の江戸（想像図）", view: (u, p) => <Stage {...cam([1.2, 5.0, 14.6], [0.2, 4.4, 12.6], [0, 1.7, -2], [0, 1.6, -2], p, 40)}><W.Bridge t={t} /></Stage>, over: (u) => { const k = smooth(u, 1.4, 3.4); return <G label="江戸の人口" k={k} value={k > 0.99 ? "100万人以上" : `${Math.round(100 * k)}万人`} o={inOut(u, 1.0, 99)} w={620} />; } },
        { from: F("ask"), place: null, view: (u, p) => <Stage {...cam([0.4, 1.7, 6.2], [0.4, 1.65, 5.5], [0.4, 1.25, 0], [0.4, 1.25, 0], p, 40)}><W.Ask t={t} u={u} /></Stage> },
        { from: F("bell"), place: "お寺の鐘つき堂", view: (u, p) => <Stage {...cam([-1.6, 1.9, 12.2], [-1.0, 2.0, 11.0], [0.4, 2.5, 0], [0.5, 2.5, 0], p, 42)}><W.Dawn t={t} q={t - at("bell")} /></Stage> },
        { from: F("room"), place: "長屋の1部屋（模型）", view: (u, p) => <Stage {...room(p)}><W.OneRoom t={t} wake={u} /></Stage>, over: (u, p) => { const c = room(p); return <>{tag(c, [-0.2, 0, 1.95], -440, -10, inOut(u, 1.2, 99), "はば 約2.7m", "#FFD98A")}{tag(c, [1.45, 0, 0.2], 260, 40, inOut(u, 1.7, 99), "奥行き 約3.6m", "#8FE0FF")}{tag(c, [-0.85, 0.7, 1.38], -330, -60, inOut(u, 2.8, 99), "土間（どま）")}</>; } },
        { from: F("well"), place: "長屋の井戸", view: (u, p) => <Stage {...well(p)}><W.WellScene t={t} u={u} /></Stage> },
        { from: F("pipe"), place: "江戸の水道を切った断面（模型）", view: (u, p) => <Stage {...suido(p)}><W.Suido t={t} u={u} /></Stage>, over: (u, p) => { const c = suido(p); return <>{tag(c, [-3.2, 1.15, 0.5], 40, -190, inOut(u, 0.3, 99), "水路 約43km", "#8FE0FF")}{tag(c, [2.0, -1.2, 1.0], -90, 100, inOut(u, 3.2, 99), "木の管", "#FFD98A")}{tag(c, [5.3, 0.6, 0.6], 170, -300, inOut(u, 4.2, 99), "井戸")}</>; } },
        { from: F("meal"), place: "朝ごはん", view: (u, p) => <Stage {...home(p)}><W.Meal t={t} /></Stage> },
        { from: F("toilet"), place: "長屋の共同トイレ", view: (u, p) => <Stage {...cam([0.2, 1.9, 6.3], [0.3, 1.85, 5.7], [0.1, 1.1, 0], [0.2, 1.1, 0], p, 42)}><W.Toilet t={t} u={u} /></Stage>, over: (u, p) => tag(cam([0.2, 1.9, 6.3], [0.3, 1.85, 5.7], [0.1, 1.1, 0], [0.2, 1.1, 0], p, 42), [0.1, 0.5, 1.05], -60, -300, inOut(u, 1.6, 99), "畑の肥料になる", "#C8F08A") },
        { from: F("street"), place: "町の大通り", view: (u, p) => <Stage {...cam([0, 1.75, 5.8], [0, 1.8, 5.2], [0, 1.65, 0], [0, 1.7, 0], p, 44)}><W.Signs t={t} u={u} /></Stage> },
        { from: F("dense"), place: "同じ広さにいる人（模型）", view: (u, p) => <Stage {...dense(p)}><W.Dense u={u} /></Stage>, over: (u, p) => { const c = dense(p); return <>{tag(c, [-3.4, 0, 2.5], 0, 70, inOut(u, 0.3, 99), "今の東京23区")}{tag(c, [3.4, 0, 2.5], 0, 70, inOut(u, 1.4, 99), "江戸の町人の町 約4倍", "#FFE45A")}</>; } },
        { from: F("job"), place: "野菜売り", view: (u, p) => <Stage {...cam([0.5, 1.6, 6.6], [0.3, 1.6, 6.2], [0.1, 1.15, 0], [0.0, 1.15, 0], p, 42)}><W.Seller t={t} u={u} /></Stage> },
        { from: F("earn"), place: "1日のかせぎ", view: (u, p) => <Stage {...cam([0.1, 2.9, 5.6], [0.1, 2.8, 5.1], [0.1, 0.85, 0.3], [0.1, 0.85, 0.3], p, 42)}><W.Coins t={t} u={u} /></Stage>, over: (u) => { const k = smooth(u, 2.7, 4.2); return <G label={u < 2.7 ? "売り上げ" : "手元に残る"} k={u < 2.7 ? smooth(u, 0.3, 1.5) : lerp(1, 0.483, k)} value={`約${u < 2.7 ? Math.round(120 * smooth(u, 0.3, 1.5)) * 10 : Math.round(lerp(120, 58, k)) * 10}文`} o={inOut(u, 0.2, 99)} />; } },
        { from: F("soba"), place: "そばなら何杯？", view: (u, p) => <Stage {...cam([0.2, 3.9, 9.0], [0.2, 3.7, 8.5], [0.2, 0.55, 0], [0.2, 0.55, 0], p, 40)}><W.SobaRow t={t} u={u} /></Stage>, over: (u) => { const n = Math.max(0, Math.min(36, Math.round((u - 0.3) / 0.05))); return <G label="そば（1杯16文）" k={n / 36} value={`${n}杯`} o={inOut(u, 0.2, 99)} />; } },
        { from: F("clock"), place: "江戸の時計（模型）", view: (u, p) => <Stage {...cam([0, 0.7, 9.4], [0, 0.65, 8.8], [0, 0.25, 0], [0, 0.25, 0], p, 40)}><W.Clock t={t} u={u} /></Stage> },
        { from: F("toki"), place: "昼と夜を6つずつに分ける（模型）", view: (u, p) => <Stage {...toki(p)}><W.Toki t={t} u={u} /></Stage>, over: (u, p) => { const c = toki(p); return <>{tag(c, [-3.1, 2.2, 0], 0, -56, inOut(u, 0.3, 99), "夏", "#FFD36A")}{tag(c, [3.1, 2.2, 0], 0, -56, inOut(u, 0.5, 99), "冬", "#9FC8FF")}{tag(c, [-3.1, -1.75, 0.1], 0, 70, inOut(u, 1.2, 99), "一刻＝約2時間24分", "#FFD36A")}{tag(c, [3.1, -1.75, 0.1], 0, 70, inOut(u, 3.8, 99), "一刻＝約1時間36分", "#9FC8FF")}</>; } },
        { from: F("stall"), place: "夕方の屋台", view: (u, p) => <Stage {...cam([0.2, 1.9, 6.8], [0.1, 1.8, 6.1], [0, 1.35, -0.6], [0, 1.35, -0.6], p, 42)}><W.Stalls t={t} u={u} /></Stage> },
        { from: F("sushi"), place: "にぎりずしの大きさ", view: (u, p) => <Stage {...size(p)}><W.SushiSize t={t} u={u} /></Stage>, over: (u, p) => { const c = size(p); return <>{tag(c, [-1.25, 1.5, 0.1], 0, -120, inOut(u, 1.9, 99), "江戸：こぶしほど", "#FFE45A")}{tag(c, [2.9, 0.85, 0.1], 60, -170, inOut(u, 1.2, 99), "今")}</>; } },
        { from: F("bath"), place: "湯屋（町のおふろ屋）", view: (u, p) => <Stage {...cam([0.4, 1.9, 8.2], [0.4, 1.9, 7.2], [0.4, 1.85, 0], [0.4, 1.8, 0], p, 42)}><W.Yuya t={t} u={u} /></Stage>, over: (u) => <G label="大人の料金（そばは16文）" k={0.5} w={640} value="約8文" o={inOut(u, 2.4, 99)} /> },
        { from: F("gate"), place: "湯屋の中", view: (u, p) => <Stage {...cam([0.3, 1.8, 7.2], [0.2, 1.6, 5.8], [0, 1.5, -1], [0, 1.25, -1], p, 42)}><W.Gate t={t} u={u} /></Stage>, over: (u, p) => tag(cam([0.3, 1.8, 7.2], [0.2, 1.6, 5.8], [0, 1.5, -1], [0, 1.25, -1], p, 42), [2.2, 1.2, -1.4], 220, -60, inOut(u, 1.0, 99), "お湯がさめにくい", "#FFD98A") },
        { from: F("cloth"), place: "古着の店", view: (u, p) => <Stage {...cam([0, 1.7, 6.2], [0, 1.65, 5.6], [0, 1.2, 0], [0, 1.2, 0], p, 42)}><W.Furugi t={t} /></Stage> },
        { from: F("junk"), place: "集めて、また使う", view: (u, p) => <Stage {...cam([0, 1.9, 7.4], [0, 1.85, 6.8], [0, 1.6, 0], [0, 1.6, 0], p, 42)}><W.Junk t={t} u={u} /></Stage>, over: (u, p) => { const c = cam([0, 1.9, 7.4], [0, 1.85, 6.8], [0, 1.6, 0], [0, 1.6, 0], p, 42); return <>{tag(c, [-2.7, 3.05, 0.2], 0, -56, inOut(u, 0.4, 99), "紙くず")}{tag(c, [0, 3.05, 0.2], 0, -56, inOut(u, 1.15, 99), "灰")}{tag(c, [2.7, 3.15, 0.2], 0, -50, inOut(u, 1.9, 99), "ろうのしずく")}</>; } },
        { from: F("dark"), place: "行灯（あんどん）の明かり", view: (u, p) => <Stage {...home(p)}><W.Dark t={t} u={u} /></Stage> },
        { from: F("kido"), place: "町の木戸（きど）", view: (u, p) => <Stage {...cam([0.3, 1.9, 7.0], [0.2, 1.85, 6.5], [0, 1.65, 0], [0, 1.65, 0], p, 42)}><W.Kido t={t} u={u} /></Stage> },
        { from: F("stars"), place: "江戸の夜空", view: (u, p) => <Stage {...cam([0.4, 1.0, 6.6], [0.4, 0.9, 6.2], [0.4, 2.5, -4], [0.4, 2.9, -4], p, 50)}><W.StarsNight t={t} u={u} /></Stage> },
        { from: F("alarm"), place: "火の見やぐら", view: (u, p) => <Stage {...cam([-1.6, 3.4, 9.0], [-1.1, 3.9, 7.8], [0, 4.4, 0], [0.2, 4.6, 0], p, 42)}><W.Alarm t={t} u={u} /></Stage> },
        { from: F("many"), place: "火事が多い町（模型）", view: (u, p) => <Stage {...cam([0, 9.4, 13.4], [0, 8.8, 12.0], [0, 0, -2.4], [0, 0, -2.4], p, 42)}><W.City t={t} k={smooth(u, 1.6, 4.6)} /></Stage>, over: (u) => { const k = smooth(u, 1.6, 4.6); return <G label="267年間の火事" k={k} value={k > 0.99 ? "約1800件" : `${Math.round(180 * k) * 10}件`} o={inOut(u, 1.4, 99)} color="#FF9A5A" />; } },
        { from: F("great"), place: "大きな火事の数", view: (u, p) => <Stage {...bars(p)}><W.Bars t={t} u={u} /></Stage>, over: (u, p) => { const c = bars(p); return <>{tag(c, [-2.4, 0, 1.8], 0, 80, inOut(u, 0.4, 99), "江戸 49回", "#FF9A5A")}{tag(c, [4.1, 0, 1.8], 0, 80, inOut(u, 2.3, 99), "大阪 6回")}</>; } },
        { from: F("breaks"), place: "火消し", view: (u, p) => <Stage {...cam([0.5, 2.0, 8.4], [0.4, 1.9, 7.6], [0.1, 1.45, 0], [0.1, 1.35, 0], p, 42)}><W.Breakdown t={t} u={u} /></Stage> },
        { from: F("gap"), place: "火を止めるしくみ（模型）", view: (u, p) => <Stage {...gap(p)}><W.Firebreak t={t} u={u} /></Stage>, over: (u, p) => tag(gap(p), [0.65, 0.2, 1.6], 0, 170, inOut(u, 0.8, 99), "燃える物がない", "#FFE45A") },
        { from: F("matoi"), place: "まとい", view: (u, p) => <Stage {...cam([0.2, 1.1, 6.6], [0.4, 1.25, 5.8], [0.2, 1.45, 0], [0.3, 1.5, 0], p, 42)}><W.Matoi t={t} u={u} /></Stage> },
        { from: F("meireki"), place: "1657年「明暦（めいれき）の大火」（模型）", view: (u, p) => <Stage {...cam([0, 10.4, 13.6], [0, 11.4, 13.0], [0, 0, -2.6], [0, 0, -2.6], p, 42)}><W.Meireki t={t} k={smooth(u, 0.8, 4.6)} /></Stage>, over: (u) => { const k = smooth(u, 0.8, 4.6); return <G label="焼けた町" k={0.6 * k} value={`約${Math.round(6 * k)}割`} o={inOut(u, 0.8, 99)} color="#FF9A5A" />; } },
        { from: F("numb"), place: "足がしびれる病", view: (u, p) => <Stage {...home(p)}><W.Numb t={t} u={u} /></Stage> },
        { from: F("beri"), place: "江戸の食事のかたより", view: (u, p) => <Stage {...cam([0, 3.1, 9.2], [0, 3.0, 8.6], [0, 1.3, 0], [0, 1.3, 0], p, 40)}><W.Diet t={t} u={u} /></Stage>, over: (u, p) => { const c = cam([0, 3.1, 9.2], [0, 3.0, 8.6], [0, 1.3, 0], [0, 1.3, 0], p, 40); return <>{tag(c, [-3.0, 2.2, 0.1], -170, -110, inOut(u, 0.5, 99), "白いごはん 山もり")}{tag(c, [2.7, 0.5, 0.5], 60, -190, inOut(u, 1.6, 99), "おかずは少し", "#FFE45A")}</>; } },
        { from: F("wazurai"), place: "ふるさとへ帰る", view: (u, p) => <Stage {...cam([0.3, 1.8, 6.6], [0.3, 1.75, 6.0], [0.5, 1.25, 0], [0.5, 1.25, 0], p, 42)}><W.Homeward t={t} u={u} /></Stage> },
        { from: F("cholera"), place: "明かり1つ＝100人に1人", view: (u, p) => <Stage {...cam([0, 0.5, 13.0], [0, 0.45, 12.4], [0, -0.1, 0], [0, -0.1, 0], p, 40)}><W.Hundred t={t} u={u} /></Stage>, over: (u) => <G label="1858年のコレラ" w={620} k={0.03 * smooth(u, 3.4, 5)} value="約3万人" o={inOut(u, 2.8, 99)} color="#BFD0FF" /> },
        { from: F("life"), place: "長屋の家族", view: (u, p) => <Stage {...cam([0.3, 1.7, 6.2], [0.3, 1.6, 5.4], [0.3, 1.1, 0], [0.3, 1.1, 0], p, 42)}><W.Family t={t} /></Stage>, over: (u) => <G label="平均寿命" k={0.4 * smooth(u, 0.4, 2)} value="30〜40才" o={inOut(u, 0.3, 99)} color="#FFD98A" /> },
        { from: F("back"), place: "夜明け", view: (u, p) => <Stage {...cam([0, 1.7, 6.8], [0, 1.65, 6.2], [0, 1.3, 0], [0, 1.3, 0], p, 42)}><W.Leave t={t} u={u} /></Stage> },
        { from: F("tap"), place: "ただいま", view: (u, p) => <Stage {...cam([0, 1.9, 7.2], [0.1, 1.85, 6.5], [0, 1.6, 0], [0.1, 1.6, 0], p, 42)}><W.NowRoom t={t} u={u} /></Stage> },
        { from: F("learn"), place: "直して、使う", view: (u, p) => <Stage {...cam([0, 2.0, 6.0], [0, 1.95, 5.4], [0, 1.15, 0], [0, 1.15, 0], p, 40)}><W.Mend t={t} /></Stage> },
        { from: F("future"), place: "200年後（想像図）", view: (u, p) => <Stage {...cam([0.3, 2.1, 7.0], [0.1, 1.9, 5.7], [0, 1.25, 0], [0, 1.3, 0], p, 40)}><W.Museum t={t} /></Stage> },
      ],
    };
  },
};
export const Edo: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Film timeline={timeline} def={def} />;
