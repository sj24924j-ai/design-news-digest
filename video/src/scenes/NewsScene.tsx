import { AbsoluteFill } from "remotion";
import { ease, rise } from "../anim";
import { theme } from "../theme";
import type { SceneProps } from "../types";
import { lineWhere } from "./util";

type Stat = { value: number; unit: string; label: string };

/** ニュース1本分。見出し → 要点を読み上げに合わせて表示 → 数字カード。 */
export const NewsScene: React.FC<SceneProps> = ({ scene, t }) => {
  const points = scene.points as string[];
  const stat = scene.stat as Stat | undefined;
  const pointAt = points.map((_, i) => lineWhere(scene, (l) => l.point === i));
  const statAt = lineWhere(scene, (l) => !!l.stat);
  const statP = ease(t, statAt + 0.2, 1.4);
  const current = pointAt.reduce((best, a, i) => (a <= t ? i : best), -1);
  const leftW = stat ? 1000 : 1500;

  return (
    <AbsoluteFill>
      {/* 見出し部 */}
      <div style={{ position: "absolute", top: 110, left: 140, right: 140, ...rise(t, 0.05, 0.6, 24) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22, marginBottom: 22 }}>
          <div style={{ fontFamily: theme.mono, fontSize: 30, fontWeight: 500, color: theme.bg, background: theme.accent, padding: "6px 18px", borderRadius: 8 }}>
            NEWS {String(scene.index).padStart(2, "0")}
          </div>
          <div style={{ fontSize: 32, fontWeight: 700, color: theme.text, border: `2px solid ${theme.sub}`, padding: "4px 20px", borderRadius: 999 }}>{scene.company as string}</div>
          <div style={{ fontSize: 30, color: theme.sub, fontWeight: 700 }}>{scene.date as string}</div>
        </div>
        <div style={{ fontSize: 58, fontWeight: 900, lineHeight: 1.3, letterSpacing: "0.02em" }}>{scene.heading}</div>
        <div style={{ height: 6, width: 220 * ease(t, 0.4, 0.8), background: theme.accent, borderRadius: 3, marginTop: 22 }} />
      </div>

      {/* 要点 */}
      <div style={{ position: "absolute", top: 370, left: 140, width: leftW, display: "flex", flexDirection: "column", gap: 26 }}>
        {points.map((p, i) => {
          const on = i === current;
          return (
            <div key={p} style={{ display: "flex", alignItems: "flex-start", gap: 22, ...rise(t, pointAt[i], 0.5, 20) }}>
              <div style={{ marginTop: 16, width: 18, height: 18, borderRadius: 4, flexShrink: 0, background: on ? theme.accent : theme.blue }} />
              <div style={{ fontSize: 42, fontWeight: 700, lineHeight: 1.4, color: on ? theme.text : "#C9D1E4" }}>{p}</div>
            </div>
          );
        })}
      </div>

      {/* 数字カード */}
      {stat ? (
        <div
          style={{
            position: "absolute",
            top: 370,
            right: 140,
            width: 560,
            padding: "40px 36px",
            borderRadius: 28,
            background: theme.panel,
            border: `3px solid ${theme.accent}`,
            textAlign: "center",
            opacity: ease(t, statAt, 0.4),
            transform: `scale(${0.9 + 0.1 * ease(t, statAt, 0.5)})`,
            boxShadow: `0 0 ${60 * ease(t, statAt, 0.5)}px rgba(242,177,52,0.25)`,
          }}
        >
          <div style={{ fontSize: 170, fontWeight: 900, color: theme.accent, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
            {Math.round(stat.value * statP).toLocaleString("ja-JP")}
            <span style={{ fontSize: 64, marginLeft: 8 }}>{stat.unit}</span>
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, color: theme.sub, marginTop: 22, lineHeight: 1.5 }}>{stat.label}</div>
        </div>
      ) : null}

      <div style={{ position: "absolute", left: 140, top: 800, fontFamily: theme.mono, fontSize: 24, color: theme.sub, opacity: ease(t, 0.6, 0.6) }}>
        出典: {scene.source as string}
      </div>
    </AbsoluteFill>
  );
};
