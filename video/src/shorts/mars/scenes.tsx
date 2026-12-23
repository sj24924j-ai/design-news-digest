import { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { Views } from "../Short";
import { clamp01, Flakes, Grass, Hills, mix, Person, Sky, Svg } from "../kit";
import { Astro } from "../hole/scenes";
import { GOLD, Label } from "../moon/hud";
import { ridge } from "../moon/landScenes";
import { Flame, Mol } from "../props";
import { Glow, Thermo } from "../sun/scenes";
import { cueAt, lerp, rand, smooth, type P } from "../util";

/** 火星の大地。dusk: 夕暮れ(0〜1)。 */
const Ground: React.FC<{ base?: number; dusk?: number; seed?: number }> = ({ base = 1120, dusk = 0, seed = 3 }) => {
  const g = (a: [number, number, number], b: [number, number, number]) => mix(a, b, dusk);
  const { a, b, rocks } = useMemo(() => { const R = rand(seed); return { a: ridge(seed + 50, 1080, 330, 0.55), b: ridge(seed + 61, 1110, 180, 0.52), rocks: Array.from({ length: 30 }, () => [R() * 1100, R() ** 1.4, 0.5 + R(), R()]) }; }, [seed]);
  return (
    <g transform={`translate(0 ${base - 1120})`}>
      <path d={a} fill={g([196, 128, 92], [66, 52, 62])} /><path d={b} fill={g([174, 98, 62], [50, 38, 46])} />
      <path d="M 0 2300 V 1110 Q 300 1076 620 1108 T 1080 1096 V 2300 Z" fill={g([188, 104, 62], [44, 32, 38])} /><path d="M 0 2300 V 1230 Q 360 1180 700 1226 T 1080 1200 V 2300 Z" fill={g([158, 80, 46], [32, 23, 29])} />
      {rocks.map(([x, k, s, c], i) => { const y = 1130 + k * 400, q = (0.35 + k * 1.3) * s; return <g key={i} transform={`translate(${x} ${y}) scale(${q})`}><path d="M -46 6 L -34 -26 L -6 -38 L 28 -28 L 46 6 Q 0 16 -46 6 Z" fill={c > 0.5 ? g([122, 60, 38], [26, 18, 24]) : g([140, 74, 46], [34, 24, 30])} /><path d="M -34 -26 L -6 -38 L 28 -28 L 4 -16 Z" fill={g([206, 132, 90], [72, 56, 68])} /></g>; })}
    </g>
  );
};
const MarsSky: React.FC = () => <Sky from="#B98662" to="#F0CFA4" />;
/** 居住テント。 */
const Hab: React.FC<{ x: number; y: number; s: number; lit?: number }> = ({ x, y, s, lit = 0 }) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M -170 0 Q -170 -170 0 -170 Q 170 -170 170 0 Z" fill="#E9EDF2" /><path d="M 40 -166 Q 170 -150 170 0 H 60 Z" fill="#B9C3CF" />{[-90, 0, 90].map((a) => <path key={a} d={`M ${a} 0 Q ${a * 0.7} -110 0 -170`} stroke="#97A3B2" strokeWidth={5} fill="none" />)}<rect x={-34} y={-90} width={68} height={90} rx={30} fill="#5B6A7E" /><circle cx={-104} cy={-70} r={22} fill={lit > 0 ? "#FFD98A" : "#6E8CA8"} /><circle cx={106} cy={-70} r={22} fill={lit > 0 ? "#FFD98A" : "#6E8CA8"} /></g>;
export const Rocket: React.FC<{ x: number; y: number; s: number; t: number; fire: number; rot?: number }> = ({ x, y, s, t, fire, rot = 0 }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}><g transform="translate(0 6) scale(1 -1)"><Flame x={0} y={0} s={1.5} t={t} k={fire} /></g><path d="M -56 -20 L -96 30 L -92 -90 L -50 -130 Z M 56 -20 L 96 30 L 92 -90 L 50 -130 Z" fill="#D9482B" /><path d="M -56 0 V -260 Q -50 -380 0 -420 Q 50 -380 56 -260 V 0 Z" fill="#F4F6FA" /><path d="M 14 0 V -416 Q 50 -376 56 -260 V 0 Z" fill="#C5CEDA" /><circle cy={-264} r={27} fill="#39506E" stroke="#97A3B2" strokeWidth={8} /><rect x={-40} y={0} width={80} height={20} fill="#4A5262" /></g>;

/** 冒頭：飛び去るロケットと、残された人。 */
const Hook: React.FC<P> = ({ scene, t }) => {
  const at = cueAt(scene, "vanish");
  const u = clamp01((t + 0.4) / (at + 1.9)), y = lerp(900, -520, u ** 2.1);
  return (
    <AbsoluteFill style={{ transform: `translate(${Math.sin(t * 70) * 5 * (1 - u)}px, 0) scale(1.02)` }}>
      <MarsSky />
      <Svg>
        <Ground base={960} />
        <Hab x={190} y={1010} s={0.7} />
        {Array.from({ length: 26 }, (_, i) => { const p = (i / 26 + t * 0.35) % 1, h = lerp(1000, y + 40, clamp01(p * 1.2)); return <circle key={i} cx={690 + (i % 2 ? 1 : -1) * p * (h > 860 ? 330 : 40)} cy={Math.min(1000, h + 60)} r={32 + p * 74} fill="#F2DCC4" opacity={0.6 * (1 - p)} />; })}
        <Rocket x={690} y={y} s={0.78} t={t} fire={1} rot={u * 5} />
        <ellipse cx={400} cy={1098} rx={80} ry={14} fill="#000" opacity={0.3} />
        <Astro x={400} y={945} s={1.2} w={Math.sin(t * 5) * 1.5} rot={-3} />
        <Flakes n={60} t={t} vx={-420} vy={30} color="#F4D3B0" r={6} seed={3} o={0.6} />
      </Svg>
    </AbsoluteFill>
  );
};

/** 宇宙服が命綱：1/100以下の気圧、沸騰、マイナス60度。 */
const Air: React.FC<P> = ({ scene, t }) => {
  const b = cueAt(scene, "boil"), c = cueAt(scene, "cold");
  const z = smooth(t, b - 0.35, b + 0.05) * (1 - smooth(t, c - 0.35, c)), cold = smooth(t, c - 0.35, c);
  const pr = smooth(t, 0.4, 1.8), first = 1 - smooth(t, b - 0.35, b);
  return (
    <AbsoluteFill>
      <MarsSky /><AbsoluteFill style={{ background: "#0B2A5A", opacity: cold * 0.42 }} />
      <Svg>
        <Ground base={1130} />
        <g opacity={1 - z}><ellipse cx={390} cy={1252} rx={130} ry={20} fill="#000" opacity={0.3} /><Astro x={390 + Math.sin(t * 44) * 4 * cold} y={990} s={2.05} w={t * 0.8} /></g>
        {/* 気圧の比べ棒 */}
        <g opacity={first}><rect x={700} y={560} width={110} height={560} rx={16} fill="rgba(20,10,8,.55)" /><rect x={700} y={lerp(1120, 560, pr)} width={110} height={560 * pr} rx={16} fill="#6FC3F0" /><rect x={870} y={560} width={110} height={560} rx={16} fill="rgba(20,10,8,.55)" /><rect x={870} y={1114} width={110} height={6} fill="#FF7A4A" /></g>
        {/* 沸騰する水 */}
        <g opacity={z}><path d="M 320 620 H 760 M 350 620 V 1080 Q 350 1160 430 1160 H 650 Q 730 1160 730 1080 V 620" stroke="#fff" strokeWidth={16} fill="rgba(255,255,255,.14)" strokeLinejoin="round" strokeLinecap="round" /><path d={`M 360 ${790} ${Array.from({ length: 19 }, (_, i) => `L ${360 + i * 20} ${790 + Math.sin(i * 1.3 + t * 17) * 15}`).join(" ")} V 1080 Q 720 1150 650 1150 H 430 Q 360 1150 360 1080 Z`} fill="#5FB8E8" opacity={0.85} />{Array.from({ length: 34 }, (_, i) => { const p = (i / 34 + t * 0.95) % 1; return <circle key={i} cx={390 + ((i * 97) % 310) + Math.sin(p * 9 + i) * 9} cy={1130 - p * 340} r={8 + p * 21} fill="#E4F7FF" opacity={0.75} />; })}{Array.from({ length: 14 }, (_, i) => { const p = (i / 14 + t * 0.5) % 1; return <circle key={i} cx={420 + ((i * 71) % 250) + Math.sin(p * 6 + i) * 40} cy={780 - p * 330} r={24 + p * 60} fill="#fff" opacity={0.45 * (1 - p)} />; })}</g>
        <Flakes n={110} t={t} vx={-620} vy={50} color={cold > 0.5 ? "#E4F2FF" : "#F4D3B0"} r={7} seed={3} o={0.75} />
      </Svg>
      <Label x={755} y={1165} o={first} size={48}>地球</Label><Label x={925} y={1165} o={first} size={48} color="#FFB08A">火星</Label><Label x={840} y={480} o={first * smooth(t, 1.2, 1.6)} size={90} color={GOLD}>1/100以下</Label>
      <Label x={540} y={470} o={z} size={92} color={GOLD}>37℃で沸騰</Label>
      <Thermo x={840} y={800} v={lerp(0, -60, smooth(t, c, c + 1.6))} o={cold} />
    </AbsoluteFill>
  );
};

/** 遠くの惑星（模様は帯と斑点）。 */
const Ball: React.FC<{ x: number; y: number; r: number; kind: "earth" | "mars" }> = ({ x, y, r, kind }) => { const id = `bl${kind}${Math.round(x)}`; return <g transform={`translate(${x} ${y})`}><defs><radialGradient id={id} cx=".35" cy=".3" r=".85"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".7" /></radialGradient><clipPath id={`${id}c`}><circle r={r} /></clipPath></defs><circle r={r} fill={kind === "earth" ? "#2F7FC8" : "#C8643A"} /><g clipPath={`url(#${id}c)`} transform={`scale(${r / 100})`}>{kind === "earth" ? <><path d="M -70 -60 Q -20 -90 10 -50 Q -10 -20 -40 -20 Q -30 20 -50 60 Q -80 10 -70 -60 Z M 20 -20 Q 60 -40 80 0 Q 70 50 40 60 Q 10 20 20 -20 Z" fill="#5EA85A" /><path d="M -100 -30 q 50 -20 90 0 M -20 40 q 50 -16 100 4 M -60 80 h 90" stroke="#fff" strokeWidth={11} opacity={0.8} fill="none" strokeLinecap="round" /></> : <><path d="M -90 0 Q -20 -36 60 -10 Q 90 10 40 24 Q -30 14 -90 30 Z" fill="#8E3E24" opacity={0.7} /><circle cx={30} cy={-50} r={16} fill="#8E3E24" opacity={0.5} /><circle cx={-40} cy={54} r={20} fill="#E08A5A" opacity={0.6} /><ellipse cy={-96} rx={40} ry={14} fill="#fff" /></>}</g><circle r={r} fill={`url(#${id})`} /></g>; };

/** 助けを呼ぶ：片道最大約24分、返事は48分後。 */
const Signal: React.FC<P> = ({ scene, t }) => {
  const r = cueAt(scene, "reply"), A: [number, number] = [230, 1040], B: [number, number] = [850, 640];
  const go = smooth(t, 0.4, 3.0), bk = smooth(t, r + 0.1, r + 1.7), p = bk > 0 ? 1 - bk : go;
  const m = Math.round(24 * go + 24 * bk), x = lerp(A[0], B[0], p), y = lerp(A[1], B[1], p) - Math.sin(p * Math.PI) * 110;
  return (
    <AbsoluteFill>
      <Sky from="#02040B" to="#0A1024" stars={1} milky={0.3} x={-t * 4} />
      <Svg>
        <path d={`M ${A[0]} ${A[1]} Q 540 ${(A[1] + B[1]) / 2 - 220} ${B[0]} ${B[1]}`} stroke="#fff" strokeWidth={6} strokeDasharray="4 24" strokeLinecap="round" fill="none" opacity={0.4} />
        <Ball x={A[0]} y={A[1]} r={165} kind="mars" /><Ball x={B[0]} y={B[1]} r={125} kind="earth" />
        <g transform={`translate(${A[0]} ${A[1] - 160}) scale(.42)`}><Astro x={0} y={-124} w={t * 2} /></g>
        <circle cx={x} cy={y} r={60 + 14 * Math.sin(t * 9)} fill={GOLD} opacity={0.22} /><circle cx={x} cy={y} r={27} fill={GOLD} />{[1, 2, 3].map((i) => <circle key={i} cx={x} cy={y} r={27 + ((t * 80 + i * 40) % 120)} fill="none" stroke={GOLD} strokeWidth={5} opacity={0.6 * (1 - ((t * 80 + i * 40) % 120) / 120)} />)}
      </Svg>
      <Label x={230} y={1240} size={48} color="#FFB08A">火星</Label><Label x={850} y={810} size={48} color="#9FD6FF">地球</Label>
      <Label x={330} y={500} size={42} o={smooth(t, 0.2, 0.6)}>{bk > 0 ? "返事まで" : "届くまで"}</Label>
      <Label x={330} y={620} size={170} color={GOLD} o={smooth(t, 0.2, 0.6)}>{m}<span style={{ fontSize: 80, color: "#fff" }}>分</span></Label>
    </AbsoluteFill>
  );
};

/** 体は軽い：同じジャンプでも、2倍以上の高さ。 */
const Jump: React.FC<P> = ({ scene, t }) => {
  const j = cueAt(scene, "jump"), v = Math.round(lerp(100, 38, smooth(t, 0.3, 1.8)));
  // 同じ初速：高さは 1/0.38 倍、滞空時間も 1/0.38 倍
  const T = 0.72, u = Math.max(0, t - j - 0.15);
  const h = (g: number) => { const d = T / g, q = (u % (T / 0.38 + 0.15)) / d; return u > 0 && q < 1 ? (4 * q * (1 - q) * 130) / g : 0; };
  const e = h(1), m = h(0.38), G = 1235;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: "inset(0 540px 0 0)" }}><Sky from="#4E9ED6" to="#E4F1E0" /><Svg><Hills base={1130} far="#9CC4B8" near="#6FA886" trees="#3F7E56" seed={7} /><rect x={0} y={1200} width={1080} height={760} fill="#5C9E50" /></Svg></AbsoluteFill>
      <AbsoluteFill style={{ clipPath: "inset(0 0 0 540px)" }}><MarsSky /><Svg><Ground base={1090} /></Svg></AbsoluteFill>
      <Svg>
        <rect x={535} y={0} width={10} height={1920} fill="#fff" />
        {[[270, 1], [810, 0.38]].map(([x, g]) => <g key={x} opacity={smooth(t, j + 0.3, j + 0.7)}><path d={`M ${x - 200} ${G - 130 / g} H ${x + 200}`} stroke={GOLD} strokeWidth={8} strokeDasharray="20 14" /></g>)}
        <ellipse cx={270} cy={G} rx={90 - e * 0.15} ry={15} fill="#000" opacity={0.3} /><ellipse cx={810} cy={G} rx={90 - m * 0.12} ry={15} fill="#000" opacity={0.3} />
        <Astro x={270} y={G - 156 - e} s={1.26} w={e > 0 ? 1.6 : 0} /><Astro x={810} y={G - 156 - m} s={1.26} w={m > 0 ? 1.6 : 0} />
      </Svg>
      <Label x={270} y={430} size={60}>地球</Label><Label x={810} y={430} size={60}>火星</Label>
      <Label x={270} y={540} size={104}>100%</Label><Label x={810} y={540} size={104} color={GOLD}>{v}%</Label>
      <Label x={810} y={G + 40} o={smooth(t, j + 1.0, j + 1.4)} size={50} color={GOLD}>約2.6倍</Label>
    </AbsoluteFill>
  );
};

