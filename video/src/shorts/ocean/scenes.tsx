import { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { Views } from "../Short";
import { City, clamp01, Flakes, Grass, Hills, mix, Person, Sky, Svg, Tree } from "../kit";
import { Space, toPx } from "../moon/globe";
import { GOLD, Label } from "../moon/hud";
import { ridge } from "../moon/landScenes";
import { Glow, Thermo } from "../sun/scenes";
import { cueAt, lerp, rand, smooth, type P } from "../util";

/** 冒頭：青い地球から、海がみるみる消える。 */
const Hook: React.FC<P> = ({ scene, t }) => {
  const at = cueAt(scene, "vanish");
  const k = smooth(t, at - 0.1, at + 1.5);
  return (
    <AbsoluteFill>
      <Sky from="#02040B" to="#070B18" stars={1} milky={0.3} x={-t * 5} />
      <Space earth={{ pos: [0, 1.45, 0], r: 1.95 * (1 + 0.03 * t), spin: 0.6 + t * 0.16, sun: [-0.45, 0.4, 0.8], dry: k, bright: 1.06 }} />
    </AbsoluteFill>
  );
};

const Ship: React.FC<{ x: number; y: number; rot: number; s?: number }> = ({ x, y, rot, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M -190 -50 L 200 -50 L 160 26 L -150 26 Z" fill="#B23A32" /><path d="M -190 -50 L 200 -50 L 192 -32 L -182 -32 Z" fill="#F0F3F7" />
    <rect x={-130} y={-130} width={130} height={80} fill="#E3E9F0" /><rect x={-110} y={-180} width={70} height={50} fill="#C8D2DE" /><rect x={-78} y={-232} width={24} height={52} fill="#B23A32" />
    {[0, 1, 2, 3].map((i) => <rect key={i} x={-118 + i * 30} y={-112} width={16} height={18} fill="#2C3E5C" />)}
    {[0, 1, 2].map((i) => <rect key={i} x={22 + i * 54} y={-92} width={48} height={42} fill={["#E08A3C", "#3F86B0", "#6B9A54"][i]} />)}
  </g>
);

const Whale: React.FC<{ x: number; y: number; s: number; tail: number }> = ({ x, y, s, tail }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d={`M 190 -30 Q 262 -40 300 ${-96 - tail} Q 322 ${-70 - tail} 296 -34 Q 330 -22 352 ${-46 - tail * 0.6} Q 346 8 280 6 Q 230 10 176 12 Z`} fill="#33506E" />
    <path d="M -230 0 Q -250 -92 -130 -112 Q 20 -132 200 -34 Q 226 -16 190 6 Q 60 22 -120 18 Q -214 16 -230 0 Z" fill="#3E5F80" />
    <path d="M -230 0 Q -214 16 -120 18 Q 60 22 190 6 Q 60 -6 -60 -22 Q -170 -34 -234 -28 Z" fill="#C9D6E2" />
    {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${-212 + i * 6} ${-20 + i * 8} Q -120 ${-18 + i * 8} ${-20 - i * 4} ${-10 + i * 5}`} stroke="#93A9BD" strokeWidth={3} fill="none" />)}
    <path d="M -60 -6 Q -40 40 14 46 Q 4 10 -20 -12 Z" fill="#2C4662" />
    <circle cx={-158} cy={-42} r={7} fill="#0C1622" /><path d="M -168 -54 Q -158 -60 -146 -54" stroke="#0C1622" strokeWidth={4} fill="none" />
  </g>
);

/** その瞬間：水が引き、船が谷底へ落ち、クジラが取り残される。 */
const Floor: React.FC<P> = ({ scene, t }) => {
  const d = cueAt(scene, "drain"), f = cueAt(scene, "fall"), w = cueAt(scene, "whale");
  const k = clamp01((t - d - 0.25) / 1.5) ** 1.7;
  const water = lerp(625, 1960, k);
  const fall = clamp01((t - f - 0.15) / 1.75);
  const land = f + 1.9;
  const sy = t < f + 0.15 ? 640 + Math.sin(t * 2.4) * 7 : lerp(640, 1175, fall * fall);
  const pan = smooth(t, w - 0.4, w + 0.4);
  const shake = t > land ? Math.exp(-(t - land) * 5) * Math.sin(t * 70) * 14 : 0;
  const lab = smooth(t, f + 0.7, f + 1.1) * (1 - pan);
  const fish = useMemo(() => { const R = rand(6); return Array.from({ length: 26 }, () => [R(), R(), R(), R()]); }, []);
  const s = useMemo(() => ({ a: ridge(71, 1080, 420, 0.55), b: ridge(15, 1100, 260, 0.55) }), []);
  const m = Math.round((3700 * fall * fall) / 50) * 50;
  return (
    <AbsoluteFill>
      <Sky from="#4E9AD2" to="#E9D9B8" end={58} />
      <Svg>
        <defs>
          <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2C9CC6" stopOpacity=".9" /><stop offset="1" stopColor="#04233F" stopOpacity=".97" /></linearGradient>
          <linearGradient id="mud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A27E55" /><stop offset="1" stopColor="#3E2C1F" /></linearGradient>
          <linearGradient id="cl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6E5038" /><stop offset="1" stopColor="#9A7750" /></linearGradient>
        </defs>
        <g transform={`translate(${-pan * 1080} ${shake})`}>
          <g transform={`translate(${pan * 620} 0)`}>
            {["translate(0 60)", "translate(2258 60) scale(-1 1)"].map((x) => <g key={x} transform={x}><path d={s.a} fill="#C7A982" /><path d={s.b} fill="#AD8A60" /></g>)}
          </g>
          {/* 左右の崖（大陸の縁） */}
          <path d="M -20 1920 L -20 590 L 70 600 L 95 740 L 60 830 L 130 930 L 118 1060 L 215 1190 L 260 1290 L 260 1920 Z" fill="url(#cl)" />
          {[690, 800, 905, 1010, 1110].map((y, i) => <path key={y} d={`M -20 ${y} Q 40 ${y + 14} ${80 + i * 14} ${y + 4}`} stroke="#5A3F2B" strokeWidth={7} fill="none" opacity={0.6} />)}
          <path d="M -20 590 L 70 600 L 74 624 L -20 616 Z" fill="#5E9A4E" />
          <path d="M 0 1920 L 0 1235 Q 300 1170 620 1215 T 1100 1205 T 1660 1215 T 2180 1190 L 2180 1920 Z" fill="url(#mud)" />
          {Array.from({ length: 34 }, (_, i) => <path key={i} d={`M ${260 + ((i * 173) % 1880)} ${1262 + ((i * 53) % 230)} q 34 ${-14 - (i % 3) * 5} 78 0`} stroke="#6B4E35" strokeWidth={6} fill="none" opacity={0.7} strokeLinecap="round" />)}
          {[[430, 1240], [900, 1236], [1270, 1238], [1930, 1232], [2060, 1244]].map(([x, y], i) => <g key={x} stroke={["#E2738C", "#E79A4B", "#C76BB0"][i % 3]} strokeWidth={13} strokeLinecap="round" fill="none"><path d={`M ${x} ${y} v -58 M ${x} ${y - 22} q -30 -6 -32 -42 M ${x} ${y - 32} q 28 -4 32 -38`} /></g>)}
          {/* 打ち上げられた魚 */}
          {fish.map(([a, b, c, e], i) => { const x = 330 + a * 1780, y = 1246 + b * 62, j = Math.max(0, Math.sin(t * (7 + c * 5) + e * 9)); const wet = water < y; return <g key={i} transform={`translate(${x + (wet ? Math.sin(t + e * 9) * 30 : 0)} ${wet ? 760 + b * 380 : y - j * 34}) rotate(${wet ? 0 : (j - 0.3) * 40}) scale(${0.8 + c * 0.7})`}><path d="M -30 0 Q -4 -18 22 0 L 40 -13 L 40 13 L 22 0 Q -4 18 -30 0 Z" fill={["#F2A03D", "#E9E2D0", "#6EC2D8"][i % 3]} /><circle cx={-17} cy={-3} r={3} fill="#1B2430" /></g>; })}
          <Whale x={1610} y={1262} s={1.32} tail={Math.max(0, Math.sin(t * 3.1)) * 26} />
          {t > land - 0.02 ? Array.from({ length: 22 }, (_, i) => { const q = clamp01((t - land) / 1.5), a = -0.2 - (i / 21) * 2.75; return <circle key={i} cx={640 + Math.cos(a) * (120 + q * 330) * (0.6 + (i % 4) * 0.15)} cy={1215 + Math.sin(a) * q * 190} r={30 + q * 70} fill="#D8BE95" opacity={0.6 * (1 - q)} />; }) : null}
          <Ship x={640} y={sy} rot={t < f + 0.15 ? Math.sin(t * 2) * 2 : lerp(0, 17, fall)} s={0.95} />
          {k < 1 ? <path d={`M -20 1940 L -20 ${water} ${Array.from({ length: 28 }, (_, i) => `L ${i * 42 - 20} ${water + Math.sin(i * 0.9 + t * 5) * (7 + k * 22)}`).join(" ")} L 1110 1940 Z`} fill="url(#sea)" opacity={0.9} /> : null}
          <g opacity={lab}><line x1={905} x2={905} y1={640} y2={1190} stroke="#fff" strokeWidth={6} /><path d="M 880 640 h 50 M 880 1190 h 50" stroke="#fff" strokeWidth={6} /></g>
        </g>
      </Svg>
      <Label x={800} y={560} o={lab} size={92} color={GOLD}>{m}<span style={{ fontSize: 50 }}>m</span></Label>
    </AbsoluteFill>
  );
};

/** 世界一の山が交代：マウナケア山とエベレストの高さ比べ。 */
const Mountain: React.FC<P> = ({ scene, t }) => {
  const sh = cueAt(scene, "show"), h = cueAt(scene, "height"), w = cueAt(scene, "win");
  const PX = 0.052, sea = 880; // 1mあたりのpx、海面の高さ
  const drain = smooth(t, sh + 0.7, sh + 2.6);
  const align = smooth(t, w - 0.55, w + 0.15);
  const base = sea + 5990 * PX;
  const eb = lerp(sea, base, align);
  const peak = useMemo(() => {
    const mk = (seed: number, half: number, H: number, sharp: number) => { const R = rand(seed); const n = 26; const l: string[] = []; for (let i = 0; i <= n * 2; i++) { const u = i / n - 1; const y = H * (1 - Math.abs(u) ** sharp) + (i % (n * 2) && i !== n ? (R() - 0.5) * H * 0.05 * (1 - Math.abs(u) * 0.6) : 0); l.push(`${i ? "L" : "M"} ${u * half} ${-Math.max(0, y)}`); } return `${l.join(" ")} Z`; };
    return { mk: mk(3, 380, 10205 * PX, 0.9), ev: mk(8, 215, 8849 * PX, 0.72) };
  }, []);
  const num = smooth(t, h + 1.6, h + 2.0), win = smooth(t, w + 0.2, w + 0.6);
  return (
    <AbsoluteFill>
      <Sky from="#3B7FBE" to="#F0DDBB" end={68} />
      <Svg>
        <defs>
          <linearGradient id="mk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5B4A44" /><stop offset=".4" stopColor="#7A5D48" /><stop offset="1" stopColor="#B08A62" /></linearGradient>
          <linearGradient id="ev" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F4F8FC" /><stop offset=".33" stopColor="#C5D2E2" /><stop offset=".42" stopColor="#6F7F95" /><stop offset="1" stopColor="#4C5A70" /></linearGradient>
          <linearGradient id="se2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2F9CC8" /><stop offset="1" stopColor="#062A4A" /></linearGradient>
        </defs>
        <g transform={`translate(815 ${eb})`}><path d={peak.ev} fill="url(#ev)" /></g>
        <g transform={`translate(385 ${base})`}><path d={peak.mk} fill="url(#mk)" /><path d={`M 0 ${-10205 * PX} l -34 40 l 14 -4 l 12 14 l 12 -12 l 14 10 l 18 -12 Z`} fill="#F4F8FC" /></g>
        <rect x={0} y={base - 3} width={1080} height={1940 - base} fill="#5A4431" />
        <path d={`M 590 ${sea} L 1080 ${sea} L 1080 1930 L 560 1930 L 560 ${base} Q 600 ${sea + 190} 590 ${sea} Z`} fill="#6E563F" opacity={1 - align} />
        <path d={`M 590 ${sea} h 490 v 20 h -490 Z`} fill="#6FA35A" opacity={1 - align} />
        <path d={`M 0 1930 L 0 ${lerp(sea, base + 10, drain)} ${Array.from({ length: 16 }, (_, i) => `L ${i * 39.5} ${lerp(sea, base + 10, drain) + Math.sin(i + t * 4) * 7}`).join(" ")} L 592 1930 Z`} fill="url(#se2)" opacity={0.93 * (1 - smooth(t, sh + 2.3, sh + 2.7))} />
        <line x1={0} x2={1080} y1={sea} y2={sea} stroke="#fff" strokeWidth={4} strokeDasharray="16 14" opacity={0.75 * smooth(t, sh + 0.8, sh + 1.2) * (1 - align)} />
        <g opacity={num} stroke={GOLD} strokeWidth={7}><line x1={52} x2={52} y1={base - 10205 * PX} y2={base} /><path d={`M 30 ${base - 10205 * PX} h 44 M 30 ${base} h 44`} /><line x1={74} x2={1060} y1={base - 10205 * PX} y2={base - 10205 * PX} strokeDasharray="14 14" strokeWidth={5} opacity={win} /></g>
      </Svg>
      <Label x={385} y={base - 10205 * PX - 62} o={smooth(t, h - 0.1, h + 0.3)} size={48}>マウナケア山</Label>
      <Label x={385} y={1100} o={num} size={84} color={GOLD}>約10200<span style={{ fontSize: 46 }}>m</span></Label>
      <Label x={835} y={eb - 110} o={(1 - smooth(t, w - 0.6, w - 0.4)) * smooth(t, 0.2, 0.6)} size={44}>エベレスト</Label>
      <Label x={815} y={1080} o={win} size={42}>エベレスト</Label><Label x={815} y={1150} o={win} size={66}>8849<span style={{ fontSize: 40 }}>m</span></Label>
    </AbsoluteFill>
  );
};

/** 雨が消える：86% → 枯れる森と川 → 山火事。 */
const Rain: React.FC<P> = ({ scene, t }) => {
  const p = cueAt(scene, "pct"), d = cueAt(scene, "dry"), r = cueAt(scene, "river"), f = cueAt(scene, "fire");
  const k = smooth(t, d, d + 2.2), rv = smooth(t, r, r + 1.8), fr = smooth(t, f - 0.2, f + 0.9);
  const num = smooth(t, p, p + 0.4) * (1 - smooth(t, d - 0.3, d));
  const v = Math.round(86 * smooth(t, p + 0.2, p + 1.4));
  const rain = 1 - smooth(t, d - 0.2, d + 0.7);
  const g = (a: [number, number, number], b: [number, number, number], c: [number, number, number] = [44, 20, 14]) => mix(a.map((x, i) => lerp(x, b[i], k)) as [number, number, number], c, fr * 0.72);
  return (
    <AbsoluteFill>
      <Sky from={g([72, 100, 124], [92, 150, 196], [58, 16, 12])} to={g([168, 186, 190], [240, 214, 160], [255, 122, 40])} />
      <Svg>
        {[[180, 470, 1.5], [560, 420, 1.9], [930, 490, 1.5]].map(([x, y, s], i) => <g key={x} transform={`translate(${x + t * 9} ${y}) scale(${s * (1 - k * 0.5)})`} opacity={(1 - k) * 0.95} fill={["#8E9CAA", "#A3B0BC", "#8794A2"][i]}><circle r={62} /><circle cx={70} cy={14} r={48} /><circle cx={-70} cy={16} r={50} /><rect x={-118} y={10} width={236} height={54} rx={27} /></g>)}
        <Hills base={1080} far={g([92, 124, 128], [176, 150, 112])} near={g([62, 104, 84], [150, 116, 76])} trees={g([36, 78, 56], [112, 80, 50])} seed={24} />
        <path d="M 0 1920 L 0 1080 Q 300 1050 560 1075 T 1080 1066 L 1080 1920 Z" fill={g([70, 128, 66], [182, 146, 92])} />
        {/* 川 → ひび割れた川底 */}
        <path d="M 520 1076 Q 600 1130 520 1200 Q 400 1300 470 1430 Q 560 1600 380 1930 L 980 1930 Q 900 1620 760 1430 Q 660 1300 690 1200 Q 720 1120 566 1075 Z" fill={g([128, 96, 66], [150, 112, 74])} />
        <g stroke="#4A3020" strokeWidth={6} fill="none" opacity={rv}>{Array.from({ length: 22 }, (_, i) => <path key={i} d={`M ${500 + ((i * 61) % 200)} ${1130 + i * 26} l 34 16 l -10 26 l 40 14 M ${534 + ((i * 61) % 200)} ${1146 + i * 26} l 38 -10`} />)}</g>
        <path d="M 520 1076 Q 600 1130 520 1200 Q 400 1300 470 1430 Q 560 1600 380 1930 L 980 1930 Q 900 1620 760 1430 Q 660 1300 690 1200 Q 720 1120 566 1075 Z" fill="#4FA3C4" opacity={1 - rv} transform={`translate(${600 * rv * 0.95} 0) scale(${1 - rv * 0.95} 1)`} />
        {[[130, 1130, 400, 5], [905, 1120, 380, 7], [330, 1100, 270, 12], [770, 1096, 250, 14]].map(([x, y, h, s]) => <Tree key={s} x={x} y={y} h={h} seed={s} leaf={1 - 1.01 * smooth(t, d + 0.4 + (s % 3) * 0.3, f)} bark={g([66, 46, 32], [92, 66, 44], [22, 10, 8])} colors={[g([40, 100, 52], [176, 128, 50]), g([58, 126, 62], [196, 146, 60]), g([84, 150, 76], [212, 164, 78])]} sway={Math.sin(t + s) * 0.8} />)}
        <Grass x0={-10} x1={1090} y={1200} h={60 * (1 - k * 0.5)} n={110} seed={9} t={t} colors={[g([60, 118, 58], [168, 130, 72]), g([92, 156, 74], [196, 158, 92])]} />
        {rain > 0 ? <g opacity={rain * 0.75} stroke="#DCEBF5" strokeWidth={3.5} strokeLinecap="round">{Array.from({ length: 120 }, (_, i) => { const x = (i * 97.3) % 1120, y = (i * 211 + t * 1500) % 1500 + 380; return <line key={i} x1={x} y1={y} x2={x - 8} y2={y + 44} />; })}</g> : null}
        {/* 炎 */}
        {fr > 0 ? Array.from({ length: 34 }, (_, i) => { const x = (i * 131) % 1100, b = 1090 + ((i * 47) % 90), h = (120 + ((i * 71) % 190)) * fr * (0.8 + 0.25 * Math.sin(t * 9 + i * 2)), s = Math.sin(t * 7 + i) * 22; return <g key={i} opacity={0.88}><path d={`M ${x - 44} ${b} Q ${x - 52} ${b - h * 0.5} ${x + s} ${b - h} Q ${x + 56} ${b - h * 0.42} ${x + 44} ${b} Z`} fill={i % 2 ? "#FF6A1F" : "#E8401A"} /><path d={`M ${x - 22} ${b} Q ${x - 26} ${b - h * 0.3} ${x + s * 0.5} ${b - h * 0.6} Q ${x + 28} ${b - h * 0.26} ${x + 22} ${b} Z`} fill="#FFD25A" /></g>; }) : null}
        {fr > 0 ? <Flakes n={90} t={t} vx={130} vy={-330} color="#FFC25A" r={6} seed={3} o={fr} /> : null}
      </Svg>
      <AbsoluteFill style={{ background: `rgba(8,16,30,${0.42 * num})` }} />
      <Label x={540} y={560} o={num} size={46}>海から蒸発する水</Label>
      <Label x={540} y={715} o={num} size={230} color={GOLD}>{v}<span style={{ fontSize: 120 }}>%</span></Label>
    </AbsoluteFill>
  );
};

/** 灼熱の星：平均気温 15℃ → 67℃。 */
const Heat: React.FC<P> = ({ scene, t }) => {
  const h = cueAt(scene, "hot"), k = smooth(t, h - 0.2, h + 2.2);
  const shimmer = (y: number) => Math.sin(y * 0.03 + t * 7) * 6 * k;
  return (
    <AbsoluteFill>
      <Sky from={mix([64, 140, 200], [150, 44, 18], k)} to={mix([238, 214, 170], [255, 176, 74], k)} end={60} />
      <Glow x={270} y={700} r={lerp(260, 470, k)} o={0.9} />
      <Svg>
        <circle cx={270} cy={700} r={lerp(80, 128, k)} fill="#FFFBE0" />
        <g opacity={0.95}><City base={1130} seed={21} min={2} max={5} wall={k > 0.5 ? [168, 112, 78] : [176, 156, 134]} wall2={[206, 150, 104]} back={mix([196, 176, 150], [214, 128, 72], k)} off="rgba(60,24,12,.4)" /></g>
        <path d="M 0 1920 L 0 1130 Q 260 1086 540 1122 T 1080 1100 L 1080 1920 Z" fill={mix([206, 170, 116], [196, 98, 46], k)} />
        <path d="M 0 1920 L 0 1236 Q 330 1160 640 1226 T 1080 1190 L 1080 1920 Z" fill={mix([184, 144, 94], [150, 66, 30], k)} />
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${-40 + (i % 2) * 90} ${1290 + i * 52} q 150 -26 300 0 t 300 0 t 300 0 t 300 0`} stroke="#7A3A1C" strokeWidth={6} fill="none" opacity={0.35} />)}
        {Array.from({ length: 11 }, (_, i) => { const y = 1010 + i * 22; return <path key={i} d={`M 0 ${y} ${Array.from({ length: 19 }, (_, j) => `L ${j * 60} ${y + Math.sin(j * 0.9 + t * 6 + i) * 7}`).join(" ")}`} stroke="#FFF0C8" strokeWidth={4} fill="none" opacity={0.16 * k} transform={`translate(${shimmer(y)} 0)`} />; })}
        <g transform="translate(470 1196)"><path d="M -92 0 Q -80 -30 -40 -26 Q -10 -60 40 -40 Q 78 -36 90 0 Z" fill="#E9DCC4" /><path d="M -92 0 l -44 -34 l -26 8 l 20 12 l -24 12 Z M -44 -22 q 8 -30 34 -34" stroke="#E9DCC4" strokeWidth={9} fill="#E9DCC4" strokeLinecap="round" /></g>
        <Flakes n={70} t={t} vx={520} vy={-20} color="#FFE2AE" r={4} stretch={60} seed={8} o={0.35 + 0.4 * k} />
      </Svg>
      <Thermo x={830} y={800} v={lerp(15, 67, k)} o={smooth(t, 0.2, 0.6)} />
      <Label x={830} y={432} o={smooth(t, 0.2, 0.6)} size={38}>平均気温</Label>
    </AbsoluteFill>
  );
};

