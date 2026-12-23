import { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { Views } from "../Short";
import { clamp01, Flakes, Grass, Hills, House, mix, Person, Sky, Svg, Tree } from "../kit";
import { GOLD, Label } from "../moon/hud";
import { Face, Zzz } from "../sleep/scenes";
import { Glow } from "../sun/scenes";
import { Ant } from "../tiny/scenes";
import { cueAt, lerp, rand, smooth, type P } from "../util";

type B = { x: number; y: number; s?: number; t: number; rot?: number; c?: string; o?: number };
export const Butterfly: React.FC<B> = ({ x, y, s = 1, t, rot = 0, c = "#F2912E", o = 1 }) => { const f = 0.35 + 0.65 * Math.abs(Math.sin(t * 9)); return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}>{[-1, 1].map((k) => <g key={k} transform={`scale(${k * f} 1)`}><path d="M 0 -4 Q 30 -74 78 -56 Q 92 -10 0 6 Z" fill={c} stroke="#2A1A14" strokeWidth={5} /><path d="M 0 4 Q 62 8 56 50 Q 22 66 0 14 Z" fill={c} stroke="#2A1A14" strokeWidth={5} /><circle cx={56} cy={-36} r={9} fill="#fff" /></g>)}<rect x={-5} y={-26} width={10} height={56} rx={5} fill="#2A1A14" /><path d="M -2 -26 Q -10 -50 -22 -54 M 2 -26 Q 10 -50 22 -54" stroke="#2A1A14" strokeWidth={3.5} fill="none" /></g>; };
export const Bee: React.FC<B> = ({ x, y, s = 1, t, rot = 0, o = 1 }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}><g transform={`rotate(${Math.sin(t * 60) * 14} 0 -24)`}><ellipse cx={-14} cy={-48} rx={20} ry={36} fill="#E4F4FF" opacity={0.8} transform="rotate(-22 -14 -48)" /><ellipse cx={16} cy={-46} rx={17} ry={32} fill="#E4F4FF" opacity={0.8} transform="rotate(16 16 -46)" /></g><ellipse rx={52} ry={32} fill="#F5B92E" /><path d="M -22 -29 Q -30 0 -22 29 L -6 32 Q -14 0 -6 -32 Z M 12 -31 Q 4 0 12 31 L 27 28 Q 20 0 27 -28 Z" fill="#2A1A10" /><circle cx={54} cy={-4} r={21} fill="#2A1A10" /><circle cx={61} cy={-9} r={6} fill="#fff" /><path d="M 60 -22 q 8 -20 24 -20" stroke="#2A1A10" strokeWidth={4.5} fill="none" /></g>;
const Lady: React.FC<B & { open?: number }> = ({ x, y, s = 1, rot = 0, o = 1, open = 0 }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}>{[-28, 0, 28].map((d) => <path key={d} d={`M ${d} 6 l ${d * 0.3} 26`} stroke="#1B1412" strokeWidth={7} strokeLinecap="round" />)}<circle cx={50} cy={-6} r={22} fill="#1B1412" /><circle cx={58} cy={-14} r={6} fill="#fff" /><path d="M -56 10 Q -54 -52 0 -54 Q 50 -52 52 10 Z" fill="#E5382F" transform={`rotate(${-open * 34} -50 8)`} /><path d="M 0 -54 V 10" stroke="#1B1412" strokeWidth={5} opacity={1 - open} />{[[-30, -20], [-14, -6], [18, -26], [30, -4]].map(([a, b]) => <circle key={a} cx={a} cy={b} r={8} fill="#1B1412" transform={`rotate(${-open * 34} -50 8)`} />)}<path d="M 62 -24 q 8 -16 20 -14" stroke="#1B1412" strokeWidth={4.5} fill="none" /></g>;
const Beetle: React.FC<B> = ({ x, y, s = 1, t, rot = 0, c = "#3A2417", o = 1 }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}>{[-36, -4, 28].map((d, i) => <path key={d} d={`M ${d} 4 l ${-10 + Math.sin(t * 10 + i * 2) * 8} 30`} stroke={c} strokeWidth={9} strokeLinecap="round" />)}<path d="M -66 12 Q -64 -56 0 -56 Q 36 -54 40 12 Z" fill={c} /><path d="M 34 12 Q 32 -44 60 -38 Q 88 -26 84 12 Z" fill="#23150D" /><path d="M 76 -28 Q 100 -90 66 -112 Q 88 -84 60 -36 Z" fill="#23150D" /><path d="M -46 -20 Q -34 -42 -6 -44" stroke="#fff" strokeWidth={7} fill="none" opacity={0.3} strokeLinecap="round" /></g>;
const Mosquito: React.FC<B> = ({ x, y, s = 1, t, rot = 0, o = 1 }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o} stroke="#1E1A22" strokeLinecap="round" fill="none"><g transform={`rotate(${Math.sin(t * 70) * 16})`}><ellipse cx={-22} cy={-34} rx={13} ry={42} fill="#E8F2FA" stroke="none" opacity={0.75} transform="rotate(-38 -22 -34)" /></g><path d="M -60 18 L 0 0" strokeWidth={15} /><circle cx={12} cy={-4} r={13} fill="#1E1A22" stroke="none" /><path d="M 22 0 L 62 22" strokeWidth={4} /><path d="M -10 4 L -26 34 L -14 66 M 0 6 L 4 40 L 22 66 M -24 10 L -56 32 L -52 66" strokeWidth={4.5} /></g>;
const Fly: React.FC<B> = ({ x, y, s = 1, t, rot = 0, o = 1 }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}><g transform={`scale(1 ${0.7 + 0.3 * Math.sin(t * 60)})`}><ellipse cx={-22} cy={-26} rx={36} ry={13} fill="#DDE8F2" opacity={0.8} transform="rotate(24 -22 -26)" /></g><ellipse cx={-12} rx={34} ry={20} fill="#2C3440" /><circle cx={28} cy={-4} r={17} fill="#A8322C" />{[-16, 0, 14].map((d) => <path key={d} d={`M ${d} 14 l -7 18`} stroke="#1E242C" strokeWidth={4.5} />)}</g>;
const Roach: React.FC<B> = ({ x, y, s = 1, t, rot = 0, o = 1 }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}>{[-34, -4, 26].map((d, i) => <path key={d} d={`M ${d} 0 l ${-14 + Math.sin(t * 30 + i * 2) * 9} 30 M ${d} 0 l ${-10 - Math.sin(t * 30 + i * 2) * 9} 28`} stroke="#4A2614" strokeWidth={6} strokeLinecap="round" />)}<ellipse cx={-10} cy={-8} rx={72} ry={24} fill="#6E3A1E" /><path d="M -80 -8 Q -10 -30 50 -10" stroke="#8E5430" strokeWidth={6} fill="none" /><ellipse cx={58} cy={-6} rx={22} ry={18} fill="#4A2614" /><path d={`M 72 -14 Q 130 -60 ${170 + Math.sin(t * 9) * 10} -40 M 72 -8 Q 130 -20 ${168 + Math.cos(t * 9) * 10} -2`} stroke="#4A2614" strokeWidth={4} fill="none" /></g>;
/** はじけて消える光。q: 消えてからの秒。 */
const Pop: React.FC<{ x: number; y: number; q: number; s?: number }> = ({ x, y, q, s = 1 }) => q <= 0 || q > 0.6 ? null : <g transform={`translate(${x} ${y}) scale(${s})`} opacity={1 - q / 0.6}>{Array.from({ length: 10 }, (_, i) => <line key={i} x1={26 + q * 110} x2={50 + q * 170} stroke="#FFE7A8" strokeWidth={9} strokeLinecap="round" transform={`rotate(${i * 36})`} />)}</g>;

