import { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { Views } from "../Short";
import { City, clamp01, Flakes, Grass, Hills, mix, Person, Sky, Svg, Tree } from "../kit";
import { Space, toPx } from "../moon/globe";
import { GOLD, Label } from "../moon/hud";
import { Arrow } from "../props";
import { Glow } from "../sun/scenes";
import { cueAt, lerp, rand, smooth, type P } from "../util";

type D = { x: number; y: number; s?: number; w?: number; c?: string; d?: string; flip?: boolean; o?: number };
/** ティラノサウルス（右向き、足元が原点、高さ約380）。jaw: 口の開き。 */
export const Rex: React.FC<D & { jaw?: number; eye?: string }> = ({ x, y, s = 1, w = 0, c = "#5E7044", d = "#465434", flip, o = 1, jaw = 0, eye = "#F5D14A" }) => {
  const leg = (ph: number, col: string, dx: number) => { const a = Math.sin(w + ph) * 26; return <path d={`M ${-66 + dx} -190 Q ${-70 + dx} -90 ${-8 + dx + a * 0.4} -84 L ${-34 + dx + a * 0.7} -36 L ${-24 + dx + a} -16 L ${-26 + dx + a} 0 L ${46 + dx + a} 0 Q ${44 + dx + a} -18 ${10 + dx + a} -22 L ${2 + dx + a * 0.7} -40 L ${40 + dx + a * 0.4} -96 Q ${66 + dx} -150 ${40 + dx} -200 Z`} fill={col} />; };
  const b = Math.abs(Math.sin(w)) * -7;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} opacity={o}>
      {leg(Math.PI, d, 26)}
      <g transform={`translate(0 ${b})`}>
        <path d="M -400 -214 Q -240 -226 -130 -246 Q -40 -276 50 -262 Q 96 -262 118 -310 Q 128 -372 186 -380 Q 240 -384 270 -358 L 318 -338 Q 330 -322 316 -308 L 226 -300 L 190 -286 Q 180 -240 150 -200 Q 120 -140 40 -130 Q -40 -122 -100 -156 Q -200 -196 -400 -214 Z" fill={c} />
        <g transform={`rotate(${jaw * 24} 186 -298)`}><path d="M 184 -302 L 226 -296 L 304 -296 Q 306 -276 284 -270 L 206 -262 Q 176 -262 166 -282 Z" fill={c} /><path d="M 212 -296 l 7 -11 l 7 11 l 10 -11 l 7 11 l 10 -11 l 7 11 l 10 -11 l 7 11" fill="#F7F2E0" /></g>
        <path d="M 214 -300 l 7 13 l 7 -13 l 9 13 l 7 -13 l 9 13 l 7 -13 l 9 13 l 7 -13 l 9 13 l 7 -13" fill="#F7F2E0" />
        <path d="M -330 -208 Q -180 -190 -90 -152 Q -20 -124 50 -132 Q 118 -140 148 -196 Q 90 -166 20 -166 Q -100 -176 -330 -208 Z" fill={d} opacity={0.6} />
        {[-250, -190, -130, -70, -10, 44].map((a, i) => <path key={a} d={`M ${a} ${-226 - i * 9} l 20 46 l 16 -50 Z`} fill={d} opacity={0.55} />)}
        <path d="M 122 -196 Q 150 -178 168 -186 L 176 -166 M 168 -186 L 184 -178" stroke={d} strokeWidth={13} fill="none" strokeLinecap="round" />
        <circle cx={208} cy={-346} r={10} fill={eye} /><circle cx={211} cy={-346} r={4.5} fill="#0D0B08" /><path d="M 192 -362 L 226 -358" stroke={d} strokeWidth={9} strokeLinecap="round" />
      </g>
      {leg(0, c, 0)}
    </g>
  );
};
/** 首の長い恐竜（右向き、高さ約620）。 */
export const Sauro: React.FC<D> = ({ x, y, s = 1, w = 0, c = "#7C8A9A", d = "#5E6B7A", flip, o = 1 }) => {
  const leg = (lx: number, ph: number, col: string) => { const a = Math.sin(w + ph) * 16; return <path d={`M ${lx - 34} -190 L ${lx - 26 + a} 0 H ${lx + 26 + a} L ${lx + 36} -190 Z`} fill={col} />; };
  const n = Math.sin(w * 0.5) * 12;
  return <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} opacity={o}>{leg(-94, 3.1, d)}{leg(124, 0, d)}<path d={`M -560 -150 Q -330 -170 -190 -270 Q -60 -340 90 -300 Q 180 -300 230 -430 Q 270 -560 ${330 + n} -606 Q ${360 + n} -634 ${410 + n} -616 Q ${450 + n} -606 ${444 + n} -588 Q ${430 + n} -572 ${372 + n} -572 Q 320 -500 290 -390 Q 256 -230 170 -160 Q 20 -110 -140 -146 Q -300 -190 -560 -150 Z`} fill={c} /><path d="M -300 -176 Q -140 -150 20 -148 Q 120 -150 190 -206 Q 150 -140 20 -126 Q -140 -130 -300 -176 Z" fill={d} opacity={0.6} /><circle cx={382 + n} cy={-602} r={7} fill="#14100C" />{leg(-146, 0, c)}{leg(76, 3.1, c)}</g>;
};
/** 羽毛の恐竜（トロオドン風、高さ約300）。 */
const Troo: React.FC<D & { fluff?: number; brain?: number; arm?: number }> = ({ x, y, s = 1, w = 0, c = "#C98A4A", d = "#7A4A28", flip, o = 1, fluff = 1, brain = 0, arm = 0 }) => {
  const leg = (ph: number, col: string, dx: number) => { const a = Math.sin(w + ph) * 24; return <path d={`M ${-44 + dx} -140 Q ${-30 + dx} -80 ${14 + dx + a * 0.4} -78 L ${-14 + dx + a * 0.8} -10 L ${34 + dx + a} -6`} stroke={col} strokeWidth={17} fill="none" strokeLinecap="round" strokeLinejoin="round" />; };
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} opacity={o}>
      {leg(Math.PI, d, 22)}
      <g transform={`translate(0 ${Math.abs(Math.sin(w)) * -5})`}>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <ellipse key={i} cx={-316 + i * 20} cy={-186 + (i % 2) * 7} rx={46} ry={12} fill={i % 2 ? d : "#F1E2C4"} transform={`rotate(${(i - 3) * 9} ${-240} -178)`} opacity={fluff} />)}
        <path d="M -330 -186 Q -180 -196 -90 -210 Q 10 -224 60 -214 Q 92 -230 104 -274 Q 112 -310 156 -312 Q 196 -308 214 -286 L 252 -272 Q 256 -260 240 -256 L 178 -250 Q 160 -200 116 -160 Q 60 -122 -20 -128 Q -100 -138 -330 -170 Z" fill={c} />
        {Array.from({ length: 26 }, (_, i) => { const u = i / 25, px = lerp(-210, 108, u), py = u < 0.8 ? lerp(-202, -218, u) : lerp(-218, -286, (u - 0.8) * 5); return <path key={i} d={`M ${px} ${py + 12} q -26 -12 -40 ${-20 - (i % 3) * 5}`} stroke={i % 2 ? c : d} strokeWidth={9} fill="none" strokeLinecap="round" opacity={fluff} />; })}
        <path d="M -150 -156 Q -20 -108 80 -146 Q 20 -118 -30 -124 Q -100 -132 -150 -156 Z" fill="#F1E2C4" opacity={0.8} />
        <path d="M 116 -300 q -30 -28 -52 -26 M 128 -308 q -18 -34 -40 -40 M 142 -312 q -8 -32 -24 -46" stroke="#D9482B" strokeWidth={10} strokeLinecap="round" fill="none" opacity={fluff} />
        {/* 腕（羽つき） */}
        <g transform={`rotate(${-arm * 46} 76 -178)`}><path d="M 76 -178 L 96 -120 L 146 -128" stroke={d} strokeWidth={15} fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d="M 146 -128 l 22 -10 M 146 -128 l 26 2 M 146 -128 l 18 12" stroke="#2A1A12" strokeWidth={6} strokeLinecap="round" />{[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx={74 + i * 12} cy={-96} rx={9} ry={38} fill={i % 2 ? d : "#F1E2C4"} transform={`rotate(${26 - i * 4} ${84 + i * 12} -124)`} opacity={fluff} />)}</g>
        <circle cx={166} cy={-286} r={15} fill="#F5C93A" /><circle cx={170} cy={-286} r={8} fill="#120C08" /><path d="M 196 -262 L 248 -262" stroke={d} strokeWidth={4} />
        {brain > 0 ? <g opacity={brain}><circle cx={146} cy={-298} r={44} fill="#FFE27A" opacity={0.35} /><path d="M 116 -290 Q 110 -324 142 -326 Q 172 -328 172 -306 Q 160 -284 116 -290 Z" fill="#F59AA8" stroke="#C25A72" strokeWidth={5} /><path d="M 126 -300 q 10 -12 20 0 t 20 -4" stroke="#C25A72" strokeWidth={4} fill="none" /></g> : null}
      </g>
      {leg(0, c, 0)}
    </g>
  );
};
/** ネズミのような哺乳類。 */
const Mouse: React.FC<{ x: number; y: number; s?: number; t: number; c?: string }> = ({ x, y, s = 1, t, c = "#8A6E58" }) => <g transform={`translate(${x} ${y + Math.sin(t * 9) * 2}) scale(${s})`}><path d="M -76 -20 Q -150 0 -170 -50" stroke="#C79A88" strokeWidth={8} fill="none" strokeLinecap="round" /><path d="M -84 0 Q -100 -86 -10 -90 Q 40 -92 66 -62 Q 108 -50 122 -24 Q 104 0 60 0 Z" fill={c} /><circle cx={40} cy={-80} r={20} fill="#D8AE9C" /><circle cx={80} cy={-44} r={7} fill="#120C08" /><circle cx={83} cy={-47} r={2.4} fill="#fff" /><circle cx={122} cy={-26} r={7} fill="#D8706A" /><path d="M 108 -22 L 60 -34 M 108 -18 L 58 -14" stroke="#EADFD2" strokeWidth={2.5} /></g>;

