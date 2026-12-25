import { AbsoluteFill } from "remotion";
import { FONT } from "../shorts/moon/hud";
import { useTextures } from "../shorts/moon/globe";
import { Sp } from "../shorts/jupiter3d/world";
import { Earth } from "../shorts/moon/globe";
import { EARTH_TEX, facing } from "../toy/globe";
import { Shore } from "../toy/isle";
import { Doll, Halo, Stage, mixV, stand, type V3 } from "../toy/kit";
import { Rock } from "../toy/rock";
import { Palm } from "../toy/sea";
import { Vessel } from "./body/world";
import { HERO } from "./island/world";
import { PAPA } from "../shorts/gravity3d/world";
import { Daylight } from "../toy/town";
import { Fuji } from "../toy/volcano";
import { Edo as EdoMan, HeroD, wow } from "./edo/parts";
import { Street } from "./edo/world";

const line: React.CSSProperties = { fontFamily: FONT, fontWeight: 900, whiteSpace: "pre", lineHeight: 1.12, color: "#fff", WebkitTextStroke: "22px #0A1030", paintOrder: "stroke fill", filter: "drop-shadow(0 8px 14px rgba(0,0,0,.6))" };
/** サムネイル（1280×720）。右下は再生時間が重なるので空けておく。 */
export const MeteorThumb: React.FC = () => {
  const tex = useTextures([...EARTH_TEX]), m: V3 = [2.75, 0.55, 1], b: V3 = [8.2, 4.4, -3];
  return tex ? (
    <AbsoluteFill style={{ background: "#040818" }}>
      <Stage pos={[0, 0, 8]} look={[0, 0, 0]} fov={40}>
        <Sp sun={[-6, 5, 7]}>
          <Earth tex={tex} pos={[-3.3, -1.5, -1.5]} r={2.5} tilt={0} spin={facing(138)} drift={0.2} sun={[-0.3, 0.5, 0.8]} bright={1.3} />
          <Halo p={[-3.3, -1.5, -3]} s={8} c="#4C9BFF" o={0.4} />
          {Array.from({ length: 26 }, (_, i) => <Halo key={i} p={mixV(m, b, i / 26)} s={5.2 * (1 - i / 60)} c={i < 2 ? "#FFC060" : i < 9 ? "#FF8A2C" : "#FF4A1E"} o={0.5 * (1 - i / 34)} />)}
          <Rock p={m} r={1.45} rot={[0.1, 2.1, 0.3]} c="#A08C78" />
        </Sp>
      </Stage>
      <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(4,8,24,.75), rgba(4,8,24,0) 55%)" }} />
      <div style={{ ...line, position: "absolute", left: 44, top: 34, fontSize: 74 }}>もしも<span style={{ color: "#FFD23A" }}>巨大隕石</span>が来たら？</div>
      <div style={{ ...line, position: "absolute", left: 40, bottom: 36, fontSize: 168 }}>人類は<br /><span style={{ color: "#FFD23A" }}>止められる？</span></div>
    </AbsoluteFill>
  ) : null;
};
export const CastawayThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#2F86E4" }}>
    <Stage pos={[0, 1.5, 6]} look={[0, 1.42, 0]} fov={40}>
      <Shore t={1.2} k="day" palms={false} />
      <Palm p={[3.6, 0, -2.2]} h={3.9} t={1} lean={-0.1} />
      <Doll p={[1.6, -0.85, 1.9]} ry={-0.32} s={1.62} look={HERO} pose={{ ...stand(0), lh: [0.33, 1.48, 0.2], rh: [-0.33, 1.48, 0.2], mouth: "open", brow: 1.7, eyes: 1.5, turn: 0, nod: -0.04 }} t={0} />
    </Stage>
    <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(4,20,48,.38), rgba(4,20,48,0) 45%)" }} />
    <div style={{ ...line, position: "absolute", left: 44, top: 34, fontSize: 70 }}>もしも<span style={{ color: "#FFD23A" }}>無人島</span>に流されたら？</div>
    <div style={{ ...line, position: "absolute", left: 40, bottom: 36, fontSize: 164 }}>1人で<br /><span style={{ color: "#FFD23A" }}>何日もつ？</span></div>
  </AbsoluteFill>
);
export const EruptionThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#2A2030" }}>
    <Stage pos={[0, 1.5, 6]} look={[0, 1.42, 0]} fov={40}>
      <Daylight area={8} top="#241A3A" mid="#A8405A" low="#FFB46A" k={0.85} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]}><planeGeometry args={[300, 300]} /><meshStandardMaterial color="#4A5A4A" /></mesh>
      <Fuji p={[-1.6, -1.2, -19]} s={1.12} t={40} q={60} low="#4A5A5E" mid="#4A5078" plume={{ h: 4.6, w: 1.25, wind: [3, 0.2, 0], life: 7, n: 320, c: ["#4A4042", "#C9A89A"] }} />
      <Halo p={[1.0, 2.9, -16.6]} s={5} c="#FF7A2E" o={0.9} />
      <directionalLight position={[-2, 3, 8]} intensity={1.3} color="#FFE6CC" />
      <Doll p={[1.8, -1.0, 1.9]} ry={-0.4} s={1.62} look={PAPA} pose={{ ...stand(0), lh: [0.33, 1.48, 0.2], rh: [-0.33, 1.48, 0.2], mouth: "open", brow: 1.7, eyes: 1.5, turn: 0, nod: -0.04 }} t={0} />
    </Stage>
    <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(20,8,24,.5), rgba(20,8,24,0) 45%)" }} />
    <div style={{ ...line, position: "absolute", left: 44, top: 34, fontSize: 70 }}>もしも<span style={{ color: "#FFD23A" }}>富士山</span>が噴火したら？</div>
    <div style={{ ...line, position: "absolute", left: 40, bottom: 36, fontSize: 164 }}>東京は<br /><span style={{ color: "#FFD23A" }}>どうなる？</span></div>
  </AbsoluteFill>
);
export const BodyTripThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#4A0A10" }}>
    <Stage pos={[0, 0.25, 6.35]} look={[0, 0.0, 0]} fov={42} fog={["#4A0A10", 11, 34]} exposure={1.12}>
      <Vessel t={7.1} ship={[1.12, 0.32, 3.3]} />
    </Stage>
    <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(40,0,8,.5), rgba(40,0,8,0) 45%)" }} />
    <div style={{ ...line, position: "absolute", left: 44, top: 34, fontSize: 70 }}>もしも<span style={{ color: "#FFD23A" }}>体の中</span>を旅したら？</div>
    <div style={{ ...line, position: "absolute", left: 40, bottom: 36, fontSize: 164 }}>無事に<br /><span style={{ color: "#FFD23A" }}>出られる？</span></div>
  </AbsoluteFill>
);
export const EdoThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#2C78D6" }}>
    <Stage pos={[0, 1.7, 5.0]} look={[0, 1.42, 0]} fov={42} exposure={1.1}>
      <Street t={3.2} u={0}><HeroD p={[0.95, 0, 1.55]} ry={-0.2} pose={{ ...wow(3.2), turn: -0.05 }} t={3.2} /><EdoMan p={[2.25, 0, 0.5]} ry={-0.55} kind="samurai" c="#3F5FA0" obi="#E9B44C" pose={{ ...wow(5), lh: [0.34, 0.86, 0.1], rh: [-0.1, 1.3, 0.34], turn: -0.2 }} t={5} /><EdoMan p={[-0.35, 0, -0.4]} ry={0.35} kind="woman" c="#E0708A" obi="#5A3F78" pose={{ ...stand(4), lh: [0.12, 1.42, 0.33], mouth: "open", eyes: 1.4, turn: 0.1 }} t={4} /></Street>
    </Stage>
    <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(8,14,40,.6), rgba(8,14,40,0) 50%)" }} />
    <div style={{ ...line, position: "absolute", left: 44, top: 34, fontSize: 70 }}>もしも<span style={{ color: "#FFD23A" }}>江戸時代</span>に行ったら？</div>
    <div style={{ ...line, position: "absolute", left: 40, bottom: 36, fontSize: 164 }}>1日<br /><span style={{ color: "#FFD23A" }}>くらせる？</span></div>
  </AbsoluteFill>
);