/** 青い夕焼け：太陽の大きさは約3分の2。 */
const Sunset: React.FC<P> = ({ scene, t }) => {
  const s = cueAt(scene, "size"), k = smooth(t, s, s + 0.6), y = lerp(745, 815, clamp01(t / 10));
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#4A3A3C 0, #7A6A6C 24%, #8E9CB4 46%, #A9CBE8 58%)" }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 620px ${y}px, #EAF7FF 0, rgba(130,200,255,.95) 90px, rgba(80,150,235,.62) 260px, rgba(80,130,200,.25) 480px, transparent 720px)` }} />
      <Svg>
        <circle cx={620} cy={y} r={54} fill="#fff" />
        <Ground base={1090} dusk={1} seed={8} />
        <Astro x={260} y={1050} s={1.35} w={0.4} filter="brightness(.42) saturate(.8)" />
        <Flakes n={60} t={t} vx={-160} vy={14} color="#D8EAFF" r={5} seed={9} o={0.5} />
        <g opacity={k}><rect x={130} y={400} width={820} height={270} rx={40} fill="rgba(10,16,32,.74)" /><circle cx={340} cy={520} r={84} fill="#FFE9A8" /><circle cx={740} cy={520} r={56} fill="#DDF1FF" /></g>
      </Svg>
      <Label x={340} y={636} o={k} size={36}>地球で見る太陽</Label><Label x={740} y={636} o={k} size={36}>火星で見る太陽</Label>
    </AbsoluteFill>
  );
};

