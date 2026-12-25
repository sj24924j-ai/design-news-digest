import { useAudioData } from "@remotion/media-utils";
import { AbsoluteFill, staticFile } from "remotion";
import { ease, lerp } from "../anim";
import { theme } from "../theme";
import type { SceneProps } from "../types";
import { Heading } from "./Heading";
import { lineWhere } from "./util";

const BARS = 72;
const WINDOW = 4; // 波形に表示する秒数（現在時刻を中央に）

/** ナレーションの実際の波形を描き、その上で「3倍」を声に合わせて光らせる。 */
export const SyncScene: React.FC<SceneProps> = ({ scene, t }) => {
  const audio = useAudioData(staticFile("narration.wav"));
  const flashAt = lineWhere(scene, (l) => !!l.flash);
  const globalT = scene.start + t;

  const levels: number[] = [];
  if (audio) {
    const ch = audio.channelWaveforms[0];
    const sr = audio.sampleRate;
    for (let i = 0; i < BARS; i++) {
      const from = globalT - WINDOW / 2 + (i / BARS) * WINDOW;
      const a = Math.max(0, Math.floor(from * sr));
      const b = Math.min(ch.length, Math.floor((from + WINDOW / BARS) * sr));
      let sum = 0;
      for (let k = a; k < b; k += 16) sum += ch[k] * ch[k];
      levels.push(b > a ? Math.sqrt(sum / ((b - a) / 16)) : 0);
    }
  }

  const hit = ease(t, flashAt, 0.25);
  const decay = Math.exp(-Math.max(0, t - flashAt) * 1.5);
  const glow = t >= flashAt ? lerp(0.35, 1, decay) : 0;
  const ring = Math.max(0, t - flashAt);

  return (
    <AbsoluteFill>
      <Heading t={t}>{scene.heading}</Heading>
      {/* 波形 */}
      <div style={{ position: "absolute", top: 300, left: 200, right: 200, height: 180, display: "flex", alignItems: "center", gap: 6 }}>
        {levels.map((v, i) => {
          const past = i < BARS / 2;
          return <div key={i} style={{ flex: 1, height: Math.max(4, Math.min(180, v * 900)), borderRadius: 3, background: past ? theme.blue : theme.panel }} />;
        })}
        <div style={{ position: "absolute", left: "50%", top: -20, bottom: -20, width: 4, background: theme.accent }} />
      </div>
      <div style={{ position: "absolute", top: 500, left: 0, right: 0, textAlign: "center", fontFamily: theme.mono, fontSize: 26, color: theme.sub }}>
        t = {globalT.toFixed(2)} s
      </div>
      {/* キーワード */}
      <div style={{ position: "absolute", top: 560, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ position: "relative" }}>
          {t >= flashAt ? (
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: 240 + ring * 700,
                height: 240 + ring * 700,
                marginLeft: -(120 + ring * 350),
                marginTop: -(120 + ring * 350),
                borderRadius: "50%",
                border: `6px solid ${theme.accent}`,
                opacity: Math.max(0, 1 - ring * 1.4),
              }}
            />
          ) : null}
          <div
            style={{
              fontSize: 220,
              fontWeight: 900,
              color: t >= flashAt ? theme.accent : "#3A4566",
              transform: `scale(${1 + 0.25 * hit * decay})`,
              textShadow: `0 0 ${80 * glow}px rgba(242,177,52,${glow})`,
            }}
          >
            {scene.keyword as string}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
