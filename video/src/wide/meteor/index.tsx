import type * as THREE from "three";
import type { Timeline } from "../../types";
import { clamp01 } from "../../shorts/kit";
import { useTextures } from "../../shorts/moon/globe";
import { lerp, smooth } from "../../shorts/util";
import { EARTH_TEX } from "../../toy/globe";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { inSky } from "../../toy/jupiter";
import { Stage, mixV, project, type V3 } from "../../toy/kit";
import { Film, type FilmDef } from "../Film";
import * as W from "./world";

type C = { pos: V3; look: V3; fov: number };
const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov = 40): C => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const sp = (p: number, z = 8.2, zz = 7.6) => cam([0, 0.2, z], [0, 0.1, zz], [0, -0.4, 0], [0, -0.38, 0], p);
const px = (c: C, q: V3) => project(c, q, [1920, 1080]);
/** 衝突の場面は、本当に5秒かける */
const FALL = 5;
const make = (tex: THREE.Texture[]): FilmDef => ({
  dir: "meteor",
  rows: ["もしも*巨大隕石*が", "*地球に向かってきたら*？"],
  note: "※研究と計算をもとにした想像です。実際に地球へ向かっている巨大隕石はありません",
  build: ({ t, at }) => {
    const F = (c: string) => at(c) - 0.2, hit = F("enter") + FALL, tag = (c: C, q: V3, dx: number, dy: number, o: number, text: string, color?: string) => { const [x, y] = px(c, q); return <Tag x={x} y={y} dx={dx} dy={dy} o={o} color={color}>{text}</Tag>; };
    const hill = (p: number) => cam([0, 1.55, 8.2], [0, 1.45, 7.2], [0, 1.5, 0], [0, 1.5, 0], p, 46), cO = (p: number) => cam([0, 5.2, 9.2], [0.4, 4.6, 8.8], [0, -0.7, 0], [0.2, -0.6, 0], p), cC = (p: number) => cam([0, 2.6, 14.5], [0, 2.4, 13.6], [0, 1.75, 0], [0, 1.75, 0], p), cD = (p: number) => cam([0, 3.6, 12.5], [0, 3.3, 11.8], [0, 0.7, 0], [0, 0.7, 0], p), cB = (p: number) => cam([0, 2.6, 11], [0, 2.4, 10.4], [0, 1.1, 0], [0, 1.1, 0], p), cK = (p: number) => cam([0, 6.0, 12.5], [0, 5.0, 11.8], [0, -0.9, 0], [0, -0.9, 0], p);
    const d = t < at("orbit") + 2.2 ? null : t < F("once") ? lerp(365, 330, clamp01((t - at("orbit") - 2.2) / (F("once") - at("orbit") - 2.2))) : t < F("heavy") ? null : t < at("fail") + 3.2 ? lerp(300, 30, clamp01((t - F("heavy")) / (at("fail") + 3 - F("heavy")))) : null;
    const count = d !== null ? { label: "衝突まで", value: `${Math.ceil(d)}`, unit: "日" } : t >= F("moon") && t < F("enter") ? { label: "衝突まで", value: t < F("star") ? `5` : `${Math.max(1, Math.ceil(lerp(4.5, 0.1, clamp01((t - F("star")) / (F("enter") - F("star"))))))}`, unit: "時間", hot: true } : t >= F("enter") && t < hit ? { label: "衝突まで", value: (hit - t).toFixed(1), unit: "秒", hot: true } : null;
    return {
      title: [at("go") - 0.1, at("dino") - 0.2], count, white: t < hit - 0.12 || t > hit + 1.4 ? 0 : t < hit ? (t - hit + 0.12) / 0.12 : 1 - smooth(t, hit + 0.15, hit + 1.4),
      shots: [
        { from: 0, place: null, view: (_, p) => <Stage {...sp(p)}><W.Hook t={t} tex={tex} /></Stage> },
        { from: F("go"), place: null, view: (u, p) => <Stage {...sp(p, 8, 7.4)}><W.Toward t={t} u={u} tex={tex} /></Stage> },
        { from: F("dino"), place: "約6600万年前（想像図）", view: (u, p) => <Stage {...cam([0, 1.7, 10.4], [0, 1.6, 9.6], [0, 2.5, 0], [0, 2.5, 0], p, 44)}><W.Dinos t={t} u={u} /></Stage> },
        { from: F("ask"), place: "今夜の丘", view: (u, p) => { const c = hill(p); return <Stage {...c}><W.HillSky t={t} star={0.12 + 0.2 * smooth(u, 0, 2.5)} eye={c.pos} /></Stage>; } },
        { from: F("find"), place: "山の上の天文台", view: (u, p) => { const c = hill(p); return <Stage {...c}><W.Observatory t={t} u={u} eye={c.pos} /></Stage>; }, over: (u, p) => { const c = hill(p); return tag(c, inSky(c.pos, 12, 13, 1, 300).p, 190, -80, inOut(u, 1.9, 99), "見なれない光", "#FFB08A"); } },
        { from: F("orbit"), place: "太陽のまわり（模型）", view: (u, p) => <Stage {...cO(p)}><W.Orbits t={t} u={u} tex={tex} /></Stage>, over: (u, p) => <>{tag(cO(p), W.CROSS, 150, -120, inOut(u, 2.3, 99), "1年後にここで衝突", "#FF7A5C")}{tag(cO(p), [0, 0.45, 0], 0, -120, inOut(u, 0.3, 99), "太陽", "#FFD24A")}</> },
        { from: F("size"), place: "大きさくらべ（模型）", view: (u, p) => <Stage {...cC(p)}><W.Compare t={t} u={u} /></Stage>, over: (u, p) => <>{tag(cC(p), [-4.2, 2.0, -1], -120, -110, inOut(u, 0.3, 99), "富士山 3776m")}{tag(cC(p), [1.7, 4.2, 0], -210, -40, inOut(u, 1.0, 99), "隕石 約10km", "#FFB08A")}</> },
        { from: F("speed"), place: "速さくらべ（模型）", view: (u, p) => <Stage {...cD(p)}><W.Dash t={t} u={u} /></Stage>, over: (u, p) => <>{tag(cD(p), [5.2, 0.9, 0], 60, -170, inOut(u, 0.3, 99), "東京")}{tag(cD(p), [-5.2, 0.9, 0], -40, -170, inOut(u, 0.3, 99), "大阪")}<Gauge label="かかる時間" k={clamp01((u - 1.6) / 2.4)} value={`${Math.round(20 * clamp01((u - 1.6) / 2.4))}秒`} o={inOut(u, 1.4, 99)} top={130} color="#FFB43A" /></> },
        { from: F("power"), place: "力くらべ（イメージ）", view: (u, p) => <Stage {...cB(p)}><W.Balance t={t} u={u} /></Stage>, over: (u, p) => <>{tag(cB(p), [-3.4, 2.4, 0], -60, -130, inOut(u, 0.5, 99), "世界中の核兵器")}{tag(cB(p), [2.4, 2.9, 0.8], -260, -60, inOut(u, 0.9, 99), "隕石がぶつかる力", "#FFB08A")}</> },
        { from: F("smash"), place: "爆破した場合", view: (u, p) => <Stage {...sp(p)}><W.Smash t={t} u={u} tex={tex} /></Stage> },
        { from: F("nudge"), place: "そらした場合", view: (u, p) => <Stage {...sp(p)}><W.Nudge t={t} tex={tex} amt={smooth(u, 1.9, 3.3)} go={smooth(u, 0.1, 1.2)} at={0.1 + u * 0.03} push={smooth(u, 1.5, 2.1)} /></Stage>, over: (u, p) => tag(sp(p), [-3.3, -0.1, 0.4], 240, 110, inOut(u, 2.1, 99), "少しだけ押す", "#FFD24A") },
        { from: F("once"), place: "2022年・宇宙", view: (u, p) => <Stage {...sp(p)}><W.Cruise t={t} u={u} /></Stage>, over: (u, p) => tag(sp(p), [-1.2, -0.1, 2.2], 260, -10, inOut(u, 0.8, 99), "探査機 DART", "#FFD24A") },
        { from: F("dart"), place: "2022年9月・小惑星ディモルフォス", view: (u, p) => <Stage {...sp(p)}><W.Crash t={t} u={u} T={3.6} /></Stage>, over: (u, p) => tag(sp(p), [1.8, 0.85, 1.1], -300, -120, inOut(u, 0.8, 3.5), "直径 約160m") },
        { from: F("period"), place: "小惑星の回る道（模型）", view: (u, p) => <Stage {...cam([0, 3.6, 8.4], [0, 3.3, 8], [0, -0.5, 0], [0, -0.5, 0], p)}><W.Loop t={t} u={u} /></Stage>, over: (u) => { const k = smooth(u, 1.4, 2.8), m = Math.round(715 - 33 * k); return <Gauge label="1周の時間" k={0.95 * (m / 715) ** 3} value={`${Math.floor(m / 60)}時間${m % 60}分`} o={inOut(u, 0.3, 99)} top={130} color="#7FE9A8" />; } },
        { from: F("hera"), place: "2026年11月・ぶつけた現場", view: (u, p) => <Stage {...sp(p)}><W.Hera t={t} u={u} /></Stage>, over: (u, p) => <>{tag(sp(p), [-2.7, 0.75, 1.3], 60, -150, inOut(u, 0.8, 99), "探査機 Hera", "#7FE9FF")}{tag(sp(p), [0.62, 0.2, 0.75], 330, -250, inOut(u, 2.6, 99), "体当たりの跡")}</> },
        { from: F("heavy"), place: "同じ縮尺でくらべると", view: (u, p) => <Stage {...sp(p)}><W.Heavy t={t} u={u} /></Stage>, over: (u, p) => <>{tag(sp(p), [-3.2, 0.52, 0.5], 40, -130, inOut(u, 0.3, 99), "160m", "#7FE9FF")}{tag(sp(p), [1.3, 1.3, 0], -200, -60, inOut(u, 1.4, 99), "10km", "#FFB08A")}</> },
        { from: F("million"), place: "100万回分の体当たり（イメージ）", view: (u, p) => <Stage {...sp(p)}><W.Swarm t={t} u={u} /></Stage> },
        { from: F("ten"), place: "10年前に始めた場合", view: (u, p) => <Stage {...sp(p)}><W.Nudge t={t} tex={tex} amt={smooth(u, 2.0, 3.6)} go={smooth(u, 0.1, 1.2)} at={0.05 + u * 0.05} push={0.55 * smooth(u, 1.2, 1.7)} from={-6.2} /></Stage>, over: (u, p) => tag(sp(p), [-3.5, 0.0, 0.4], 240, 120, inOut(u, 1.7, 99), "秒速1cmだけ", "#FFD24A") },
        { from: F("late"), place: "残り1年の場合", view: (u, p) => <Stage {...sp(p)}><W.Nudge t={t} tex={tex} amt={0} go={smooth(u, 0.1, 0.8)} at={0.05 + u * 0.03} push={lerp(0.55, 1, smooth(u, 0.9, 1.7))} big={lerp(1, 2.0, smooth(u, 0.9, 1.7))} from={0.2} /></Stage>, over: (u, p) => tag(sp(p), [0.4, -0.7, 0.4], -330, 60, inOut(u, 1.5, 99), "10倍以上の力が必要", "#FF7A5C") },
        { from: F("build"), place: "探査機の工場", view: (_, p) => <Stage {...cam([0.6, 1.8, 6.6], [0, 1.75, 6.1], [0, 1.35, 0], [0, 1.35, 0], p)}><W.Build t={t} /></Stage>, over: (u) => <Gauge label="できるまで" k={0.2 * smooth(u, 0.4, 3.6)} value="約5年" o={inOut(u, 0.4, 99)} top={130} color="#7FE9FF" /> },
        { from: F("fail"), place: "作戦の結果", view: (u, p) => <Stage {...sp(p)}><W.Miss t={t} u={u} /></Stage> },
        { from: F("moon"), place: "月と同じ距離（模型）", view: (u, p) => <Stage {...sp(p)}><W.MoonSide t={t} u={u} tex={tex} /></Stage>, over: (u, p) => <>{tag(sp(p), [3.9, 2.0, -2.5], -200, -50, inOut(u, 0.5, 99), "月")}{tag(sp(p), [3.3, -0.3, 1.2], -260, -40, inOut(u, 1.0, 99), "隕石", "#FFB08A")}</> },
        { from: F("star"), place: "いつもの丘", view: (u, p) => { const c = hill(p); return <Stage {...c}><W.HillSky t={t} star={0.12 + 0.88 * smooth(u, 0.4, 4.8) ** 1.5} eye={c.pos} lit={lerp(0.3, 0.6, smooth(u, 1, 4.8))} /></Stage>; } },
        { from: F("enter"), place: "ここから、本当の速さで5秒", view: (u, p) => <Stage {...cam([0, 2.6, 8], [0, 2.4, 7.2], [0, 5.2, -12], [0, 4.6, -12], p, 48)}><W.Enter t={t} u={u} T={FALL} /></Stage> },
        { from: hit, place: "宇宙から見た衝突（想像図）", view: (u, p) => <Stage {...sp(p, 8, 7.2)}><W.Blast t={t} u={u} tex={tex} /></Stage> },
        { from: F("crater"), place: "できた直後の穴（模型）", view: (u, p) => <Stage {...cK(p)}><W.Crater t={t} u={u} /></Stage>, over: (u, p) => <>{tag(cK(p), [5.9, 0.45, 1.6], 90, -150, inOut(u, 1.2, 99), "富士山")}<Gauge label="深さ" k={smooth(u, 0.4, 3)} value={`${Math.round(30 * smooth(u, 0.4, 3))}km`} o={inOut(u, 0.3, 99)} top={130} color="#FF9A5C" /></> },
        { from: F("quake"), place: "街（模型）", view: (u, p) => { const s = 0.05 * smooth(u, 0, 0.3), c = cam([0, 2.5, 10], [0, 2.3, 9.2], [0, 2.6, 0], [0, 2.5, 0], p, 46), q: V3 = [Math.sin(t * 31) * s, Math.sin(t * 37 + 1) * s, 0]; return <Stage {...c} pos={[c.pos[0] + q[0], c.pos[1] + q[1], c.pos[2]]} look={[c.look[0] + q[0] * 1.6, c.look[1] + q[1] * 1.6, 0]} roll={Math.sin(t * 17) * s * 0.12} fog={["#E0C8A8", 24, 80]}><W.Quake t={t} u={u} /></Stage>; }, over: (u) => <Gauge label="ゆれ" k={smooth(u, 0, 0.6) * (0.96 + 0.04 * Math.sin(t * 23))} value="M9〜11" o={inOut(u, 0.2, 99)} top={130} color="#FF7A5C" /> },
        { from: F("wave"), place: "海沿いの町（模型）", view: (u, p) => <Stage {...cam([0, 4.4, 12.5], [0, 4.0, 11.6], [0, 0.4, 0], [0, 0.5, 0], p, 42)} fog={["#E0BCA0", 20, 70]}><W.Wave t={t} u={u} /></Stage> },
        { from: F("rain"), place: "宇宙から見た地球（想像図）", view: (u, p) => <Stage {...sp(p, 8, 7.4)}><W.Ejecta t={t} u={u} tex={tex} /></Stage> },
        { from: F("heat"), place: "遠くはなれた森（模型）", view: (u, p) => <Stage {...cam([0, 2.6, 9.6], [0, 2.4, 8.8], [0, 2.1, 0], [0, 2.1, 0], p, 46)} fog={["#D8602A", 16, 60]}><W.Heat t={t} u={u} /></Stage>, over: (u) => <Gauge label="空の熱" k={smooth(u, 0.3, 2.6)} value="オーブンなみ" o={inOut(u, 0.3, 99)} top={130} color="#FFE27A" /> },
        { from: F("worse"), place: "宇宙から見た地球（想像図）", view: (u, p) => <Stage {...sp(p, 8, 7.4)}><W.Dusty t={t} k={smooth(u, 0.3, 3.4)} tex={tex} /></Stage> },
        { from: F("dark"), place: "街・昼の12時", view: (u, p) => <Stage {...cam([0, 1.5, 6.8], [0, 1.45, 6.0], [0, 1.2, 0], [0, 1.2, 0], p, 44)} fog={["#4A3E38", 10, 60]}><W.Noon t={t} u={u} /></Stage> },
        { from: F("plant"), place: "ひまわり畑", view: (u, p) => <Stage {...cam([0, 1.8, 6.6], [0, 1.65, 6.0], [0, 0.85, 0], [0, 0.8, 0], p, 44)}><W.Wilt t={t} k={smooth(u, 0.4, 3.4)} /></Stage>, over: (u) => { const k = 1 - smooth(u, 0.4, 3.2); return <Gauge label="光合成" k={k} value={`${Math.round(k * 100)}％`} o={inOut(u, 0.2, 99)} top={130} color="#8CE07A" />; } },
        { from: F("chain"), place: "草原", view: (u, p) => <Stage {...cam([0, 2.2, 9.4], [0, 2.0, 8.6], [0, 0.95, 0], [0, 0.95, 0], p, 42)}><W.Vanish t={t} u={u} /></Stage> },
        { from: F("gone"), place: "生き物の種（イメージ）", view: (u, p) => <Stage {...cam([0, 7.4, 11.4], [0, 7.0, 10.9], [0, -0.55, 0], [0, -0.55, 0], p, 40)}><W.Three4 t={t} u={u} /></Stage> },
        { from: F("can"), place: "暗い昼・家の中", view: (_, p) => <Stage {...cam([0, 1.7, 6.2], [0, 1.65, 5.6], [0, 1.0, 0], [0, 1.0, 0], p, 42)}><W.Shelter t={t} /></Stage> },
        { from: F("food"), place: "きのこの部屋", view: (u, p) => <Stage {...cam([-0.2, 1.9, 6.2], [0, 1.8, 5.7], [0, 0.95, 0], [0, 0.95, 0], p, 42)}><W.Mushrooms t={t} u={u} /></Stage> },
        { from: F("feed"), place: "食卓", view: (_, p) => <Stage {...cam([0, 1.9, 6.0], [0, 1.8, 5.5], [0, 1.0, 0], [0, 1.0, 0], p, 42)}><W.Feast t={t} /></Stage> },
        { from: F("clear"), place: "15年以上たった丘", view: (u, p) => { const c = hill(p); return <Stage {...c}><W.Clear t={t} k={smooth(u, 0.4, 3.4)} eye={c.pos} /></Stage>; } },
        { from: F("safe"), place: "今の地球", view: (_, p) => <Stage {...sp(p, 8, 7.4)}><W.Calm t={t} tex={tex} /></Stage> },
        { from: F("found"), place: "直径1km以上の小惑星", view: (u, p) => <Stage {...sp(p, 8.4, 8)}><W.Found t={t} u={u} ok={19} r={0.3} /></Stage>, over: (u) => <Gauge label="発見ずみ" k={0.95 * smooth(u, 0.7, 2.3)} value={`約${Math.round(95 * smooth(u, 0.7, 2.3))}％`} o={inOut(u, 0.4, 99)} top={130} color="#7FE9A8" /> },
        { from: F("half"), place: "直径140m以上の小惑星", view: (u, p) => <Stage {...sp(p, 8.4, 8)}><W.Found t={t} u={u} ok={9} r={0.17} /></Stage>, over: (u) => <Gauge label="発見ずみ" k={0.45 * smooth(u, 0.7, 2.3)} value="半分以下" o={inOut(u, 0.4, 99)} top={130} color="#FF9A6A" /> },
        { from: F("odds"), place: "2025年の予想（イメージ）", view: (_, p) => <Stage {...sp(p)}><W.Odds t={t} k={0} tex={tex} /></Stage>, over: (u, p) => <>{tag(sp(p), [-4.0, 0.0, 0.1], 60, 130, inOut(u, 0.8, 99), "2024 YR4", "#FFB05A")}<Gauge label="ぶつかる確率" k={0.031 * smooth(u, 1.2, 2.2)} value="約3％" o={inOut(u, 1.2, 99)} top={130} color="#FFB05A" /></> },
        { from: F("okay"), place: "くわしく観測したあと（イメージ）", view: (u, p) => <Stage {...sp(1 - p * 0.3)}><W.Odds t={t} k={smooth(u, 0.4, 2.4)} tex={tex} /></Stage>, over: (u) => <Gauge label="ぶつかる確率" k={0.031 * (1 - smooth(u, 0.4, 2.2))} value={u < 1.9 ? "約3％" : "ほぼ0"} o={inOut(u, 0.1, 99)} top={130} color={u < 1.9 ? "#FFB05A" : "#7FE9A8"} /> },
        { from: F("watch"), place: "世界中の天文台", view: (u, p) => <Stage {...cam([0, 1.7, 9.2], [0, 1.6, 8.4], [0, 1.75, 0], [0, 1.75, 0], p, 46)}><W.Watchers t={t} u={u} /></Stage> },
        { from: F("then"), place: "約6600万年前（想像図）", view: (u, p) => <Stage {...cam([0, 1.7, 10.4], [0, 1.6, 9.6], [0, 2.7, 0], [0, 2.7, 0], p, 44)}><W.Dinos t={t} u={u} night /></Stage> },
        { from: F("us"), place: "今", view: (u, p) => <Stage {...cam([0, 1.7, 8.8], [0, 1.6, 8.2], [0, 1.65, 0], [0, 1.85, 0], p, 46)}><W.Have t={t} u={u} /></Stage> },
        { from: F("end"), place: "今夜の丘", view: (_, p) => <Stage {...cam([0, 1.5, 6.4], [0, 1.45, 8.6], [0, 1.45, 0], [0, 2.0, 0], p, 46)}><W.Family t={t} /></Stage> },
      ],
    };
  },
});
export const Meteor: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => { const tex = useTextures([...EARTH_TEX, "moon_color.jpg", "moon_bump.jpg"]); return tex ? <Film def={make(tex)} timeline={timeline} /> : null; };
