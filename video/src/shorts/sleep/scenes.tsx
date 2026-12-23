import { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { Views } from "../Short";
import { clamp01, Flakes, mix, Person, Sky, Svg } from "../kit";
import { GOLD, Label } from "../moon/hud";
import { cueAt, ease, lerp, rand, smooth, type P } from "../util";

/** 顔。open: 目の開き、red: 充血と隈、look: 視線。 */
export const Face: React.FC<{ x: number; y: number; s?: number; open: number; red?: number; look?: number; tilt?: number; smile?: number; shade?: number }> = ({ x, y, s = 1, open, red = 0, look = 0, tilt = 0, smile = 0, shade = 0 }) => {
  const skin = mix([244, 202, 168], [206, 196, 186], red * 0.75);
  const eye = (ex: number) => (
    <g transform={`translate(${ex} 4)`}>
      {red > 0 ? <path d="M -36 18 Q 0 48 36 18 Q 0 34 -36 18 Z" fill="#7C5A78" opacity={red * 0.75} /> : null}
      {open > 0.04 ? (
        <>
          <ellipse rx={35} ry={31 * open} fill={mix([255, 255, 255], [255, 214, 208], red)} />
          {red > 0 ? <g stroke="#D9372F" strokeWidth={2.4} fill="none" opacity={red * open}><path d="M -33 -4 l 13 5 l 5 -6 M -30 10 l 12 -4 M 33 -5 l -13 6 l -4 -6 M 30 11 l -13 -5" /></g> : null}
          <circle cx={look * 13} r={14 * Math.min(1, open * 1.4)} fill="#2A2028" /><circle cx={look * 13 + 5} cy={-5} r={4.5 * Math.min(1, open)} fill="#fff" />
          <ellipse rx={35} ry={31 * open} fill="none" stroke="#3A2A2A" strokeWidth={5} />
        </>
      ) : <path d="M -31 3 Q 0 22 31 3" stroke="#3A2A2A" strokeWidth={7} fill="none" strokeLinecap="round" />}
      <path d={`M -31 ${-46 - open * 9} Q 0 ${-60 - open * 9} 31 ${-46 - open * 9}`} stroke="#33251F" strokeWidth={9} fill="none" strokeLinecap="round" transform={`rotate(${(ex < 0 ? -1 : 1) * red * 8})`} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      <path d="M -142 10 Q -160 -140 0 -152 Q 160 -140 142 10 Q 150 60 120 60 L -120 60 Q -150 60 -142 10 Z" fill="#33251F" />
      <ellipse cx={-128} cy={16} rx={20} ry={28} fill={skin} /><ellipse cx={128} cy={16} rx={20} ry={28} fill={skin} />
      <path d="M -124 -24 Q -124 -112 0 -114 Q 124 -112 124 -24 Q 128 128 0 134 Q -128 128 -124 -24 Z" fill={skin} />
      <path d="M -130 -14 Q -128 -134 0 -138 Q 128 -134 130 -14 Q 104 -76 66 -86 Q 60 -62 26 -82 Q 8 -58 -26 -84 Q -44 -58 -72 -78 Q -106 -62 -130 -14 Z" fill="#33251F" />
      {eye(-54)}{eye(54)}
      <path d="M -5 32 Q 5 44 9 32" stroke="#B9835F" strokeWidth={6} fill="none" strokeLinecap="round" />
      {smile ? <path d="M -26 76 Q 0 98 26 76" stroke="#8A4A40" strokeWidth={8} fill="none" strokeLinecap="round" /> : open > 0.5 ? <ellipse cx={0} cy={84} rx={17 + red * 7} ry={8 + red * 5} fill="#7A3A36" /> : <path d="M -16 82 Q 0 88 16 82" stroke="#8A4A40" strokeWidth={8} fill="none" strokeLinecap="round" />}
      {smile ? <><circle cx={-84} cy={50} r={20} fill="#F08C7C" opacity={0.4} /><circle cx={84} cy={50} r={20} fill="#F08C7C" opacity={0.4} /></> : null}
      {shade > 0 ? <path d="M -142 10 Q -160 -140 0 -152 Q 160 -140 142 10 Q 128 128 0 134 Q -128 128 -142 10 Z" fill="#0A1230" opacity={shade} /> : null}
    </g>
  );
};

export const Zzz: React.FC<{ x: number; y: number; t: number; o: number }> = ({ x, y, t, o }) => (
  <>{[0, 1, 2].map((i) => { const q = (t * 0.38 + i / 3) % 1; return <Label key={i} x={x + q * 150 + Math.sin(q * 6) * 14} y={y - q * 210} o={o * Math.sin(q * Math.PI)} size={52 + q * 50} color="#BFD6FF">Z</Label>; })}</>
);

/** 寝室。day: 外の明るさ、lamp: ランプ、ang: 時計の針(分)。 */
const Bedroom: React.FC<{ t: number; day: number; lamp?: number; ang: number; moonY?: number; sunY?: number; children?: React.ReactNode }> = ({ t, day, lamp = 0, ang, moonY = 560, sunY = 900, children }) => {
  const L = Math.max(day, lamp * 0.62);
  const c = (n: [number, number, number], d: [number, number, number]) => mix(n, d, L);
  return (
    <AbsoluteFill style={{ background: c([20, 26, 54], [214, 196, 168]) }}>
      <Svg>
        <defs><clipPath id="wn"><rect x={110} y={420} width={330} height={390} /></clipPath><linearGradient id="wk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix([8, 14, 40], [86, 164, 226], day)} /><stop offset="1" stopColor={mix([34, 48, 100], [214, 236, 244], day)} /></linearGradient><radialGradient id="lm"><stop offset="0" stopColor="#FFE2A0" stopOpacity=".85" /><stop offset="1" stopColor="#FFB84A" stopOpacity="0" /></radialGradient></defs>
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 120 - 10} y={0} width={56} height={1200} fill="#fff" opacity={0.03} />)}
        <g clipPath="url(#wn)">
          <rect x={110} y={420} width={330} height={390} fill="url(#wk)" />
          {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={120 + ((i * 89) % 310)} cy={430 + ((i * 57) % 300)} r={1.5 + (i % 3)} fill="#fff" opacity={(1 - day) * (0.5 + 0.5 * Math.sin(t * 2 + i))} />)}
          <g transform={`translate(330 ${moonY})`}><circle r={44} fill="#FFF3CC" /><circle cx={-20} cy={-10} r={38} fill={mix([12, 20, 52], [120, 184, 232], day)} /></g>
          <circle cx={230} cy={sunY} r={48} fill="#FFF0B0" />
          <path d="M 110 810 L 110 742 h 46 v -36 h 50 v 26 h 40 v -58 h 54 v 48 h 46 v -24 h 48 v 50 h 46 v 62 Z" fill={mix([10, 14, 34], [110, 138, 160], day)} />
        </g>
        <g fill="none" stroke={c([58, 66, 104], [250, 246, 238])} strokeWidth={18}><rect x={110} y={420} width={330} height={390} /><path d="M 275 420 v 390 M 110 610 h 330" strokeWidth={11} /></g>
        <g transform="translate(800 560)"><circle r={118} fill={c([46, 54, 92], [255, 252, 244])} stroke={c([86, 96, 140], [120, 84, 58])} strokeWidth={15} />{Array.from({ length: 12 }, (_, i) => <line key={i} y1={-96} y2={i % 3 ? -86 : -76} stroke={c([150, 162, 206], [70, 60, 60])} strokeWidth={6} transform={`rotate(${i * 30})`} />)}<line y2={-54} stroke={c([200, 210, 240], [50, 44, 48])} strokeWidth={12} strokeLinecap="round" transform={`rotate(${ang / 12})`} /><line y2={-84} stroke={c([200, 210, 240], [50, 44, 48])} strokeWidth={8} strokeLinecap="round" transform={`rotate(${ang})`} /><circle r={9} fill="#E5573F" /></g>
        <path d="M 170 1240 L 170 900 Q 170 850 220 850 L 860 850 Q 910 850 910 900 L 910 1240 Z" fill={c([46, 34, 48], [146, 98, 66])} /><path d="M 205 1240 L 205 915 Q 205 885 235 885 L 845 885 Q 875 885 875 915 L 875 1240 Z" fill={c([58, 44, 60], [170, 118, 80])} />
        <path d="M 270 1150 Q 240 960 330 950 Q 540 925 750 950 Q 840 960 810 1150 Z" fill={c([92, 102, 146], [250, 250, 252])} />
        <g transform="translate(985 1130)"><circle r={330} cy={-80} fill="url(#lm)" opacity={lamp} /><rect x={-64} y={60} width={140} height={200} fill={c([44, 34, 50], [132, 90, 62])} /><rect x={-7} y={-30} width={14} height={90} fill="#8C7A66" /><path d="M -58 -20 L -34 -110 L 34 -110 L 58 -20 Z" fill={lamp > 0.05 ? mix([110, 100, 120], [255, 226, 160], lamp) : c([66, 62, 92], [236, 214, 178])} /></g>
        {children}
        <path d={`M -20 1930 L -20 1230 Q 120 1120 330 1142 Q 540 ${1120 + Math.sin(t * 1.7) * 7} 750 1142 Q 960 1120 1100 1230 L 1100 1930 Z`} fill={c([44, 62, 128], [86, 128, 198])} />
        <path d={`M -20 1290 L -20 1230 Q 120 1120 330 1142 Q 540 ${1120 + Math.sin(t * 1.7) * 7} 750 1142 Q 960 1120 1100 1230 L 1100 1290 Q 960 1186 750 1204 Q 540 ${1184 + Math.sin(t * 1.7) * 7} 330 1204 Q 120 1186 -20 1290 Z`} fill={c([104, 116, 166], [240, 244, 252])} />
      </Svg>
    </AbsoluteFill>
  );
};