const Flower: React.FC<{ x: number; y: number; h: number; c: string; t: number; k?: number; dead?: number; s?: number }> = ({ x, y, h, c, t, k = 1, dead = 0, s = 1 }) => {
  const sw = Math.sin(t * 1.3 + x) * 10, hx = sw + dead * h * 0.24, hy = -h * k * (1 - dead * 0.28);
  return <g transform={`translate(${x} ${y})`}><path d={`M 0 0 Q ${sw * 0.2 - dead * 10} ${hy * 0.7} ${hx} ${hy}`} stroke={mix([70, 140, 64], [138, 112, 62], dead)} strokeWidth={9 * s} fill="none" strokeLinecap="round" /><path d={`M 0 ${hy * 0.35} q 40 -30 66 -8 q -34 26 -66 8 Z`} fill={mix([86, 160, 76], [150, 122, 70], dead)} /><g transform={`translate(${hx} ${hy}) scale(${s * k * (1 - dead * 0.4)}) rotate(${dead * 70})`}>{[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cy={-34} rx={20} ry={32} fill={dead > 0.5 ? "#A88A66" : c} transform={`rotate(${a})`} />)}<circle r={19} fill={dead > 0.5 ? "#5E4630" : "#FFD54A"} /></g></g>;
};
const COL = ["#F06A8C", "#FFFFFF", "#B98AF0", "#FF9A4A", "#6FB4FF"];

/** 冒頭：花畑の虫たちが、光になって消える。 */
const Hook: React.FC<P> = ({ scene, t }) => {
  const at = cueAt(scene, "vanish");
  const g = smooth(t, at + 0.4, at + 1.6);
  const bs = useMemo(() => { const R = rand(41); return Array.from({ length: 24 }, (_, i) => [130 + (i % 4) * 270 + (R() - 0.5) * 170, 190 + Math.floor(i / 4) * 128 + (R() - 0.5) * 90, (i * 3 + Math.floor(i / 5)) % 5, R() * 0.5, R() * 6, 0.7 + R() * 0.6]); }, []);
  return (
    <AbsoluteFill>
      <Sky from={mix([92, 172, 228], [112, 128, 142], g)} to={mix([246, 238, 206], [190, 188, 180], g)} end={60} />
      <Svg>
        <Hills base={960} far={mix([160, 200, 190], [140, 150, 150], g)} near={mix([118, 176, 130], [112, 128, 118], g)} trees={mix([72, 140, 92], [84, 104, 90], g)} seed={9} />
        <path d="M 0 1920 V 980 Q 320 930 640 972 T 1080 956 V 1920 Z" fill={mix([104, 172, 84], [112, 134, 92], g)} />
        {Array.from({ length: 20 }, (_, i) => <Flower key={i} x={30 + i * 54 + Math.sin(i * 9.1) * 20} y={1030 + (0.5 + 0.5 * Math.sin(i * 12.7)) * 110} h={100 + (0.5 + 0.5 * Math.sin(i * 5.3)) * 110} c={COL[Math.floor((0.5 + 0.5 * Math.sin(i * 7.7)) * 4.99)]} t={t} s={0.9 + (i % 3) * 0.2} />)}
        <Grass x0={-10} x1={1090} y={1130} h={90} n={150} seed={3} t={t} />
        {bs.map(([x, y, k, d, p, s], i) => { const q = t - at - d, xx = x + Math.sin(t * 1.4 + p) * 60, yy = y + Math.cos(t * 1.9 + p) * 40; if (q > 0) return <Pop key={i} x={x + Math.sin((at + d) * 1.4 + p) * 60} y={y + Math.cos((at + d) * 1.9 + p) * 40} q={q} s={s} />; const rot = Math.sin(t * 2 + p) * 14; return k < 2 ? <Butterfly key={i} x={xx} y={yy} s={s} t={t + p} rot={rot} c={COL[(i * 2) % 5 === 1 ? 0 : (i * 2) % 5]} /> : k === 2 ? <Bee key={i} x={xx} y={yy} s={s} t={t} rot={rot} /> : k === 3 ? <Lady key={i} x={xx} y={yy} s={s * 0.9} t={t} rot={rot} open={0.8} /> : <Beetle key={i} x={xx} y={yy} s={s * 0.9} t={t} rot={rot} />; })}
      </Svg>
      <AbsoluteFill style={{ background: "#FFF6D8", opacity: t > at ? 0.35 * Math.exp(-(t - at) * 5) : 0 }} />
    </AbsoluteFill>
  );
};