/** 残された塩：40階建てのビルが埋まっていく。 */
const Salt: React.FC<P> = ({ scene, t }) => {
  const p = cueAt(scene, "pour"), th = cueAt(scene, "thick"), b = cueAt(scene, "bury");
  const TOP = 560, BASE = 1240; // 40階 ≒ 150m
  const k = smooth(t, p + 0.3, b + 1.3);
  const y = lerp(BASE, TOP - 18, k);
  const lab = smooth(t, th, th + 0.4);
  const B = ({ x, w, n, c, c2 }: { x: number; w: number; n: number; c: string; c2: string }) => { const f = (BASE - TOP) / 40; return <g><rect x={x} y={BASE - n * f} width={w} height={n * f + 40} fill={c} /><rect x={x + w * 0.72} y={BASE - n * f} width={w * 0.28} height={n * f + 40} fill="rgba(10,20,40,.18)" />{Array.from({ length: n }, (_, i) => <rect key={i} x={x + 10} y={BASE - (i + 1) * f + 5} width={w - 20} height={f - 9} fill={c2} opacity={0.75} />)}</g>; };
  return (
    <AbsoluteFill>
      <Sky from="#6D9CC4" to="#F3E3C6" end={64} />
      <Svg>
        <defs><linearGradient id="sl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".5" stopColor="#E3E9F2" /><stop offset="1" stopColor="#AEBBCD" /></linearGradient></defs>
        <Hills base={1240} far="#C9B08C" near="#B39470" seed={61} />
        <B x={60} w={130} n={17} c="#8FA0B3" c2="#5E7590" /><B x={205} w={120} n={24} c="#C2B49C" c2="#7C7466" /><B x={735} w={140} n={20} c="#A4AEB9" c2="#66788C" /><B x={890} w={130} n={13} c="#C9BBA4" c2="#867A68" />
        <B x={420} w={240} n={40} c="#7F9AB8" c2="#3F5C7E" /><rect x={532} y={TOP - 62} width={16} height={64} fill="#5B718A" />
        <rect x={0} y={BASE} width={1080} height={700} fill="#8E7455" />
        {[[180, 1240], [760, 1242], [960, 1240]].map(([x, yy]) => <Person key={x} x={x} y={yy} h={26} fill="#1D2B40" o={y > 1216 ? 1 : 0} />)}
        <path d={`M 0 1930 L 0 ${y} ${Array.from({ length: 28 }, (_, i) => `L ${i * 40} ${y + Math.sin(i * 0.7 + 1) * 12 * Math.min(1, k * 8)}`).join(" ")} L 1080 1930 Z`} fill="url(#sl)" opacity={0.84} />
        {Array.from({ length: 90 }, (_, i) => { const yy = y + 26 + ((i * 97) % 900); return <rect key={i} x={(i * 173) % 1080} y={yy} width={9} height={9} fill={i % 2 ? "#fff" : "#9FB0C6"} opacity={0.75} transform={`rotate(${i * 31} ${(i * 173) % 1080} ${yy})`} />; })}
        <Flakes n={130} t={t} vx={30} vy={760} color="#fff" r={6} seed={14} o={smooth(t, p, p + 0.4) * (1 - 0.7 * smooth(t, b + 1, b + 2))} />
        <g opacity={lab} stroke="#1B2A44" strokeWidth={8}><line x1={375} x2={375} y1={TOP} y2={BASE} /><path d={`M 348 ${TOP} h 54 M 348 ${BASE} h 54`} /></g>
      </Svg>
      <Label x={540} y={458} o={lab} size={92} color={GOLD}>150m<span style={{ fontSize: 50 }}>以上</span></Label>
      <Label x={540} y={900} o={smooth(t, b - 0.1, b + 0.3)} size={92}>40階</Label>
    </AbsoluteFill>
  );
};

