import { AbsoluteFill } from "remotion";
import { ease, rise } from "../anim";
import { theme } from "../theme";
import type { SceneProps } from "../types";
import { Heading } from "./Heading";

/** 箇条書き。行の reveal で項目を出す（"all" はその行の間に順番に出す）。 */
export const ListScene: React.FC<SceneProps> = ({ scene, t }) => {
  const items = scene.items as string[];
  const numbered = !!scene.numbered;
  const at: number[] = items.map(() => Infinity);
  for (const l of scene.lines) {
    const s = l.start - scene.start;
    if (l.reveal === "all") items.forEach((_, i) => (at[i] = Math.min(at[i], s + 0.3 + i * 0.45)));
    else if (typeof l.reveal === "number") at[l.reveal] = Math.min(at[l.reveal], s + 0.2);
  }
  // 最後に出た項目を強調
  const latest = at.reduce((best, a, i) => (a <= t && (best < 0 || a >= at[best]) ? i : best), -1);
  return (
    <AbsoluteFill>
      <Heading t={t}>{scene.heading}</Heading>
      <div style={{ position: "absolute", top: 270, left: 300, right: 300, display: "flex", flexDirection: "column", gap: items.length > 3 ? 26 : 44 }}>
        {items.map((it, i) => {
          const hi = !numbered && i === latest;
          return (
            <div
              key={it}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 36,
                padding: items.length > 3 ? "18px 36px" : "30px 40px",
                borderRadius: 20,
                background: theme.panel,
                boxShadow: hi ? "0 0 40px rgba(242,177,52,0.25)" : "none",
                borderLeft: `8px solid ${hi ? theme.accent : theme.blue}`,
                ...rise(t, at[i], 0.5, 30),
              }}
            >
              <div style={{ fontFamily: theme.mono, fontSize: 40, color: theme.accent, width: 70 }}>{`0${i + 1}`}</div>
              <div style={{ fontSize: items.length > 3 ? 46 : 58, fontWeight: 900, opacity: 0.4 + 0.6 * ease(t, at[i], 0.5) }}>{it}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