const Meteor: React.FC<{ x: number; y: number; r: number; a: number; len: number; t: number }> = ({ x, y, r, a, len, t }) => (
  <g transform={`translate(${x} ${y}) rotate(${a})`}><path d={`M 0 ${-r} Q ${-len * 0.5} ${-r * 0.9} ${-len} ${Math.sin(t * 20) * 8} Q ${-len * 0.5} ${r * 0.9} 0 ${r} Z`} fill="#FF7A2A" opacity={0.65} /><path d={`M 0 ${-r * 0.7} Q ${-len * 0.4} ${-r * 0.6} ${-len * 0.7} 0 Q ${-len * 0.4} ${r * 0.6} 0 ${r * 0.7} Z`} fill="#FFD46A" opacity={0.9} /><circle r={r} fill="#5A4636" /><circle cx={r * 0.25} r={r * 0.82} fill="#8A6A4E" /><circle cx={r * 0.2} cy={-r * 0.3} r={r * 0.2} fill="#5A4636" /><circle cx={r * 0.5} cy={r * 0.3} r={r * 0.14} fill="#5A4636" /></g>
);

/** 冒頭：見上げる恐竜の頭上を、隕石がそれていく。 */
const Hook: React.FC<P> = ({ scene, t }) => {
  const at = cueAt(scene, "vanish");
  const q = clamp01((t + 0.3) / (at + 1.0)), x = lerp(-200, 1330, q ** 1.3), y = 560 - Math.sin(q * 2.6) * 190 + q * 60;
  const gl = Math.exp(-(((x - 620) / 380) ** 2));
  return (
    <AbsoluteFill>
      <Sky from="#1C1636" to={mix([232, 120, 70], [255, 196, 120], gl)} end={56} stars={0.7} />
      <Glow x={x} y={y} r={420} o={0.7} />
      <Svg>
        <circle cx={790} cy={920} r={96} fill="#FFE3A8" opacity={0.9} />
        <Hills base={1010} far="#8A4A56" near="#5E3448" seed={31} />
        <path d="M 180 1010 L 330 800 L 372 800 L 520 1010 Z" fill="#4A2A3E" /><path d="M 330 800 L 372 800 L 360 830 L 340 826 Z" fill="#FF8A4A" />{Array.from({ length: 8 }, (_, i) => { const p = (i / 8 + t * 0.12) % 1; return <circle key={i} cx={350 + p * 120} cy={790 - p * 260} r={24 + p * 60} fill="#2E1E34" opacity={0.6 * (1 - p)} />; })}
        <path d="M 0 1920 V 1050 Q 320 1010 640 1044 T 1080 1030 V 1920 Z" fill="#1E1420" />
        <Sauro x={870} y={1060} s={0.42} w={t * 1.4} c="#2A1B2C" d="#22151F" flip />
        <Meteor x={x} y={y} r={56} a={lerp(-28, 26, q)} len={620} t={t} />
        <Rex x={330} y={1100} s={1.12} w={t * 0.6} c="#1B1220" d="#140C18" jaw={smooth(t, at - 0.2, at + 0.2)} eye="#FFC25A" />
        <Grass x0={-10} x1={1090} y={1120} h={90} n={90} seed={5} t={t} colors={["#150D18", "#20141F"]} />
      </Svg>
      <AbsoluteFill style={{ background: "#FFE0B0", opacity: t > at - 0.2 ? 0.35 * Math.exp(-(t - at + 0.2) * 4) : 0 }} />
    </AbsoluteFill>
  );
};

