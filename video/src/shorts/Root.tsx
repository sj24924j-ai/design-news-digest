import { Typhoon3D } from "./typhoon3d";
import { Whale3D } from "./whale3d";
import { DinoDay3D } from "./dinoday3d";
import { Jump3D } from "./jump3d";
import { Elev3D } from "./elev3d";
import { Blood3D } from "./blood3d";
import { Jupiter3D } from "./jupiter3d";
import { Light3D } from "./light3d";
import { Fuji3D } from "./fuji3d";
import { Cube3D } from "./cube3d";
import { Invisible3D } from "./invisible3d";
import { Space3D } from "./space3d";
import { Ring3D } from "./ring3d";
import { Deep3D } from "./deep3d";
import { Giant3D } from "./giant3d";
import { Ice3D } from "./ice3d";
import { Blackout3D } from "./blackout3d";
import { Hole3D } from "./hole3d";
import { Friction3D } from "./friction3d";
import { Gravity3D } from "./gravity3d";
import { Oxygen3D } from "./oxygen3d";
import { Composition, staticFile } from "remotion";
import type { Timeline } from "../types";
import { dinoViews } from "./dino/scenes";
import { holeViews } from "./hole/scenes";
import { humanViews } from "./human/scenes";
import { insectViews } from "./insect/scenes";
import { marsViews } from "./mars/scenes";
import { moonViews } from "./moon";
import { oceanViews } from "./ocean/scenes";
import { oxygenViews } from "./oxygen/scenes";
import { Short, type Views } from "./Short";
import { sleepViews } from "./sleep/scenes";
import { spinViews } from "./spin/scenes";
import { sunViews } from "./sun/scenes";
import { tinyViews } from "./tiny/scenes";

const FPS = 30;
/** 動画ID → 素材フォルダ（public/ の下）と場面の絵。 */
const SHORTS: Record<string, { dir: string; views: Views }> = {
  WhatIfMoon: { dir: "moon", views: moonViews },
  WhatIfSpin: { dir: "spin", views: spinViews },
  WhatIfHuman: { dir: "human", views: humanViews },
  WhatIfHole: { dir: "hole", views: holeViews },
  WhatIfOcean: { dir: "ocean", views: oceanViews },
  WhatIfSleep: { dir: "sleep", views: sleepViews },
  WhatIfDino: { dir: "dino", views: dinoViews },
  WhatIfInsect: { dir: "insect", views: insectViews },
  WhatIfMars: { dir: "mars", views: marsViews },
  WhatIfOxygen: { dir: "oxygen", views: oxygenViews },
  WhatIfTiny: { dir: "tiny", views: tinyViews },
  WhatIfSun: { dir: "sun", views: sunViews },
};
const COMPONENTS: Record<string, React.FC<{ timeline: Timeline | null }>> = Object.fromEntries(
  Object.entries(SHORTS).map(([id, s]) => [id, (p: { timeline: Timeline | null }) => <Short {...s} timeline={p.timeline} />]),
);

/** 立体版。画面の作りが違うので、共通の枠を使わない。 */
Object.assign(COMPONENTS, { Typhoon3D, Whale3D, DinoDay3D, Jump3D, Elev3D, Blood3D, Oxygen3D, Gravity3D, Friction3D, Hole3D, Blackout3D, Ice3D, Giant3D, Deep3D, Ring3D, Space3D, Invisible3D, Cube3D, Fuji3D, Light3D, Jupiter3D });
const DIRS: [string, string][] = [...Object.entries(SHORTS).map(([id, { dir }]): [string, string] => [id, dir]), ["Typhoon3D", "typhoon3d"], ["Whale3D", "whale3d"], ["DinoDay3D", "dinoday3d"], ["Jump3D", "jump3d"], ["Elev3D", "elev3d"], ["Blood3D", "blood3d"], ["Oxygen3D", "oxygen3d"], ["Gravity3D", "gravity3d"], ["Friction3D", "friction3d"], ["Hole3D", "hole3d"], ["Blackout3D", "blackout3d"], ["Ice3D", "ice3d"], ["Giant3D", "giant3d"], ["Deep3D", "deep3d"], ["Ring3D", "ring3d"], ["Space3D", "space3d"], ["Invisible3D", "invisible3d"], ["Cube3D", "cube3d"], ["Fuji3D", "fuji3d"], ["Light3D", "light3d"], ["Jupiter3D", "jupiter3d"]];

/** 縦型ショート。タイムラインは書き出し時に public/ から読む。 */
export const ShortsRoot: React.FC = () => (
  <>
    {DIRS.map(([id, dir]) => (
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
