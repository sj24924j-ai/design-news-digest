import { AbsoluteFill } from "remotion";
import { ease, rise } from "../anim";
import { theme } from "../theme";
import type { SceneProps } from "../types";
import { Heading } from "./Heading";
import { lineWhere } from "./util";

type Bar = { label: string; value: number; color: string };
const MAX_W = 1080;
const GROW = 1.8;

export const ChartScene: React.FC<SceneProps> = ({ scene, t }) => {
  const bars = scene.bars as Bar[];
  const max = Math.max(...bars.map((b) => b.value));
  const starts = bars.map((_, i) => lineWhere(scene, (l) => l.bar === i));
  const ratio = Math.round(bars[0].value / bars[1].value);
  const ratioAt = starts[1] + GROW + 0.4;
  return (
    <AbsoluteFill>
      <Heading t={t}>{scene.heading}</Heading>
      <div style={{ position: "absolute", top: 320, left: 260, display: "flex", flexDirection: "column", gap: 70 }}>
        {bars.map((b, i) => {
          const p = ease(t, starts[i], GROW);
          const shown = Math.round(b.value * p);
          return (
            <div key={b.label} style={{ ...rise(t, starts[i] - 0.3, 0.4, 16) }}>
              <div style={{ fontSize: 40, fontWeight: 700, color: theme.sub, marginBottom: 14 }}>{b.label}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
                <div style={{ height: 92, width: Math.max(10, (b.value / max) * MAX_W * p), background: b.color, borderRadius: 10 }} />
                <div style={{ fontSize: 68, fontWeight: 900, fontVariantNumeric: "tabular-nums" }}>
                  約{shown.toLocaleString("ja-JP")}
                  <span style={{ fontSize: 40, marginLeft: 6 }}>{scene.unit as string}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          right: 200,
          top: 610,
          padding: "16px 34px",
          borderRadius: 999,
          border: `4px solid ${theme.accent}`,
          color: theme.accent,
          fontSize: 54,
          fontWeight: 900,
          opacity: ease(t, ratioAt, 0.4),
          transform: `scale(${1.3 - 0.3 * ease(t, ratioAt, 0.4)})`,
        }}
      >
        約 1/{ratio}
      </div>
      <div style={{ position: "absolute", left: 260, top: 860, fontSize: 24, color: theme.sub, opacity: ease(t, starts[0], 0.6) }}>{scene.source as string}</div>
    </AbsoluteFill>
  );
};