/** 6600万年前：隕石の衝突と、4分の3の消滅。 */
const Impact: React.FC<P> = ({ scene, t }) => {
  const g = cueAt(scene, "gone"), hit = 2.0, z = smooth(t, g - 0.4, g);
  const q = clamp01((t + 0.2) / (hit + 0.2)) ** 1.6, [ex, ey] = toPx(-0.2, 0.15);
  const f = Math.max(0, t - hit), ix = ex + 50, iy = ey - 117;
  return (
    <AbsoluteFill style={{ transform: f > 0 && z < 1 ? `translate(${Math.sin(t * 80) * 16 * Math.exp(-f * 2)}px, ${Math.cos(t * 66) * 16 * Math.exp(-f * 2)}px)` : undefined }}>
      {z < 1 ? <AbsoluteFill><Sky from="#02040B" to="#070B18" stars={1} milky={0.3} />
        <Space earth={{ pos: [-0.2, 0.15, 0], r: 1.85, spin: t * 0.01, sun: [0.2, 0.5, 0.8], hot: 0.55 * smooth(f, 0.2, 1.6) }} />
        {f > 0 ? <Glow x={ix} y={iy} r={300 + 330 * (1 - Math.exp(-f * 3))} o={Math.exp(-f * 0.35)} /> : null}
        <Svg>
          {f <= 0 ? <Meteor x={lerp(1200, ix, q)} y={lerp(330, iy, q)} r={lerp(62, 20, q)} a={150} len={lerp(560, 200, q)} t={t} /> : <>
            <circle cx={ix} cy={iy} r={40 + f * 300} fill="none" stroke="#FFD9A0" strokeWidth={26 * Math.exp(-f * 1.2)} opacity={Math.exp(-f * 1.1)} /><circle cx={ix} cy={iy} r={90 + 70 * (1 - Math.exp(-f * 4))} fill="#FFF3D0" opacity={0.95 * Math.exp(-f * 0.6)} />
            {Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, v = 260 + ((i * 97) % 380); return <circle key={i} cx={ix + Math.cos(a) * v * f} cy={iy + Math.sin(a) * v * f - 50 * f} r={11 * Math.exp(-f * 0.7)} fill={i % 2 ? "#FFC25A" : "#FF7A2A"} opacity={Math.exp(-f * 0.9)} />; })}</>}
        </Svg><AbsoluteFill style={{ background: "#fff", opacity: f > 0 ? Math.exp(-f * 3) : 0 }} /></AbsoluteFill> : null}
      {z > 0 ? <AbsoluteFill style={{ opacity: z }}><Sky from="#1A1210" to="#6E3A22" /><Svg>
        <Hills base={1100} far="#4A2A1E" near="#36201A" seed={13} /><path d="M 0 1920 V 1130 Q 400 1100 1080 1140 V 1920 Z" fill="#1A100C" />
        {Array.from({ length: 12 }, (_, i) => { const k = i % 4 !== 3 ? 1 - 0.9 * smooth(t, g + 0.5 + (i % 4) * 0.25, g + 1.2 + (i % 4) * 0.25) : 1, x = 150 + (i % 4) * 262, y = 830 + Math.floor(i / 4) * 200; const c = { x, y, w: 0, c: k < 0.99 ? "#8A6A56" : "#E8C08A", d: k < 0.99 ? "#6E5242" : "#B88E5E", o: k }; return [<Rex key={i} {...c} s={0.34} />, <Sauro key={i} {...c} s={0.24} />, <Troo key={i} {...c} s={0.42} />, <Mouse key={i} x={x} y={y} s={0.75} t={0} c="#E8C08A" />][i % 4]; })}
        <Flakes n={130} t={t} vx={-60} vy={150} color="#B9A79A" r={7} seed={4} o={0.8} />
      </Svg><Label x={540} y={500} o={smooth(t, g + 0.3, g + 0.7)} size={150} color={GOLD}>約4分の3<span style={{ fontSize: 74, color: "#fff" }}> 絶滅</span></Label></AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

/** 数分の差：浅い海の硫黄 → 地球の自転で、深い海へ。 */
const Minutes: React.FC<P> = ({ scene, t }) => {
  const s = cueAt(scene, "shift"), e = cueAt(scene, "sea");
  const z = smooth(t, s - 0.4, s), d = smooth(t, e - 0.4, e + 0.05);
  const hit = 1.0, f = Math.max(0, t - hit), hit2 = e + 1.0, f2 = Math.max(0, t - hit2);
  const Sea: React.FC<{ depth: number; f: number; m: number; big: number }> = ({ depth, f: k, m, big }) => {
    const top = 760, floor = top + depth;
    return <Svg>
      <path d={`M -20 ${floor + 90} V ${top} ${Array.from({ length: 29 }, (_, i) => { const x = i * 40 - 20, w = Math.exp(-(((x - 540) / 150) ** 2)); return `L ${x} ${top + Math.sin(i * 0.8 + t * 4) * 7 + (k > 0 ? w * 150 * Math.exp(-k * 1.6) * big : 0) - (k > 0 ? Math.exp(-(((Math.abs(x - 540) - k * 260) / 70) ** 2)) * 70 * Math.exp(-k) : 0)}`; }).join(" ")} V ${floor + 90} Z`} fill={depth > 300 ? "#12497C" : "#3FA6C8"} opacity={0.88} />
      <path d={`M -20 1930 V ${floor} Q 300 ${floor - 20} 540 ${floor + (k > 0 ? big * 60 : 0)} T 1100 ${floor} V 1930 Z`} fill="#B98E5A" /><path d={`M -20 1930 V ${floor + 60} Q 540 ${floor + 40 + (k > 0 ? big * 70 : 0)} 1100 ${floor + 60} V 1930 Z`} fill="#D9C25A" opacity={big > 0.5 ? 1 : 0.25} /><path d={`M -20 1930 V ${floor + 170} H 1100 V 1930 Z`} fill="#7E5A3A" />
      {k <= 0 ? <Meteor x={lerp(1000, 545, m)} y={lerp(250, 740, m)} r={46} a={133} len={430} t={t} /> : <>
        <ellipse cx={540} cy={top} rx={160 * (1 - Math.exp(-k * 5))} ry={120 * (1 - Math.exp(-k * 5))} fill="#FFE2A0" opacity={Math.exp(-k * 1.6)} />
        {Array.from({ length: big > 0.5 ? 40 : 22 }, (_, i) => { const p = clamp01(k / 2.6 - (i % 8) * 0.03), a = (i * 0.618) % 1 - 0.5, b = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, h = big > 0.5 ? 560 : 330; return <circle key={i} cx={540 + a * p * (big > 0.5 ? 1300 : 560)} cy={top - Math.sqrt(p) * h * (0.25 + b * 0.85) + (big > 0.5 ? 0 : p * p * 260)} r={(big > 0.5 ? 34 : 13) + p * (big > 0.5 ? 110 : 18)} fill={big > 0.5 ? ["#8E7A3A", "#B9A24A", "#5E4E34"][i % 3] : "#DFF3FA"} opacity={big > 0.5 ? 0.62 * clamp01(p * 6) : 0.85 * (1 - p)} />; })}</>}
    </Svg>;
  };
  const spin = smooth(t, s + 0.3, s + 3.0), [ex, ey] = toPx(0, 0.3);
  const dark = smooth(f, 0.8, 3.0);
  return (
    <AbsoluteFill>
      {z < 1 ? <AbsoluteFill><Sky from={mix([70, 150, 214], [40, 32, 24], dark)} to={mix([206, 232, 240], [128, 100, 60], dark)} /><Glow x={210} y={520} r={230} o={0.9 * (1 - dark)} /><Svg><circle cx={210} cy={520} r={62} fill="#FFFBE0" opacity={1 - dark * 0.75} /></Svg><Sea depth={120} f={f} m={clamp01(t / hit)} big={1} />
        <Label x={540} y={1010} o={smooth(t, 0.5, 0.9)} size={62} color="#FFF0A0">硫黄を含む地層</Label><Label x={860} y={830} o={smooth(t, 0.4, 0.8)} size={52}>浅い海</Label></AbsoluteFill> : null}
      {z > 0 && d < 1 ? <AbsoluteFill style={{ opacity: z }}><Sky from="#02040B" to="#070B18" stars={1} milky={0.3} /><Space earth={{ pos: [0, 0.3, 0], r: 1.72, spin: spin * 0.6, sun: [0.1, 0.35, 0.9] }} /><Svg>
        <path d={`M ${ex - 300} ${ey + 300} Q ${ex} ${ey + 430} ${ex + 300} ${ey + 300}`} stroke={GOLD} strokeWidth={13} fill="none" strokeLinecap="round" /><path d={`M ${ex + 256} ${ey + 292} L ${ex + 314} ${ey + 292} L ${ex + 290} ${ey + 346}`} stroke={GOLD} strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Meteor x={ex + 300 - (t - s) * 14} y={ey - 250 + (t - s) * 12} r={30} a={158} len={230} t={t} /><g transform={`translate(${ex + 47} ${ey - 109})`} opacity={0.6 + 0.4 * Math.sin(t * 8)}><circle r={44} fill="none" stroke="#FF5A3C" strokeWidth={9} /><path d="M -68 0 H -26 M 26 0 H 68 M 0 -68 V -26 M 0 26 V 68" stroke="#FF5A3C" strokeWidth={9} /></g>
      </Svg><Label x={540} y={470} o={smooth(t, s + 0.4, s + 0.8)} size={88} color={GOLD}>もし、数分ちがったら</Label></AbsoluteFill> : null}
      {d > 0 ? <AbsoluteFill style={{ opacity: d }}><Sky from="#3F92D0" to="#D6EDF4" /><Glow x={210} y={520} r={230} o={0.9} /><Svg><circle cx={210} cy={520} r={62} fill="#FFFBE0" /></Svg><Sea depth={440} f={f2} m={clamp01((t - e + 0.2) / 1.2)} big={0} /><Label x={850} y={960} o={smooth(t, e + 0.2, e + 0.6)} size={62}>深い海</Label></AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

/** 1000万年後：恐竜の世界のまま。足もとに小さな哺乳類。 */
const Rule: React.FC<P> = ({ scene, t }) => {
  const m = cueAt(scene, "mouse"), k = smooth(t, m, m + 1.4);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${1 + k * 0.5})`, transformOrigin: "700px 1270px" }}>
        <Sky from="#5CB0DE" to="#F4EBC6" />
        <Svg>
          <Hills base={1010} far="#9CC4B8" near="#6FA886" trees="#3F7E56" seed={37} />
          <path d="M 0 1920 V 1040 Q 320 1000 640 1034 T 1080 1020 V 1920 Z" fill="#6FA650" />
          <Sauro x={lerp(620, 760, t / 8)} y={1060} s={0.92} w={t * 2.2} /><Sauro x={lerp(110, 190, t / 8)} y={1040} s={0.45} w={t * 2.4 + 1} c="#8C98A4" d="#6E7A86" />
          <Tree x={60} y={1130} h={520} seed={5} /><Tree x={1020} y={1110} h={430} seed={11} />
          <Rex x={lerp(120, 400, smooth(t, -0.5, 5))} y={1210} s={1.0} w={t < 5 ? t * 3.4 : 17} jaw={Math.exp(-(((t - 1.4) / 0.7) ** 2))} />
          {[-1, 0, 1, 2, 3, 4, 5, 6, 7].map((i) => <g key={i} transform={`translate(${i * 150 + 40} 1330)`}>{[-60, -30, 0, 30, 60].map((a) => <path key={a} d={`M 0 0 Q ${a * 0.8} -80 ${a * 1.9} ${-86 + Math.abs(a) * 0.7 + Math.sin(t * 1.4 + i) * 6}`} stroke={i % 2 ? "#3E8A44" : "#2F7038"} strokeWidth={15} fill="none" strokeLinecap="round" />)}</g>)}
          <Mouse x={700} y={1284} s={0.8} t={t} /><Mouse x={870} y={1296} s={0.62} t={t + 1} />
        </Svg>
      </AbsoluteFill>
      <Label x={640} y={1020} o={smooth(t, m + 0.8, m + 1.2)} size={58} color={GOLD}>私たちの遠い親戚</Label>
      <Svg o={smooth(t, m + 0.8, m + 1.2)}><Arrow x={680} y={1060} len={110} rot={78} w={16} /></Svg>
    </AbsoluteFill>
  );
};

/** 寒い時代：雪の中を行く羽毛の恐竜。 */
const Ice: React.FC<P> = ({ t }) => (
  <AbsoluteFill>
    <Sky from="#5E86B4" to="#E4EEF6" />
    <Svg>
      <Hills base={1060} far="#B9CDE0" near="#93AECA" trees="#5C7C98" seed={43} /><path d="M 0 1920 V 1090 Q 320 1040 640 1084 T 1080 1066 V 1920 Z" fill="#F0F6FC" />
      <Troo x={lerp(620, 800, t / 5)} y={1110} s={0.8} w={t * 5 + 1} c="#E9E4DA" d="#9AA3B0" /><Troo x={lerp(60, 200, t / 5)} y={1120} s={0.7} w={t * 5 + 2} c="#D8CDBC" d="#8A7A6A" />
      <Troo x={lerp(290, 560, t / 5)} y={1230} s={1.75} w={t * 4.4} c="#F1EEE8" d="#7E8CA0" />
      <path d="M 0 1920 V 1230 Q 300 1190 620 1222 T 1080 1206 V 1920 Z" fill="#fff" />
      <Flakes n={170} t={t} vx={-330} vy={260} color="#fff" r={9} seed={7} o={0.95} />
    </Svg>
  </AbsoluteFill>
);

/** そして現代：街のかわりに、恐竜の森。 */
const Now: React.FC<P> = ({ scene, t }) => {
  const o = cueAt(scene, "out"), p = cueAt(scene, "phone");
  const k = smooth(t, 0.4, 1.7), z = smooth(t, p - 0.35, p + 0.05), v = smooth(t, p + 1.7, p + 2.0);
  return (
    <AbsoluteFill>
      <Sky from="#4E9ED6" to="#F0EFD6" />
      <Svg>
        <g opacity={k}><Hills base={1090} far="#8FBFB2" near="#5E9E78" trees="#2F6E48" seed={29} /><Sauro x={760} y={1130} s={0.9} w={t * 1.6} flip /></g>
        <g opacity={1 - k}><City base={1130} seed={11} min={4} max={8} wall={[122, 138, 158]} wall2={[205, 196, 182]} back="#A9C2D4" off="rgba(40,70,100,.55)" /></g>
        <path d="M 0 1920 V 1130 H 1080 V 1920 Z" fill={mix([92, 98, 108], [84, 140, 70], k)} />
        <g opacity={1 - k}>{[180, 330, 560, 720, 900].map((x, i) => <Person key={x} x={x + t * 20} y={1210} h={180} fill={["#26324a", "#7A2F3B", "#2F5D50", "#4b3d6b", "#8a5a2b"][i]} walk={t * 6 + i} />)}</g>
        <g opacity={k}><Tree x={90} y={1200} h={640} seed={14} /><Rex x={lerp(-300, 330, smooth(t, o - 0.5, o + 1.6))} y={1230} s={1.18} w={t < o + 1.6 ? t * 3.4 : 12} jaw={Math.exp(-(((t - o - 1.0) / 0.6) ** 2))} /><path d="M 730 1330 Q 740 1210 860 1206 Q 980 1210 990 1330 Z" fill="#5A4028" /><path d="M 790 1330 Q 796 1246 860 1244 Q 926 1246 930 1330 Z" fill="#140C08" /><Mouse x={860} y={1326} s={0.62} t={t} /></g>
      </Svg>
      {z > 0 ? <AbsoluteFill style={{ opacity: z, background: "linear-gradient(#16203C, #2B3A62 60%, #0C1224)" }}><Svg>
        <g opacity={1 - smooth(t, p + 0.2, p + 0.8) * 0.88}><g transform="translate(0 -40)"><City base={820} seed={6} min={2} max={3} wall={[90, 104, 140]} wall2={[130, 140, 170]} back="#3A4A74" off="rgba(255,220,140,.6)" /></g></g>
        <g transform="translate(540 940)"><rect x={-170} y={-300} width={340} height={600} rx={46} fill="#0A0D16" stroke="#8C9AB8" strokeWidth={9} opacity={1 - 0.75 * v} /><g opacity={1 - v}><rect x={-148} y={-270} width={296} height={540} rx={24} fill="#243A5E" /><g transform="translate(-20 170) scale(.44)"><Rex x={0} y={0} w={t * 3} c="#8AB85E" d="#5E8A3E" /></g><rect x={-120} y={214} width={240} height={10} rx={5} fill="#fff" opacity={0.3} /><rect x={-120} y={214} width={150} height={10} rx={5} fill="#E5382F" /><text textAnchor="middle" y={-176} fontSize={42} fontWeight={900} fill="#fff" fontFamily="Noto Sans JP">もしも恐竜が</text></g>
          {v > 0 ? <rect x={-150} y={-3} width={300 * (1 - v)} height={6} fill="#fff" /> : null}</g>
      </Svg><Label x={540} y={940} o={v} size={92}>なし</Label></AbsoluteFill> : null}
      <Label x={540} y={440} o={smooth(t, 1.0, 1.4) * (1 - smooth(t, o - 0.2, o + 0.1))} size={150} color={GOLD}>人類 0人</Label>
      <Label x={860} y={1130} o={smooth(t, o + 1.3, o + 1.7) * (1 - z)} size={54}>祖先たち</Label>
    </AbsoluteFill>
  );
};

/** 人のように進化した恐竜（想像図）。 */
const Dinoid: React.FC<{ x: number; y: number; s: number; t: number }> = ({ x, y, s, t }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -50 -190 Q -54 -80 -46 0 H -4 Q -4 -90 0 -150 Q 4 -90 6 0 H 48 Q 56 -80 50 -190 Z" fill="#6E8E5A" /><path d="M -62 0 h 62 v -14 h -44 Z M 4 0 h 62 l -18 -14 h -44 Z" fill="#4E6A40" />
    <path d="M -66 -400 Q 0 -430 66 -400 Q 74 -300 54 -180 Q 0 -160 -54 -180 Q -74 -300 -66 -400 Z" fill="#7FA268" /><path d="M -36 -390 Q 0 -400 36 -390 Q 42 -290 30 -190 Q 0 -180 -30 -190 Q -42 -290 -36 -390 Z" fill="#D8DDB0" />
    <path d="M -62 -390 Q -120 -320 -104 -220 M 62 -390 Q 120 -340 108 -270 L 90 -300" stroke="#7FA268" strokeWidth={30} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d={`M -104 -220 l -20 34 M -104 -220 l 0 40 M -104 -220 l 20 34 M 90 -300 l -22 ${-30 + Math.sin(t * 4) * 5} M 90 -300 l 4 -38 M 90 -300 l 26 -26`} stroke="#7FA268" strokeWidth={12} strokeLinecap="round" />
    <path d="M -28 -400 H 28 V -450 H -28 Z" fill="#6E8E5A" /><path d="M -92 -540 Q -96 -640 0 -644 Q 96 -640 92 -540 Q 80 -470 34 -440 Q 0 -426 -34 -440 Q -80 -470 -92 -540 Z" fill="#7FA268" />
    {[-1, 1].map((k) => <g key={k}><ellipse cx={k * 48} cy={-534} rx={33} ry={29} fill="#F5D14A" transform={`rotate(${k * -14} ${k * 48} -534)`} /><ellipse cx={k * 48 + Math.sin(t) * 5} cy={-534} rx={8} ry={24} fill="#14100A" /></g>)}
    <path d="M -10 -488 v 8 M 10 -488 v 8" stroke="#3E5432" strokeWidth={7} strokeLinecap="round" /><path d="M -30 -458 Q 0 -446 30 -458" stroke="#3E5432" strokeWidth={7} fill="none" strokeLinecap="round" />
  </g>
);
/** 賢い恐竜？：大きめの脳と使える手 → 想像図 → ？ */
const Smart: React.FC<P> = ({ scene, t }) => {
  const m = cueAt(scene, "man"), q = cueAt(scene, "q"), z = smooth(t, m - 0.2, m + 0.8), k = smooth(t, q - 0.2, q + 0.3);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#20304E, #4A6A7E 58%, #18222E)" }}>
      <Svg>
        {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M 0 ${420 + i * 70} H 1080 M ${i * 90} 380 V 1260`} stroke="#fff" strokeWidth={2} opacity={0.08} />)}
        <ellipse cx={540} cy={1236} rx={380} ry={34} fill="#0E161E" />
        <g opacity={1 - z}><Troo x={500} y={1236} s={2.0} w={0} brain={smooth(t, 0.6, 1.1)} arm={0.5 + 0.5 * Math.sin(t * 3)} /></g>
        <g opacity={z * (1 - k * 0.72)}><Dinoid x={540} y={1240} s={1.18} t={t} /></g>
      </Svg>
      <Label x={300} y={520} o={smooth(t, 0.7, 1.1) * (1 - z)} size={62} color={GOLD}>大きめの脳</Label>
      <Label x={900} y={1150} o={smooth(t, 1.5, 1.9) * (1 - z)} size={62} color={GOLD}>使える手</Label>
      <Label x={860} y={1130} o={z * (1 - k)} size={52}>（想像図）</Label>
      <div style={{ transform: `scale(${0.7 + 0.3 * k})`, transformOrigin: "540px 820px" }}><Label x={540} y={820} o={k} size={420} color={GOLD}>？</Label></div>
    </AbsoluteFill>
  );
};