/** 冒頭：眠りかけた目が、カッと開く。 */
const Hook: React.FC<P> = ({ scene, t }) => {
  const at = cueAt(scene, "vanish");
  const o = ease(t, at - 0.05, 0.16), run = Math.max(0, t - at - 0.25);
  const ph = run * 2.6, day = run > 0 ? 0.5 - 0.5 * Math.cos(ph) : 0;
  return (
    <AbsoluteFill style={{ transform: `scale(${1.13 + 0.05 * o})`, transformOrigin: "540px 1930px" }}>
      <Bedroom t={t} day={day} ang={t * 30 + run * 900} moonY={560 + 260 * day} sunY={860 - 330 * day}>
        <Face x={540} y={1022} open={o * 1.08} red={smooth(t, at + 0.2, at + 1.6)} look={o * Math.sin(t * 9) * 0.25} shade={0.36 * (1 - day)} />
      </Bedroom>
      <Zzz x={660} y={860} t={t + 1} o={1 - o} />
    </AbsoluteFill>
  );
};

/** 夜道の運転席から見た景色。drunk: ふらつきと視界のにじみ(0〜1)。 */
const Road: React.FC<{ t: number; drunk: number; on?: number }> = ({ t, drunk, on = 0 }) => {
  const sway = Math.sin(t * 1.35) * 95 * drunk;
  const VX = 540, VY = 830;
  const z = (i: number, n: number, v: number) => { const q = (i / n + t * v) % 1; return q * q * q; };
  const view = (
    <>
      <rect x={-300} y={-100} width={1700} height={1400} fill="url(#ns)" />
      {Array.from({ length: 26 }, (_, i) => { const x = -200 + i * 62, h = 70 + ((i * 67) % 190); return <g key={i}><rect x={x} y={VY - h} width={58} height={h + 8} fill="#141C3A" />{Array.from({ length: 8 }, (_, k) => (i * 7 + k * 5) % 3 ? null : <rect key={k} x={x + 9 + (k % 2) * 24} y={VY - h + 14 + Math.floor(k / 2) * 30} width={13} height={14} fill="#FFD98A" opacity={0.85} />)}</g>; })}
      <path d={`M ${VX - 22} ${VY} L ${VX + 22} ${VY} L 1900 1930 L -820 1930 Z`} fill="#2A3044" /><path d={`M -700 ${VY} H 1800 V 1930 H 1900 L ${VX + 22} ${VY} H ${VX - 22} L -820 1930 H -700 Z`} fill="#121A2A" />
      {Array.from({ length: 9 }, (_, i) => { const a = z(i, 9, 0.42), b = Math.min(1.1, a * 1.5 + 0.004), Y = (k: number) => VY + k * 1000; return <path key={i} d={`M ${VX - 1 - a * 26} ${Y(a)} L ${VX + 1 + a * 26} ${Y(a)} L ${VX + 1 + b * 26} ${Y(b)} L ${VX - 1 - b * 26} ${Y(b)} Z`} fill="#F4F1E0" />; })}
      {[-1, 1].map((s) => <path key={s} d={`M ${VX + s * 19} ${VY} L ${VX + s * 1190} 1930 L ${VX + s * 1130} 1930 Z`} fill="#E9E4CC" opacity={0.8} />)}
      {Array.from({ length: 12 }, (_, i) => { const s = i % 2 ? 1 : -1, k = z(Math.floor(i / 2), 6, 0.3), x = VX + s * (34 + k * 1500), y = VY + k * 1000, h = 14 + k * 1500; return <g key={i} opacity={clamp01(k * 40)}><path d={`M ${x} ${y} V ${y - h} L ${x - s * h * 0.22} ${y - h * 1.03}`} stroke="#5A6684" strokeWidth={2 + k * 40} fill="none" /><circle cx={x - s * h * 0.22} cy={y - h * 1.02} r={5 + k * 80} fill="#FFE2A0" /><circle cx={x - s * h * 0.22} cy={y - h * 1.02} r={16 + k * 240} fill="#FFC65A" opacity={0.2} /></g>; })}
      {/* 前の車 */}
      <g transform={`translate(${VX + 20} ${VY + 118}) scale(${1.25 + on * 1.2})`}><path d="M -62 0 L -62 -40 L -42 -76 L 42 -76 L 62 -40 L 62 0 Z" fill="#39435F" /><path d="M -46 -42 L -34 -68 L 34 -68 L 46 -42 Z" fill="#8398BC" /><rect x={-60} y={-34} width={26} height={14} rx={4} fill="#FF3B30" /><rect x={34} y={-34} width={26} height={14} rx={4} fill="#FF3B30" />{[-47, 47].map((x) => <circle key={x} cx={x} cy={-27} r={20 + on * 26} fill="#FF3B30" opacity={0.28 + on * 0.3} />)}<rect x={-54} y={0} width={22} height={12} fill="#0C101C" /><rect x={32} y={0} width={22} height={12} fill="#0C101C" /></g>
    </>
  );
  const g = Math.sin(t * 2.1) * 46 * drunk;
  return (
    <AbsoluteFill style={{ background: "#0B1024" }}>
      <Svg>
        <defs><linearGradient id="ns" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#060A1C" /><stop offset=".62" stopColor="#2B2F5E" /><stop offset="1" stopColor="#54406E" /></linearGradient></defs>
        <g style={{ filter: drunk > 0.05 ? `blur(${drunk * (2.5 + 2.5 * Math.sin(t * 1.9))}px)` : undefined }}>
          <g transform={`translate(${sway} 0) rotate(${sway * 0.035} 540 900)`}>{view}</g>
          {drunk > 0.05 ? <g transform={`translate(${sway + 34 * drunk + g} ${8 * drunk}) rotate(${sway * 0.035} 540 900)`} opacity={0.42}>{view}</g> : null}
        </g>
        {/* 運転席 */}
        <path d="M -20 1930 L -20 1262 Q 540 1150 1100 1262 L 1100 1930 Z" fill="#0A0D16" /><path d="M -20 1262 Q 540 1150 1100 1262" stroke="#2C3448" strokeWidth={9} fill="none" />
        <g transform={`translate(540 1560) rotate(${-sway * 0.32})`}><circle r={345} fill="none" stroke="#1D2434" strokeWidth={54} /><circle r={345} fill="none" stroke="#39445E" strokeWidth={6} /><path d="M -320 0 H 320 M 0 0 V 320" stroke="#1D2434" strokeWidth={54} />{[-1, 1].map((s) => <g key={s} transform={`rotate(${s * 48}) translate(0 -345)`}><rect x={-56} y={-40} width={112} height={80} rx={38} fill="#E9BD98" /><path d="M -28 -38 v 74 M 0 -40 v 78 M 28 -38 v 74" stroke="#C08F6C" strokeWidth={5} /></g>)}</g>
      </Svg>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 760px 900px at 540px 840px, transparent 46%, rgba(0,0,0,${0.62 * drunk}) 100%)` }} />
    </AbsoluteFill>
  );
};

const Beer: React.FC<{ x: number; y: number; s: number; k: number; t: number }> = ({ x, y, s, k, t }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M 58 -58 q 58 -4 58 48 q 0 52 -58 48" stroke="#E8F1FA" strokeWidth={15} fill="none" /><path d="M -62 -92 H 62 L 54 90 H -54 Z" fill="rgba(240,248,255,.2)" stroke="#E8F1FA" strokeWidth={8} strokeLinejoin="round" />
    <path d={`M ${-59} ${lerp(80, -58, k)} H 59 L 50 82 H -50 Z`} fill="#F6B12F" /><g fill="#FFF8E6">{[-42, -14, 16, 44].map((a, i) => <circle key={a} cx={a} cy={lerp(76, -66, k) + (i % 2) * 6} r={23 * Math.min(1, k * 3)} />)}</g>
    {[0, 1, 2, 3, 4].map((i) => { const q = (t * 0.7 + i / 5) % 1; return <circle key={i} cx={-34 + i * 17} cy={lerp(70, lerp(70, -40, k), q)} r={5} fill="#FFE9A8" opacity={(1 - q) * k} />; })}
  </g>
);

/** 17時間：朝6時 → 夜11時。反応はほろ酔いなみ。 */
const H17: React.FC<P> = ({ scene, t }) => {
  const d = cueAt(scene, "drunk"), z = smooth(t, d - 0.45, d + 0.15);
  const q = smooth(t, 0.2, 2.3), h = 6 + 17 * q;
  const day = clamp01(1 - Math.abs(h - 12) / 7.2) ** 0.6, dusk = Math.exp(-((h - 18) ** 2) / 3) + Math.exp(-((h - 6) ** 2) / 2);
  const m = Math.floor((h % 1) * 60);
  const a = Math.PI * (1 - (h - 5.5) / 13);
  const lab = smooth(t, d + 0.5, d + 1.0);
  return (
    <AbsoluteFill>
      {z < 1 ? (
        <AbsoluteFill>
          <Sky from={mix([8, 12, 36], [70, 150, 218], day)} to={mix([38, 48, 98], [255, 178, 116], clamp01(dusk + day * 0.55))} stars={0.35 * (1 - day)} />
          <Svg>
            <circle cx={540 + Math.cos(a) * 430} cy={1080 - Math.sin(a) * 560} r={68} fill="#FFF1BE" opacity={h < 19 ? 1 : 0} />
            <g transform={`translate(930 ${lerp(1000, 520, smooth(h, 19, 23))})`} opacity={h > 19 ? 1 : 0}><path d="M 0 -58 A 58 58 0 1 1 -50 30 A 48 48 0 0 0 0 -58 Z" fill="#FFF3CC" /></g>
            {Array.from({ length: 13 }, (_, i) => { const x = -20 + i * 88, H = 170 + ((i * 97) % 260); return <g key={i}><rect x={x} y={1130 - H} width={84} height={H + 20} fill={mix([22, 28, 58], [104, 128, 152], day)} />{Array.from({ length: 10 }, (_, k) => <rect key={k} x={x + 12 + (k % 2) * 34} y={1150 - H + Math.floor(k / 2) * 44} width={20} height={24} fill={h > 17.5 && (i * 3 + k) % 4 ? "#FFD98A" : "rgba(10,20,40,.3)"} />)}</g>; })}
            <rect x={0} y={1130} width={1080} height={800} fill={mix([14, 18, 36], [92, 104, 116], day)} /><rect x={0} y={1130} width={1080} height={20} fill={mix([40, 48, 78], [170, 178, 184], day)} />
            <Person x={540} y={1146} h={170} walk={q < 1 ? t * 14 : 0} fill={mix([92, 108, 160], [24, 34, 60], day)} />
          </Svg>
          <Label x={540} y={640} size={190}>{Math.floor(h)}<span style={{ opacity: 0.8 }}>:</span>{String(m).padStart(2, "0")}</Label>
        </AbsoluteFill>
      ) : null}
      {z > 0 ? <AbsoluteFill style={{ opacity: z }}><Road t={t} drunk={0.42} /></AbsoluteFill> : null}
      <Svg o={lab}><Beer x={250} y={545} s={0.95} k={0.5 * smooth(t, d + 0.6, d + 1.8)} t={t} /></Svg>
      <Label x={385} y={490} o={lab} size={40} align="left">血中アルコール</Label>
      <Label x={385} y={580} o={lab} size={104} color={GOLD} align="left">0.05%<span style={{ fontSize: 48, color: "#fff" }}> なみ</span></Label>
    </AbsoluteFill>
  );
};

/** 24時間：飲酒運転と同じ危険。 */
const H24: React.FC<P> = ({ scene, t }) => {
  const b = cueAt(scene, "bac"), d = cueAt(scene, "danger");
  const lab = smooth(t, b + 0.3, b + 0.7), on = smooth(t, d, d + 1.0);
  const v = lerp(0.05, 0.1, smooth(t, b + 0.6, b + 2.4));
  return (
    <AbsoluteFill>
      <Road t={t + 9} drunk={0.95} on={on} />
      <AbsoluteFill style={{ background: "#FF2A1A", opacity: on * (0.13 + 0.12 * Math.sin(t * 12)) }} />
      <Svg o={lab}><Beer x={250} y={545} s={0.95} k={lerp(0.5, 1, smooth(t, b + 0.6, b + 2.4))} t={t} /></Svg>
      <Label x={385} y={490} o={lab} size={40} align="left">血中アルコール</Label>
      <Label x={385} y={580} o={lab} size={104} color={v > 0.08 ? "#FF7A5A" : GOLD} align="left">{v.toFixed(2)}%<span style={{ fontSize: 48, color: "#fff" }}> なみ</span></Label>
      <Svg o={on}><g transform={`translate(860 780) scale(${0.9 + 0.08 * Math.sin(t * 12)})`}><path d="M 0 -92 L 104 84 L -104 84 Z" fill="#FFC21A" stroke="#1B1508" strokeWidth={12} strokeLinejoin="round" /><rect x={-10} y={-34} width={20} height={66} rx={8} fill="#1B1508" /><circle cy={56} r={12} fill="#1B1508" /></g></Svg>
    </AbsoluteFill>
  );
};

const BRAIN = "M 236 640 C 190 500 290 372 430 368 C 510 300 690 304 752 380 C 868 392 934 490 902 606 C 940 690 886 782 792 788 C 742 836 676 836 640 812 L 632 900 Q 604 926 574 900 L 566 806 C 470 836 392 802 372 758 C 296 764 236 714 236 640 Z";
const GYRI = ["M 300 560 C 350 500 400 540 390 600 C 384 650 440 660 470 620", "M 420 400 C 410 460 470 470 500 440 C 540 400 590 440 570 490", "M 640 350 C 610 400 660 430 700 410 C 760 390 790 440 760 480", "M 520 560 C 560 520 620 540 610 600 C 600 650 660 670 700 640", "M 780 520 C 820 540 830 600 790 620 C 750 640 760 690 800 700", "M 330 690 C 380 660 430 700 480 700 C 530 700 540 750 590 740", "M 660 530 C 700 500 740 530 730 570", "M 262 640 C 300 620 330 640 340 670", "M 470 500 C 440 510 430 540 450 560"];
/** 脳。lit: 灯っている割合、wash: 洗い流しの進み具合。 */
const Brain: React.FC<{ t: number; lit: number; wash?: number; dirt?: number; y?: number; s?: number }> = ({ t, lit, wash = 0, dirt = 0, y = 0, s = 1 }) => {
  const { ns, es, ds } = useMemo(() => {
    const R = rand(77);
    const p: number[][] = [];
    while (p.length < 62) { const a = R() * 2 - 1, b = R() * 2 - 1; if (a * a + b * b < 0.92 && p.every(([x, w]) => (x - 565 - a * 305) ** 2 + (w - 580 - b * 205) ** 2 > 1500)) p.push([565 + a * 305, 580 + b * 205, R(), R() * 6]); }
    const e: number[][] = [];
    p.forEach((u, i) => p.forEach((v, j) => { if (j > i && (u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2 < 8600) e.push([i, j]); }));
    return { ns: p, es: e, ds: Array.from({ length: 80 }, () => { const a = R() * 6.28, r = Math.sqrt(R()); return [565 + Math.cos(a) * r * 300, 580 + Math.sin(a) * r * 195, R(), 6 + R() * 11]; }) };
  }, []);
  const on = (i: number) => clamp01((lit - ns[i][2] * 0.92) * 8 + 0.0);
  return (
    <g transform={`translate(${540 - 565 * s} ${y}) scale(${s})`}>
      <defs><clipPath id="br"><path d={BRAIN} /></clipPath></defs>
      <path d={BRAIN} fill={mix([72, 58, 92], [232, 150, 158], 0.2 + 0.8 * Math.max(lit, wash))} stroke={mix([48, 38, 70], [172, 88, 108], 0.2 + 0.8 * Math.max(lit, wash))} strokeWidth={12} strokeLinejoin="round" />
      <g clipPath="url(#br)">
        <g stroke={mix([48, 38, 70], [190, 102, 120], 0.2 + 0.8 * Math.max(lit, wash))} strokeWidth={13} fill="none" strokeLinecap="round">{GYRI.map((d) => <path key={d} d={d} />)}</g>
        {wash > 0 ? Array.from({ length: 11 }, (_, i) => { const yy = 360 + i * 46; return <path key={i} d={`M 180 ${yy} ${Array.from({ length: 17 }, (_, j) => `Q ${204 + j * 48} ${yy + (j % 2 ? 26 : -26) * Math.sin(t * 0.8 + i)} ${228 + j * 48} ${yy}`).join(" ")}`} stroke={i % 2 ? "#6FE3FF" : "#D2F8FF"} strokeWidth={15} strokeDasharray="120 74" strokeDashoffset={-t * 330 - i * 60} fill="none" opacity={0.62 * wash} strokeLinecap="round" />; }) : null}
        {dirt > 0 ? ds.map(([x, yy, k, r], i) => { const q = clamp01((wash * 1.9 - k * 0.9)); return q < 1 ? <circle key={i} cx={x + q * q * 720} cy={yy + Math.sin(q * 9 + i) * 20} r={r} fill={i % 3 ? "#5A4A2E" : "#7A6A34"} opacity={dirt * 0.92} /> : null; }) : null}
      </g>
      {lit > 0 ? <g>{es.map(([a, b], i) => { const k = Math.min(on(a), on(b)); return k > 0 ? <line key={i} x1={ns[a][0]} y1={ns[a][1]} x2={ns[b][0]} y2={ns[b][1]} stroke="#FFF0B8" strokeWidth={3} opacity={k * (0.25 + 0.3 * Math.sin(t * 5 + i))} /> : null; })}{ns.map(([x, yy, , p], i) => <g key={i} opacity={on(i)}><circle cx={x} cy={yy} r={21} fill="#FFD76A" opacity={0.22 + 0.14 * Math.sin(t * 4 + p)} /><circle cx={x} cy={yy} r={8} fill="#FFF7D8" /></g>)}</g> : null}
    </g>
  );
};

/** 2日目：脳が勝手に眠り始める → マイクロスリープ → 目を開けたまま。 */
const Day2: React.FC<P> = ({ scene, t }) => {
  const o = cueAt(scene, "off"), m = cueAt(scene, "micro"), e = cueAt(scene, "open");
  const a = smooth(t, m - 0.4, m), b = smooth(t, e - 0.35, e + 0.05);
  const flick = 1 - 0.82 * smooth(t, o + 0.3, o + 2.2);
  // まぶた：ゆっくり落ちて、一瞬まっくら、はっと開く
  const u = t - m;
  const lid = Math.max(0.12 * Math.max(0, Math.sin(u * 5)), smooth(u, 0.35, 0.95) * (1 - smooth(u, 1.75, 1.9)));
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#0B0F26, #1B1838 60%, #0A0A18)" }}>
      {a < 1 ? <Svg><Brain t={t} lit={flick} y={205} s={1.06} /></Svg> : null}
      {a > 0 && b < 1 ? (
        <AbsoluteFill style={{ opacity: a }}>
          <AbsoluteFill style={{ background: "linear-gradient(#CBD5DD 0, #EDEBE2 55%, #B98F64 55.2%, #8E6744)", filter: `blur(${1 + lid * 14}px)` }}>
            <Svg>
              <rect x={90} y={400} width={900} height={440} rx={14} fill="#F9FBFC" stroke="#8E9AA6" strokeWidth={14} />
              {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={170 + i * 150} y={760 - [120, 180, 150, 240, 290][i]} width={92} height={[120, 180, 150, 240, 290][i]} fill={["#7FA6D6", "#6E93C8", "#7FA6D6", "#5C82BC", "#E5573F"][i]} />)}<path d="M 150 762 H 930" stroke="#55606C" strokeWidth={7} />
              <Person x={880} y={1080} h={520} fill="#46536B" />
              <path d="M 300 1290 L 330 1010 H 750 L 780 1290 Z" fill="#39424F" /><path d="M 352 1262 L 372 1036 H 708 L 728 1262 Z" fill="#A9D4EE" /><rect x={250} y={1288} width={580} height={34} rx={12} fill="#59636F" />
              <path d="M 880 1190 h 96 v 80 q 0 34 -34 34 h -28 q -34 0 -34 -34 Z" fill="#fff" /><path d="M 976 1210 q 42 0 42 34 q 0 34 -42 32" stroke="#fff" strokeWidth={13} fill="none" />
            </Svg>
          </AbsoluteFill>
          <Svg><path d={`M -10 -10 H 1090 V ${lerp(-260, 990, lid)} Q 540 ${lerp(-60, 1190, lid)} -10 ${lerp(-260, 990, lid)} Z`} fill="#05060C" /><path d={`M -10 1930 H 1090 V ${lerp(2180, 960, lid)} Q 540 ${lerp(1990, 1130, lid)} -10 ${lerp(2180, 960, lid)} Z`} fill="#05060C" /></Svg>
          <Label x={540} y={820} o={smooth(u, 0.8, 1.0) * (1 - smooth(u, 1.7, 1.85))} size={96} color="#BFD6FF">意識 0%</Label>
        </AbsoluteFill>
      ) : null}
      {b > 0 ? <AbsoluteFill style={{ opacity: b, background: "linear-gradient(#141A3A, #2A2750 60%, #0E0E20)" }}>
        <Svg><path d="M 250 1930 Q 250 1290 430 1250 L 650 1250 Q 830 1290 830 1930 Z" fill="#4A6BA8" /><rect x={475} y={1130} width={130} height={150} fill="#CDB9A6" /><Face x={540} y={880} s={2.05} open={0.98} red={0.75} tilt={Math.sin(t * 1.4) * 4} /></Svg>
        <Zzz x={800} y={760} t={t} o={b} />
      </AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

/** 3日目：幻覚。壁がゆがみ、人影が立ち、時計が溶ける。 */
const Day3: React.FC<P> = ({ scene, t }) => {
  const g = cueAt(scene, "ghost"), m = cueAt(scene, "melt");
  const w = 0.25 + 0.75 * smooth(t, m - 0.5, m + 1.2), k = smooth(t, m, m + 2.6);
  const wx = (x: number, y: number) => x + Math.sin(y * 0.009 + t * 1.7 + x * 0.004) * 42 * w;
  const wy = (x: number, y: number) => y + Math.cos(x * 0.008 + t * 1.3) * 26 * w;
  const col = (x: number) => Array.from({ length: 29 }, (_, i) => `${i ? "L" : "M"} ${wx(x, i * 48 - 40).toFixed(1)} ${i * 48 - 40}`).join(" ");
  const ghosts = [[205, 1175, 520, 0], [890, 1185, 600, 0.75], [368, 1200, 330, 1.35]];
  return (
    <AbsoluteFill style={{ background: "#1A1430" }}>
      <Svg>
        <rect width={1080} height={1300} fill="#3A2A55" />
        {Array.from({ length: 15 }, (_, i) => <path key={i} d={col(-60 + i * 88)} stroke="#4C3870" strokeWidth={40} fill="none" />)}
        {Array.from({ length: 84 }, (_, i) => { const x0 = 28 + (i % 12) * 92, y0 = 60 + Math.floor(i / 12) * 160 + (i % 2) * 80; const x = wx(x0, y0), y = wy(x0, y0), e = clamp01((t - m - ((i * 7) % 10) * 0.12) * 3); return <g key={i} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy={-14} rx={8} ry={14} fill="#A77BC0" opacity={0.75} transform={`rotate(${a + t * 30 * w})`} />)}<circle r={7} fill="#F0CB72" />{(i * 7) % 5 === 0 && e > 0 ? <g><ellipse rx={30 * e} ry={19 * e} fill="#F7F3EA" /><circle cx={Math.sin(t * 2 + i) * 9} r={11 * e} fill="#7A1F2B" /><circle cx={Math.sin(t * 2 + i) * 9} r={5 * e} fill="#120810" /></g> : null}</g>; })}
        <path d={`M -20 1930 L -20 1170 ${Array.from({ length: 24 }, (_, i) => `L ${i * 48} ${wy(i * 48, 1170)}`).join(" ")} L 1100 1930 Z`} fill="#241A33" />
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${540 + (i - 4) * 90} 1180 L ${540 + (i - 4) * 420} 1930`} stroke="#35264A" strokeWidth={7} />)}
        {/* 溶ける時計 */}
        <g transform={`translate(540 ${640 + k * 60})`}>
          <path d={`M -150 0 C -150 -200 150 -200 150 0 C ${150 + k * 20} ${90 + k * 200} ${96} ${110 + k * 330} ${62} ${128 + k * 150} C 30 ${150 + k * 40} 20 ${150 + k * 420} -20 ${150 + k * 400} C ${-60} ${150 + k * 360} -50 ${150 + k * 90} -84 ${126 + k * 120} C -130 ${100 + k * 200} -150 90 -150 0 Z`} fill="#F3E7CC" stroke="#C48A3C" strokeWidth={17} strokeLinejoin="round" />
          {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, x = Math.sin(a) * 112, y = -Math.cos(a) * 112; return <circle key={i} cx={x} cy={y + (y > 0 ? k * 150 * (1 - Math.abs(x) / 150) : 0)} r={9} fill="#4A3340" />; })}
          <path d={`M 0 0 Q ${40 + k * 26} ${-20 + k * 40} ${Math.sin(t * 5) * 80} ${-80 + k * 130}`} stroke="#4A3340" strokeWidth={11} fill="none" strokeLinecap="round" /><path d={`M 0 0 Q -30 ${k * 30} ${Math.cos(-t * 3) * 56} ${20 + k * 70}`} stroke="#4A3340" strokeWidth={15} fill="none" strokeLinecap="round" />
        </g>
        {/* 人影 */}
        {ghosts.map(([x, y, h, d], i) => { const o = smooth(t, g + 0.35 + d, g + 0.95 + d) * (0.86 + 0.14 * Math.sin(t * 13 + i * 2)); const s = h / 140, sx = x + Math.sin(t * 0.9 + i) * 14; return o > 0 ? <g key={i} opacity={o} transform={`translate(${sx} ${y}) scale(${s}) translate(${-sx} ${-y})`}><g style={{ filter: "blur(1.6px)" }}><Person x={sx} y={y} h={140} fill="#07040E" /></g><circle cx={sx - 5} cy={y - 126} r={2.3} fill="#FFECEC" /><circle cx={sx + 5} cy={y - 126} r={2.3} fill="#FFECEC" /></g> : null; })}
      </Svg>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 720px 980px at 540px 800px, transparent 45%, rgba(4,0,12,.82) 100%)" }} />
    </AbsoluteFill>
  );
};

