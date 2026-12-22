import { AbsoluteFill } from "remotion";
import { rise } from "../anim";
import { theme } from "../theme";
import type { SceneProps } from "../types";
import { Heading } from "./Heading";
import { lineAt } from "./util";

const LONG = "長い日本語の文章も、フォントを保ったまま崩れません。";
const CPS = 16; // 1秒あたりに打つ文字数

const Typed: React.FC<{ text: string; t: number; from: number; size: number; color: string }> = ({ text, t, from, size, color }) => {
  const n = Math.max(0, Math.floor((t - from) * CPS));
  if (t < from) return <div style={{ height: size * 1.5 }} />;
  const chars = [...text];
  const caret = n < chars.length && Math.floor(t * 3) % 2 === 0;
  return (
    <div style={{ fontSize: size, fontWeight: 900, color, height: size * 1.5, letterSpacing: "0.03em" }}>
      {chars.slice(0, n).join("")}
      <span style={{ color: theme.accent, opacity: caret ? 1 : 0 }}>▍</span>
    </div>
  );
};

export const BigTextScene: React.FC<SceneProps> = ({ scene, t }) => {
  const samples = scene.samples as string[];
  const s0 = lineAt(scene, 0);
  return (
    <AbsoluteFill>
      <Heading t={t}>{scene.heading}</Heading>
      <div style={{ position: "absolute", top: 300, left: 220, right: 220, display: "flex", flexDirection: "column", gap: 18 }}>
        {samples.map((s, i) => (
          <div key={s} style={{ display: "flex", alignItems: "center", gap: 32, ...rise(t, s0 + 0.3 + i * 1.5, 0.3, 10) }}>
            <div style={{ fontFamily: theme.mono, fontSize: 28, color: theme.sub, width: 60 }}>{`0${i + 1}`}</div>
            <Typed text={s} t={t} from={s0 + 0.3 + i * 1.5} size={72} color={theme.text} />
          </div>
        ))}
        <div style={{ marginTop: 24 }}>
          <Typed text={LONG} t={t} from={lineAt(scene, 1)} size={50} color={theme.accent} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
