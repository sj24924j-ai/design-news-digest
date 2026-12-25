import { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { Views } from "../Short";
import { City, clamp01, Flakes, Grass, Hills, House, mix, Person, Sky, Svg, Tree } from "../kit";
import { GOLD, Label } from "../moon/hud";
import { cueAt, lerp, rand, smooth, type P } from "../util";

const COATS = ["#31415f", "#7A2F3B", "#2F5D50", "#4b3d6b", "#8a5a2b", "#3d6d8a", "#6b2f5d", "#555b66"];

/** 冒頭：夜の交差点。歩いていた人たちが、光の粒になって消える。 */
const Hook: React.FC<P> = ({ scene, t, dur }) => {
  const at = cueAt(scene, "vanish");
  const { ps, dots } = useMemo(() => {
    const R = rand(17);
    const p = Array.from({ length: 21 }, (_, i) => { const row = Math.floor(i / 7); return { x: 60 + (i % 7) * 160 + (R() - 0.5) * 80, y: 880 + row * 95 + R() * 20, h: 170 + row * 38, c: COATS[Math.floor(R() * COATS.length)], d: R() * 0.35, w: R() * 6 }; });
    return { ps: p, dots: p.map((q) => Array.from({ length: 34 }, () => [(R() - 0.5) * q.h * 0.3, -R() * q.h * 0.95, R(), R()])) };
  }, []);
  const flash = t > at ? Math.exp(-(t - at) * 6) : 0;
  return (
    <AbsoluteFill style={{ transform: `scale(${1.02 + 0.05 * (t / dur)})` }}>
      <Sky from="#070B1C" to="#2B3566" end={50} stars={0.4} />
      <Svg>
        <City base={800} seed={6} min={4} max={8} wall={[30, 36, 60]} wall2={[52, 54, 84]} back="#1C2344" lights={1} />
        <rect x={0} y={798} width={1080} height={1200} fill="#22252F" />
        {Array.from({ length: 9 }, (_, i) => { const x = i * 150 - 90; return <path key={i} d={`M ${540 + (x - 540) * 0.72} 850 L ${540 + (x + 74 - 540) * 0.72} 850 L ${540 + (x + 74 - 540) * 1.25} 1150 L ${540 + (x - 540) * 1.25} 1150 Z`} fill="#D8DAE0" opacity={0.75} />; })}
        <ellipse cx={540} cy={830} rx={640} ry={46} fill="#FFC96B" opacity={0.14} />
        {ps.map((p, i) => {
          const q = clamp01((t - at - p.d + 0.1) / 0.3);
          const f = Math.max(0, t - at - p.d + 0.1);
          return (
            <g key={i}>
              {q < 1 ? <><ellipse cx={p.x} cy={p.y + 2} rx={p.h * 0.17} ry={7} fill="#000" opacity={0.4 * (1 - q)} /><Person x={p.x + (t - at) * (i % 2 ? 14 : -14) * (1 - q)} y={p.y} h={p.h} fill={p.c} walk={t * 6 + p.w} o={1 - q} /></> : null}
              {f > 0 && f < 2.6 ? dots[i].map(([dx, dy, a, b], k) => <circle key={k} cx={p.x + dx * (1 + f * (0.5 + a)) + f * 30 * (b - 0.3)} cy={p.y + dy - f * f * 45 * (0.3 + a) - f * 46 * b} r={(2.5 + b * 4) * Math.max(0, 1 - f / 2.6)} fill={k % 3 ? "#FFE2A6" : "#fff"} opacity={1 - f / 2.6} />) : null}
            </g>
          );
        })}
      </Svg>
      <AbsoluteFill style={{ background: "#FFF3D8", opacity: flash * 0.5 }} />
    </AbsoluteFill>
  );
};

/** 数時間後：街の明かりがブロックごとに消え、星が戻る。 */
const Lights: React.FC<P> = ({ scene, t }) => {
  const st = cueAt(scene, "stars");
  const L = t < 0.15 ? 1 : t < 1 ? 0.72 : t < 1.8 ? 0.4 : t < 2.6 ? 0.16 : 0;
  const flick = L > 0 && Math.sin(t * 55) > 0.6 ? 0.7 : 1;
  const s = smooth(t, st - 0.6, st + 1.2);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sky from="#04060F" to={mix([18, 24, 50], [52, 52, 92], L)} stars={0.3 + 0.7 * s} milky={s * 0.95} />
      <Svg>
        <ellipse cx={540} cy={1140} rx={900} ry={360} fill="#FFB65C" opacity={0.2 * L * flick} />
        <City base={1160} seed={11} min={4} max={9} wall={[lerp(9, 26, L), lerp(12, 31, L), lerp(22, 52, L)]} wall2={[lerp(15, 46, L), lerp(18, 48, L), lerp(32, 76, L)]} back={mix([7, 10, 20], [28, 34, 66], L)} lights={L * 1.02} on={flick < 1 ? "#C99A55" : "#FFD98A"} off="rgba(0,0,0,.35)" />
        <rect x={0} y={1158} width={1080} height={800} fill={mix([5, 7, 13], [20, 22, 32], L)} />
        {[0, 1, 2, 3, 4].map((i) => { const on = L > i * 0.18 + 0.1; const x = 90 + i * 225; return <g key={i}><path d={`M ${x} 1250 L ${x} 1062 Q ${x} 1040 ${x + 34} 1040`} stroke="#05070d" strokeWidth={8} fill="none" />{on ? <><path d={`M ${x + 36} 1044 L ${x - 34} 1260 L ${x + 110} 1260 Z`} fill="#FFDC96" opacity={0.2 * flick} /><circle cx={x + 37} cy={1042} r={10} fill="#FFF0C4" /></> : null}</g>; })}
      </Svg>
    </AbsoluteFill>
  );
};