/** 11日目：264時間の記録。 */
const Day11: React.FC<P> = ({ scene, t }) => {
  const r = cueAt(scene, "rec"), a = cueAt(scene, "angry"), s = cueAt(scene, "stop");
  const h = Math.floor(264 * smooth(t, 0.2, r + 0.25));
  const hit = t > r + 0.25 ? Math.exp(-(t - r - 0.25) * 4) : 0;
  const ang = smooth(t, a, a + 0.5) * (1 - smooth(t, s, s + 0.4));
  const st = ease(t, s + 0.85, 0.16);
  const tired = clamp01(h / 264);
  const jit = ang * Math.sin(t * 46) * 6;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#3A2C22, #5A4330 55%, #241A14)" }}>
      <Svg>
        {Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 96 - 10} y={0} width={46} height={1180} fill="#000" opacity={0.08} />)}
        {/* 11日分のカレンダー */}
        {Array.from({ length: 11 }, (_, i) => { const x = 114 + (i % 6) * 144 + (i > 5 ? 72 : 0), y = 700 + Math.floor(i / 6) * 118, on = h >= (i + 1) * 24; return <g key={i}><rect x={x} y={y} width={124} height={98} rx={10} fill="#F4EAD2" /><rect x={x} y={y} width={124} height={25} rx={10} fill="#A8452F" />{on ? <path d={`M ${x + 34} ${y + 40} l 56 46 m 0 -46 l -56 46`} stroke="#D9372F" strokeWidth={11} strokeLinecap="round" /> : <circle cx={x + 62} cy={y + 62} r={9} fill="#C9B894" />}</g>; })}
        <g transform={`translate(${jit} ${tired * 14})`}>
          <path d="M 330 1930 Q 330 1330 440 1296 L 640 1296 Q 750 1330 750 1930 Z" fill="#B9473A" /><path d="M 500 1296 h 80 l -40 70 Z" fill="#F4EAD2" /><rect x={496} y={1210} width={88} height={104} fill="#CDB9A6" />
          <Face x={540} y={1090} s={1.02} open={lerp(1, 0.55, tired) + ang * 0.45} red={tired} tilt={Math.sin(t * 1.3) * 7 * tired} look={Math.sin(t * 1.1) * 0.5} />
          {ang > 0 ? <g opacity={ang}><g stroke="#E5382F" strokeWidth={13} fill="none" strokeLinecap="round" transform="translate(700 960)"><path d="M -34 -10 Q -8 -8 -10 -34 M 10 -34 Q 8 -8 34 -10 M 34 10 Q 8 8 10 34 M -10 34 Q -8 8 -34 10" /></g>{["?", "?"].map((q, i) => <text key={i} x={300 + i * -70} y={1010 + i * 90 + Math.sin(t * 4 + i) * 12} fontSize={110} fontWeight={900} fill="#FFE2A0" fontFamily="Noto Sans JP">{q}</text>)}</g> : null}
        </g>
      </Svg>
      <div style={{ transform: `scale(${1 + hit * 0.22})`, transformOrigin: "540px 540px" }}><Label x={540} y={540} size={210} color={GOLD}>{h}<span style={{ fontSize: 90, color: "#fff" }}>時間</span></Label></div>
      <AbsoluteFill style={{ background: "#fff", opacity: hit * 0.35 }} />
      {st > 0 ? <div style={{ position: "absolute", left: 140, top: 695, width: 800, height: 230, transform: `rotate(-9deg) scale(${2 - st})`, opacity: st, border: "16px solid #E5382F", borderRadius: 26, background: "rgba(255,246,236,.94)", color: "#E5382F", fontFamily: '"Noto Sans JP"', fontWeight: 900, fontSize: 128, display: "flex", alignItems: "center", justifyContent: "center", letterSpacing: ".08em", boxSizing: "border-box" }}>受付終了</div> : null}
    </AbsoluteFill>
  );
};

