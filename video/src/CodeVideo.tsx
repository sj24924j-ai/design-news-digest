import "@fontsource/noto-sans-jp/400.css";
import "@fontsource/noto-sans-jp/700.css";
import "@fontsource/noto-sans-jp/900.css";
import "@fontsource/jetbrains-mono/500.css";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from "remotion";
import timeline from "../public/timeline.json";
import { theme } from "./theme";
import type { Scene, SceneProps, Timeline } from "./types";
import { TitleScene } from "./scenes/TitleScene";
import { PipelineScene } from "./scenes/PipelineScene";
import { BigTextScene } from "./scenes/BigTextScene";
import { ChartScene } from "./scenes/ChartScene";
import { SyncScene } from "./scenes/SyncScene";
import { EditScene } from "./scenes/EditScene";
import { OutroScene } from "./scenes/OutroScene";
import { ListScene } from "./scenes/ListScene";
import { NewsScene } from "./scenes/NewsScene";

export const FPS = 30;
const tl = timeline as Timeline;
const FADE = 0.35; // シーン切り替えのクロスフェード秒数

const SCENES: Record<string, React.FC<SceneProps>> = {
  title: TitleScene,
  pipeline: PipelineScene,
  bigtext: BigTextScene,
  chart: ChartScene,
  sync: SyncScene,
  edit: EditScene,
  outro: OutroScene,
  list: ListScene,
  news: NewsScene,
};

const allLines = tl.scenes.flatMap((s) => s.lines);

/** ナレーション中はBGMを下げる（ダッキング）。 */
const bgmVolume = (frame: number) => {
  const t = frame / FPS;
  let speaking = 0;
  for (const l of allLines) {
    const fadeIn = interpolate(t, [l.start - 0.25, l.start], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const fadeOut = interpolate(t, [l.start + l.duration, l.start + l.duration + 0.4], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    speaking = Math.max(speaking, Math.min(fadeIn, fadeOut));
  }
  return interpolate(speaking, [0, 1], [0.32, 0.12]);
};

const Caption: React.FC<{ t: number }> = ({ t }) => {
  const line = allLines.find((l) => t >= l.start - 0.1 && t < l.start + l.duration + 0.3);
  if (!line) return null;
  const o = interpolate(t, [line.start - 0.1, line.start + 0.1, line.start + line.duration + 0.1, line.start + line.duration + 0.3], [0, 1, 1, 0]);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 64, display: "flex", justifyContent: "center", opacity: o }}>
      <div
        style={{
          maxWidth: 1600,
          padding: "14px 36px",
          borderRadius: 14,
          background: "rgba(8, 12, 24, 0.72)",
          color: theme.text,
          fontSize: 40,
          fontWeight: 700,
          letterSpacing: "0.02em",
          textAlign: "center",
        }}
      >
        {line.text}
      </div>
    </div>
  );
};

const Chrome: React.FC<{ t: number; scene: Scene | undefined }> = ({ t, scene }) => (
  <>
    {/* 上部の進行バー */}
    <div style={{ position: "absolute", top: 0, left: 0, height: 6, width: `${(t / tl.duration) * 100}%`, background: theme.accent }} />
    {scene && scene.type !== "title" && scene.type !== "outro" ? (
      <div style={{ position: "absolute", top: 44, left: 64, color: theme.sub, fontSize: 26, fontWeight: 700, letterSpacing: "0.08em" }}>
        {tl.title}
      </div>
    ) : null}
  </>
);

export const CodeVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const current = tl.scenes.find((s) => t >= s.start - FADE && t < s.end);

  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 30% 20%, ${theme.bg2}, ${theme.bg} 70%)`, fontFamily: theme.font, color: theme.text }}>
      {tl.scenes.map((scene) => {
        // 前のシーンが終わる FADE 秒前から描き始め、重ねてフェードさせる
        if (t < scene.start - FADE || t >= scene.end) return null;
        const C = SCENES[scene.type];
        const opacity = interpolate(t, [scene.start - FADE, scene.start, scene.end - FADE, scene.end], [0, 1, 1, scene === tl.scenes.at(-1) ? 1 : 0]);
        return (
          <AbsoluteFill key={scene.id} style={{ opacity }}>
            <C scene={scene} t={t - scene.start} />
          </AbsoluteFill>
        );
      })}
      <Chrome t={t} scene={current} />
      <Caption t={t} />
      <Audio src={staticFile("narration.wav")} />
      <Audio src={staticFile("bgm.wav")} volume={bgmVolume} />
    </AbsoluteFill>
  );
};