/** その夜：蚊もハエも消えて快適。でも、虫の声もない。 */
const Night: React.FC<P> = ({ scene, t }) => {
  const r = cueAt(scene, "roach"), u = cueAt(scene, "quiet");
  const z = smooth(t, r - 0.35, r), w = smooth(t, u - 0.35, u + 0.05);
  const mo = 0.95, mq = t - mo;
  const ph = t * 5, mx = 540 + Math.cos(ph * 0.6) * 270, my = 760 + Math.sin(ph) * 90;
  const amp = 1 - smooth(t, u + 0.9, u + 2.0);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#1A2448, #33406E 60%, #131A32)" }}>
      {z < 1 ? <Svg><path d="M 160 1930 Q 170 1330 400 1290 H 680 Q 910 1330 920 1930 Z" fill="#5A7FC0" /><rect x={476} y={1160} width={128} height={150} fill="#E3B48E" /><Face x={540} y={980} s={1.6} open={mq > 0 ? 0.0 : 0.8} look={mq > 0 ? 0 : Math.cos(ph * 0.6)} smile={mq > 0.2 ? 1 : 0} tilt={mq > 0 ? 0 : Math.sin(t * 6) * 3} />{mq < 0 ? <Mosquito x={mx} y={my} s={1.5} t={t} rot={Math.sin(ph) * 12} /> : <Pop x={540 + Math.cos(mo * 3) * 270} y={760 + Math.sin(mo * 5) * 90} q={mq} s={1.6} />}</Svg> : null}
      {z < 1 ? <Zzz x={760} y={820} t={t} o={smooth(t, mo + 0.5, mo + 1) * (1 - z)} /> : null}
      {z > 0 && w < 1 ? <AbsoluteFill style={{ opacity: z, background: "linear-gradient(#EFE3CC 0, #E2D0B2 54%, #B78A5C 54.2%, #8E6640)" }}><Svg>
        <rect x={80} y={470} width={380} height={300} fill="#FFFDF4" stroke="#C9A878" strokeWidth={16} /><path d="M 270 470 V 770" stroke="#C9A878" strokeWidth={10} /><rect x={590} y={420} width={400} height={616} rx={16} fill="#CFDDE4" /><path d="M 590 640 H 990 M 950 480 V 590 M 950 690 V 860" stroke="#93A8B4" strokeWidth={12} strokeLinecap="round" />
        <rect x={150} y={940} width={360} height={24} rx={10} fill="#8A5A34" /><path d="M 190 964 V 1230 M 470 964 V 1230" stroke="#6E4526" strokeWidth={22} /><path d="M 240 940 q 10 -70 90 -70 q 80 0 90 70 Z" fill="#F4F1E8" /><path d="M 262 900 q 60 -90 136 0 Z" fill="#E8A13A" />
        {(() => { const a = t - r - 0.45, b = t - r - 1.15; return <>{a < 0 ? [0, 1, 2].map((i) => <Fly key={i} x={330 + Math.sin(t * 5 + i * 2) * 110} y={780 + Math.cos(t * 7 + i * 2) * 60} s={1.1} t={t} />) : [0, 1, 2].map((i) => <Pop key={i} x={250 + i * 90} y={780 + (i % 2) * 40} q={a} s={1.1} />)}{b < 0 ? <><Roach x={560 + (t - r) * 130} y={1190} s={1.35} t={t} /><Roach x={360 + (t - r) * 110} y={1280} s={1.0} t={t + 1} /></> : <><Pop x={700} y={1180} q={b} s={1.6} /><Pop x={480} y={1280} q={b} s={1.3} /></>}</>; })()}
      </Svg><Label x={540} y={560} o={smooth(t, r + 1.5, r + 1.9)} size={130} color={GOLD}>快適！</Label></AbsoluteFill> : null}
      {w > 0 ? <AbsoluteFill style={{ opacity: w }}><Sky from="#040A1E" to="#1E3358" stars={1} milky={0.4} /><Svg>
        <circle cx={840} cy={560} r={74} fill="#FFF3CC" /><Hills base={1080} far="#1B2C4C" near="#13213C" trees="#0A1428" seed={6} /><House x={270} y={1150} s={1.5} wall="#3A3E58" roof="#23263A" lit />
        <path d="M 0 1920 V 1160 Q 400 1120 1080 1166 V 1920 Z" fill="#0A1626" /><Grass x0={-10} x1={1090} y={1200} h={150} n={190} seed={8} t={t * 0.6} colors={["#0E2230", "#163040", "#0A1826"]} />
        <path d={`M 90 830 ${Array.from({ length: 150 }, (_, i) => `L ${90 + i * 6} ${830 + Math.sin(i * 1.1 + t * 20) * 85 * amp * Math.sin((i / 150) * Math.PI) * (0.55 + 0.45 * Math.sin(i * 0.21 - t * 6))}`).join(" ")}`} stroke={amp > 0.1 ? "#BDF08A" : "#7D8CA8"} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg><Label x={540} y={690} o={amp} size={70} color="#D8FFB0">リーン リーン</Label><Label x={540} y={690} o={1 - amp} size={96}>しーん…</Label></AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

const Bird: React.FC<{ x: number; y: number; s: number; flap: number; dir?: number }> = ({ x, y, s, flap, dir = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s * dir} ${s})`}><path d="M -70 0 L -170 -26 L -160 14 L -66 22 Z" fill="#5A4232" /><path d="M -84 10 Q -70 -56 10 -54 Q 40 -92 84 -74 Q 116 -58 104 -18 Q 90 44 10 50 Q -60 48 -84 10 Z" fill="#8A6448" /><path d="M -40 36 Q 30 30 92 2 Q 80 46 10 50 Q -20 50 -40 36 Z" fill="#F0E2CC" /><path d={`M -30 -20 Q -60 ${-120 * flap} -150 ${-150 * flap} Q -60 ${-40 * flap} 40 -10 Z`} fill="#6A4A34" /><circle cx={78} cy={-46} r={8} fill="#120C08" /><circle cx={81} cy={-49} r={2.6} fill="#fff" /><path d="M 104 -46 L 150 -34 L 102 -24 Z" fill="#F0A83A" /></g>
);
/** まもなく：巣で待つヒナに、エサがない。 */
const Nest: React.FC<P> = ({ scene, t }) => {
  const c = cueAt(scene, "chick"), k = smooth(t, c - 0.2, c + 0.4);
  const fly = smooth(t, -0.2, 1.2), by = lerp(420, 690, fly), bx = lerp(1250, 780, fly);
  return (
    <AbsoluteFill>
      <Sky from="#76BCE4" to="#EAF3DA" />
      <Svg>
        {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 211) % 1120 - 20} cy={330 + ((i * 97) % 320)} r={70 + (i % 4) * 20} fill={["#5FA850", "#7BC064", "#4B9446"][i % 3]} opacity={0.5} />)}
        <path d="M -40 1240 Q 300 1190 620 1210 T 1120 1140" stroke="#6E4C32" strokeWidth={74} fill="none" /><path d="M -40 1222 Q 300 1172 620 1192 T 1120 1122" stroke="#8E6846" strokeWidth={14} fill="none" />
        {/* ヒナ */}
        {[-150, 0, 150].map((d, i) => { const o = 0.5 + 0.5 * Math.sin(t * 9 + i * 1.7), y = 1010 - 16 * o; return <g key={d} transform={`translate(${430 + d} ${y})`}><path d="M -62 130 Q -70 0 0 -16 Q 70 0 62 130 Z" fill="#B99A80" />{[-20, 0, 20].map((a) => <path key={a} d={`M ${a} -16 q ${a * 0.4} -26 ${a * 0.8} -34`} stroke="#8E705A" strokeWidth={6} fill="none" strokeLinecap="round" />)}<path d={`M -52 ${10} L ${-4} ${-52 - o * 44} L 52 10 Z`} fill="#F5B23A" /><path d={`M -34 10 L -2 ${-30 - o * 36} L 34 10 Z`} fill="#E4573F" /><path d="M -56 10 Q 0 54 56 10 Z" fill="#F0A22A" /><circle cx={-40} cy={36} r={7} fill="#1B1210" /><circle cx={40} cy={36} r={7} fill="#1B1210" /></g>; })}
        <path d="M 130 1080 Q 430 1130 730 1080 Q 710 1250 430 1260 Q 150 1250 130 1080 Z" fill="#7A5636" />{Array.from({ length: 34 }, (_, i) => <path key={i} d={`M ${140 + ((i * 71) % 520)} ${1096 + ((i * 37) % 120)} q ${40 + (i % 3) * 20} ${-20 + (i % 5) * 9} ${100} ${(i % 4) * 8 - 10}`} stroke={["#A57C50", "#5E4028", "#C09A66"][i % 3]} strokeWidth={7} fill="none" strokeLinecap="round" />)}
        <Bird x={bx} y={by + Math.sin(t * 5) * 14} s={1.35} flap={Math.sin(t * 16)} dir={-1} />
        {k > 0 ? <g opacity={k}><rect x={90} y={400} width={560} height={220} rx={40} fill="#fff" opacity={0.94} /><path d="M 420 610 L 450 690 L 510 610 Z" fill="#fff" opacity={0.94} /><g opacity={0.3}><g transform="translate(200 520)"><path d="M -60 10 q 15 -34 30 0 t 30 0 t 30 0 t 30 0" stroke="#3E8A3E" strokeWidth={30} fill="none" strokeLinecap="round" /></g><Fly x={400} y={515} s={1.3} t={0} /><g transform="translate(560 530) scale(1.05)"><path d="M -60 0 Q 0 -40 50 -14 L 60 6 Q 0 26 -60 10 Z" fill="#4E9A3E" /><path d="M -20 0 L -40 -60 L -70 30" stroke="#4E9A3E" strokeWidth={9} fill="none" /></g></g><path d="M 120 440 L 620 580 M 620 440 L 120 580" stroke="#E5382F" strokeWidth={20} strokeLinecap="round" strokeDasharray={`${smooth(t, c + 0.6, c + 1.2) * 520} 1200`} /></g> : null}
      </Svg>
      <Label x={800} y={510} o={smooth(t, 1.0, 1.4) * (1 - k)} size={120}>…？</Label>
    </AbsoluteFill>
  );
};

/** 次の春：咲いても実がなりにくい。約9割の植物が動物まかせ。 */
const Bloom: React.FC<P> = ({ scene, t }) => {
  const p = cueAt(scene, "pct"), q = smooth(t, p - 0.35, p + 0.05), d = smooth(t, 1.2, 2.7);
  const v = Math.round(90 * smooth(t, p + 0.4, p + 1.6)), l = p + 2.8, c = smooth(t, l - 0.1, l + 0.4);
  const bx = ((t - l) * 0.42) % 1;
  return (
    <AbsoluteFill>
      <Sky from="#83C6EC" to="#FBF0DA" />
      <Svg>
        <Hills base={1130} far="#B4D4C6" near="#8DBE98" trees="#5C9A6A" seed={17} />
        <path d="M 0 1920 V 1150 Q 320 1110 640 1146 T 1080 1130 V 1920 Z" fill="#7DB35C" />
        {q < 1 ? <g opacity={1 - q}><Tree x={540} y={1200} h={700} seed={12} r={0.08} />{Array.from({ length: 30 }, (_, i) => { const a = i * 2.399, r = 300 * Math.sqrt((i + 0.5) / 30), x = 540 + Math.cos(a) * r * 1.35 + Math.sin(i * 8.7) * 34, y = 640 + Math.sin(a) * r * 0.62 + Math.sin(i * 5.9) * 26, f = clamp01(d * 1.8 - (i % 7) * 0.12); return <g key={i} transform={`translate(${x + Math.sin(t * 3 + i) * 30 * f} ${y + f * f * 460}) rotate(${f * 200}) scale(${0.62})`} opacity={1 - f * 0.55}>{[0, 72, 144, 216, 288].map((k) => <ellipse key={k} cy={-24} rx={19} ry={25} fill={f > 0.4 ? "#D8C0A8" : "#FFD3E0"} transform={`rotate(${k})`} />)}<circle r={11} fill="#F2B53A" /></g>; })}<g opacity={d} transform="translate(800 700)"><circle r={86} fill="none" stroke="#fff" strokeWidth={8} strokeDasharray="20 16" /><path d="M 0 60 Q -66 40 -54 -14 Q -34 -50 0 -28 Q 34 -50 54 -14 Q 66 40 0 60 Z M 0 -28 Q 2 -52 18 -62" fill="none" stroke="#fff" strokeWidth={8} /></g></g> : null}
        {q > 0 ? <g opacity={q}>
          {Array.from({ length: 10 }, (_, i) => <Flower key={i} x={110 + (i % 5) * 215} y={i < 5 ? 1010 : 1240} h={150} c={i === 9 ? "#fff" : COL[i % 3 === 1 ? 2 : i % 5]} t={t} s={1.15} dead={i < 9 ? smooth(t, p + 0.5 + i * 0.12, p + 1.1 + i * 0.12) * (1 - c * 0.999) : 0} />)}
          {c > 0 ? <g opacity={c}><path d="M 110 850 Q 220 700 325 850 T 540 850 T 755 850 T 970 850" stroke={GOLD} strokeWidth={8} strokeDasharray="4 22" strokeLinecap="round" fill="none" /><Bee x={110 + bx * 860} y={800 + Math.sin(bx * 25) * 46} s={1.1} t={t} /><Butterfly x={110 + ((bx + 0.5) % 1) * 860} y={850 + Math.sin(bx * 20) * 30} s={0.9} t={t} /></g> : null}
        </g> : null}
      </Svg>
      <Label x={540} y={600} o={smooth(t, p, p + 0.4) * (1 - c * 0)} size={180} color={GOLD}><span style={{ fontSize: 80, color: "#fff" }}>約</span>{v}<span style={{ fontSize: 96 }}>%</span></Label>
      <Label x={540} y={440} o={smooth(t, p, p + 0.4)} size={46}>花粉を動物に運んでもらう植物</Label>
    </AbsoluteFill>
  );
};

/** 食卓が変わる：チョコ、コーヒー、イチゴが減り、米や小麦は残る。 */
const Food: React.FC<P> = ({ scene, t }) => {
  const g = cueAt(scene, "gone"), l = cueAt(scene, "less"), r = cueAt(scene, "rice");
  const v = Math.round(75 * smooth(t, 0.2, 1.5)), num = 1 - smooth(t, g - 0.3, g);
  const fade = (i: number) => 1 - 0.82 * smooth(t, g + 0.15 + i * 0.7, g + 0.5 + i * 0.7);
  const sh = (i: number) => 1 - 0.55 * smooth(t, g + 0.15 + i * 0.7, g + 0.45 + i * 0.7);
  const gl = smooth(t, r, r + 0.4);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#F3E2C4, #E9CFA6 50%, #A9713F 50.2%, #7E5230)" }}>
      <AbsoluteFill style={{ transform: `scale(${1 + t * 0.006})`, transformOrigin: "540px 860px" }}>
      <Svg>
        <path d="M -20 960 H 1100 V 1010 H -20 Z" fill="#C48A54" />
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M -20 ${1060 + i * 70} H 1100`} stroke="#8A5A34" strokeWidth={5} opacity={0.5} />)}
        {/* 円グラフ */}
        <g opacity={num} transform="translate(540 690)"><circle r={200} fill="#7DB35C" />{v > 0 ? <path d={`M 0 0 L 0 -200 A 200 200 0 ${v > 50 ? 1 : 0} 1 ${Math.sin(v * 0.0628318) * 200} ${-Math.cos(v * 0.0628318) * 200} Z`} fill="#E5573F" /> : null}<circle r={200} fill="none" stroke="#fff" strokeWidth={12} /></g>
        <g opacity={1 - num * 0.999}>
          {/* チョコ */}
          <g transform={`translate(230 720) scale(${sh(0) * 1.25})`} opacity={fade(0)}><rect x={-110} y={-90} width={220} height={180} rx={14} fill="#5A3018" />{Array.from({ length: 12 }, (_, i) => <rect key={i} x={-100 + (i % 4) * 51} y={-80 + Math.floor(i / 4) * 55} width={46} height={49} rx={6} fill="#74421F" stroke="#8E5A30" strokeWidth={3} />)}<path d="M -116 20 H 116 V 100 H -116 Z" fill="#D9482B" /><path d="M -116 20 l 20 -14 l 20 14 l 20 -14 l 20 14 l 20 -14 l 20 14 l 20 -14 l 20 14 l 20 -14 l 20 14 l 16 -12 v 20 h -232 Z" fill="#E9E6DF" /></g>
          {/* コーヒー */}
          <g transform={`translate(560 720) scale(${sh(1) * 1.25})`} opacity={fade(1)}><path d="M 74 -50 q 62 0 62 46 q 0 46 -70 44" stroke="#fff" strokeWidth={17} fill="none" /><path d="M -86 -70 H 86 Q 84 80 34 90 H -34 Q -84 80 -86 -70 Z" fill="#fff" /><ellipse cy={-70} rx={86} ry={20} fill="#E5E0D6" /><ellipse cy={-68} rx={74} ry={15} fill="#4A2818" /><ellipse cy={98} rx={120} ry={16} fill="#F4F1E8" />{[-28, 6, 40].map((d, i) => <path key={d} d={`M ${d} -100 q ${Math.sin(t * 3 + i) * 16} -30 0 -56 t 0 -50`} stroke="#fff" strokeWidth={9} fill="none" opacity={0.6} strokeLinecap="round" />)}</g>
          {/* イチゴ */}
          <g transform={`translate(870 720) scale(${sh(2) * 1.0})`} opacity={fade(2)}><path d="M 0 120 Q -130 20 -104 -66 Q -60 -112 0 -92 Q 60 -112 104 -66 Q 130 20 0 120 Z" fill="#E23B3B" />{[[-60, -40], [-20, -50], [22, -48], [62, -38], [-42, 0], [0, -8], [42, 0], [-22, 42], [22, 42], [0, 80]].map(([a, b]) => <ellipse key={`${a}${b}`} cx={a} cy={b} rx={5} ry={9} fill="#FFE08A" />)}<path d="M 0 -92 Q -34 -140 -92 -116 Q -60 -92 -48 -70 Q -20 -96 0 -66 Q 20 -96 48 -70 Q 60 -92 92 -116 Q 34 -140 0 -92 Z" fill="#4C9A3E" /></g>
          {/* ごはんとパン */}
          <g transform={`translate(330 1080) scale(${1.15 + gl * 0.16})`}><path d="M -110 -30 Q -96 -120 0 -124 Q 96 -120 110 -30 Z" fill="#fff" />{Array.from({ length: 22 }, (_, i) => <ellipse key={i} cx={-80 + ((i * 37) % 160)} cy={-44 - ((i * 23) % 60)} rx={9} ry={5} fill="#E9E9E2" transform={`rotate(${i * 40} ${-80 + ((i * 37) % 160)} ${-44 - ((i * 23) % 60)})`} />)}<path d="M -128 -34 H 128 Q 116 80 46 96 H -46 Q -116 80 -128 -34 Z" fill="#2F5F9A" /><path d="M -122 -6 H 122" stroke="#fff" strokeWidth={8} /></g>
          <g transform={`translate(760 1080) scale(${1.15 + gl * 0.16})`}><path d="M -140 70 V -30 Q -170 -110 -80 -116 H 80 Q 170 -110 140 -30 V 70 Q 140 90 120 90 H -120 Q -140 90 -140 70 Z" fill="#C98438" /><path d="M -116 64 V -30 Q -136 -90 -70 -92 H 70 Q 136 -90 116 -30 V 64 Z" fill="#F6DDB0" /></g>
        </g>
      </Svg></AbsoluteFill>
      <Label x={540} y={690} o={num} size={150}>{v}<span style={{ fontSize: 80 }}>%</span></Label>
      <Label x={540} y={440} o={num} size={50}>影響を受ける作物の種類</Label>
      <Label x={540} y={480} o={smooth(t, l, l + 0.4) * (1 - smooth(t, r - 0.2, r))} size={104} color="#FF8A70">大きく減る？</Label>
      <Label x={540} y={480} o={gl} size={92} color={GOLD}>米・小麦は残る</Label>
    </AbsoluteFill>
  );
};

