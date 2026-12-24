import { AbsoluteFill } from "remotion";
import { FONT } from "../shorts/moon/hud";
import { useTextures } from "../shorts/moon/globe";
import { Sp } from "../shorts/jupiter3d/world";
import { Earth } from "../shorts/moon/globe";
import { EARTH_TEX, facing } from "../toy/globe";
import { Halo, Stage, mixV, type V3 } from "../toy/kit";
import { Rock } from "../toy/rock";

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