/** 眠っている間に：脳の大掃除。 */
const Clean: React.FC<P> = ({ scene, t, dur }) => {
  const w = cueAt(scene, "wash");
  const k = smooth(t, w + 0.9, dur - 0.6);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#0A1636, #143A66 60%, #081226)" }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 540px 830px, rgba(110,220,255,.34), transparent 620px)", opacity: 0.4 + 0.6 * k }} />
      <Svg><Flakes n={60} t={t} vx={260} vy={-30} color="#9FE9FF" r={6} seed={4} o={0.5 * k} /><Brain t={t} lit={0} wash={Math.max(0.001, k)} dirt={1} y={205} s={1.1} />
        {k > 0.75 ? [[250, 560], [840, 520], [900, 900], [330, 1010], [640, 470]].map(([x, y], i) => { const q = Math.max(0, Math.sin(t * 4 + i * 1.7)) * clamp01((k - 0.75) * 5); return <path key={x} d={`M ${x} ${y - 46 * q} L ${x + 9 * q} ${y - 9 * q} L ${x + 46 * q} ${y} L ${x + 9 * q} ${y + 9 * q} L ${x} ${y + 46 * q} L ${x - 9 * q} ${y + 9 * q} L ${x - 46 * q} ${y} L ${x - 9 * q} ${y - 9 * q} Z`} fill="#fff" />; }) : null}
      </Svg>
      <Zzz x={800} y={620} t={t} o={0.9} />
    </AbsoluteFill>
  );
};

