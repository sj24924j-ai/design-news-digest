import "@fontsource/noto-sans-jp/700.css";
import "@fontsource/noto-sans-jp/900.css";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Timeline } from "../types";
import { Caption, HookTitle, Stamp } from "./moon/hud";
import { smooth, type P } from "./util";

const FADE = 0.3;
export type Views = Record<string, React.FC<P>>;

/** 「もしも○○だったら？」縦型ショートの共通の枠。場面ごとの絵は views（場面ID → 部品）で渡す。 */
export const Short: React.FC<{ dir: string; views: Views; timeline: Timeline | null }> = ({ dir, views, timeline }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  if (!timeline) return null;
  const { scenes, duration } = timeline;
  // 最初の場面は0秒から。それ以外は、読み上げの少し前に切り替える
  const from = (i: number) => (i === 0 ? 0 : scenes[i].start - 0.35);
  const to = (i: number) => (i === scenes.length - 1 ? duration : from(i + 1));
  const cur = Math.max(0, scenes.findIndex((_, i) => t >= from(i) && t < to(i)));
  const lines = scenes.flatMap((s) => s.lines);
  const line = lines.find((l, i) => t >= l.start - 0.05 && t < Math.min(l.start + l.duration + 0.5, lines[i + 1] ? lines[i + 1].start - 0.05 : Infinity));
  const s = scenes[cur];
  const hook = scenes[0];
  const at = (hook.lines.find((l) => l.cue)?.start ?? 1.5) - hook.start;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {scenes.map((scene, i) => {
        if (t < from(i) || t >= to(i) + (i < scenes.length - 1 ? FADE : 0)) return null;
        const View = views[scene.id];
        const inP = i === 0 ? 1 : smooth(t, from(i), from(i) + FADE);
        return (
          <AbsoluteFill key={scene.id} style={{ opacity: inP, transform: `scale(${1 + 0.07 * (1 - inP)})` }}>
            <View scene={scene} t={t - scene.start} dur={to(i) - scene.start} />
          </AbsoluteFill>
        );
      })}
      {/* 文字を読みやすくする上下の影 */}
      {cur > 0 ? <AbsoluteFill style={{ background: "linear-gradient(rgba(0,0,0,.5) 0, transparent 24%, transparent 60%, rgba(0,0,0,.42) 72%, rgba(0,0,0,.42))" }} /> : null}
      {cur === 0 ? (
        <HookTitle title={hook.title as string[]} t={t - s.start} at={at} />
      ) : (
        <>
          <Stamp key={s.id} scene={s} t={t - from(cur)} pre={hook.pre as string} />
          <Caption line={line} t={t} />
        </>
      )}
      <Audio src={staticFile(`${dir}/mix.wav`)} />
    </AbsoluteFill>
  );
};
