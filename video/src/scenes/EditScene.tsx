import { AbsoluteFill, interpolateColors } from "remotion";
import { ease, rise } from "../anim";
import { theme } from "../theme";
import type { SceneProps } from "../types";
import { Heading } from "./Heading";
import { lineAt, lineWhere } from "./util";

const BEFORE = theme.red;
const AFTER = theme.green;

export const EditScene: React.FC<SceneProps> = ({ scene, t }) => {
  const swapAt = lineWhere(scene, (l) => !!l.swap) - 1.2;
  const focusAt = lineAt(scene, 0) + 1.0;
  const swapped = t >= swapAt;
  const p = ease(t, swapAt, 0.6);
  const color = interpolateColors(p, [0, 1], [BEFORE, AFTER]);
  const flash = Math.max(0, 1 - Math.max(0, t - swapAt) * 1.2) * (swapped ? 1 : 0);

  const code: { text: React.ReactNode; focus?: boolean }[] = [
    { text: <><span style={{ color: theme.blue }}>{"<Box"}</span></> },
    { text: <>{"  width="}<span style={{ color: theme.accent }}>{"{480}"}</span></> },
    {
      text: (
        <>
          {"  color="}
          <span style={{ color: swapped ? AFTER : BEFORE }}>{swapped ? `"${AFTER}"` : `"${BEFORE}"`}</span>
        </>
      ),
      focus: true,
    },
    { text: <>{"  radius="}<span style={{ color: theme.accent }}>{"{32}"}</span></> },
    { text: <span style={{ color: theme.blue }}>{"/>"}</span> },
  ];

  return (
    <AbsoluteFill>
      <Heading t={t}>{scene.heading}</Heading>
      <div style={{ position: "absolute", top: 300, left: 180, width: 860, padding: "36px 0", borderRadius: 24, background: "#0A0F1C", border: `2px solid ${theme.panel}`, ...rise(t, 0.2, 0.5) }}>
        {code.map((c, i) => {
          const f = c.focus ? ease(t, focusAt, 0.4) : 0;
          return (
            <div
              key={i}
              style={{
                display: "flex",
                fontFamily: theme.mono,
                fontSize: 40,
                lineHeight: "76px",
                background: c.focus ? `rgba(242,177,52,${0.1 * f + 0.35 * flash})` : "transparent",
                borderLeft: `6px solid ${c.focus && f > 0 ? theme.accent : "transparent"}`,
              }}
            >
              <span style={{ width: 90, textAlign: "right", paddingRight: 30, color: "#4A5577" }}>{i + 1}</span>
              <span style={{ color: theme.text, whiteSpace: "pre" }}>{c.text}</span>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", top: 330, left: 1180, display: "flex", flexDirection: "column", alignItems: "center", gap: 28, ...rise(t, 0.4, 0.5) }}>
        <div style={{ width: 480, height: 300, borderRadius: 32, background: color, boxShadow: `0 20px 80px ${color}66` }} />
        <div style={{ fontFamily: theme.mono, fontSize: 30, color: theme.sub }}>render → frame</div>
      </div>
    </AbsoluteFill>
  );
};
