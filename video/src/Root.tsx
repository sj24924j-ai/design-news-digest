import { Composition } from "remotion";
import { CodeVideo, FPS } from "./CodeVideo";
import timeline from "../public/timeline.json";
import type { Timeline } from "./types";

export const RemotionRoot: React.FC = () => {
  const tl = timeline as Timeline;
  return (
    <Composition
      id="CodeVideo"
      component={CodeVideo}
      durationInFrames={Math.ceil(tl.duration * FPS)}
      fps={FPS}
      width={1920}
      height={1080}
    />
  );
};