/** 生き残るのは：乾いた地球 → 地下の微生物。 */
const Life: React.FC<P> = ({ scene, t }) => {
  const l = cueAt(scene, "lost"), g = cueAt(scene, "germ");
  const z = smooth(t, g - 0.4, g + 0.5);
  const v = Math.round(97 * smooth(t, l + 0.3, l + 1.7));
  const germs = useMemo(() => { const R = rand(19); return Array.from({ length: 30 }, () => [90 + R() * 900, 700 + R() * 540, R() * 180, 0.6 + R() * 0.9, R(), R() * 6]); }, []);
  const lab = smooth(t, l + 0.2, l + 0.6) * (1 - smooth(t, g - 0.6, g - 0.3));
  return (
    <AbsoluteFill>
      {z < 1 ? (
        <AbsoluteFill style={{ transform: `scale(${1 + z * 2.6})`, opacity: 1 - z }}>
          <Sky from="#050409" to="#160C0B" stars={1} milky={0.25} x={-t * 4} />
          <Space earth={{ pos: [0, 0.45, 0], r: 1.85, spin: 0.9 + t * 0.12, sun: [-0.5, 0.35, 0.75], dry: 1, hot: 0.3 }} />
        </AbsoluteFill>
      ) : null}
      {z > 0 ? (
        <AbsoluteFill style={{ opacity: z, background: "linear-gradient(#6E3B22 0, #3A2018 24%, #140D12 70%)" }}>
          <AbsoluteFill style={{ background: "radial-gradient(ellipse 560px 420px at 540px 950px, rgba(70,220,170,.36), transparent 100%)" }} />
          <Svg>
            {Array.from({ length: 30 }, (_, i) => <path key={i} d={`M ${(i * 197) % 1100 - 40} ${420 + ((i * 83) % 960)} l 60 -34 l 74 18 l 22 52 l -66 36 l -76 -20 Z`} fill={["#4A2B1F", "#38231C", "#5A3626"][i % 3]} opacity={0.55} />)}
            <path d="M 180 1300 Q 260 1050 430 1010 T 640 860 T 900 640" stroke="#2FA88E" strokeWidth={46} fill="none" opacity={0.28} strokeLinecap="round" /><path d="M 180 1300 Q 260 1050 430 1010 T 640 860 T 900 640" stroke="#7FF0D0" strokeWidth={13} fill="none" opacity={0.42} strokeLinecap="round" strokeDasharray="40 34" strokeDashoffset={-t * 40} />
            {germs.map(([x, y, a, s, c, ph], i) => <g key={i} transform={`translate(${x + Math.sin(t * 0.8 + ph) * 22} ${y + Math.cos(t * 0.7 + ph) * 16}) rotate(${a + Math.sin(t + ph) * 24}) scale(${s * (0.4 + 0.6 * z)})`}><path d={`M -66 0 q -16 ${Math.sin(t * 6 + ph) * 16} -34 0 t -34 0`} stroke="#9CF5DC" strokeWidth={5} fill="none" opacity={0.7} /><rect x={-68} y={-28} width={136} height={56} rx={28} fill={c < 0.5 ? "#3FC79E" : c < 0.8 ? "#7ADB6E" : "#E8C95A"} opacity={0.9} /><rect x={-54} y={-19} width={86} height={15} rx={8} fill="#fff" opacity={0.35} /><circle cx={22} cy={6} r={9} fill="#0F4A3C" opacity={0.6} /><circle cx={-20} cy={8} r={6} fill="#0F4A3C" opacity={0.6} /></g>)}
          </Svg>
        </AbsoluteFill>
      ) : null}
      <Label x={540} y={440} o={lab} size={150} color={GOLD}>−{v}<span style={{ fontSize: 84 }}>%</span></Label>
    </AbsoluteFill>
  );
};