/** 2日後：地下鉄の駅が水に沈む。 */
const Subway: React.FC<P> = ({ scene, t, dur }) => {
  const dk = cueAt(scene, "dark");
  const level = lerp(1235, 470, smooth(t, 0.2, dur + 0.4));
  const on = t < dk ? (Math.sin(t * 37) > 0.93 || (t > dk - 0.6 && Math.sin(t * 60) > 0) ? 0.45 : 1) : 0;
  const surf = (dy: number, p: number) => { let d = "M 0 1920 "; for (let x = 0; x <= 1080; x += 15) d += `L ${x} ${level + dy + Math.sin(x / 70 + t * 2.4 + p) * 8 + Math.sin(x / 27 - t * 3 + p) * 3} `; return d + "L 1080 1920 Z"; };
  return (
    <AbsoluteFill style={{ background: "#0B0E14" }}>
      <Svg>
        <defs>
          <linearGradient id="hw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3FB0B5" stopOpacity=".62" /><stop offset=".3" stopColor="#14606E" stopOpacity=".84" /><stop offset="1" stopColor="#041B26" stopOpacity=".97" /></linearGradient>
        </defs>
        <rect x={0} y={0} width={1080} height={392} fill="#2B3036" />{[0, 1, 2, 3].map((i) => <rect key={i} x={0} y={60 + i * 90} width={1080} height={22} fill="#383E45" />)}<rect x={0} y={380} width={1080} height={900} fill="#C9CEC8" />
        {Array.from({ length: 12 }, (_, r) => Array.from({ length: 13 }, (_, c) => <rect key={`${r}-${c}`} x={c * 90 - (r % 2) * 45 + 2} y={600 + r * 42} width={86} height={38} fill={(r * 7 + c * 5) % 11 === 0 ? "#B9BFB8" : "#DDE1DA"} />))}
        <rect x={0} y={560} width={1080} height={40} fill="#2B6B4A" />
        <rect x={250} y={640} width={580} height={104} rx={8} fill="#14171d" /><text x={540} y={714} textAnchor="middle" fontSize={62} fontWeight={900} fill="#fff" fontFamily="Noto Sans JP" letterSpacing={6}>SUBWAY</text><circle cx={310} cy={692} r={30} fill="#D9482B" /><text x={310} y={708} textAnchor="middle" fontSize={42} fontWeight={900} fill="#fff" fontFamily="Noto Sans JP">M</text>
        {/* 電車 */}
        <g><rect x={-40} y={800} width={900} height={330} rx={26} fill="#A9B2BC" /><rect x={-40} y={1010} width={900} height={26} fill="#D9482B" />{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={20 + i * 168} y={850} width={i % 2 ? 104 : 124} height={i % 2 ? 260 : 120} rx={10} fill={mix([22, 28, 36], [255, 236, 180], on)} stroke="#6B747E" strokeWidth={6} />)}<circle cx={826} cy={1070} r={16} fill={mix([60, 60, 60], [255, 250, 220], on)} /></g>
        <rect x={0} y={1130} width={1080} height={300} fill="#5B5F66" /><rect x={0} y={1130} width={1080} height={22} fill="#E8C23A" />
        {[70, 930].map((x) => <g key={x}><rect x={x} y={560} width={76} height={640} fill="#8A928F" /><rect x={x} y={560} width={18} height={640} fill="#A5ADA9" /></g>)}
        {[0, 1, 2].map((i) => <g key={i}><rect x={140 + i * 300} y={470} width={200} height={20} rx={8} fill={mix([50, 54, 58], [255, 255, 240], on)} /><path d={`M ${140 + i * 300} 490 L ${340 + i * 300} 490 L ${420 + i * 300} 1130 L ${60 + i * 300} 1130 Z`} fill="#FFFBE0" opacity={0.13 * on} /></g>)}
        <rect x={0} y={0} width={1080} height={1920} fill="#02050B" opacity={0.18 + 0.52 * (1 - on)} />
        {/* 階段から流れ込む水 */}
        {[180, 610, 880].map((x, i) => <path key={i} d={`M ${x} 380 Q ${x + 20 + Math.sin(t * 7 + i) * 6} 620 ${x + 8} ${level + 10} L ${x + 60} ${level + 10} Q ${x + 58 + Math.sin(t * 6 + i) * 7} 620 ${x + 34} 380 Z`} fill="#BFEFF2" opacity={0.55} />)}
        <path d={surf(-12, 1.6)} fill="#7FD6DA" opacity={0.4} /><path d={surf(0, 0)} fill="url(#hw)" />
        {[0, 1, 2, 3, 4].map((i) => { const x = 130 + i * 205 + Math.sin(t * 0.8 + i) * 20; return <g key={i} transform={`translate(${x} ${level + 4 + Math.sin(t * 2 + i) * 6}) rotate(${Math.sin(t * 1.3 + i * 2) * 13})`}>{i % 2 ? <rect x={-34} y={-14} width={68} height={24} rx={4} fill="#C2A06B" /> : <path d="M -22 -10 L 22 -10 L 16 20 L -16 20 Z" fill="#D9482B" />}</g>; })}
        {Array.from({ length: 40 }, (_, i) => { const y = 1920 - ((i * 171 + t * (120 + (i % 7) * 25)) % 1500); return y > level + 20 ? <circle key={i} cx={(i * 263) % 1080 + Math.sin(t * 2 + i) * 9} cy={y} r={3 + (i % 6) * 1.6} fill="none" stroke="#CFF6F6" strokeWidth={2.5} opacity={0.55} /> : null; })}
      </Svg>
    </AbsoluteFill>
  );
};

