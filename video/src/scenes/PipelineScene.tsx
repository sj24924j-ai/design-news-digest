import { AbsoluteFill } from "remotion";
import { ease, lerp, rise } from "../anim";
import { theme } from "../theme";
import type { SceneProps } from "../types";
import { Heading } from "./Heading";
import { lineWhere } from "./util";

const W = 330;
const GAP = 110;

export const PipelineScene: React.FC<SceneProps> = ({ scene, t }) => {
  const steps = scene.steps as string[];
  const starts = steps.map((_, i) => lineWhere(scene, (l) => l.step === i));
  const total = steps.length * W + (steps.length - 1) * GAP;
  return (
    <AbsoluteFill>
      <Heading t={t}>{scene.heading}</Heading>
      <div style={{ position: "absolute", top: 400, left: (1920 - total) / 2, display: "flex", alignItems: "center" }}>
        {steps.map((label, i) => {
          const on = ease(t, starts[i], 0.5);
          const active = t >= starts[i] && (i === steps.length - 1 || t < starts[i + 1]);
          const done = i < steps.length - 1 && t >= starts[i + 1];
          const border = done ? theme.green : lerp(0, 1, on) > 0.5 ? theme.accent : theme.sub;
          return (
            <div key={label} style={{ display: "flex", alignItems: "center" }}>
              <div style={rise(t, 0.3 + i * 0.12, 0.5, 30)}>
              <div
                style={{
                  width: W,
                  height: 220,
                  borderRadius: 24,
                  border: `5px solid ${border}`,
                  background: active ? "rgba(242,177,52,0.14)" : theme.panel,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                  opacity: lerp(0.35, 1, on),
                  transform: `scale(${active ? lerp(1, 1.08, on) : 1})`,
                  boxShadow: active ? `0 0 60px rgba(242,177,52,${0.35 * on})` : "none",
                }}
              >
                <div style={{ fontFamily: theme.mono, fontSize: 30, color: done ? theme.green : theme.accent }}>{done ? "✓ DONE" : `0${i + 1}`}</div>
                <div style={{ fontSize: 52, fontWeight: 900, marginTop: 8 }}>{label}</div>
              </div>
              </div>
              {i < steps.length - 1 ? (
                <div style={{ width: GAP, display: "flex", alignItems: "center", justifyContent: "flex-start", paddingLeft: 16 }}>
                  <div style={{ height: 6, width: (GAP - 44) * ease(t, starts[i + 1] - 0.4, 0.4), background: theme.accent, borderRadius: 3 }} />
                  <div style={{ width: 0, height: 0, borderTop: "14px solid transparent", borderBottom: "14px solid transparent", borderLeft: `18px solid ${theme.accent}`, opacity: ease(t, starts[i + 1] - 0.05, 0.2) }} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