/** 現実：10億年ほど先の話。 */
const Return: React.FC<P> = ({ scene, t }) => {
  const s = cueAt(scene, "slide"), back = smooth(t, -0.3, 0.7);
  const q = smooth(t, s + 0.3, s + 2.6);
  const x = lerp(170, 910, q), lab = smooth(t, s - 0.1, s + 0.3);
  const [sx, sy] = toPx(1.75, 2.25);
  return (
    <AbsoluteFill>
      <Sky from="#02040B" to="#070B18" stars={1} milky={0.35} x={-t * 4} />
      <Glow x={sx} y={sy} r={lerp(170, 330, q)} o={0.9} />
      <Space star={{ pos: [1.75, 2.25, 0], r: lerp(0.5, 0.74, q), t, bright: lerp(0.9, 1.15, q) }} earth={{ pos: [-0.25, 0.35, 0], r: 1.4, spin: 2.2 + t * 0.2, sun: [0.55, 0.55, 0.6], dry: Math.max(1 - back, smooth(t, s + 1.3, s + 3.0)), hot: 0.35 * q }} />
      <Svg o={lab}>
        <line x1={170} x2={910} y1={1190} y2={1190} stroke="#3A4766" strokeWidth={16} strokeLinecap="round" /><line x1={170} x2={x} y1={1190} y2={1190} stroke={GOLD} strokeWidth={16} strokeLinecap="round" />
        <circle cx={x} cy={1190} r={25} fill="#fff" /><circle cx={x} cy={1190} r={14} fill={GOLD} />
      </Svg>
      <Label x={170} y={1255} o={lab} size={42}>いま</Label>
      <Label x={850} y={1118} o={smooth(t, s + 1.6, s + 2.0)} size={66} color={GOLD}>約10億年後</Label>
    </AbsoluteFill>
  );
};

