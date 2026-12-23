import "@fontsource/noto-sans-jp/900.css";
import { AbsoluteFill, Img, registerRoot, staticFile, Still } from "remotion";
import { Rex, Sauro } from "../shorts/dino/scenes";
import { Astro } from "../shorts/hole/scenes";
import { Bee, Butterfly } from "../shorts/insect/scenes";
import { Rocket } from "../shorts/mars/scenes";
import { Space } from "../shorts/moon/globe";
import { FONT, GOLD } from "../shorts/moon/hud";
import { Hero, Mol } from "../shorts/props";
import { rand } from "../shorts/util";

const TAG = "「もしも○○だったら？」を、約75秒で。";

/** 3Dの地球を、半径 r の丸として (x, y) に置く。 */
const Globe: React.FC<{ x: number; y: number; r: number; spin: number; bright?: number }> = ({ x, y, r, spin, bright = 1 }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: `translate(${x}px, ${y}px) scale(${r / 384}) translate(-540px, -960px)` }}>
    <Space earth={{ pos: [0, 0, 0], r: 2, spin, sun: [-0.45, 0.4, 0.8], bright }} />
  </div>
);
const Stars: React.FC<{ w: number; h: number; n: number; seed: number }> = ({ w, h, n, seed }) => {
  const R = rand(seed);
  return <>{Array.from({ length: n }, (_, i) => <circle key={i} cx={R() * w} cy={R() * h} r={1.2 + R() ** 4 * 4.2} fill="#fff" opacity={0.35 + R() * 0.6} />)}</>;
};

/** アイコン：「？」の点が地球。まわりは75秒のタイマー。丸く切り抜かれても収まる。 */
const Icon: React.FC = () => {
  const R = 338, a = (-90 + 285) * (Math.PI / 180), ex = 400 + Math.cos(a) * R, ey = 400 + Math.sin(a) * R;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 42%, #3B3FA0 0, #1C2160 48%, #0A0D2C 100%)" }}>
      <svg width={800} height={800} style={{ position: "absolute" }}>
        <Stars w={800} h={800} n={70} seed={5} />
        <circle cx={400} cy={400} r={R} fill="none" stroke="#fff" strokeOpacity={0.16} strokeWidth={30} />
        <path d={`M 400 ${400 - R} A ${R} ${R} 0 1 1 ${ex} ${ey}`} fill="none" stroke="#FF6B4A" strokeWidth={30} strokeLinecap="round" />
        <circle cx={ex} cy={ey} r={29} fill="#fff" />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 290 282 C 290 152, 510 152, 510 284 C 510 374, 400 370, 400 446" stroke="#070A22" strokeOpacity={0.45} strokeWidth={104} transform="translate(0 12)" />
          <path d="M 290 282 C 290 152, 510 152, 510 284 C 510 374, 400 370, 400 446" stroke={GOLD} strokeWidth={96} />
        </g>
      </svg>
      <Globe x={400} y={608} r={90} spin={2.6} bright={1.45} />
    </AbsoluteFill>
  );
};

const Berry: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M 0 120 Q -130 20 -104 -66 Q -60 -112 0 -92 Q 60 -112 104 -66 Q 130 20 0 120 Z" fill="#E23B3B" />{[[-60, -40], [-20, -50], [22, -48], [62, -38], [-42, 0], [0, -8], [42, 0], [-22, 42], [22, 42], [0, 80]].map(([a, b]) => <ellipse key={`${a}${b}`} cx={a} cy={b} rx={5} ry={9} fill="#FFE08A" />)}<path d="M 0 -92 Q -34 -140 -92 -116 Q -60 -92 -48 -70 Q -20 -96 0 -66 Q 20 -96 48 -70 Q 60 -92 92 -116 Q 34 -140 0 -92 Z" fill="#4C9A3E" /></g>
);

/**
 * バナー 2560×1440。テレビは全体、PCは中央の帯（高さ423）、
 * スマホは中央の 1546×423 だけが見えるので、題と主役はその中に置く。
 */
