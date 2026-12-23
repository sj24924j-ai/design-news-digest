import { ease, smooth } from "../util";
import type { Line, Scene } from "../../types";

export const FONT = '"Noto Sans JP", sans-serif';
export const GOLD = "#FFC94D";
const SHADOW = "0 4px 0 rgba(0,0,0,.55), 0 0 26px rgba(0,0,0,.85), 0 0 6px rgba(0,0,0,.9)";

/** *強調* を金色にする。 */
const rich = (s: string) =>
  s.split("*").map((part, i) => (
    <span key={i} style={i % 2 ? { color: GOLD } : undefined}>{part}</span>
  ));

/** 字幕。ショートの操作ボタンに隠れない高さに置く。 */
export const Caption: React.FC<{ line: Line | undefined; t: number; hook?: boolean }> = ({ line, t }) => {
  if (!line) return null;
  const p = ease(t, line.start - 0.05, 0.22);
  return (
    <div lang="ja" style={{ position: "absolute", left: 70, right: 70, top: 1310, height: 210, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          fontFamily: FONT, fontWeight: 900, fontSize: 70, lineHeight: 1.32, color: "#fff", textAlign: "center",
          textShadow: SHADOW, letterSpacing: "0.01em", textWrap: "balance", wordBreak: "auto-phrase", whiteSpace: "pre-line",
          opacity: p, transform: `scale(${0.9 + 0.1 * p})`,
        } as React.CSSProperties}
      >
        {rich(line.text)}
      </div>
    </div>
  );
};

/** 画面上の「〇〇後」。場面が変わるたびに押し出す。pre は「月が消えて」など。 */
export const Stamp: React.FC<{ scene: Scene; t: number; pre?: string }> = ({ scene, t, pre }) => {
  const label = scene.stamp as string | undefined;
  if (!label) return null;
  const p = ease(t, 0.05, 0.35);
  const real = label === "現実";
  return (
    <div style={{ position: "absolute", top: 190, left: 0, right: 0, textAlign: "center", fontFamily: FONT, opacity: p }}>
      {!real && !scene.plain ? <div style={{ fontSize: 36, fontWeight: 700, color: "#C7D3EE", letterSpacing: "0.14em", textShadow: SHADOW, marginBottom: 2 }}>{pre}</div> : null}
      <div style={{ fontSize: 118, fontWeight: 900, color: "#fff", lineHeight: 1.15, textShadow: SHADOW, transform: `scale(${1.35 - 0.35 * p})` }}>{real ? "でも、現実は" : label}</div>
    </div>
  );
};

/** 冒頭の大きな題名。台本の title（2行）を使う。 */
export const HookTitle: React.FC<{ title: string[]; t: number; at: number }> = ({ title, t, at }) => {
  const a = ease(t, -0.3, 0.3);
  const b = ease(t, at - 0.05, 0.18);
  const base: React.CSSProperties = { fontFamily: FONT, fontWeight: 900, textAlign: "center", color: "#fff", textShadow: SHADOW, lineHeight: 1.15, whiteSpace: "nowrap" };
  const size = (s: string, max: number) => Math.min(max, 1040 / s.replaceAll("*", "").length);
  return (
    <div style={{ position: "absolute", top: 1120, left: 0, right: 0 }}>
      <div style={{ ...base, fontSize: size(title[0], 104), opacity: a }}>{rich(title[0])}</div>
      <div style={{ ...base, fontSize: size(title[1], 148), opacity: b, transform: `scale(${1.5 - 0.5 * b})` }}>{rich(title[1])}</div>
    </div>
  );
};

export const Label: React.FC<{ x: number; y: number; o?: number; size?: number; color?: string; children: React.ReactNode; align?: "left" | "center" | "right" }> = ({ x, y, o = 1, size = 40, color = "#fff", children, align = "center" }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(${align === "center" ? "-50%" : align === "right" ? "-100%" : "0"}, -50%)`, fontFamily: FONT, fontWeight: 900, fontSize: size, color, opacity: o, whiteSpace: "nowrap", textShadow: SHADOW, fontVariantNumeric: "tabular-nums" }}>{children}</div>
);

export const Note: React.FC<{ o: number; children: React.ReactNode }> = ({ o, children }) => (
  <div lang="ja" style={{ position: "absolute", left: 90, right: 90, top: 1228, textAlign: "center", fontFamily: FONT, fontSize: 27, fontWeight: 700, color: "#C7D3EE", opacity: o * 0.9, lineHeight: 1.45, textShadow: SHADOW, wordBreak: "auto-phrase", textWrap: "balance" } as React.CSSProperties}>{children}</div>
);

export const fadeInOut = (t: number, a: number, b: number, f = 0.4) => smooth(t, a, a + f) * (1 - smooth(t, b - f, b));
