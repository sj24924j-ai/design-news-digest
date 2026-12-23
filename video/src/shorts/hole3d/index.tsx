import type { Timeline } from "../../types";
import { FONT } from "../moon/hud";
import { useTextures } from "../moon/globe";
import { Tag, inOut } from "../../toy/hud";
import { Dog, Doll, Rod, Stage, mixV, project, stand, type V3 } from "../../toy/kit";
import { Toy, type ToyDef } from "../../toy/Toy";
import { GIRL, PAPA } from "../gravity3d/world";
import { ease, lerp, smooth } from "../util";
import { HALF, fallAt, heat } from "./fall";
import { CRUST, Cut, CutGlobe, DEEP, Down, Drill, Fallers, FarSea, INNER, Jumpers, MANTLE, OUTER, Rim, SOIL, ShaftLight, Wind, type Rock } from "./world";

const TEX = ["earth-blue-marble.jpg", "earth-night.jpg", "earth-topology.png", "earth-water.png", "clouds.png"];
const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
type C = ReturnType<typeof cam>;
const Globe: React.FC<{ c: C; t: number; pos: number | null; hole?: boolean; trail?: boolean }> = ({ c, ...k }) => { const tex = useTextures(TEX); return tex ? <Stage {...c}><CutGlobe tex={tex} {...k} /></Stage> : null; };

/** 深さ・速さ・温度の3つの数字。 */
const Meters: React.FC<{ w: number; o?: number }> = ({ w, o = 1 }) => {
  const { depth, speed } = fallAt(w), kmh = speed * 3600, n = (x: number) => Math.round(x).toLocaleString("en-US");
  const row = (l: string, v: string, u: string, c: string) => <div key={l} style={{ display: "flex", alignItems: "baseline", gap: 10 }}><span style={{ fontSize: 32, width: 70 }}>{l}</span><span style={{ fontSize: 54, color: c, width: 180, textAlign: "right" }}>{v}</span><span style={{ fontSize: 30 }}>{u}</span></div>;
  return (
    <div style={{ position: "absolute", right: 40, top: 212, padding: "8px 20px 14px", borderRadius: 24, background: "rgba(10,18,52,.62)", fontFamily: FONT, fontWeight: 900, color: "#fff", fontVariantNumeric: "tabular-nums", lineHeight: 1.24, opacity: o }}>
      {row("深さ", depth < 10 ? depth.toFixed(1) : n(depth), "km", "#7FE9FF")}{row("速さ", n(kmh < 1000 ? kmh : Math.round(kmh / 10) * 10), "km/時", "#FFD04D")}{row("温度", n(heat(depth)), "℃ 推定", "#FF9A6B")}
    </div>
  );
};
const soil: [number, Rock][] = [[-3.2, SOIL], [-24, CRUST]];
const deepBands: [number, Rock][] = [[-2.2, SOIL], [-6.5, CRUST], [-13, MANTLE], [-19, DEEP], [-27, OUTER], [-40, INNER]];

