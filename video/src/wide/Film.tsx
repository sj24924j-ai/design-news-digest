import "@fontsource/noto-sans-jp/700.css";
import "@fontsource/noto-sans-jp/900.css";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp01 } from "../shorts/kit";
import { FONT } from "../shorts/moon/hud";
import { ease, smooth } from "../shorts/util";
import { Place } from "../toy/hud";
import type { Ctx, Shot } from "../toy/Toy";
import type { Timeline } from "../types";

const HOT = "#FFB43A";
const SH = "0 3px 0 rgba(8,14,40,.6), 0 0 18px rgba(8,14,40,.75), 0 0 5px rgba(8,14,40,.9)";
const base: React.CSSProperties = { fontFamily: FONT, fontWeight: 900, color: "#fff", textShadow: SH, whiteSpace: "pre" };
const rich = (s: string) => s.split("*").map((x, i) => <span key={i} style={i % 2 ? { color: HOT } : undefined}>{x}</span>);
const fit = (s: string, max: number, w = 1640) => Math.min(max, w / s.replaceAll("*", "").length);

export type FilmDef = {
  dir: string;
  /** 冒頭に大きく出す題名（2行） */
  rows: [string, string];
  note: string;
  build: (c: Ctx) => { shots: Shot[]; /** 題名を出す秒と消す秒 */ title: [number, number]; count?: { label: string; value: string; unit: string; hot?: boolean } | null; white?: number };
};
/** 章の扉。q: 出始めからの秒、left: 終わりまでの秒 */
const Card: React.FC<{ no: string; name: string; q: number; left: number; i: number; n: number }> = ({ no, name, q, left, i, n }) => { const p = ease(q, 0.1, 0.5), o = smooth(q, 0, 0.22) * smooth(left, 0, 0.22); return (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #1B2A66 0, #0A1238 60%, #060A24 100%)", opacity: o, alignItems: "center", justifyContent: "center" }}>
    <div style={{ ...base, fontSize: 52, color: HOT, letterSpacing: 8, opacity: p, transform: `translateY(${-24 * (1 - p)}px)` }}>{no}</div>
    <div style={{ width: 620 * p, height: 5, borderRadius: 3, background: HOT, margin: "26px 0 30px" }} />
    <div style={{ ...base, fontSize: 132, letterSpacing: 4, opacity: p, transform: `translateY(${30 * (1 - p)}px)` }}>{name}</div>
    <div style={{ display: "flex", gap: 20, marginTop: 64, opacity: p }}>{Array.from({ length: n }, (_, k) => <div key={k} style={{ width: k === i ? 60 : 20, height: 20, borderRadius: 10, background: k <= i ? HOT : "rgba(255,255,255,.28)" }} />)}</div>
  </AbsoluteFill>
); };
/** 横型（1920×1080）の長い動画の枠：章の扉・場所・カウントダウン・字幕・音。 */
export const Film: React.FC<{ def: FilmDef; timeline: Timeline | null }> = ({ def, timeline }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  if (!timeline) return null;
  const lines = timeline.scenes.flatMap((s) => s.lines), dur = timeline.duration;
  const find = (cue: string) => { const l = lines.find((x) => x.cue === cue); if (!l) throw new Error(`cue "${cue}" が台本にありません`); return l; };
  const { shots, title, count, white = 0 } = def.build({ t, dur, at: (c) => find(c).start, end: (c) => find(c).start + find(c).duration });
  const i = Math.max(0, shots.findLastIndex((s) => t >= s.from)), s = shots[i], end = shots[i + 1]?.from ?? dur, u = t - s.from, p = clamp01(u / (end - s.from));
  let first = i;
  while (first > 0 && shots[first - 1].place === s.place) first--;
  const line = lines.find((l, k) => t >= l.start - 0.05 && t < Math.min(l.start + l.duration + 0.6, lines[k + 1] ? lines[k + 1].start - 0.05 : Infinity));
  const chapters = timeline.scenes.filter((x) => x.chapter), ci = chapters.findIndex((x) => t > x.start - (x.gap as number) + 0.25 && t < x.start - 0.12), ch = chapters[ci];
  const big = smooth(t, title[0], title[0] + 0.25) * (1 - smooth(t, title[1] - 0.25, title[1])), out = smooth(t, dur - 0.9, dur - 0.1), sub = line?.sub;
  const a = line ? ease(t, line.start - 0.05, 0.22) : 0, b = line ? ease(t, line.start + 0.45, 0.3) : 0;
  return (
    <AbsoluteFill style={{ background: "#050A24" }}>
      {s.view(u, p)}
      <AbsoluteFill style={{ background: "linear-gradient(rgba(6,10,34,.5) 0, rgba(6,10,34,.12) 14%, transparent 24%, transparent 66%, rgba(6,10,34,.55) 82%, rgba(6,10,34,.72))" }} />
      {s.over?.(u, p)}
      {s.place ? <Place text={s.place} t={first === 0 ? 1 : t - shots[first].from} top={44} /> : null}
      {count ? (
        <div style={{ position: "absolute", right: 56, top: 36, display: "flex", alignItems: "baseline", gap: 18, padding: "8px 30px 14px", borderRadius: 22, background: "rgba(10,18,52,.78)", border: `4px solid ${count.hot ? "#FF5A3C" : "rgba(255,255,255,.7)"}`, fontVariantNumeric: "tabular-nums" }}>
          <span style={{ ...base, fontSize: 34, textShadow: "none" }}>{count.label}</span><span style={{ ...base, fontSize: 74, lineHeight: 1.05, textShadow: "none", color: count.hot ? "#FF7A5C" : HOT }}>{count.value}</span><span style={{ ...base, fontSize: 38, textShadow: "none" }}>{count.unit}</span>
        </div>
      ) : null}
      {big > 0 ? <div style={{ ...base, position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", fontSize: 142, lineHeight: 1.25, opacity: big, transform: `scale(${1.12 - 0.12 * ease(t, title[0], 0.4)})` }}>{rich(def.rows[0])}<br />{rich(def.rows[1])}</div> : null}
      {t < title[1] ? <div style={{ ...base, fontWeight: 700, position: "absolute", left: 0, right: 0, bottom: 24, textAlign: "center", fontSize: 28, color: "#DCE7FF" }}>{def.note}</div> : null}
      <AbsoluteFill style={{ background: "#fff", opacity: white }} />
      {line && big < 0.02 ? (
        <div lang="ja" style={{ position: "absolute", left: 60, right: 60, top: sub ? 872 : 902, textAlign: "center" }}>
          <div style={{ ...base, fontSize: fit(line.text, 70), lineHeight: 1.28, opacity: a, transform: `scale(${0.94 + 0.06 * a})` }}>{rich(line.text)}</div>
          {sub ? <div style={{ ...base, fontWeight: 700, fontSize: 38, marginTop: 8, color: "#DCE7FF", opacity: b }}>{sub}</div> : null}
        </div>
      ) : null}
      {ch ? <Card no={(ch.chapter as string[])[0]} name={(ch.chapter as string[])[1]} q={t - (ch.start - (ch.gap as number) + 0.25)} left={ch.start - 0.12 - t} i={ci} n={chapters.length} /> : null}
      <AbsoluteFill style={{ background: "#050A24", opacity: out }} />
      <Audio src={staticFile(`${def.dir}/mix.wav`)} />
    </AbsoluteFill>
  );
};
