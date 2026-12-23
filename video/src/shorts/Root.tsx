import { Composition, staticFile } from "remotion";
import type { Timeline } from "../types";
import { MoonShort } from "./moon/MoonShort";

const FPS = 30;

/** 縦型ショート。タイムラインは書き出し時に public/ から読む。 */
export const ShortsRoot: React.FC = () => (
  <Composition
    id="WhatIfMoon"
    component={MoonShort}
    durationInFrames={FPS}
    fps={FPS}
    width={1080}
    height={1920}
    defaultProps={{ timeline: null as Timeline | null }}
    calculateMetadata={async () => {
      const timeline = (await (await fetch(staticFile("moon/timeline.json"))).json()) as Timeline;
      return { durationInFrames: Math.ceil(timeline.duration * FPS), props: { timeline } };
    }}
  />
);