const Banner: React.FC<{ guide?: boolean }> = ({ guide }) => (
  <AbsoluteFill style={{ background: "linear-gradient(#070A26 0, #171C5C 34%, #4A3A94 52%, #C4627E 62%, #FFB26B 67%)", overflow: "hidden" }}>
    <Img src={staticFile("moon/milkyway.jpg")} style={{ position: "absolute", left: 0, top: -260, width: 2560, height: 1280, objectFit: "cover", opacity: 0.4, mixBlendMode: "screen", maskImage: "linear-gradient(#000 40%, transparent 85%)" }} />
    <svg width={2560} height={1440} style={{ position: "absolute" }}><Stars w={2560} h={760} n={260} seed={8} /></svg>
    <Globe x={190} y={600} r={210} spin={2.6} />
    <svg width={2560} height={1440} style={{ position: "absolute" }}>
      <g transform="translate(2390 560) rotate(-32)"><path d="M 0 -30 Q 330 -26 620 6 Q 330 30 0 30 Z" fill="#FF7A2A" opacity={0.75} /><path d="M 0 -20 Q 220 -18 400 2 Q 220 20 0 20 Z" fill="#FFD46A" /><circle r={32} fill="#5A4636" /><circle cx={-6} r={26} fill="#8A6A4E" /><circle cx={-12} cy={-9} r={7} fill="#5A4636" /></g>
      <Rocket x={2010} y={330} s={0.62} t={0.3} fire={1} rot={24} />
      <path d="M 0 860 Q 260 770 560 838 T 1180 820 T 1760 836 T 2560 790 V 1440 H 0 Z" fill="#6B3F7E" />
      <path d="M 0 896 Q 420 852 900 884 T 1800 876 T 2560 880 V 1440 H 0 Z" fill="#33265C" />
      <path d="M 0 1034 Q 500 1006 1200 1034 T 2560 1022 V 1440 H 0 Z" fill="#1E1840" />
      {Array.from({ length: 74 }, (_, i) => { const x = i * 35 + Math.sin(i * 9.7) * 16, h = 70 + (0.5 + 0.5 * Math.sin(i * 5.3)) * 90, y = 1012 - Math.sin((x / 2560) * 6.28) * 14; return <path key={i} d={`M ${x} ${y - h} l ${h * 0.2} ${h * 0.42} h ${-h * 0.08} l ${h * 0.16} ${h * 0.4} h ${-h * 0.56} l ${h * 0.16} ${-h * 0.4} h ${-h * 0.08} Z M ${x - 5} ${y - h * 0.2} h 10 v 60 h -10 Z`} fill="#1E1840" transform="translate(0 72)" />; })}
      <path d="M 0 1210 Q 640 1130 1300 1190 T 2560 1160 V 1440 H 0 Z" fill="#130F2C" />
      <Sauro x={2290} y={912} s={0.56} w={1} flip c="#8FA6C4" d="#6B80A0" />
      <Rex x={584} y={912} s={0.66} w={0.5} jaw={0.9} c="#7FA050" d="#5C7838" />
      <Hero x={1808} y={914} h={132} up={1} />
      <Berry x={1808} y={735} s={0.52} />
      <Astro x={1956} y={806} s={0.88} w={1} />
      <Butterfly x={1905} y={598} s={0.62} t={0.17} rot={14} c="#FFB03A" /><Bee x={835} y={575} s={0.5} t={0} rot={-12} />
      {[[470, 575, 30], [545, 640, 110]].map(([x, y, r]) => <Mol key={x} x={x} y={y} s={0.8} rot={r} />)}
    </svg>
    <div style={{ position: "absolute", left: 0, right: 0, top: 588, textAlign: "center", fontFamily: FONT, fontWeight: 900, color: "#fff", lineHeight: 1 }}>
      <div style={{ fontSize: 142, letterSpacing: 2, textShadow: "0 6px 0 rgba(12,12,50,.55), 0 0 34px rgba(12,12,50,.75)" }}><span style={{ color: GOLD }}>75秒</span>の<span style={{ color: GOLD }}>もしも</span></div>
      <div style={{ fontSize: 43, marginTop: 34, textShadow: "0 3px 0 rgba(12,12,50,.6), 0 0 18px rgba(12,12,50,.9)" }}>{TAG}</div>
    </div>
    {guide ? <><div style={{ position: "absolute", left: 0, top: 508, width: 2560, height: 423, outline: "4px solid #0f0" }} /><div style={{ position: "absolute", left: 507, top: 508, width: 1546, height: 423, outline: "4px solid #f0f" }} /></> : null}
  </AbsoluteFill>
);

registerRoot(() => (
  <>
    <Still id="Icon" component={Icon} width={800} height={800} />
    <Still id="Banner" component={Banner} width={2560} height={1440} />
  </>
));