/** 1年以内：冷却の止まった原発が、メルトダウンする。 */
const Nuclear: React.FC<P> = ({ scene, t }) => {
  const m = cueAt(scene, "melt") + 0.3;
  const k = smooth(t, m, m + 0.8);
  const shake = t > m ? Math.exp(-(t - m) * 2) * 14 : 0;
  const pulse = 0.85 + 0.15 * Math.sin(t * 9);
  return (
    <AbsoluteFill style={{ transform: `translate(${Math.sin(t * 80) * shake}px, ${Math.cos(t * 66) * shake}px) scale(1.02)` }}>
      <Sky from={mix([26, 34, 52], [28, 8, 10], k)} to={mix([120, 128, 136], [176, 52, 24], k)} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 760px 1010px, rgba(255,190,90,${0.9 * k * pulse}) 0, rgba(255,90,20,${0.5 * k}) 300px, transparent 760px)` }} />
      <Svg>
        <Hills base={1170} far={mix([84, 94, 106], [96, 34, 26], k)} near={mix([58, 66, 76], [60, 22, 20], k)} trees={mix([34, 42, 46], [26, 10, 12], k)} seed={8} />
        {Array.from({ length: 34 }, (_, i) => { const q = ((i / 34 + t * 0.16) % 1), w = k; return <circle key={i} cx={760 + Math.sin(i * 3.1) * 34 * (1 + q * 3) + q * 210} cy={985 - q * 560} r={(26 + q * 120) * w} fill={mix([60, 34, 30], [24, 18, 20], q)} opacity={0.62 * (1 - q) * w} />; })}
        {[[250, 1.12], [500, 0.9]].map(([x, s], i) => (
          <g key={i} transform={`translate(${x} 1190) scale(${s})`}>
            <path d="M -128 0 Q -66 -190 -88 -390 L 88 -390 Q 66 -190 128 0 Z" fill={mix([168, 172, 174], [116, 58, 46], k)} />
            <path d="M 20 0 Q 34 -190 40 -390 L 88 -390 Q 66 -190 128 0 Z" fill="#000" opacity={0.2} /><ellipse cx={0} cy={-390} rx={88} ry={17} fill="#3b3f44" />
            {Array.from({ length: 7 }, (_, j) => { const q = ((j / 7 + t * 0.14) % 1); return <circle key={j} cx={q * 90 + Math.sin(j * 5) * 20} cy={-400 - q * 210} r={34 + q * 52} fill="#fff" opacity={0.34 * (1 - q) * (1 - smooth(t, 0.4, 2.2))} />; })}
          </g>
        ))}
        <g fill={mix([190, 192, 190], [120, 56, 40], k)}><path d="M 650 1190 L 650 1060 A 110 110 0 0 1 870 1060 L 870 1190 Z" /><rect x={860} y={1090} width={150} height={100} /></g>
        <path d="M 700 1000 L 742 1042 L 726 1082 L 772 1112 L 760 1158 M 742 1042 L 800 1024 M 772 1112 L 826 1094" stroke="#FFE9A8" strokeWidth={9} fill="none" opacity={k * pulse} strokeLinejoin="round" />
        <rect x={0} y={1186} width={1080} height={800} fill={mix([52, 58, 52], [36, 14, 12], k)} />
        <path d="M 0 1290 L 1080 1262" stroke="#1a1c1e" strokeWidth={6} />{Array.from({ length: 14 }, (_, i) => <line key={i} x1={i * 84} x2={i * 84} y1={1262 - i * 2} y2={1330} stroke="#1a1c1e" strokeWidth={8} />)}
        <Flakes n={60} t={t} vx={60} vy={-220} color="#FFB04A" r={5} seed={4} o={k} />
        {/* 警告マーク */}
        <g transform="translate(540 500)" opacity={smooth(t, m, m + 0.3) * (0.7 + 0.3 * Math.sin(t * 8))}><circle r={82} fill="#F2C230" stroke="#17120a" strokeWidth={8} />{[0, 120, 240].map((a) => <path key={a} d="M -13 -22 L -33 -57 A 66 66 0 0 1 33 -57 L 13 -22 A 26 26 0 0 0 -13 -22 Z" fill="#17120a" transform={`rotate(${a})`} />)}<circle r={15} fill="#17120a" /></g>
      </Svg>
    </AbsoluteFill>
  );
};

/** 鹿（右向き）。 */
const Deer: React.FC<{ x: number; y: number; s?: number; w: number; horn?: boolean; fill?: string }> = ({ x, y, s = 1, w, horn, fill = "#7A4E2C" }) => {
  const a = (p: number) => Math.sin(w + p) * 15;
  const leg = (lx: number, p: number, c: string) => <path d={`M ${lx - 8} -92 L ${lx - 5 + a(p) * 0.5} -46 L ${lx - 4 + a(p)} 0 L ${lx + 4 + a(p)} 0 L ${lx + 5 + a(p) * 0.5} -46 L ${lx + 9} -92 Z`} fill={c} />;
  return (
    <g transform={`translate(${x} ${y + Math.abs(Math.sin(w)) * -4}) scale(${s})`}>
      {leg(-52, 3.1, "#573619")}{leg(48, 0, "#573619")}
      <path d="M -78 -128 Q -20 -150 52 -138 Q 74 -176 92 -204 L 120 -196 Q 104 -146 78 -98 Q 20 -76 -58 -86 Q -84 -96 -78 -128 Z" fill={fill} />
      <path d="M 86 -206 Q 96 -226 118 -220 L 152 -200 Q 156 -190 144 -186 L 112 -186 Z" fill={fill} /><path d="M 92 -214 L 72 -232 L 100 -224 Z" fill={fill} /><circle cx={118} cy={-208} r={4} fill="#120b06" />
      <path d="M -76 -126 L -92 -112 L -76 -104 Z" fill="#F2E6D2" />
      {horn ? <path d="M 100 -222 Q 84 -262 104 -296 M 94 -250 Q 74 -258 68 -282 M 106 -222 Q 114 -262 142 -284 M 116 -256 Q 134 -254 150 -264" stroke="#D8C39A" strokeWidth={6} fill="none" strokeLinecap="round" /> : null}
      {leg(-62, 0, fill)}{leg(56, 3.1, fill)}
    </g>
  );
};

/** 数年後：ひび割れた道路から草木が吹き出し、鹿が歩く。 */
const Road: React.FC<P> = ({ scene, t, dur }) => {
  const d = cueAt(scene, "deer");
  const c = smooth(t, 0, 2.2), g = smooth(t, 0.7, 5.2);
  const cracks = useMemo(() => {
    const R = rand(23);
    return Array.from({ length: 9 }, (_, i) => { let x = 540 + (i - 4) * 105, y = 930 + R() * 40, p = `M ${x} ${y}`; for (let k = 0; k < 11; k++) { x += (R() - 0.5) * 74 + (i - 4) * 9; y += 20 + R() * 20; p += ` L ${x} ${y}`; } return p; });
  }, []);
  return (
    <AbsoluteFill style={{ transform: `scale(${1.02 + 0.05 * (t / dur)})`, transformOrigin: "540px 1000px" }}>
      <Sky from="#5AA3D6" to="#DCEFE6" end={48} />
      <Svg>
        {[0, 1, 2].map((i) => { const x = ((i * 420 + t * 14) % 1400) - 150; return <g key={i} fill="#fff" opacity={0.8}><ellipse cx={x} cy={500 + i * 60} rx={120} ry={26} /><circle cx={x} cy={482 + i * 60} r={42} /></g>; })}
        <City base={920} seed={11} min={3} max={6} wall={[128, 134, 134]} wall2={[176, 172, 158]} back="#A9C2C4" off="rgba(30,45,50,.6)" green={g * 0.62} />
        <path d="M 300 915 L 780 915 L 1500 1920 L -420 1920 Z" fill="#5B5E63" />
        <path d="M -10 915 L 300 915 L -420 1920 L -10 1920 Z M 780 915 L 1090 915 L 1090 1920 L 1500 1920 Z" fill="#7C8B62" />
        {[0, 1, 2, 3, 4].map((i) => { const y = 940 + i * i * 22 + i * 40, h = 26 + i * 12; return <path key={i} d={`M ${536 - i * 3} ${y} L ${544 + i * 3} ${y} L ${546 + i * 4} ${y + h} L ${534 - i * 4} ${y + h} Z`} fill="#E6E0C6" opacity={0.7} />; })}
        {cracks.map((p, i) => <path key={i} d={p} pathLength={1} strokeDasharray={`${clamp01(c * 1.4 - i * 0.04)} 2`} stroke="#23251f" strokeWidth={7 + (i % 3) * 3} fill="none" strokeLinejoin="round" />)}
        {/* 乗り捨てられた車 */}
        <g transform="translate(262 1085) scale(1.35)"><path d="M -86 -14 L -84 -44 Q -60 -50 -48 -52 L -26 -80 L 34 -80 L 58 -50 Q 84 -46 88 -36 L 88 -8 Z" fill="#8C5B45" /><path d="M -38 -52 L -20 -73 L 2 -73 L 2 -52 Z M 10 -52 L 10 -73 L 30 -73 L 46 -52 Z" fill="#2e3b3f" /><circle cx={-50} cy={-8} r={17} fill="#15171c" /><circle cx={52} cy={-8} r={17} fill="#15171c" /></g>
        <Grass x0={150} x1={390} y={1092} h={95} n={50} seed={7} grow={g} t={t} />
        {[930, 975, 1030, 1095, 1170, 1260].map((y, i) => <Grass key={y} x0={300 - i * 80} x1={780 + i * 80} y={y} h={36 + i * 17} n={34} seed={i + 2} grow={g} t={t} />)}
        {[[905, 1010, 250, 5], [70, 990, 220, 8], [690, 965, 130, 2]].map(([x, y, h, s]) => <g key={s} transform={`translate(${x} ${y}) scale(${Math.max(0.001, smooth(t, 1.4, 5.5))}) translate(${-x} ${-y})`}><Tree x={x} y={y} h={h} seed={s} /></g>)}
        {t > d - 1 ? <><Deer x={lerp(-190, 560, clamp01((t - d + 1) / 5.4))} y={1215} s={1.12} w={t * 5.5} horn /><Deer x={lerp(-430, 285, clamp01((t - d + 1) / 5.4))} y={1236} s={0.8} w={t * 6.4 + 1} fill="#94643B" /></> : null}
      </Svg>
    </AbsoluteFill>
  );
};

/** 数十年後：雨の中で家が崩れ落ちる。 */
const Ruin: React.FC<P> = ({ scene, t }) => {
  const f = cueAt(scene, "fall") + 0.7;
  const roof = smooth(t, 0.3, 1.0), k = smooth(t, f, f + 1.0);
  const shake = t > f ? Math.exp(-(t - f) * 2.4) * 12 : 0;
  const plank = (i: number) => [(i * 71) % 560 - 280, (i * 37) % 70, (i * 53) % 90 - 45] as const;
  return (
    <AbsoluteFill style={{ transform: `translate(${Math.sin(t * 80) * shake}px, ${Math.cos(t * 66) * shake}px) scale(1.02)` }}>
      <Sky from="#28343D" to="#80908F" />
      <Svg>
        <Hills base={1130} far="#5E7072" near="#47595A" trees="#30413E" seed={15} />
        <rect x={0} y={1128} width={1080} height={900} fill="#3F5138" />
        <House x={130} y={1140} s={0.8} wall="#8B8672" roof="#4b3a34" rot={smooth(t, 1, 5) * -9} /><House x={960} y={1140} s={0.8} wall="#7d8580" roof="#3d4348" rot={smooth(t, 1.5, 5) * 11} />
        <g transform="translate(540 1200)">
          {/* 左右の壁と正面 */}
          <g transform={`scale(1 ${1 - k * 0.8})`}>
            <path d="M -250 0 L -250 -300 L 250 -300 L 250 0 Z" fill="#A79C82" /><path d="M -250 -300 L 250 -300 L 250 -268 L -250 -262 Z" fill="#6f6652" />
            <rect x={-190} y={-215} width={110} height={100} fill="#1d2426" /><rect x={80} y={-215} width={110} height={100} fill="#1d2426" /><path d="M -190 -165 L -80 -165 M -135 -215 L -135 -115 M 80 -165 L 190 -165 M 135 -215 L 135 -115" stroke="#d8d0b8" strokeWidth={8} /><rect x={-48} y={-170} width={96} height={170} fill="#4a3426" />
            <path d="M -230 -60 L -180 -100 L -200 -20 M 210 -250 L 170 -200 L 226 -150" stroke="#5b523f" strokeWidth={6} fill="none" />
          </g>
          {/* 屋根：真ん中が抜ける */}
          <g transform={`translate(${-k * 60} ${roof * 26 + k * 235}) rotate(${roof * 5 - k * 14} -200 -300)`}><path d="M -300 -290 L -20 -480 L 4 -456 L -70 -372 L -96 -290 Z" fill="#6E3429" /><path d="M -300 -290 L -20 -480 L -14 -474 L -280 -290 Z" fill="#8c4a3b" /></g>
          <g transform={`translate(${k * 60} ${roof * 34 + k * 235}) rotate(${-roof * 7 + k * 15} 200 -300)`}><path d="M 300 -290 L -10 -486 L 22 -430 L 60 -350 L 110 -290 Z" fill="#5E2B22" /></g>
          <g transform={`translate(0 ${roof * roof * 230}) rotate(${roof * 24})`} opacity={1 - smooth(t, 0.95, 1.1)}><path d="M -96 -290 L -70 -372 L 4 -456 L 60 -350 L 110 -290 Z" fill="#7c4032" /></g>
          {k > 0 ? Array.from({ length: 16 }, (_, i) => { const [x, y, r] = plank(i); return <rect key={i} x={x - 60} y={-y * k - 10 - (1 - k) * 200} width={120} height={16} fill={["#6b4a30", "#4e3524", "#8C7B5E"][i % 3]} transform={`rotate(${r * k} ${x} ${-y})`} opacity={clamp01(k * 3)} />; }) : null}
          {Array.from({ length: 24 }, (_, i) => { const q = clamp01((t - f - 0.35) / 2.2); return q > 0 ? <circle key={i} cx={(((i * 97) % 640) - 320) * (0.8 + q * 0.7)} cy={-20 - ((i * 41) % 130) * (0.4 + q)} r={46 + q * 90} fill="#B9B3A2" opacity={0.42 * (1 - q)} /> : null; })}
        </g>
        <Tree x={215} y={1215} h={330} seed={6} colors={["#35563A", "#44694A", "#2B4830"]} /><Tree x={890} y={1225} h={380} seed={12} colors={["#35563A", "#44694A", "#2B4830"]} />
        <Grass x0={-10} x1={1090} y={1235} h={92} n={170} seed={9} t={t * 1.6} colors={["#2F4B2E", "#44653B", "#5B7D48"]} />
        <g stroke="#CFE0E6" strokeWidth={3} opacity={0.4}>{Array.from({ length: 90 }, (_, i) => { const x = (i * 137) % 1200, y = ((i * 211 + t * 1700) % 2000) - 60; return <line key={i} x1={x} y1={y} x2={x - 12} y2={y + 54} />; })}</g>
      </Svg>
    </AbsoluteFill>
  );
};

/** 数百年後：橋が海へ落ち、ビルの谷間は森になる。 */
const Bridge: React.FC<P> = ({ scene, t }) => {
  const fo = cueAt(scene, "forest") - 0.25;
  const k = clamp01((t - 0.35) / 1.0), fall = k * k;
  const sp = clamp01((t - 1.25) / 1.1);
  const p = smooth(t, fo, fo + 0.45);
  const cable = (x0: number, x1: number, y0: number, y1: number, sag: number) => `M ${x0} ${y0} Q ${(x0 + x1) / 2} ${sag} ${x1} ${y1}`;
  return (
    <AbsoluteFill>
      <Sky from="#3C6E93" to="#F0C893" />
      <Svg>
        <circle cx={250} cy={860} r={70} fill="#FFF1CC" />
        <Hills base={1060} far="#7E93A0" near="#5C7684" seed={21} />
        <rect x={0} y={1058} width={1080} height={900} fill="#2D5F78" />
        {Array.from({ length: 16 }, (_, i) => <rect key={i} x={((i * 173 + t * 22) % 1200) - 80} y={1080 + i * 22} width={90 + (i % 4) * 40} height={5} rx={3} fill="#A8D0D8" opacity={0.35} />)}
        <g stroke="#8A4A32" fill="none">
          <path d={cable(-60, 250, 760, 470, 700)} strokeWidth={12} /><path d={cable(830, 1140, 470, 760, 700)} strokeWidth={12} />
          {k < 0.05 ? <path d={cable(250, 830, 470, 470, 1010)} strokeWidth={12} /> : <><path d={`M 250 470 Q ${262 + 30 * Math.sin(t * 4)} 720 ${250 + 40 * (1 - fall)} 1060`} strokeWidth={12} /><path d={`M 830 470 Q ${818 - 30 * Math.sin(t * 4)} 720 ${830 - 40 * (1 - fall)} 1060`} strokeWidth={12} /></>}
          {[20, 90, 160].map((x) => <line key={x} x1={x - 20} x2={x - 20} y1={735 - x * 1.05} y2={905} strokeWidth={4} />)}{[930, 1000, 1070].map((x) => <line key={x} x1={x} x2={x} y1={500 + (x - 830) * 0.85} y2={905} strokeWidth={4} />)}
        </g>
        <rect x={-20} y={900} width={330} height={26} fill="#6E3B29" /><rect x={770} y={900} width={330} height={26} fill="#6E3B29" />
        <g transform={`translate(-30 ${fall * 420}) rotate(${fall * 26} 420 910)`} opacity={1 - clamp01((fall - 0.8) * 5)}><rect x={310} y={900} width={230} height={26} fill="#6E3B29" /></g><g transform={`translate(24 ${fall * 420}) rotate(${-fall * 33} 660 910)`} opacity={1 - clamp01((fall - 0.8) * 5)}><rect x={540} y={900} width={230} height={26} fill="#7d4631" /></g>
        {[250, 830].map((x) => <g key={x} fill="#8A4A32"><rect x={x - 36} y={450} width={22} height={660} /><rect x={x + 14} y={450} width={22} height={660} />{[500, 640, 780, 960].map((y) => <rect key={y} x={x - 36} y={y} width={72} height={18} />)}<path d={`M ${x - 36} 620 L ${x - 10} 700 L ${x - 36} 720 Z`} fill="#C97B4A" /></g>)}
        {sp > 0 ? Array.from({ length: 46 }, (_, i) => { const a = ((i * 0.618) % 1 - 0.5) * 2.4, v = 260 + ((i * 97) % 340); return <circle key={i} cx={540 + ((i % 2) * 2 - 1) * 120 + Math.sin(a) * v * sp} cy={1075 - Math.cos(a) * v * sp * 1.5 + 620 * sp * sp} r={6 + (i % 5) * 4} fill="#E6F6F8" opacity={1 - sp} />; }) : null}
      </Svg>
      {p > 0 ? (
        <AbsoluteFill style={{ opacity: p }}>
          <Sky from="#5D9CC0" to="#E9F0CF" />
          <Svg>
            <City base={1150} seed={11} min={3} max={8} wall={[108, 118, 112]} wall2={[140, 144, 128]} back="#9CB8B0" off="rgba(20,34,32,.65)" green={0.98} />
            {[[80, 1130, 400, 3], [330, 1110, 300, 9], [560, 1120, 380, 14], [800, 1105, 300, 5], [1010, 1130, 430, 7]].map(([x, y, h, s]) => <Tree key={s} x={x} y={y} h={h} seed={s} sway={Math.sin(t * 1.2 + s) * 0.8} />)}
            <path d="M 0 1920 L 0 1130 Q 270 1080 560 1125 T 1080 1110 L 1080 1920 Z" fill="#234A2B" />
            <Grass x0={-10} x1={1090} y={1140} h={90} n={170} seed={5} t={t} />
            {[0, 1, 2, 3, 4, 5].map((i) => { const x = lerp(-140, 1200, ((t - fo) * 0.16 + i * 0.07) % 1) , y = 560 + (i % 3) * 38 + Math.sin(t * 2 + i) * 12, f = Math.sin(t * 9 + i) * 15; return <path key={i} d={`M ${x - 28} ${y - f} Q ${x - 11} ${y - 9} ${x} ${y + 3} Q ${x + 11} ${y - 9} ${x + 28} ${y - f}`} stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" />; })}
          </Svg>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

/** 1000万年後：荒野にブロンズ像だけが残る。 */
const Statue: React.FC<P> = ({ scene, t, dur }) => {
  const s = cueAt(scene, "statue");
  const k = smooth(t, s - 0.4, s + 1.0);
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + 0.07 * smooth(t, 0, dur)})`, transformOrigin: "540px 900px" }}>
      <Sky from="#080B20" to="#C07A5A" end={60} stars={1} milky={0.75} x={-t * 3} />
      <Svg>
        <defs>
          <linearGradient id="bz" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#D9A25C" /><stop offset=".35" stopColor="#7C5228" /><stop offset=".75" stopColor="#35503F" /><stop offset="1" stopColor="#1B2A26" /></linearGradient>
          <radialGradient id="sg"><stop offset="0" stopColor="#FFD79A" stopOpacity=".55" /><stop offset="1" stopColor="#FFD79A" stopOpacity="0" /></radialGradient>
        </defs>
        <Hills base={1130} far="#6A4550" near="#4A313F" seed={27} />
        <path d="M 0 1920 L 0 1120 Q 240 1070 520 1118 T 1080 1090 L 1080 1920 Z" fill="#2E2129" />
        <circle cx={540} cy={830} r={430} fill="url(#sg)" opacity={k} />
        <g opacity={k} transform="translate(540 1150)">
          <path d="M -120 40 L -96 -70 L 104 -58 L 132 46 Z" fill="#57494A" /><path d="M -96 -70 L 104 -58 L 96 -84 L -84 -94 Z" fill="#75656A" /><path d="M -40 -72 L -26 -30 L -48 4 M 60 -60 L 48 -20" stroke="#2E2429" strokeWidth={6} fill="none" />
          <g transform="translate(6 -82)" fill="url(#bz)">
            {/* 衣をまとい、片手を空へ伸ばして見上げる人 */}
            <path d="M -62 0 Q -56 -120 -44 -190 Q -58 -246 -46 -286 Q -34 -318 2 -322 Q 40 -318 50 -288 Q 58 -240 46 -190 Q 62 -110 66 0 Z" />
            <path d="M 34 -304 Q 74 -350 108 -432 L 116 -474 L 128 -470 L 130 -494 L 140 -468 L 134 -428 Q 108 -334 56 -262 Z" />
            <path d="M -42 -290 Q -78 -230 -72 -150 L -56 -140 Q -48 -200 -26 -250 Z" />
            <g transform="rotate(-24 0 -340)"><ellipse cx={-4} cy={-362} rx={31} ry={38} /><path d="M 24 -372 L 36 -360 L 25 -354 Z" /><path d="M -36 -366 Q -34 -406 2 -404 Q 26 -400 24 -384 Q -6 -384 -20 -340 Z" fill="#1f2d27" opacity={0.65} /></g>
            <path d="M -30 -270 Q -20 -150 -34 0 M 6 -280 Q 14 -140 4 0 M 34 -240 Q 36 -120 40 0" stroke="#1d2a24" strokeWidth={5} fill="none" opacity={0.6} />
          </g>
          <Grass x0={-170} x1={170} y={48} h={70} n={46} seed={6} t={t} colors={["#4C4634", "#6B5F40", "#38352b"]} />
        </g>
        <path d="M 0 1920 L 0 1205 Q 300 1160 620 1200 T 1080 1180 L 1080 1920 Z" fill="#1B141B" />
        <Grass x0={-10} x1={1090} y={1205} h={52} n={120} seed={14} t={t} colors={["#1B141B", "#2A2028"]} />
        <Flakes n={26} t={t} vx={36} vy={-14} color="#FFDDAA" r={4} seed={9} o={0.6} />
      </Svg>
    </AbsoluteFill>
  );
};