const Sparrow: React.FC<{ x: number; y: number; s: number; t: number; c?: string; flap?: number; flip?: boolean }> = ({ x, y, s, t, c = "#9A6A42", flap, flip }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    {flap === undefined ? <path d="M -6 46 l -6 40 m 0 0 l -16 6 m 16 -6 l 14 8 M 20 46 l 0 40 m 0 0 l -14 7 m 14 -7 l 16 6" stroke="#C98A6A" strokeWidth={6} fill="none" strokeLinecap="round" /> : null}
    <path d="M -70 -4 L -158 24 L -146 44 L -56 34 Z" fill="#6A4628" /><path d="M -84 10 Q -76 -58 6 -64 Q 24 -112 72 -110 Q 122 -104 118 -54 Q 108 46 16 56 Q -64 56 -84 10 Z" fill={c} /><path d="M -30 48 Q 50 44 112 -30 Q 100 46 16 56 Q -10 56 -30 48 Z" fill="#F4EADA" /><path d="M 60 -56 Q 96 -40 114 -62 Q 112 -30 88 -22 Q 62 -26 60 -56 Z" fill="#F4EADA" /><circle cx={78} cy={-44} r={10} fill="#2A1A12" />
    <path d="M 26 -88 Q 60 -124 104 -92 Q 60 -96 26 -72 Z" fill="#7A4420" />
    {flap === undefined ? <path d="M -72 6 Q -40 -48 34 -30 Q 20 26 -72 26 Z" fill="#7A4E2C" /> : <path d={`M 20 -26 Q -20 ${-130 * flap} -120 ${-170 * flap} Q -70 ${-30 * flap} -40 6 Z`} fill="#7A4E2C" />}
    {flap === undefined ? <path d="M -52 8 L 14 -10 M -46 20 L 6 6" stroke="#F0DDBE" strokeWidth={6} strokeLinecap="round" /> : null}
    <circle cx={92} cy={-72} r={8} fill="#120A06" /><circle cx={95} cy={-75} r={2.6} fill="#fff" /><path d={`M 114 -72 L 146 ${-60 + Math.max(0, Math.sin(t * 12)) * -5} L 114 -52 Z`} fill="#4A3428" />
  </g>
);
/** 現実：鳥は恐竜の子孫。1万種以上が生きている。 */
const Return: React.FC<P> = ({ scene, t }) => {
  const b = cueAt(scene, "bird"), n = cueAt(scene, "num"), k = smooth(t, b, b + 0.9), m = smooth(t, n - 0.2, n + 0.5);
  const v = Math.round((10000 * smooth(t, n + 0.2, n + 1.9)) / 100) * 100;
  const fl = useMemo(() => { const R = rand(3); return Array.from({ length: 34 }, () => [R() * 1300, 700 + R() * 560, 0.22 + R() * 0.42, R() * 6, R()]); }, []);
  return (
    <AbsoluteFill>
      <Sky from="#5FB0E2" to="#FCEFD0" />
      <Svg>
        <circle cx={540} cy={830} r={360} fill="#fff" opacity={0.3} />
        <g opacity={1 - m}><g opacity={1 - k} transform={`translate(${520 + k * 40} ${1150 - k * 60}) scale(${1.45 * (1 - k * 0.55)})`}><Rex x={0} y={0} w={t * 1.2} /></g>{k > 0 ? <g opacity={k}><Sparrow x={530} y={860} s={2.5 * (0.4 + 0.6 * k)} t={t} /></g> : null}
          {k > 0 && k < 1 ? Array.from({ length: 16 }, (_, i) => <circle key={i} cx={540 + Math.cos(i * 0.4) * k * 460} cy={860 + Math.sin(i * 0.4) * k * 460} r={13 * (1 - k)} fill="#fff" />) : null}</g>
        {m > 0 ? <g opacity={m}>{fl.map(([x, y, s, p, c], i) => <Sparrow key={i} x={((x + t * (90 + s * 160)) % 1400) - 150} y={y + Math.sin(t * 2 + p) * 24} s={s * 1.4} t={t} c={["#9A6A42", "#4C8DC8", "#D9573F", "#5E9A58", "#E0B03E", "#5A5E70"][Math.floor(c * 6)]} flap={Math.sin(t * 13 + p)} />)}</g> : null}
        <Hills base={1290} far="none" near="#6FA886" trees="#3F7E56" seed={8} /><rect x={0} y={1400} width={1080} height={530} fill="#3F7E56" />
      </Svg>
      <Label x={540} y={530} o={m} size={170} color={GOLD}>{v.toLocaleString("en-US")}<span style={{ fontSize: 80, color: "#fff" }}>種以上</span></Label>
      <Label x={540} y={470} o={k * (1 - m)} size={96} color={GOLD}>＝ 恐竜の子孫</Label>
    </AbsoluteFill>
  );
};

