import "@fontsource/noto-sans-jp/700.css";
import "@fontsource/noto-sans-jp/900.css";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Timeline } from "../../types";
import { cueAt, smooth, type P } from "../util";
import { Caption, Credit, HookTitle, Stamp } from "./hud";
import { Coral, End, Night, Tide } from "./landScenes";
import { Axis, Hook, Light, Return } from "./spaceScenes";

const FADE = 0.3;
const VIEWS: Record<string, React.FC<P>> = { hook: Hook, light: Light, night: Night, tide: Tide, coral: Coral, axis: Axis, return: Return, end: End };

/** 「もしも月が突然消えたら？」縦型ショート本体。 */
export const MoonShort: React.FC<{ timeline: Timeline | null }> = ({ timeline }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  if (!timeline) return null;
  const { scenes, voice_credit, duration } = timeline;
  // 最初の場面は0秒から。それ以外は、読み上げの少し前に切り替える
  const from = (i: number) => (i === 0 ? 0 : scenes[i].start - 0.35);
  const to = (i: number) => (i === scenes.length - 1 ? duration : from(i + 1));
  const cur = scenes.findIndex((_, i) => t >= from(i) && t < to(i));
  const lines = scenes.flatMap((s) => s.lines);
  const line = lines.find((l, i) => t >= l.start - 0.05 && t < Math.min(l.start + l.duration + 0.5, lines[i + 1] ? lines[i + 1].start - 0.05 : Infinity));
  const s = scenes[Math.max(0, cur)];

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {scenes.map((scene, i) => {
        if (t < from(i) || t >= to(i) + (i < scenes.length - 1 ? FADE : 0)) return null;
        const View = VIEWS[scene.id];
        const inP = i === 0 ? 1 : smooth(t, from(i), from(i) + FADE);
        return (
          <AbsoluteFill key={scene.id} style={{ opacity: inP, transform: `scale(${1 + 0.07 * (1 - inP)})` }}>
            <View scene={scene} t={t - scene.start} dur={to(i) - scene.start} />
          </AbsoluteFill>
        );
      })}
      {/* 文字を読みやすくする上下の影 */}
      {s.id !== "hook" ? <AbsoluteFill style={{ background: "linear-gradient(rgba(0,0,0,.5) 0, transparent 24%, transparent 60%, rgba(0,0,0,.42) 72%, rgba(0,0,0,.42))" }} /> : null}
      {s.id === "hook" ? <HookTitle t={t - s.start} at={cueAt(s, "vanish")} /> : <><Stamp key={s.id} scene={s} t={t - from(cur)} /><Caption line={line} t={t} /></>}
      {s.id === "end" ? <Credit t={t - s.start} credit={voice_credit} /> : null}
      <Audio src={staticFile("moon/mix.wav")} />
    </AbsoluteFill>
  );
};