const def: ToyDef = {
  dir: "hole3d",
  rows: ["もしも地球の*裏*まで", "*穴*を掘って落ちたら？"],
  note: "※もしもの話です。空気・熱・自転のじゃまがない、特別な穴とします",
  build: ({ t, at }) => {
    const T0 = at("jump") - 0.1;
    const keys: [number, number][] = [[T0, 0], [T0 + 1, 1], [at("kola") - 0.6, 14], [at("kola") + 1.9, 50.5], [at("mantle") - 0.25, 80], [at("fast") + 0.3, 298], [at("fast") + 2.6, 330], [at("core") - 0.25, 750], [at("core") + 0.5, 765], [at("center") - 0.3, 950], [at("zero") - 0.3, HALF], [at("rise") - 0.3, HALF + 45], [at("out") - 0.2, 2 * HALF - 160], [at("out") + 1.6, 2 * HALF], [at("again") + 0.7, 2 * HALF], [at("again") + 1.7, 2 * HALF + 1], [at("air") - 0.25, 2 * HALF + 60]];
    let w = t - T0, rate = 1;
    for (let i = 0; i < keys.length - 1; i++) { const [a, x] = keys[i], [b, y] = keys[i + 1]; if (t >= a) { w = x + ((Math.min(t, b) - a) / (b - a)) * (y - x); rate = (y - x) / (b - a); } }
    const f = fallAt(Math.max(0, w)), wc = Math.max(0, w), mm = Math.floor(wc / 60), ss = Math.floor(wc % 60), H = "ある町の空き地　昼1時";
    /** 縦穴の中のカット */
    const shaft = (c: C, bands: [number, Rock][], v: number, warm: number, o: { roll?: number; calm?: boolean; more?: React.ReactNode; y?: number } = {}) => <Stage {...c} roll={(o.roll ?? 0) + Math.sin(t * 31) * 0.003 * Math.min(1, v / 10)} exposure={0.95}><ShaftLight warm={warm} /><Cut top={12} bands={bands} scroll={t * v} n={150} /><Wind t={t} v={v * 1.5} o={Math.min(0.6, v / 14)} /><Fallers t={t} y={o.y ?? 0} calm={o.calm} />{o.more}</Stage>;
    const S = (p: number, z0 = 8.4, z1 = 7.6, x0 = 0.8, x1 = -0.5): C => cam([x0, 0.7, z0], [x1, 0.5, z1], [0, 0.3, 0], [0, 0.3, 0], p, 42);
    const meters = () => <Meters w={wc} o={smooth(t, T0 + 0.3, T0 + 0.6)} />;
    const rimC = (p: number) => cam([0.9, 3.3, 9.0], [0.3, 2.7, 7.8], [0, -0.1, -0.6], [0, -0.35, -0.6], p, 42);
    const kolaC = (p: number) => cam([1.5, 0.9, 8.6], [1.2, 0.6, 8.2], [0.45, 0.3, 0], [0.45, 0.3, 0], p, 42), tip = (u: number) => 0.4 + (u - 2.05) * 3.2;
    const roll = Math.PI * smooth(t, at("rise") - 0.05, at("rise") + 0.95), RY = 0.1 + 0.85 * (1 - Math.cos(roll)) / 2 * 1.2;
    const outU = t - at("out") - 0.55, outY = lerp(-3.4, 1.35, ease(outU, 0, 1.15)) - Math.max(0, t - at("again") - 0.75) ** 2 * 3.2;
    const gC = (p: number): C => cam([1.6, 2.2, 13.4], [0.9, 1.6, 12.4], [0, -0.25, 0], [0, -0.25, 0], p, 34);
    const damp = (s: number) => Math.cos(s * 3.3) * Math.exp(-s * 0.85);
    return {
      title: T0 - 0.65, hits: [at("core") + 0.05],
      clock: t < T0 ? null : t < at("air") - 0.3 ? { label: "飛びこんでから", value: `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`, unit: "", tag: rate <= 1.2 ? "▶ ×1" : `▶▶ ×${Math.round(rate)}` } : null,
      shots: [
        { from: 0, place: H, view: (_, p) => <Stage {...cam([3.2, 4.8, 13.5], [1.0, 3.5, 9.6], [0, 0.5, -0.6], [0, -0.1, -0.6], ease(p, 0, 1.1), 42)} exposure={0.86}><Rim t={t} bands={soil}><Jumpers t={t} j={-1} /></Rim></Stage> },
        { from: at("hole") - 0.1, place: H, view: (_, p) => <Stage {...cam([0.5, 5.4, 7.6], [0.3, 4.8, 6.6], [0, -0.3, -0.6], [0, -0.8, -0.6], p, 50)} exposure={0.86}><Rim t={t} bands={soil}><Jumpers t={t} j={-1} /></Rim></Stage> },
        { from: T0 - 0.45, place: H, view: (_, p) => <Stage {...rimC(p)} exposure={0.86}><Rim t={t} bands={soil}><Jumpers t={t} j={t - T0} /></Rim></Stage>, over: meters },
        { from: T0 + 1.05, place: "地面のすぐ下", view: (_, p) => shaft(S(p), [[-12, SOIL]], 11, 0), over: meters },
        { from: at("kola") - 0.15, place: "地殻（かたい岩）", view: (u, p) => shaft(kolaC(p), [[-12, CRUST]], 3.2, 0, { more: <><Rod a={[1.95, tip(u), 0.1]} b={[1.95, 20, 0.1]} r={0.07} c="#E3E8F0" /><mesh position={[1.95, tip(u) - 0.15, 0.1]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.17, 0.34, 6]} /><meshStandardMaterial color="#8C96A8" flatShading /></mesh></> }),
          over: (u, p) => { const [x, y] = project(kolaC(p), [1.95, tip(u), 0.1]); return <>{meters()}<Tag x={x} y={y} dx={-190} dy={90} o={inOut(u, 1.75, 2.85, 0.15)} color="#FFC23A">人類の最深 12km</Tag></>; } },
        { from: at("mantle") - 0.25, place: "マントル", view: (u, p) => shaft(S(p, 8.6, 7.6, -1.0, 0.4), [[lerp(-6, 13, smooth(u, 0, 1.1)), CRUST], [-12.1, MANTLE]], 15, 0.5), over: meters },
        { from: at("fast") - 0.15, place: "マントル", view: (_, p) => <Stage {...cam([0.35, 4.4, 0.75], [-0.25, 3.7, 0.55], [0, -3, -0.12], [0, -3, -0.1], p, 62)} roll={t * 0.35} exposure={0.95}><Down t={t} v={26} a={MANTLE} b={DEEP} glow="#E0622A" /><Fallers t={t} y={-0.6} /></Stage>, over: meters },
        { from: at("core") - 0.25, place: "外核（溶けた鉄）", view: (u, p) => shaft(S(p, 7.6, 8.2, 0.6, -0.6), [[lerp(-7, 13, smooth(u, 0, 0.8)), DEEP], [-12.1, OUTER]], 17, 0.9), over: meters },
        { from: at("center") - 0.3, place: "地球のど真ん中へ", view: (_, p) => <Globe c={cam([1.6, 2.2, 13.4], [0.7, 0.9, 8.4], [0, -0.25, 0], [0, -0.35, 0], smooth(p, 0.1, 1), 34)} t={t} pos={f.pos} />, over: meters },
        { from: at("zero") - 0.3, place: "地球のど真ん中", view: (_, p) => shaft(S(p, 11.2, 10.4, 0.7, -0.4), [[-12, INNER]], 1.4, 1, { calm: true, more: <Pull t={t} /> }), over: meters },
        { from: at("nostop") - 0.15, place: "地球のど真ん中", view: (_, p) => shaft(S(p, 7.0, 8.4, -0.6, 0.5), [[-12, INNER]], 18, 1), over: meters },
        { from: at("rise") - 0.25, place: "反対側へ", view: (_, p) => shaft(cam([0.5, RY + 0.4, 8.2], [-0.4, RY + 0.4, 8.2], [0, RY, 0], [0, RY, 0], p, 42), [[-12, t < at("rise") + 1.1 ? INNER : OUTER]], 16, 1, { roll }), over: meters },
        { from: at("out") - 0.25, place: "地球の裏側", view: (_, p) => <Stage {...cam([1.6, 2.2, 10.2], [1.0, 1.9, 9.2], [0, 1.0, 0], [0, 0.9, 0], p, 42)} exposure={0.86}><FarSea t={t} y={outY} grab={0} /></Stage>, over: meters },
        { from: at("again") - 0.15, place: "地球の裏側", view: (_, p) => <Stage {...cam([-1.4, 3.6, 8.6], [-0.8, 3.9, 7.6], [0, 0.7, 0], [0, 0.2, 0], p, 42)} exposure={0.86}><FarSea t={t} y={outY} grab={smooth(t, at("again") + 0.1, at("again") + 0.5)} /></Stage>, over: meters },
        { from: at("air") - 0.25, place: "空気がある穴なら", view: (_, p) => <Globe c={gC(p)} t={t} pos={damp(t - at("air") + 0.25)} trail={false} /> },
        { from: at("stuck") + 1.3, place: "地球のど真ん中", view: (_, p) => shaft(S(p, 8.2, 7.4, 0.6, -0.2), [[-12, INNER]], 0.001, 1, { calm: true, y: 0.12 * Math.sin(t * 2) }) },
        { from: at("safe") - 0.3, place: "いちばん深い穴（ロシア）", view: (_, p) => <Stage {...cam([1.6, 0.9, 12.6], [0.9, 0.6, 11.6], [0, -1.3, 0], [0, -1.4, 0], p, 42)} exposure={0.86}><Rim t={t} hole={false} home={false} bands={deepBands}><Drill t={t} deep={1.7} /></Rim></Stage>,
          over: (u, p) => { const c = cam([1.6, 0.9, 12.6], [0.9, 0.6, 11.6], [0, -1.3, 0], [0, -1.4, 0], p, 42), [x, y] = project(c, [0, -1.8, 0.1]); return <Tag x={x} y={y} dx={255} dy={-60} o={inOut(u, 0.7, 9)} color="#FFC23A">深さ12km・約180℃</Tag>; } },
        { from: at("tiny") - 0.25, place: "地球全体で見ると", view: (_, p) => <Globe c={gC(p)} t={t} pos={null} hole={false} />,
          over: (u, p) => { const [x, y] = project(gC(p), [0, 2, 0.02]); return <><Tag x={x} y={y} dx={270} dy={-70} o={inOut(u, 0.4, 9)} color="#FFC23A">12kmの穴</Tag></>; } },
        { from: at("you") - 0.3, place: null, view: (u) => { const q = smooth(u, 0.9, 5); return <Stage {...cam([0.8, 1.6, 9.0], [0.4, -13, 17], [0, 0.4, -0.5], [0, -13.5, 0], q, 42)} exposure={0.9}><Rim t={t} hole={false} bands={deepBands}><Doll p={[-0.62, 0, -0.7]} ry={0.2} s={0.78} look={GIRL} t={t} pose={{ ...stand(t), nod: 0.32, turn: 0.1 }} /><Doll p={[0.62, 0, -0.8]} ry={-0.2} look={PAPA} t={t} pose={{ ...stand(t, 2), nod: 0.32 }} /><Dog p={[0, 0, -0.35]} t={t} /></Rim></Stage>; } },
        { from: at("you") + 2.35, place: null, view: (u) => <Globe c={cam([0.4, 0.4, 5.2], [1.8, 1.6, 13.6], [0, -0.1, 0], [0, -0.3, 0], ease(u, 0, 3.2), 34)} t={t} pos={null} hole={false} /> },
      ],
    };
  },
};
/** 四方から同じだけ引っぱる矢印。 */
const Pull: React.FC<{ t: number }> = ({ t }) => <>{[0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 2, d = 1.5 + 0.1 * Math.sin(t * 5); return <group key={i} position={[Math.cos(a) * d * 1.08, 0.36 + Math.sin(a) * (d + (i === 3 ? -0.05 : 0.3)), 0.75]} rotation={[0, 0, a - Math.PI / 2]} scale={0.62}><mesh castShadow><boxGeometry args={[0.24, 0.62, 0.14]} /><meshStandardMaterial color="#2F7FE0" /></mesh><mesh position={[0, 0.5, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.36, 0.48, 4]} /><meshStandardMaterial color="#2F7FE0" /></mesh></group>; })}</>;

export const Hole3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => <Toy def={def} timeline={timeline} />;