/** 酸素をつくる：二酸化炭素から酸素へ。小型犬の10時間分。 */
const Moxie: React.FC<P> = ({ scene, t }) => {
  const m = cueAt(scene, "make"), d = cueAt(scene, "dog"), z = smooth(t, m - 0.35, m + 0.05), q = smooth(t, d - 0.35, d + 0.05);
  const v = Math.round(95 * smooth(t, 0.2, 1.5)), g = Math.round(122 * smooth(t, d + 0.1, d + 1.5)), br = Math.sin(t * 2.4);
  return (
    <AbsoluteFill>
      <MarsSky />
      <Svg>
        <Ground base={1150} />
        <g opacity={1 - z}>{Array.from({ length: 40 }, (_, i) => <Mol key={i} kind={i % 20 === 7 ? "n2" : "co2"} x={((i * 263 - t * 40) % 1160 + 1160) % 1160 - 40} y={620 + ((i * 137) % 560) + Math.sin(t * 1.4 + i) * 16} s={0.78} rot={i * 47 + t * 24} />)}</g>
        {z > 0 ? <g opacity={z * (1 - q)}>
          <rect x={340} y={700} width={400} height={360} rx={34} fill="#D9A23E" /><rect x={340} y={700} width={400} height={360} rx={34} fill="none" stroke="#FFE2A0" strokeWidth={12} /><rect x={250} y={840} width={100} height={84} fill="#8A95A4" /><rect x={730} y={840} width={100} height={84} fill="#8A95A4" /><circle cx={540} cy={880} r={96} fill="#2A1A10" /><circle cx={540} cy={880} r={74 + 6 * Math.sin(t * 9)} fill="#FF7A2A" opacity={0.85} /><circle cx={540} cy={880} r={40} fill="#FFE2A0" />{[0, 1, 2, 3].map((i) => <circle key={i} cx={390 + i * 100} cy={744} r={11} fill={Math.sin(t * 7 + i) > 0 ? "#7DFFB0" : "#3E6A4E"} />)}
          {Array.from({ length: 7 }, (_, i) => { const p = (i / 7 + t * 0.3) % 1; return <g key={i}><Mol kind="co2" x={-60 + p * 340} y={880 + Math.sin(p * 9 + i) * 34} s={0.85 * (1 - p * 0.3)} rot={i * 50 + t * 60} o={clamp01((1 - p) * 6)} /><Mol x={820 + p * 330} y={880 + Math.sin(p * 9 + i) * 44} s={0.8 + p * 0.3} rot={i * 50 + t * 60} o={clamp01(p * 6)} /></g>; })}
        </g> : null}
      </Svg>
      {q > 0 ? <AbsoluteFill style={{ opacity: q, background: "linear-gradient(#F6E2C0, #EFCFA0 58%, #A9713F 58.2%, #7E5230)" }}><Svg>
        <ellipse cx={540} cy={1160} rx={400} ry={96} fill="#8A4A5E" /><ellipse cx={540} cy={1136} rx={350} ry={74} fill="#C9768A" />
        <g transform={`translate(540 1120) scale(1.35 ${1.35 * (1 + br * 0.022)})`}><path d="M -190 0 Q -236 -40 -222 -80" stroke="#C98A4A" strokeWidth={24} fill="none" strokeLinecap="round" /><path d="M -196 6 Q -200 -116 -60 -120 Q 60 -120 96 -40 L 110 6 Z" fill="#E0A45E" /><path d="M -150 -100 Q -90 -130 -30 -118 Q -50 -60 -120 -56 Z" fill="#fff" opacity={0.75} /><ellipse cx={132} cy={-46} rx={82} ry={60} fill="#E9B06A" /><path d="M 84 -92 Q 40 -100 40 -34 Q 66 -20 92 -50 Z" fill="#A8683A" /><path d="M 158 -96 Q 214 -108 214 -46 Q 190 -26 170 -52 Z" fill="#A8683A" /><ellipse cx={146} cy={-22} rx={40} ry={26} fill="#FBEBD6" /><ellipse cx={148} cy={-36} rx={15} ry={10} fill="#241814" /><path d="M 100 -54 q 13 10 26 0 M 164 -54 q 13 10 26 0" stroke="#241814" strokeWidth={6} fill="none" strokeLinecap="round" /><rect x={70} y={-10} width={110} height={26} rx={13} fill="#E9B06A" /></g>
        {[0, 1, 2, 3, 4].map((i) => { const p = (i / 5 + t * 0.3) % 1; return <Mol key={i} x={lerp(980, 750, p)} y={lerp(700, 1060, p) + Math.sin(p * 8 + i) * 20} s={0.62} rot={i * 60 + t * 50} o={Math.sin(p * Math.PI)} />; })}
      </Svg>
        <Label x={540} y={470} size={180} color={GOLD}>{g}<span style={{ fontSize: 90 }}>g</span></Label><Label x={540} y={660} o={smooth(t, d + 2.2, d + 2.6)} size={76} color="#fff">＝ 小型犬の10時間分</Label>
      </AbsoluteFill> : null}
      <Label x={540} y={490} o={1 - z} size={180} color={GOLD}>{v}<span style={{ fontSize: 96 }}>%</span></Label>
      <Label x={150} y={1130} o={z * (1 - q)} size={46}>二酸化炭素</Label><Label x={935} y={1130} o={z * (1 - q)} size={56} color={GOLD}>酸素</Label>
    </AbsoluteFill>
  );
};

