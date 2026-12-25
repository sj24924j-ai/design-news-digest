import "@fontsource/noto-sans-jp/700.css";
import "@fontsource/noto-sans-jp/900.css";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp01 } from "../shorts/kit";
import { FONT } from "../shorts/moon/hud";
import { smooth } from "../shorts/util";
import type { Timeline } from "../types";
import { Clock, Place, TitleBar, TwoCaption, type ClockFace } from "./hud";

/** 1カット。u: カットの頭からの秒、p: カットの進み(0→1)。 */
export type Shot = {
  from: number;
  /** 場所と時刻。null なら出さない */
  place: string | null;
  view: (u: number, p: number) => React.ReactNode;
  /** 名札など、立体の上に重ねる絵 */
  over?: (u: number, p: number) => React.ReactNode;
};
export type Ctx = {
  t: number;
  dur: number;
  /** 目印(cue)を付けた行が始まる秒 */
  at: (cue: string) => number;
  /** その行が終わる秒 */
  end: (cue: string) => number;
};
export type ToyDef = {
  dir: string;
  rows: [string, string];
  /** 冒頭の注記 */
  note: string;
  build: (c: Ctx) => { shots: Shot[]; clock: ClockFace | null; /** 題名を小さくする秒 */ title: number; /** 画面を一瞬沈ませる秒 */ hits?: number[]; flash?: number[] };
};

/** 立体版の共通の枠：カット割り・時計・場所・字幕・音。 */
export const Toy: React.FC<{ def: ToyDef; timeline: Timeline | null }> = ({ def, timeline }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  if (!timeline) return null;
  const lines = timeline.scenes.flatMap((s) => s.lines), dur = timeline.duration;
  const find = (cue: string) => {
    const l = lines.find((x) => x.cue === cue);
    if (!l) throw new Error(`cue "${cue}" が台本にありません`);
    return l;
  };
  const { shots, clock, title, hits = [], flash = [] } = def.build({ t, dur, at: (c) => find(c).start, end: (c) => find(c).start + find(c).duration });
  const i = Math.max(0, shots.findLastIndex((s) => t >= s.from)), s = shots[i], end = shots[i + 1]?.from ?? dur;
  const u = t - s.from, p = clamp01(u / (end - s.from));
  let first = i;
  while (first > 0 && shots[first - 1].place === s.place) first--;
  const line = lines.find((l, k) => t >= l.start - 0.05 && t < Math.min(l.start + l.duration + 0.55, lines[k + 1] ? lines[k + 1].start - 0.05 : Infinity));
  const small = smooth(t, title, title + 0.35), hook = t < title;
  const pulse = (list: number[], k: number) => list.reduce((a, h) => (t >= h ? a + Math.exp(-(t - h) * k) : a), 0);
  return (
    <AbsoluteFill style={{ background: "#0B1440" }}>
      {s.view(u, p)}
      <AbsoluteFill style={{ background: "linear-gradient(rgba(8,14,44,.55) 0, rgba(8,14,44,.28) 20%, transparent 34%, transparent 58%, rgba(8,14,44,.5) 70%, rgba(8,14,44,.5) 82%, rgba(8,14,44,.3))" }} />
      <AbsoluteFill style={{ background: "#050A24", opacity: Math.min(1, 0.55 * pulse(hits, 5)) }} />
      <AbsoluteFill style={{ background: "#fff", opacity: Math.min(1, 0.5 * pulse(flash, 6)) }} />
      {s.over?.(u, p)}
      <TitleBar rows={def.rows} p={small} />
      {clock ? <Clock face={clock} top={500 - 290 * small} /> : null}
      {s.place ? <Place text={s.place} t={first === 0 ? 1 : t - shots[first].from} top={(clock ? 690 : 520) - 290 * small} /> : null}
      {hook ? null : <TwoCaption line={line} t={t} />}
      {hook ? <div style={{ position: "absolute", left: 0, right: 0, top: 1480, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 32, color: "#DCE7FF", textShadow: "0 0 10px rgba(8,14,40,.9)" }}>{def.note}</div> : null}
      <Audio src={staticFile(`${def.dir}/mix.wav`)} />
    </AbsoluteFill>
  );
};