/** 締め：雨の窓辺のコップの中に、小さな海。 */
const End: React.FC<P> = ({ scene, t }) => {
  const s = cueAt(scene, "sea"), k = smooth(t, s, s + 1.2);
  const X0 = 330, X1 = 750, Y0 = 640, Y1 = 1235, lv = 790;
  const wave = (y: number, a: number, f: number, v: number) => `M ${X0} 1300 L ${X0} ${y} ${Array.from({ length: 22 }, (_, i) => `L ${X0 + i * 20} ${y + Math.sin(i * f + t * v) * a}`).join(" ")} L ${X1} ${y} L ${X1} 1300 Z`;
  return (
    <AbsoluteFill style={{ background: "#20304A" }}>
      <Sky from="#3A5674" to="#9DB4C2" end={70} />
      <Svg>
        <Hills base={1130} far="#7D97A6" near="#5D7C86" trees="#456570" seed={5} />
        <rect x={0} y={1120} width={1080} height={200} fill="#4E6E70" />
        {Array.from({ length: 80 }, (_, i) => { const x = (i * 137.7) % 1100, y = (i * 211 + t * 900) % 1300; return <line key={i} x1={x} y1={y} x2={x - 5} y2={y + 36} stroke="#E3EEF5" strokeWidth={3} opacity={0.45} strokeLinecap="round" />; })}
        {/* 窓ガラスのしずく */}
        {Array.from({ length: 34 }, (_, i) => { const y = ((i * 173 + t * (14 + (i % 5) * 16)) % 1180) + 20; return <g key={i} opacity={0.6}><path d={`M ${(i * 251) % 1080} ${y} v -46`} stroke="#fff" strokeWidth={3} opacity={0.35} /><ellipse cx={(i * 251) % 1080} cy={y} rx={7 + (i % 3) * 2} ry={11 + (i % 3) * 3} fill="#EAF4FA" /></g>; })}
        <g fill="#6B4A33"><rect x={0} y={0} width={34} height={1240} /><rect x={1046} y={0} width={34} height={1240} /><rect x={0} y={0} width={1080} height={40} /></g>
        <rect x={0} y={1226} width={1080} height={700} fill="#8A6244" /><rect x={0} y={1226} width={1080} height={26} fill="#A97B57" />
        <ellipse cx={545} cy={1258} rx={280} ry={24} fill="#3E2A1D" opacity={0.45} />
        <defs><clipPath id="cup"><path d={`M ${X0 + 6} ${Y0} L ${X1 - 6} ${Y0} L ${X1 - 44} ${Y1} Q 540 ${Y1 + 26} ${X0 + 44} ${Y1} Z`} /></clipPath><linearGradient id="cw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4FC0DE" /><stop offset="1" stopColor="#0B4C7C" /></linearGradient></defs>
        <g clipPath="url(#cup)">
          <rect x={X0} y={Y0} width={420} height={640} fill="#fff" opacity={0.12} />
          <path d={wave(lv - k * 14, 5 + k * 15, 0.55, 3)} fill="#8FE0EE" opacity={0.55} /><path d={wave(lv + 8, 4 + k * 13, 0.48, -2.4)} fill="url(#cw)" opacity={lerp(0.5, 0.96, k)} />
          <g opacity={k}>
            {[0, 1, 2].map((i) => <path key={i} d={`M ${420 + i * 90} 800 l ${-60 + i * 40} 470 h 60 l ${-10} -470 Z`} fill="#fff" opacity={0.08} />)}
            <Whale x={545 + Math.sin(t * 0.7) * 26} y={1010 + Math.sin(t * 1.3) * 14} s={0.52} tail={Math.sin(t * 3) * 26} />
            {[0, 1, 2, 3, 4, 5, 6].map((i) => { const x = 700 - ((i * 47 + t * 34) % 330), y = 1105 + ((i * 37) % 86); return <path key={i} d={`M ${x} ${y} q 14 -10 28 0 l 10 -7 v 14 l -10 -7 q -14 10 -28 0 Z`} fill={i % 2 ? "#FFC26A" : "#F4F1E4"} />; })}
            {[400, 455, 640, 690].map((x, i) => <path key={x} d={`M ${x} 1250 q ${Math.sin(t * 1.4 + i) * 16} -44 0 -86 M ${x} 1212 q -20 -8 -20 -30`} stroke={i % 2 ? "#3FA77A" : "#E2738C"} strokeWidth={11} fill="none" strokeLinecap="round" />)}
            {Array.from({ length: 12 }, (_, i) => { const q = (i / 12 + t * 0.22) % 1; return <circle key={i} cx={400 + ((i * 61) % 290)} cy={1220 - q * 400} r={3 + (i % 3) * 2} fill="#fff" opacity={0.6 * (1 - q)} />; })}
          </g>
        </g>
        <path d={`M ${X0} ${Y0} L ${X0 + 40} ${Y1} Q 540 ${Y1 + 30} ${X1 - 40} ${Y1} L ${X1} ${Y0}`} fill="none" stroke="#F3FAFF" strokeWidth={10} opacity={0.85} strokeLinejoin="round" /><ellipse cx={540} cy={Y0} rx={210} ry={22} fill="none" stroke="#F3FAFF" strokeWidth={9} opacity={0.85} />
        <path d={`M ${X0 + 42} ${Y0 + 70} L ${X0 + 66} ${Y1 - 90}`} stroke="#fff" strokeWidth={16} strokeLinecap="round" opacity={0.45} />
      </Svg>
    </AbsoluteFill>
  );
};

export const oceanViews: Views = { hook: Hook, floor: Floor, mountain: Mountain, rain: Rain, heat: Heat, salt: Salt, life: Life, return: Return, end: End };