const WOLF = "M -92 -78 Q -128 -72 -142 -36 Q -118 -50 -92 -56 L -96 -30 L -104 0 L -90 0 L -76 -34 L -64 -50 L 20 -46 L 26 0 L 40 0 L 44 -50 Q 62 -66 74 -82 L 116 -84 L 120 -96 L 92 -112 L 84 -132 L 74 -114 Q 50 -108 34 -92 Q -40 -92 -92 -78 Z";
const Wolf: React.FC<{ x: number; y: number; s?: number; w?: number; fill?: string; eye?: boolean }> = ({ x, y, s = 1, w = 0, fill = "#0B1016", eye }) => (
  <g transform={`translate(${x} ${y - Math.abs(Math.sin(w)) * 5}) scale(${s})`} fill={fill}>
    <path d={WOLF} /><path d={`M -84 -50 L ${-74 + Math.sin(w) * 20} 0 L ${-62 + Math.sin(w) * 20} 0 L -62 -50 Z M 10 -50 L ${4 - Math.sin(w) * 20} 0 L ${16 - Math.sin(w) * 20} 0 L 30 -50 Z`} />
    {eye ? <circle cx={90} cy={-101} r={4} fill="#FFD76B" /> : null}
  </g>
);

/** 現実：無人になったチェルノブイリの森とオオカミ。 */
const Return: React.FC<P> = ({ scene, t }) => {
  const pl = cueAt(scene, "place"), wo = cueAt(scene, "wolf"), se = cueAt(scene, "seven");
  const k = smooth(t, se + 0.2, se + 1.4);
  return (
    <AbsoluteFill>
      <Sky from="#1B2A3C" to="#A9A08C" />
      <Svg>
        <circle cx={940} cy={640} r={54} fill="#F4E6C4" opacity={0.75} />
        <Hills base={1090} far="#6B7A7E" near="#4C5D62" seed={33} />
        {/* 団地 */}
        {[[60, 250, 6], [330, 190, 5], [860, 240, 6]].map(([x, w, f]) => <g key={x}><rect x={x} y={1100 - f * 52} width={w} height={f * 52} fill="#566066" />{Array.from({ length: f * 5 }, (_, i) => <rect key={i} x={x + 14 + (i % 5) * ((w - 20) / 5)} y={1112 - f * 52 + Math.floor(i / 5) * 52} width={24} height={26} fill="#2B3338" />)}</g>)}
        {/* 観覧車 */}
        <g transform="translate(610 850)" stroke="#39434A" fill="none"><circle r={190} strokeWidth={9} /><circle r={172} strokeWidth={4} />{Array.from({ length: 12 }, (_, i) => <line key={i} x1={0} y1={0} x2={Math.cos((i * Math.PI) / 6) * 190} y2={Math.sin((i * Math.PI) / 6) * 190} strokeWidth={4} />)}<path d="M 0 0 L -96 260 M 0 0 L 96 260" strokeWidth={13} />{Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6 + 0.1; return <g key={i} transform={`translate(${Math.cos(a) * 190} ${Math.sin(a) * 190}) rotate(${Math.sin(t * 1.2 + i) * 5})`}><path d="M -21 8 L 21 8 L 15 36 L -15 36 Z" fill="#D8A62E" stroke="none" /><path d="M -23 6 Q 0 -16 23 6 Z" fill="#B98820" stroke="none" /></g>; })}</g>
        <Hills base={1180} far="none" near="#2B3A38" trees="#16211F" seed={41} />
        <path d="M 0 1920 L 0 1180 Q 260 1140 560 1185 T 1080 1165 L 1080 1920 Z" fill="#121A19" />
        <Flakes n={40} t={t} vx={50} vy={26} color="#E9E4D4" r={4} seed={12} o={0.5} />
        <ellipse cx={300 + Math.sin(t * 0.3) * 60} cy={1120} rx={620} ry={50} fill="#C9C6B8" opacity={0.2} /><ellipse cx={850 - Math.sin(t * 0.25) * 60} cy={1080} rx={520} ry={40} fill="#C9C6B8" opacity={0.18} />
        {t > wo - 0.6 ? [0, 1, 2, 3, 4, 5, 6].map((i) => { const show = i === 0 ? smooth(t, wo - 0.5, wo) : clamp01(k * 7 - i + 0.6); return <g key={i} opacity={show}><Wolf x={140 + i * 140 + (t - se) * 16} y={1238 + (i % 2) * 34} s={0.92 + (i % 3) * 0.08} w={t * 5 + i * 1.3} fill={["#8A949C", "#6F7982", "#9AA3A8"][i % 3]} eye /></g>; }) : null}
      </Svg>
      <Label x={540} y={455} o={smooth(t, pl, pl + 0.4) * (1 - smooth(t, se - 0.1, se + 0.2))} size={84} color="#fff">チェルノブイリ</Label>
      <Label x={540} y={500} o={smooth(t, se + 0.3, se + 0.7)} size={190} color={GOLD}>×{Math.max(1, Math.round(lerp(1, 7, k)))}</Label>
    </AbsoluteFill>
  );
};