/** 現実：14時間ぐっすり → 睡眠がいちばん短い国は日本。 */
const Return: React.FC<P> = ({ scene, t }) => {
  const s = cueAt(scene, "sleep"), b = cueAt(scene, "bars"), j = cueAt(scene, "japan");
  const z = smooth(t, b - 0.4, b + 0.1), jp = ease(t, j - 0.05, 0.25);
  const h = Math.floor(14 * smooth(t, s + 1.2, s + 3.4));
  const day = 0.5 - 0.5 * Math.cos(clamp01((t - s - 1.2) / 2.4) * Math.PI);
  const rows: [string, number, string][] = [["南アフリカ", 553, "9時間13分"], ["中国", 542, "9時間2分"], ["韓国", 471, "7時間51分"], [jp > 0.3 ? "日本" : "？？？", 442, "7時間22分"]];
  return (
    <AbsoluteFill>
      {z < 1 ? <><Bedroom t={t} day={day * 0.8} ang={t * 260} moonY={560 + 260 * day} sunY={900 - 330 * day}><Face x={540} y={1022} open={0} smile={1} shade={0.3 * (1 - day)} /></Bedroom><Zzz x={680} y={880} t={t} o={1 - z} /><div style={{ position: "absolute", left: 270, top: 392, width: 540, height: 190, borderRadius: 40, background: "rgba(8,14,36,.8)", opacity: smooth(t, s + 1.1, s + 1.5) * (1 - z) }} /><Label x={540} y={485} o={smooth(t, s + 1.1, s + 1.5) * (1 - z)} size={150} color={GOLD}>{h}<span style={{ fontSize: 76, color: "#fff" }}>時間</span></Label></> : null}
      {z > 0 ? (
        <AbsoluteFill style={{ opacity: z, background: "linear-gradient(#0C1330, #1D2450 60%, #0B1024)" }}>
          <Label x={540} y={455} size={46} color="#C7D3EE">1日の平均睡眠時間</Label>
          <Svg>
            {rows.map(([, m], i) => { const y = 560 + i * 180, w = (m / 553) * 860 * smooth(t, b + 0.1 + i * 0.22, b + 0.9 + i * 0.22); const me = i === 3; return <g key={i}><rect x={110} y={y + 34} width={860} height={62} rx={14} fill="#fff" opacity={0.07} /><rect x={110} y={y + 34} width={w} height={62} rx={14} fill={me ? mix([110, 128, 176], [255, 201, 77], jp) : "#6E86BE"} />{me && jp > 0 ? <rect x={92} y={y - 36} width={896} height={150} rx={22} fill="none" stroke={GOLD} strokeWidth={8} opacity={jp} transform={`scale(${1.12 - 0.12 * jp})`} style={{ transformOrigin: "540px 1140px" }} /> : null}</g>; })}
          </Svg>
          {rows.map(([n, , v], i) => <div key={i}><Label x={i === 3 ? 124 : 110} y={562 + i * 180} size={i === 3 ? 56 : 46} align="left" color={i === 3 && jp > 0.3 ? GOLD : "#fff"}>{n}</Label><Label x={i === 3 ? 956 : 970} y={562 + i * 180} size={i === 3 ? 56 : 46} align="right" o={smooth(t, b + 0.6 + i * 0.22, b + 0.9 + i * 0.22)}>{v}</Label></div>)}
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

/** 締め：ランプを消して、おやすみ。 */
const End: React.FC<P> = ({ scene, t }) => {
  const o = cueAt(scene, "off") + 0.5;
  const lamp = t < o ? 1 : Math.exp(-(t - o) * 7);
  const op = 1 - smooth(t, o - 0.7, o + 0.5);
  return (
    <AbsoluteFill>
      <Bedroom t={t} day={0} lamp={lamp} ang={330 * 12 + t * 2} moonY={545}><Face x={540} y={1022} open={op * (0.62 - 0.5 * Math.max(0, Math.sin(t * 2.2)) ** 6)} smile={1} shade={0.36 * (1 - lamp)} /></Bedroom>
      <Zzz x={680} y={880} t={t} o={smooth(t, o + 0.5, o + 1.2)} />
    </AbsoluteFill>
  );
};

export const sleepViews: Views = { hook: Hook, h17: H17, h24: H24, day2: Day2, day3: Day3, day11: Day11, clean: Clean, return: Return, end: End };