const Cow: React.FC<{ x: number; y: number; s: number; t: number; flip?: boolean }> = ({ x, y, s, t, flip }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}><path d="M -116 -150 Q -150 -110 -138 -50" stroke="#D8CFC2" strokeWidth={9} fill="none" /><circle cx={-138} cy={-46} r={10} fill="#2A2422" />{[-96, -64, 54, 84].map((a) => <rect key={a} x={a} y={-70} width={22} height={70} fill="#EDE6DA" />)}<rect x={-122} y={-172} width={236} height={116} rx={40} fill="#F7F2E8" /><path d="M -90 -172 Q -50 -90 -10 -130 Q 0 -160 -10 -172 Z M 40 -172 Q 40 -100 90 -104 L 114 -120 V -150 Q 100 -172 80 -172 Z" fill="#2A2422" /><g transform={`rotate(${8 + Math.sin(t * 2) * 6} 104 -140)`}><path d="M 96 -176 Q 150 -200 176 -160 L 186 -110 Q 160 -84 130 -104 L 100 -122 Z" fill="#F7F2E8" /><path d="M 156 -128 Q 190 -128 188 -104 Q 160 -84 140 -100 Z" fill="#E9A9A0" /><circle cx={146} cy={-154} r={7} fill="#1B1412" /><path d="M 112 -178 l -34 -14 l 18 28 Z" fill="#2A2422" /></g><ellipse cx={10} cy={-54} rx={30} ry={14} fill="#E9A9A0" /></g>
);
const Pat: React.FC<{ x: number; y: number; s: number; k?: number }> = ({ x, y, s, k = 1 }) => <g transform={`translate(${x} ${y}) scale(${s * k})`}><ellipse rx={74} ry={24} fill="#4A3018" /><ellipse cy={-15} rx={54} ry={20} fill="#5E3E20" /><ellipse cy={-29} rx={32} ry={14} fill="#74502C" /><ellipse cx={-10} cy={-33} rx={11} ry={4} fill="#9A7448" /></g>;
/** 片づかない：落ち葉とフン。オーストラリアの牧場と、フンを片づける虫。 */
const Dung: React.FC<P> = ({ scene, t }) => {
  const a = cueAt(scene, "au"), g = cueAt(scene, "grass"), b = cueAt(scene, "beetle");
  const z = smooth(t, a - 0.35, a + 0.05), n = smooth(t, a + 0.6, g), dry = smooth(t, g, g + 1.6), cl = smooth(t, b + 1.0, b + 3.4);
  const leaves = useMemo(() => { const R = rand(18); return Array.from({ length: 130 }, () => [R() * 1120 - 20, R(), R() * 360, R(), R()]); }, []);
  const pile = clamp01(t / 2.4), top = lerp(1230, 1010, pile);
  const pats: [number, number, number][] = [[150, 1130, 1], [420, 1190, 1.2], [700, 1120, 0.9], [930, 1200, 1.25], [280, 1275, 1.3], [620, 1290, 1.4], [860, 1300, 1.2], [70, 1230, 1.1], [540, 1080, 0.75], [1020, 1100, 0.8]];
  const br = Math.max(0, dry - cl);
  return (
    <AbsoluteFill>
      {z < 1 ? <AbsoluteFill><Sky from="#8FA7A0" to="#E4D3AC" /><Svg>
        {[[110, 900, 3], [470, 1000, 6], [840, 940, 9]].map(([x, h, s]) => <Tree key={s} x={x} y={1200} h={h} seed={s} leaf={0.35} colors={["#C97A34", "#E0A03E", "#A85A2A"]} />)}
        <path d={`M 0 1920 V ${top + 30} Q 300 ${top - 40} 560 ${top} T 1080 ${top + 14} V 1920 Z`} fill="#8A5228" />
        {leaves.map(([x, q, r, c, d], i) => <path key={i} d="M -32 0 Q 0 -30 38 0 Q 0 24 -32 0 Z" fill={["#C97A34", "#E0A03E", "#A85A2A", "#8E4A22"][Math.floor(c * 4)]} transform={`translate(${x} ${top + 4 + q * 330 + Math.sin(x * 0.01) * 22}) rotate(${r}) scale(${1 + d * 0.5})`} />)}
        {Array.from({ length: 18 }, (_, i) => { const q = (i / 18 + t * 0.35) % 1; return <path key={i} d="M -32 0 Q 0 -30 38 0 Q 0 24 -32 0 Z" fill={["#E0A03E", "#C97A34"][i % 2]} transform={`translate(${((i * 173) % 1080) + Math.sin(q * 9 + i) * 60} ${380 + q * 760}) rotate(${q * 500 + i * 40})`} />; })}
        <Pat x={300} y={top + 60} s={1.7} k={smooth(t, 0.7, 0.9)} /><Pat x={780} y={top + 110} s={2.1} k={smooth(t, 1.2, 1.4)} />
      </Svg></AbsoluteFill> : null}
      {z > 0 ? <AbsoluteFill style={{ opacity: z }}><Sky from="#4E9AD8" to="#F2E3BE" /><Svg>
        <Hills base={1010} far="#C98A5A" near={mix([150, 170, 96], [178, 140, 84], br)} trees={mix([92, 128, 70], [128, 104, 64], br)} seed={23} />
        <path d="M 0 1920 V 1030 Q 320 990 640 1026 T 1080 1010 V 1920 Z" fill={mix([112, 168, 76], [176, 140, 84], br)} />
        <path d="M -20 1010 H 1100 M -20 1040 H 1100" stroke="#7A5A3A" strokeWidth={7} />{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={40 + i * 200} y={970} width={18} height={100} fill="#7A5A3A" />)}
        <Grass x0={-10} x1={1090} y={1340} h={90 * (1 - br * 0.7)} n={120} seed={9} t={t} colors={[mix([72, 140, 60], [160, 124, 70], br), mix([110, 176, 78], [190, 152, 92], br)]} />
        <Cow x={300} y={1090} s={1.25} t={t} /><Cow x={800} y={1075} s={1.1} t={t + 2} flip />
        {pats.map(([x, y, s], i) => <Pat key={i} x={x} y={y} s={s} k={smooth(n, i * 0.09, i * 0.09 + 0.12) * (1 - smooth(cl, i * 0.08, i * 0.08 + 0.2))} />)}
        {t > b - 0.2 ? [[0, 1210, 1.3], [-260, 1300, 1.6], [-520, 1240, 1.2], [-700, 1310, 1.4]].map(([d, y, s], i) => { const x = d + (t - b + 0.2) * 330; return <g key={i}><Beetle x={x} y={y} s={s * 0.8} t={t * 1.6 + i} c="#1F2A44" /><g transform={`translate(${x + 112 * s} ${y - 14 * s}) rotate(${x * 0.9})`}><circle r={46 * s} fill="#5E3E20" /><path d={`M ${-26 * s} ${-10 * s} q ${20 * s} ${-18 * s} ${44 * s} 0 M ${-20 * s} ${18 * s} h ${36 * s}`} stroke="#7E5A34" strokeWidth={8} fill="none" strokeLinecap="round" /></g></g>; }) : null}
      </Svg>
        <Label x={540} y={460} o={smooth(t, a + 0.2, a + 0.6) * (1 - smooth(t, g - 0.2, g))} size={70}>オーストラリア</Label>
        <Label x={540} y={480} o={smooth(t, b + 0.5, b + 0.9)} size={100} color={GOLD}>フンコロガシ</Label>
      </AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

/** 現実：生き物の大半は虫。でも、減っている。 */
const Return: React.FC<P> = ({ scene, t }) => {
  const l = cueAt(scene, "less"), r = cueAt(scene, "rate");
  const seen = smooth(t, 0, 1.4), k = smooth(t, l + 0.3, r + 1.5);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#FBF3DC, #F0DDB4 60%, #6E5836)" }}>
      <Svg>
        {Array.from({ length: 48 }, (_, i) => {
          const x = 110 + (i % 6) * 172, y = 420 + Math.floor(i / 6) * 118, on = clamp01(seen * 1.8 - (i % 11) * 0.075), h = ((i * 29) % 48) / 48;
          const o = on * (h < 0.38 ? 1 - 0.86 * clamp01((k - h) * 5) : 1), p = { x, y, s: 0.62 * on, t: t + i, rot: Math.sin(t * 2 + i) * 8, o };
          if (i % 8 === 7) return i % 16 === 7 ? <g key={i} transform={`translate(${x} ${y + 14}) scale(${0.36 * on})`}><Bird x={0} y={0} s={1} flap={0.2} /></g> : <g key={i} transform={`translate(${x} ${y + 24}) scale(${0.5 * on})`}><Cow x={0} y={60} s={0.6} t={t} /></g>;
          return [<Butterfly key={i} {...p} c={COL[i % 5 === 1 ? 0 : i % 5]} />, <Bee key={i} {...p} />, <Lady key={i} {...p} />, <Beetle key={i} {...p} />, <Fly key={i} {...p} s={0.85 * on} />, <Ant key={i} x={x} y={y + 20} s={0.55 * on} w={t * 8 + i} />, <Butterfly key={i} {...p} c="#6FB4FF" />][i % 7];
        })}
      </Svg>
      <AbsoluteFill style={{ background: "#0C1222", opacity: 0.62 * smooth(t, r - 0.1, r + 0.3) }} />
      <Label x={540} y={700} o={smooth(t, r, r + 0.4)} size={56}>減る速さ（報告例）</Label>
      <Label x={540} y={840} o={smooth(t, r + 0.2, r + 0.6)} size={150} color={GOLD}><span style={{ fontSize: 80, color: "#fff" }}>年に </span>1〜2%</Label>
    </AbsoluteFill>
  );
};

/** 締め：葉っぱの上のテントウムシと、のぞきこむ人。 */
const End: React.FC<P> = ({ scene, t, dur }) => {
  const l = cueAt(scene, "look"), up = smooth(t, dur - 1.7, dur - 0.2);
  const x = lerp(300, 760, clamp01(t / (dur - 1.8))), y = 1010 - Math.sin(((x - 160) / 760) * Math.PI) * 76;
  return (
    <AbsoluteFill>
      <Sky from="#9CD3EA" to="#FFF4D2" end={64} /><Glow x={850} y={560} r={430} o={0.6} />
      <Svg>
        <g opacity={smooth(t, l - 0.5, l + 0.4) * 0.9} transform="translate(860 1130)"><Person x={0} y={380} h={850} fill="#7FA3B4" /></g>
        <rect x={0} y={1290} width={1080} height={640} fill="#5C8E4C" />{[[180, 640, 120], [420, 520, 80], [930, 860, 130], [700, 700, 70], [90, 900, 90]].map(([a, b, r], i) => <circle key={i} cx={a} cy={b} r={r} fill="#8CCB74" opacity={0.28} />)}
        <path d="M 540 1930 Q 500 1500 160 1090" stroke="#4E8E42" strokeWidth={24} fill="none" /><path d="M 100 1100 Q 380 860 960 1020 Q 700 1290 340 1230 Q 180 1190 100 1100 Z" fill="#5FAE4C" /><path d="M 100 1100 Q 480 1010 960 1020" stroke="#A4DC84" strokeWidth={11} fill="none" />{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${270 + i * 130} ${1070 - i * 8} q 60 50 40 130 M ${270 + i * 130} ${1070 - i * 8} q 40 -50 110 ${-86 + Math.abs(i - 1) * 20}`} stroke="#8CCB74" strokeWidth={6} fill="none" />)}
        <circle cx={420} cy={1120} r={26} fill="#E4F8FF" opacity={0.85} /><circle cx={411} cy={1110} r={8} fill="#fff" />
        <Lady x={x + up * 160} y={y - 34 - up * 620} s={1.7 - up * 0.5} t={t} rot={up * -34 + Math.sin(t * 9) * 3 * (1 - up)} open={up > 0 ? 0.6 + 0.4 * Math.sin(t * 40) : 0} />
        <Grass x0={-10} x1={1090} y={1400} h={190} n={80} seed={9} t={t} />
        <Flakes n={28} t={t} vx={24} vy={-18} color="#FFFBE0" r={6} seed={5} o={0.7} />
      </Svg>
    </AbsoluteFill>
  );
};

export const insectViews: Views = { hook: Hook, night: Night, bird: Nest, flower: Bloom, food: Food, dung: Dung, return: Return, end: End };