/** 迎えは遠い：26か月に1度の好機 → 7か月の旅 → 3年近く。 */
const Wait: React.FC<P> = ({ scene, t }) => {
  const r = cueAt(scene, "trip"), y = cueAt(scene, "years"), z = smooth(t, y - 0.35, y + 0.05);
  // 会合周期ぶん公転させ、もう一度並んだところで出発
  const k = smooth(t, 0.2, r - 0.3), CX = 540, CY = 850, R1 = 185, R2 = 300;
  const ae = -0.6 + k * 6.283 * 2.135, am = -0.6 + k * 6.283 * 1.135, tr = smooth(t, r, y - 0.4);
  const E = [CX + Math.cos(ae + tr * 3.67) * R1, CY + Math.sin(ae + tr * 3.67) * R1], M = [CX + Math.cos(am + tr * 1.95) * R2, CY + Math.sin(am + tr * 1.95) * R2];
  const sa = ae + tr * Math.PI, sr = (2 * R1 * R2) / (R1 + R2 + (R2 - R1) * Math.cos(tr * Math.PI)), S = [CX + Math.cos(sa) * sr, CY + Math.sin(sa) * sr];
  const mo = Math.round(26 * k), n = Math.round(33 * smooth(t, y, y + 1.8));
  return (
    <AbsoluteFill>
      <Sky from="#02040B" to="#0A1024" stars={1} milky={0.25} />
      <Glow x={CX} y={CY} r={170} o={0.95 * (1 - z)} />
      <Svg o={1 - z}>
        <circle cx={CX} cy={CY} r={44} fill="#FFF1B8" /><circle cx={CX} cy={CY} r={R1} fill="none" stroke="#6FB4FF" strokeWidth={4} opacity={0.5} /><circle cx={CX} cy={CY} r={R2} fill="none" stroke="#FF9A70" strokeWidth={4} opacity={0.5} />
        {tr > 0 ? <path d={Array.from({ length: 41 }, (_, i) => { const q = (i / 40) * tr, a = ae + q * Math.PI, rr = (2 * R1 * R2) / (R1 + R2 + (R2 - R1) * Math.cos(q * Math.PI)); return `${i ? "L" : "M"} ${CX + Math.cos(a) * rr} ${CY + Math.sin(a) * rr}`; }).join(" ")} stroke={GOLD} strokeWidth={9} fill="none" strokeDasharray="16 12" /> : null}
        <Ball x={E[0]} y={E[1]} r={36} kind="earth" /><Ball x={M[0]} y={M[1]} r={29} kind="mars" />
        {tr > 0 ? <circle cx={S[0]} cy={S[1]} r={17} fill="#fff" stroke={GOLD} strokeWidth={7} /> : null}
      </Svg>
      <Label x={540} y={455} o={smooth(t, 0.2, 0.6) * (1 - z)} size={108} color={GOLD}>{t < r - 0.1 ? <><span style={{ fontSize: 60, color: "#fff" }}>約</span>{mo}<span style={{ fontSize: 60, color: "#fff" }}>か月</span></> : <><span style={{ fontSize: 60, color: "#fff" }}>＋約</span>{Math.round(7 * tr)}<span style={{ fontSize: 60, color: "#fff" }}>か月の旅</span></>}</Label>
      {z > 0 ? <AbsoluteFill style={{ opacity: z }}><Sky from="#141020" to="#8E5A42" stars={0.8} /><Svg><Ground base={1160} dusk={0.62} /><Hab x={780} y={1235} s={1.15} lit={1} /><Flakes n={90} t={t} vx={-300} vy={24} color="#E8C4A4" r={7} seed={3} o={0.6} /><Astro x={330} y={1120} s={1.3} w={0.2} />
        {Array.from({ length: 36 }, (_, i) => { const x = 146 + (i % 12) * 66, yy = 640 + Math.floor(i / 12) * 78; return <g key={i} opacity={i < 33 ? 1 : 0.35}><rect x={x} y={yy} width={56} height={64} rx={8} fill="#F4EAD2" /><rect x={x} y={yy} width={56} height={15} rx={6} fill="#A8452F" />{i < n ? <path d={`M ${x + 13} ${yy + 25} l 30 28 m 0 -28 l -30 28`} stroke="#D9372F" strokeWidth={8} strokeLinecap="round" /> : null}</g>; })}
      </Svg><Label x={540} y={500} size={170} color={GOLD}><span style={{ fontSize: 80, color: "#fff" }}>約</span>{n}<span style={{ fontSize: 80, color: "#fff" }}>か月</span></Label></AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

/** 探査車（右向き）。 */
const Rover: React.FC<{ x: number; y: number; s: number; t: number; look?: number }> = ({ x, y, s, t, look = 0 }) => (
  <g transform={`translate(${x} ${y + Math.sin(t * 7) * 1.5}) scale(${s})`}>
    <path d="M -170 -120 L -210 -190 L -160 -200 L -120 -120 Z" fill="#4A4F5A" />
    <path d="M -130 -90 L -60 -46 L 0 -78 L 66 -46 M 0 -78 L 130 -96" stroke="#6E7684" strokeWidth={14} fill="none" strokeLinejoin="round" />
    <rect x={-150} y={-160} width={290} height={76} rx={10} fill="#EDEFF3" /><rect x={-150} y={-112} width={290} height={28} fill="#B9C0CB" /><rect x={-96} y={-146} width={70} height={26} fill="#C99A3A" />
    <path d="M 96 -160 V -270" stroke="#C5CCD6" strokeWidth={18} /><g transform={`rotate(${look} 96 -280)`}><rect x={52} y={-318} width={96} height={56} rx={10} fill="#EDEFF3" /><circle cx={126} cy={-290} r={18} fill="#1B2438" /><circle cx={132} cy={-296} r={6} fill="#8FD0FF" /><circle cx={80} cy={-290} r={11} fill="#1B2438" /></g>
    <path d="M 140 -120 L 210 -160 L 236 -92" stroke="#C5CCD6" strokeWidth={14} fill="none" strokeLinejoin="round" /><rect x={218} y={-100} width={36} height={40} rx={6} fill="#7E8896" />
    {[-130, -60, 66, 130].map((a) => <g key={a} transform={`translate(${a} -38) rotate(${t * 60})`}><circle r={38} fill="#3A3F4A" /><circle r={26} fill="#6E7684" />{[0, 60, 120].map((d) => <rect key={d} x={-36} y={-3} width={72} height={6} fill="#2A2E38" transform={`rotate(${d})`} />)}</g>)}
  </g>
);
/** 現実：まだ誰も行っていない。働いているのは探査ロボット。 */
const Return: React.FC<P> = ({ scene, t }) => {
  const r = cueAt(scene, "rover"), k = smooth(t, r - 0.6, r + 1.4);
  return (
    <AbsoluteFill>
      <MarsSky /><Glow x={840} y={560} r={220} o={0.7} />
      <Svg><circle cx={840} cy={560} r={40} fill="#FFFBEA" /><Ground base={1140} seed={5} />
        {[0, 1].map((i) => <path key={i} d={`M -20 ${1262 + i * 40} H ${lerp(-400, 440, k)}`} stroke="#6E3420" strokeWidth={14} strokeDasharray="16 10" opacity={0.6} />)}
        <Rover x={lerp(-380, 480, k)} y={1300} s={1.5} t={k < 1 ? t * 4 : t * 0.02} look={Math.sin(t * 1.6) * 12} />
        <Flakes n={50} t={t} vx={-240} vy={16} color="#F4D3B0" r={6} seed={3} o={0.6} />
      </Svg>
      <Label x={540} y={650} o={smooth(t, 0.9, 1.3) * (1 - smooth(t, r - 0.4, r))} size={170} color={GOLD}><span style={{ fontSize: 80, color: "#fff" }}>人類 </span>0<span style={{ fontSize: 80, color: "#fff" }}>人</span></Label>
    </AbsoluteFill>
  );
};

/** 締め：夜空の赤い星に手を振る。 */
const End: React.FC<P> = ({ scene, t }) => {
  const w = cueAt(scene, "wave"), k = smooth(t, w - 0.3, w + 0.5), tw = 1 + 0.18 * Math.sin(t * 5);
  return (
    <AbsoluteFill>
      <Sky from="#040817" to="#22335E" stars={1} milky={0.5} x={-t * 3} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 690px 620px, rgba(255,120,70,.6) 0, rgba(255,90,50,.22) 70px, transparent ${190 * tw}px)` }} />
      <Svg>
        <circle cx={690} cy={620} r={15 * tw} fill="#FFB08A" /><path d={`M 690 ${620 - 70 * tw} L 696 612 L ${690 + 70 * tw} 620 L 696 628 L 690 ${620 + 70 * tw} L 684 628 L ${690 - 70 * tw} 620 L 684 612 Z`} fill="#FF9A70" opacity={0.85} />
        <Hills base={1130} far="#1A2A50" near="#121E3C" trees="#0B142A" seed={33} /><path d="M 0 1920 V 1160 Q 300 1100 620 1150 T 1080 1130 V 1920 Z" fill="#070D1C" />
        <Person x={360} y={1136} h={210} fill="#02040A" /><Person x={480} y={1140} h={142} fill="#02040A" />
        {[[360, 1136, 1.5, 0], [480, 1140, 1.014, 1.5]].map(([x, y, s, p]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`} opacity={k}><path d={`M 15 -100 L 32 -124 L ${36 + Math.sin(t * 8 + p) * 9} -150`} stroke="#02040A" strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>)}
        <Grass x0={-10} x1={1090} y={1180} h={56} n={130} seed={12} t={t} colors={["#070D1C", "#0C1428"]} />
      </Svg>
    </AbsoluteFill>
  );
};

export const marsViews: Views = { hook: Hook, air: Air, signal: Signal, jump: Jump, sunset: Sunset, moxie: Moxie, wait: Wait, return: Return, end: End };