/** 締め：朝の窓辺。小鳥の影は、恐竜の形。 */
const End: React.FC<P> = ({ scene, t }) => {
  const s = cueAt(scene, "shadow"), k = smooth(t, s, s + 1.3);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#F3DFC0, #E4C49A)" }}>
      <AbsoluteFill style={{ transform: `scale(${1 + t * 0.006})`, transformOrigin: "540px 860px" }}>
      <Svg>
        <defs><linearGradient id="mk2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8CCBEA" /><stop offset="1" stopColor="#FFE9BE" /></linearGradient><clipPath id="win"><rect x={60} y={400} width={500} height={690} rx={10} /></clipPath></defs>
        <g clipPath="url(#win)"><rect x={60} y={400} width={500} height={690} fill="url(#mk2)" /><circle cx={200} cy={560} r={62} fill="#FFFBE0" /><g transform="translate(-260 -40)"><Hills base={1090} far="#A9CBC0" near="#7FB08E" trees="#4F8A62" seed={3} /></g></g>
        <rect x={60} y={400} width={500} height={690} rx={10} fill="none" stroke="#fff" strokeWidth={24} /><path d="M 310 400 V 1090" stroke="#fff" strokeWidth={12} /><rect x={30} y={1086} width={560} height={36} rx={8} fill="#fff" />
        <path d="M 40 380 Q 130 700 40 1100 L -20 1100 V 380 Z" fill="#E98A6A" />
        {/* 壁に落ちる影 */}
        <path d="M 620 440 L 1080 520 V 1240 L 620 1160 Z" fill="#FFF3D4" opacity={0.75} />
        <g style={{ filter: "blur(3px)" }}><g opacity={0.6 * (1 - k)}><Sparrow x={840} y={960} s={1.4} t={t} c="#6E5038" /></g><g opacity={0.72 * k}><Rex x={858} y={1140} s={0.62 * (0.6 + 0.4 * k)} c="#5E4430" d="#5E4430" eye="#5E4430" jaw={0.5 + 0.5 * Math.sin(t * 5)} /></g></g>
        <Sparrow x={330} y={1000} s={0.98} t={t} />
        <rect x={0} y={1250} width={1080} height={680} fill="#B98A5A" /><rect x={0} y={1250} width={1080} height={16} fill="#fff" opacity={0.4} />
        <Flakes n={20} t={t} vx={20} vy={-10} color="#fff" r={5} seed={6} o={0.6} />
      </Svg></AbsoluteFill>
    </AbsoluteFill>
  );
};

export const dinoViews: Views = { hook: Hook, impact: Impact, minutes: Minutes, rule: Rule, ice: Ice, now: Now, smart: Smart, return: Return, end: End };
