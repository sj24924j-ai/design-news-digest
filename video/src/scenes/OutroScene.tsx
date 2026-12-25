import { AbsoluteFill } from "remotion";
import { ease, rise } from "../anim";
import { theme } from "../theme";
import timeline from "../../public/timeline.json";
import type { SceneProps, Timeline } from "../types";

export const OutroScene: React.FC<SceneProps> = ({ scene, t }) => {
  // ナレーションのクレジットは実際に使った声から自動で入れる
  const voice = (timeline as Timeline).voice_credit;
  const credits = (scene.credits as string[]).map((c) => (c.startsWith("ナレーション") ? `ナレーション：${voice}` : c));
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingBottom: 120 }}>
      <div style={{ fontFamily: theme.mono, fontSize: 120, fontWeight: 500, color: theme.accent, ...rise(t, 0.1, 0.8, 40) }}>{scene.heading}</div>
      <div style={{ height: 4, width: 600 * ease(t, 0.6, 0.8), background: theme.sub, opacity: 0.5, margin: "40px 0" }} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        {credits.map((c, i) => (
          <div key={c} style={{ fontSize: 40, fontWeight: 700, color: theme.text, ...rise(t, 1.0 + i * 0.5, 0.5, 20) }}>
            {c}
          </div>
        ))}
      </div>
      <div style={{ marginTop: 44, fontSize: 26, color: theme.sub, opacity: ease(t, 3.5, 0.8) }}>{(scene.note as string | undefined) ?? "技術検証用のサンプル動画（仮のテーマ）"}</div>
    </AbsoluteFill>
  );
};