/** 締め：夜明けの街を見下ろす人たち。 */
const End: React.FC<P> = ({ t, dur }) => {
  const d = smooth(t, -0.5, dur);
  return (
    <AbsoluteFill>
      <Sky from={mix([20, 30, 66], [70, 130, 190], d)} to={mix([190, 110, 90], [255, 214, 150], d)} end={60} stars={0.7 * (1 - d)} />
      <Svg>
        <defs><radialGradient id="dw"><stop offset="0" stopColor="#FFF6D8" /><stop offset=".25" stopColor="#FFD992" stopOpacity=".7" /><stop offset="1" stopColor="#FFB45A" stopOpacity="0" /></radialGradient></defs>
        <circle cx={560} cy={1020 - d * 170} r={430} fill="url(#dw)" /><circle cx={560} cy={1020 - d * 170} r={64} fill="#FFFBEA" />
        <City base={1130} seed={11} min={2} max={5} wall={[64, 60, 88]} wall2={[96, 80, 98]} back={mix([110, 84, 104], [188, 150, 140], d)} lights={lerp(1, 0.35, d)} off="rgba(20,16,40,.4)" />
        <path d="M 0 1920 L 0 1150 Q 330 1090 640 1150 T 1080 1130 L 1080 1920 Z" fill="#1C2030" />
        <Person x={470} y={1132} h={150} fill="#141724" /><Person x={556} y={1138} h={132} fill="#141724" /><Person x={515} y={1139} h={86} fill="#141724" />
        <Grass x0={-10} x1={1090} y={1160} h={56} n={150} seed={4} t={t} colors={["#1C2030", "#252B3D"]} />
      </Svg>
    </AbsoluteFill>
  );
};

export const humanViews: Views = { hook: Hook, lights: Lights, subway: Subway, nuclear: Nuclear, road: Road, house: Ruin, bridge: Bridge, statue: Statue, return: Return, end: End };
