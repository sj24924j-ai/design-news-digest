import "@fontsource/noto-sans-jp/700.css";
import "@fontsource/noto-sans-jp/900.css";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Timeline } from "../../types";
import { Camp, ears, roast, startle } from "../../toy/camp";
import { Clock, Place, Tag, TitleBar, TwoCaption, inOut } from "../../toy/hud";
import { Stage, mixPose, mixV, type V3 } from "../../toy/kit";
import { NightFlight, OzoneLimb } from "../../toy/sky";
import { FONT } from "../moon/hud";
import { clamp01 } from "../kit";
import { ease, smooth } from "../util";

const RATE = 0.25;
/** 火が消えたあとの明るさ。 */
const DARK = 0.78;
type Shot = { from: number; place: string; view: (u: number, p: number) => React.ReactNode; over?: (u: number) => React.ReactNode };

export const Oxygen3D: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  if (!timeline) return null;
  const { scenes, duration } = timeline;
  const lines = scenes.flatMap((s) => s.lines);
  const at = (cue: string) => lines.find((l) => l.cue === cue)!.start;
  const T0 = at("out") - 0.3, q = t - T0;
  const LAKE = "ある湖のキャンプ場　夜8時", SKY = "太平洋の上空　高さ1万m", SPACE = "地球の、昼の側";
  const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov: number) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
  // 火が消えた瞬間：びくっとして、ぽかんと見回す
  const shock = (delay: number, base: ReturnType<typeof roast>) => mixPose(base, startle(t), ease(q, delay, 0.16));
  const shots: Shot[] = [
    { from: 0, place: LAKE, view: (_, p) => <Stage {...cam([1.9, 3.0, 9.4], [0.7, 2.1, 6.9], [0, 1.6, -0.8], [0, 1.3, -0.8], ease(p, 0, 1.15), 42)} exposure={1.05}><Camp t={t} q={-1} dad={roast(t)} kid={roast(t, 2)} /></Stage> },
    { from: at("vanish") - 0.1, place: LAKE, view: (_, p) => <Stage {...cam([-0.75, 1.0, 2.2], [-0.45, 1.05, 1.95], [0.95, 0.92, -0.6], [0.95, 0.9, -0.6], p, 40)} exposure={1}><Camp t={t} q={-1} dad={roast(t)} kid={{ ...roast(t, 2), turn: 0.1, nod: 0.12 }} /></Stage> },
    { from: T0 - 0.75, place: LAKE, view: (u) => <Stage {...cam([0.35, 1.5, 5.1], [0.25, 1.35, 4.5], [0, 0.95, -0.6], [0, 0.95, -0.6], smooth(u, 0, 2.6), 46)} exposure={q < 0 ? 1.05 : DARK + (1.05 - DARK) * Math.exp(-q * 4)}><Camp t={t} q={q} dad={shock(0.12, roast(t))} kid={shock(0.2, roast(t, 2))} /></Stage> },
    { from: at("dark") - 0.12, place: LAKE, view: (_, p) => <Stage {...cam([3.45, 1.35, 1.75], [3.2, 1.3, 1.35], [1.2, 0.72, -1.15], [1.22, 0.72, -1.15], p, 44)} exposure={DARK}><Camp t={t} q={q} dad={{ ...startle(t), turn: Math.sin(t * 2.4) * 0.6, mouth: "flat" }} kid={{ ...startle(t), turn: 0.75 + Math.sin(t * 2.4 + 1) * 0.25 }} /></Stage>,
      over: (u) => <Tag x={866} y={868} dx={-130} dy={-180} o={inOut(u, 0.35, 9)}>ランタンも消えた</Tag> },
    { from: at("ear") - 0.3, place: LAKE, view: (u, p) => { const e = ease(u, 1.75, 0.22); return <Stage {...cam([0.05, 1.2, 1.55], [0.2, 1.15, 1.1], [1.08, 0.86, -0.58], [1.08, 0.88, -0.58], ease(p, 0, 1.1), 42)} roll={Math.sin(t * 42) * 0.012 * inOut(u, 1.75, 2.4, 0.1)} exposure={0.92}><Camp t={t} q={q} dad={mixPose(startle(t), ears(t), e)} kid={mixPose({ ...startle(t), nod: 0, turn: Math.sin(t * 3) * 0.3 }, { ...ears(t, 1), nod: 0.04 }, e)} sticks={false} /></Stage>; },
      over: (u) => <EarRings u={u - 1.8} /> },
    { from: at("stop") - 0.3, place: SKY, view: (u, p) => <Stage {...cam([10.6, 1.4, 12.5], [9.4, 0.4, 11], [2.6, -1.2, 0.5], [3.4, -2.0, 0.5], smooth(p, 0, 1), 46)} exposure={1.02}><NightFlight t={t} k={1 - smooth(u, 1.55, 2.0)} /></Stage>,
      over: (u) => <Tag x={600} y={860} dx={190} dy={-210} o={inOut(u, 1.75, 9)} color="#FFB43A">エンジン停止</Tag> },
    { from: at("glide") - 0.15, place: SKY, view: (u, p) => <Stage {...cam([-22, 15, 40], [-17, 11, 45], [0, -3.6, 0], [0, -2.8, 0], p, 36)} exposure={1.02}><NightFlight t={t} k={0} dive={0.05 * smooth(u, 0, 1)} /></Stage> },
    { from: at("fade") - 0.3, place: SPACE, view: (u, p) => <Stage {...cam([-0.9, 2.5, 5.9], [-1.0, 2.4, 5.2], [0.1, 1.1, 0], [0.1, 1.15, 0], p, 42)}><OzoneLimb t={t} k={1 - smooth(u, 1.0, 2.2)} uv={0} /></Stage>,
      over: (u) => <Tag x={330} y={548} dx={-40} dy={170} o={inOut(u, 0.3, 2.0, 0.4)} color="#7FE9FF">オゾン層</Tag> },
    { from: at("uv") - 0.15, place: SPACE, view: (u, p) => <Stage {...cam([-1.0, 2.4, 5.2], [-0.8, 2.2, 4.5], [0.1, 1.15, 0], [0.15, 1.15, 0], p, 42)}><OzoneLimb t={t} k={0} uv={smooth(u, 0.1, 1.0)} /></Stage>,
      over: (u) => <Tag x={640} y={700} dx={-330} dy={40} o={inOut(u, 0.3, 99)} color="#C99BFF">紫外線</Tag> },
  ];
  const i = Math.max(0, shots.findLastIndex((s) => t >= s.from)), s = shots[i], end = shots[i + 1]?.from ?? duration;
  const placeFrom = shots.find((x) => x.place === s.place)!.from;
  const line = lines.find((l, k) => t >= l.start - 0.05 && t < Math.min(l.start + l.duration + 0.55, lines[k + 1] ? lines[k + 1].start - 0.05 : Infinity));
  const title = smooth(t, T0 - 0.75, T0 - 0.4), hook = t < T0 - 0.75;
  return (
    <AbsoluteFill style={{ background: "#0B1440" }}>
      {s.view(t - s.from, clamp01((t - s.from) / (end - s.from)))}
      <AbsoluteFill style={{ background: "linear-gradient(rgba(8,14,44,.55) 0, rgba(8,14,44,.25) 20%, transparent 34%, transparent 58%, rgba(8,14,44,.5) 70%, rgba(8,14,44,.5) 82%, rgba(8,14,44,.3))" }} />
      {/* 消えた瞬間だけ、画面を一度沈ませる */}
      <AbsoluteFill style={{ background: "#050A24", opacity: q > 0 ? 0.55 * Math.exp(-q * 5) : 0 }} />
      {s.over?.(t - s.from)}
      <TitleBar rows={["もしも*酸素*が", "*5秒だけ*消えたら？"]} p={title} />
      <Clock face={q < 0 ? { label: "酸素が消えるまで", value: (-q).toFixed(2) } : { label: "酸素が消えてから", value: (q * RATE).toFixed(2), tag: `スロー ×${RATE}`, since: q }} top={500 - 290 * title} />
      <Place text={s.place} t={i === 0 ? 1 : t - placeFrom} top={690 - 290 * title} />
      {hook ? null : <TwoCaption line={line} t={t} />}
      {hook ? <div style={{ position: "absolute", left: 0, right: 0, top: 1480, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 32, color: "#DCE7FF", textShadow: "0 0 10px rgba(8,14,40,.9)" }}>※もしもの話です。実際には起きません</div> : null}
      <Audio src={staticFile("oxygen3d/mix.wav")} />
    </AbsoluteFill>
  );
};
/** 耳のまわりに広がる「ツン」の輪。 */
const EarRings: React.FC<{ u: number }> = ({ u }) => (
  <svg width="1080" height="1920" style={{ position: "absolute" }}>
    {[172, 812].flatMap((x) => [0, 1, 2].map((k) => { const p = (u * 0.9 + k / 3) % 1; return u < 0 || u * 0.9 < k / 3 ? null : <circle key={`${x}${k}`} cx={x} cy={885} r={50 + p * 130} fill="none" stroke="#FFD66B" strokeWidth={9 * (1 - p) + 2} opacity={0.85 * (1 - p)} />; }))}
  </svg>
);
