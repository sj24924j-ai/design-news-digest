import { Composition, Still, staticFile } from "remotion";
import type { Timeline } from "../types";
import { BodyTrip } from "./body";
import { Eruption } from "./fuji";
import { Castaway } from "./island";
import { Meteor } from "./meteor";
import { BodyTripThumb, EruptionThumb, CastawayThumb, MeteorThumb } from "./Thumb";

const FPS = 30;
const FILMS: [string, string, React.FC<{ timeline: Timeline | null }>][] = [["Meteor", "meteor", Meteor], ["Castaway", "island", Castaway], ["Eruption", "fuji", Eruption], ["BodyTrip", "body", BodyTrip]];
/** 横型の長い動画（1920×1080）。 */
export const WideRoot: React.FC = () => <><Still id="MeteorThumb" component={MeteorThumb} width={1280} height={720} /><Still id="CastawayThumb" component={CastawayThumb} width={1280} height={720} /><Still id="EruptionThumb" component={EruptionThumb} width={1280} height={720} /><Still id="BodyTripThumb" component={BodyTripThumb} width={1280} height={720} />{FILMS.map(([id, dir, component]) => <Composition key={id} id={id} component={component} durationInFrames={FPS} fps={FPS} width={1920} height={1080} defaultProps={{ timeline: null as Timeline | null }} calculateMetadata={async () => { const timeline = (await (await fetch(staticFile(`${dir}/timeline.json`))).json()) as Timeline; return { durationInFrames: Math.ceil(timeline.duration * FPS), props: { timeline } }; }} />)}</>;
