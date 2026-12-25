import { AbsoluteFill } from "remotion";
import { ease, rise } from "../anim";
import { theme } from "../theme";
import type { SceneProps } from "../types";
import { lineAt } from "./util";

const CODE = `const scene = timeline.scenes[i];
const t = frame / fps - scene.start;
const width = interpolate(t, [0, 1], [0, 1300]);
return <Bar width={width} color={theme.green} />;`;

export const TitleScene: React.FC<SceneProps> = ({ scene, t }) => {
  const line = ease(t, 0.5, 0.9);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      {/* 背景にうっすらコードを流す */}
      <pre style={{ position: "absolute", left: 120, top: 120 - t * 6, margin: 0, fontFamily: theme.mono, fontSize: 30, lineHeight: 1.7, color: theme.blue, opacity: 0.07 }}>
        {(CODE + "\n\n").repeat(6)}
      </pre>
      <div style={{ fontSize: 132, fontWeight: 900, letterSpacing: "0.06em", ...rise(t, 0.1, 0.8, 50) }}>{scene.heading}</div>
      <div style={{ height: 8, width: 760 * line, background: theme.accent, borderRadius: 4, margin: "28px 0 36px" }} />
      <div style={{ fontSize: 46, color: theme.sub, fontWeight: 700, ...rise(t, lineAt(scene, 0) + 1.6, 0.7) }}>{scene.sub as string}</div>
    </AbsoluteFill>
  );
};
