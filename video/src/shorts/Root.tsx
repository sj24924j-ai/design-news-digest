import { Composition, staticFile } from "remotion";
import type { Timeline } from "../types";
import { holeViews } from "./hole/scenes";
import { humanViews } from "./human/scenes";
import { moonViews } from "./moon";
import { oceanViews } from "./ocean/scenes";
import { Short, type Views } from "./Short";
import { sleepViews } from "./sleep/scenes";
import { spinViews } from "./spin/scenes";
import { sunViews } from "./sun/scenes";

const FPS = 30;
/** 動画ID → 素材フォルダ（public/ の下）と場面の絵。 */
const SHORTS: Record<string, { dir: string; views: Views }> = {
  WhatIfMoon: { dir: "moon", views: moonViews },
  WhatIfSpin: { dir: "spin", views: spinViews },
  WhatIfHuman: { dir: "human", views: humanViews },
  WhatIfHole: { dir: "hole", views: holeViews },
  WhatIfOcean: { dir: "ocean", views: oceanViews },
  WhatIfSleep: { dir: "sleep", views: sleepViews },
  WhatIfSun: { dir: "sun", views: sunViews },
};
const COMPONENTS = Object.fromEntries(
  Object.entries(SHORTS).map(([id, s]) => [id, (p: { timeline: Timeline | null }) => <Short {...s} timeline={p.timeline} />]),
);

/** 縦型ショート。タイムラインは書き出し時に public/ から読む。 */
export const ShortsRoot: React.FC = () => (
  <>
    {Object.entries(SHORTS).map(([id, { dir }]) => (
      <Composition
        key={id}
        id={id}
        component={COMPONENTS[id]}
        durationInFrames={FPS}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={{ timeline: null as Timeline | null }}
        calculateMetadata={async () => {
          const timeline = (await (await fetch(staticFile(`${dir}/timeline.json`))).json()) as Timeline;
          return { durationInFrames: Math.ceil(timeline.duration * FPS), props: { timeline } };
        }}
      />
    ))}
  </>
);
