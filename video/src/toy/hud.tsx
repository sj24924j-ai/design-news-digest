import { ease, smooth } from "../shorts/util";
import type { Line } from "../types";
import { FONT } from "../shorts/moon/hud";

const HOT = "#FFB43A";
const SH = "0 3px 0 rgba(8,14,40,.6), 0 0 18px rgba(8,14,40,.75), 0 0 5px rgba(8,14,40,.9)";
const rich = (s: string) => s.split("*").map((x, i) => <span key={i} style={i % 2 ? { color: HOT } : undefined}>{x}</span>);
const base: React.CSSProperties = { fontFamily: FONT, fontWeight: 900, color: "#fff", textShadow: SH, whiteSpace: "pre" };

/** 題名。最初は大きく、p=1 で上に小さく残る。 */
export const TitleBar: React.FC<{ rows: [string, string]; p: number }> = ({ rows, p }) => (
  <>
    <div style={{ ...base, position: "absolute", left: 0, right: 0, top: 170, textAlign: "center", fontSize: Math.min(fit(rows[0], 110), fit(rows[1], 110)), lineHeight: 1.22, opacity: 1 - p, transform: `translateY(${-60 * p}px) scale(${1 - 0.3 * p})` }}>{rich(rows[0])}<br />{rich(rows[1])}</div>
    <div style={{ ...base, position: "absolute", left: 0, right: 0, top: 128, textAlign: "center", fontSize: fit(rows.join(""), 50), opacity: p }}>{rich(rows.join(""))}</div>
  </>
);
/** 時計の表示。tag は「スロー ×0.25」など。since: できごとからの秒（直後だけ金色で大きく見せる）。 */
export type ClockFace = { label: string; value: string; unit?: string; tag?: string; since?: number };
export const Clock: React.FC<{ face: ClockFace; top: number }> = ({ face: { label, value, unit = "秒", tag, since }, top }) => {
  const hit = since === undefined || since < 0 ? 0 : 1 - ease(since, 0, 0.45);
  return (
    <div style={{ position: "absolute", left: 64, top, fontVariantNumeric: "tabular-nums" }}>
      <div style={{ ...base, fontSize: 36, display: "flex", alignItems: "center", gap: 18 }}>{label}{tag ? <span style={{ fontSize: 30, padding: "2px 14px 4px", borderRadius: 99, background: "rgba(10,18,52,.72)", textShadow: "none", color: "#CFE0FF" }}>{tag}</span> : null}</div>
      <div style={{ ...base, fontSize: 118, lineHeight: 1.08, transformOrigin: "left center", transform: `scale(${1 + hit * 0.25})`, color: hit > 0.02 ? HOT : "#fff" }}>{value}<span style={{ fontSize: 56, marginLeft: 10 }}>{unit}</span></div>
    </div>
  );
};
/** 横に伸びる目盛り（気圧・水位など）。 */
export const Gauge: React.FC<{ label: string; k: number; value: string; o: number; top?: number; color?: string; w?: number }> = ({ label, k, value, o, top = 560, color = "#7FE9FF", w = 500 }) => (
  <div style={{ position: "absolute", left: 64, top, width: w, opacity: o }}>
    <div style={{ ...base, fontSize: 36, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><span>{label}</span><span style={{ fontSize: 60, color, fontVariantNumeric: "tabular-nums" }}>{value}</span></div>
    <div style={{ height: 26, borderRadius: 13, background: "rgba(10,18,52,.75)", border: "3px solid #fff", overflow: "hidden", marginTop: 4 }}><div style={{ height: "100%", width: `${100 * k}%`, background: color }} /></div>
  </div>
);
export const Place: React.FC<{ text: string; t: number; top: number }> = ({ text, t, top }) => {
  const p = ease(t, 0.05, 0.35);
  return (
    <div style={{ position: "absolute", left: 64, top, display: "flex", alignItems: "center", gap: 12, opacity: p, transform: `translateX(${-30 * (1 - p)}px)` }}>
      <svg width="30" height="40" viewBox="0 0 30 40"><path d="M15 0C6.7 0 0 6.6 0 14.8 0 25.4 15 40 15 40s15-14.6 15-25.2C30 6.6 23.3 0 15 0z" fill="#FF6B4A" /><circle cx="15" cy="14.5" r="5.5" fill="#fff" /></svg>
      <span style={{ ...base, fontSize: 40 }}>{text}</span>
    </div>
  );
};
/** いちばん長い行が画面に収まる大きさ。 */
const fit = (s: string, max: number) => Math.min(max, 950 / Math.max(...s.replaceAll("*", "").split("\n").map((x) => x.length)));
/** 大きな字幕と、理由をそえる小さな字幕。 */
export const TwoCaption: React.FC<{ line: Line | undefined; t: number }> = ({ line, t }) => {
  if (!line) return null;
  const p = ease(t, line.start - 0.05, 0.22), q = ease(t, line.start + 0.45, 0.3), sub = line.sub;
  return (
    <div lang="ja" style={{ position: "absolute", left: 60, right: 60, top: 1262, textAlign: "center" }}>
      <div style={{ ...base, fontSize: fit(line.text, 76), lineHeight: 1.28, opacity: p, transform: `scale(${0.9 + 0.1 * p})` }}>{rich(line.text)}</div>
      {sub ? <div style={{ ...base, fontWeight: 700, fontSize: fit(sub, 43), marginTop: 14, color: "#DCE7FF", opacity: q, transform: `translateY(${14 * (1 - q)}px)` }}>{sub}</div> : null}
    </div>
  );
};
/** ものを指す名札。 */
export const Tag: React.FC<{ x: number; y: number; dx?: number; dy?: number; o: number; color?: string; children: React.ReactNode }> = ({ x, y, dx = 0, dy = -110, o, color = "#fff", children }) => (
  <div style={{ position: "absolute", inset: 0, opacity: o }}>
    <svg width="1080" height="1920" style={{ position: "absolute", overflow: "visible" }}><line x1={x} y1={y} x2={x + dx} y2={y + dy} stroke={color} strokeWidth="5" /><circle cx={x} cy={y} r="11" fill={color} /></svg>
    <div style={{ position: "absolute", left: x + dx, top: y + dy, transform: "translate(-50%,-50%)", padding: "8px 26px 12px", borderRadius: 18, background: "rgba(10,18,52,.86)", border: `4px solid ${color}`, fontFamily: FONT, fontWeight: 900, fontSize: 42, color: "#fff", whiteSpace: "nowrap" }}>{children}</div>
  </div>
);
export const inOut = (t: number, a: number, b: number, f = 0.25) => smooth(t, a, a + f) * (1 - smooth(t, b - f, b));
