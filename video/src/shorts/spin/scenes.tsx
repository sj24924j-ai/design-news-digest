import { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { Views } from "../Short";
import { City, clamp01, Flakes, Grass, Hills, House, mix, Person, Sky, Svg, Tree } from "../kit";
import { Space, toPx } from "../moon/globe";
import { GOLD, Label } from "../moon/hud";
import { cueAt, lerp, rand, smooth, type P } from "../util";

/** 冒頭：勢いよく回る地球が、急停止する。雲と塵だけが回り続ける。 */
const Hook: React.FC<P> = ({ scene, t }) => {
  const at = cueAt(scene, "stop");
  const W = 2.6;
  const ang = (x: number) => (x < at ? x * W : at * W + (W * 0.12) * (1 - Math.exp(-(x - at) / 0.12)));
  const shake = t > at ? Math.exp(-(t - at) * 3) * 22 : 0;
  const streak = 1 - smooth(t, at - 0.02, at + 0.12);
  const cy = 700;
  return (
    <AbsoluteFill style={{ transform: `translate(${Math.sin(t * 90) * shake}px, ${Math.cos(t * 77) * shake * 0.6}px)` }}>
      <Sky from="#02040B" to="#050A18" stars={1} milky={0.3} x={-t * 6} />
      <Space
        earth={{ pos: [0, (960 - cy) / 192, 0], r: 1.82, spin: 1.2 + ang(t), tilt: 12, sun: [-0.5, 0.45, 0.85], drift: t < at ? 0 : -(t - at) * 0.16 }}
        dust={{ pos: [0, (960 - cy) / 192, 0], r: 1.75, p: (t - at) / 3.2 }}
      />
      <Svg o={streak}>
        <g transform={`translate(540 ${cy}) rotate(12)`} fill="none" strokeLinecap="round">
          {[0, 1, 2, 3, 4].map((i) => {
            const y = (i - 2) * 120, rx = Math.sqrt(1 - (y / 400) ** 2) * 415;
            return <path key={i} d={`M ${-rx} ${y} A ${rx} ${46 - Math.abs(i - 2) * 9} 0 0 0 ${rx} ${y}`} stroke="#fff" strokeWidth={5} strokeDasharray="90 210" strokeDashoffset={-t * 1500 - i * 130} opacity={0.6} />;
          })}
          <path d="M -520 40 A 520 120 0 0 0 480 90" stroke={GOLD} strokeWidth={12} /><path d="M 440 62 L 494 82 L 462 132" stroke={GOLD} strokeWidth={12} strokeLinejoin="round" />
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

export const Car: React.FC<{ x: number; y: number; c: string; rot?: number }> = ({ x, y, c, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot} 0 -30)`}>
    <path d="M -86 -14 L -84 -44 Q -60 -50 -48 -52 L -26 -80 L 34 -80 L 58 -50 Q 84 -46 88 -36 L 88 -14 Z" fill={c} />
    <path d="M -38 -52 L -20 -73 L 2 -73 L 2 -52 Z M 10 -52 L 10 -73 L 30 -73 L 46 -52 Z" fill="#BFE0EE" />
    <circle cx={-50} cy={-12} r={17} fill="#15171c" /><circle cx={52} cy={-12} r={17} fill="#15171c" /><circle cx={-50} cy={-12} r={7} fill="#9aa" /><circle cx={52} cy={-12} r={7} fill="#9aa" />
  </g>
);

/** 1秒後：地面だけが止まり、人も車も東（右）へ飛んでいく。 */
const Street: React.FC<P> = ({ scene, t }) => {
  const eq = cueAt(scene, "equator"), sp = cueAt(scene, "speed"), halt = cueAt(scene, "halt"), fly = cueAt(scene, "fly");
  const speed = t < sp ? 1700 * smooth(t, eq - 0.1, eq + 1.2) : lerp(1700, 1300, smooth(t, sp, sp + 0.7));
  const shake = t > halt ? Math.exp(-(t - halt) * 2.2) * 20 : 0;
  const base = 1130;
  // 止まるまでは景色ごと流れて見せる（地面が動いている）
  const run = t < halt ? t : halt;
  const scroll = -((run * 420) % 1);
  const go = (i: number) => Math.max(0, t - fly + 0.25 - (i % 5) * 0.1);
  const px = (x: number, i: number) => x + go(i) ** 2 * 620;
  const py = (y: number, i: number, k: number) => y - go(i) ** 1.6 * 210 * k;
  return (
    <AbsoluteFill style={{ transform: `translate(${Math.sin(t * 80) * shake}px, ${Math.cos(t * 67) * shake * 0.5}px)` }}>
      <Sky from="#3E8FD0" to="#BFE3F2" />
      <Svg>
        <circle cx={860} cy={520} r={60} fill="#FFF6D0" /><circle cx={860} cy={520} r={110} fill="#FFF6D0" opacity={0.25} />
        {[0, 1, 2, 3].map((i) => { const x = ((i * 330 + (t < halt ? t * 26 : halt * 26 + (t - halt) * 900)) % 1500) - 200; return <g key={i} fill="#fff" opacity={0.85}><ellipse cx={x} cy={470 + (i % 2) * 110} rx={105} ry={26} /><circle cx={x - 28} cy={452 + (i % 2) * 110} r={34} /><circle cx={x + 24} cy={444 + (i % 2) * 110} r={42} /></g>; })}
        <City base={base - 60} seed={4} min={3} max={7} wall={[122, 138, 158]} wall2={[205, 196, 182]} back="#9DBCD2" off="rgba(40,70,100,.55)" dmg={smooth(t, fly + 0.8, fly + 6) * 0.35} />
        <rect x={0} y={base - 62} width={1080} height={24} fill="#C9CDD1" /><rect x={0} y={base - 38} width={1080} height={900} fill="#4A4E57" />
        {Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 160 - 60 + scroll} y={base + 62} width={90} height={12} fill="#F3EFD9" />)}
        <rect x={0} y={base + 150} width={1080} height={800} fill="#3B3E46" />
        {t > fly - 0.3 ? <Flakes n={50} t={t} vx={2600} vy={0} color="#fff" r={4} stretch={190} o={smooth(t, fly - 0.3, fly + 0.4) * 0.8} seed={8} /> : null}
        {/* 地面が止まった合図 */}
        <line x1={0} x2={1080} y1={base - 38} y2={base - 38} stroke="#FF5A3C" strokeWidth={14} opacity={smooth(t, halt, halt + 0.15) * (1 - smooth(t, halt + 1.4, halt + 2))} />
        {[["#D9482B", 190], ["#2F6FB3", 520], ["#F2C230", 850], ["#5B8C5A", -260], ["#E9E6DF", -620], ["#8A5AA8", -1050], ["#D9482B", -1500], ["#2F6FB3", -2050]].map(([c, x], i) => <Car key={i} c={c as string} x={px((x as number) , i)} y={py(base + 40 + (i % 2) * 74, i, 0.9)} rot={go(i) * 150} />)}
        {[70, 330, 400, 690, 1000, -180, -420, -700, -980, -1350, -1700, -2200].map((x, i) => <Person key={i} x={px(x, i * 0.6)} y={py(base - 34, i * 0.6, 1.25)} h={118} fill={["#26324a", "#7A2F3B", "#2F5D50", "#4b3d6b", "#8a5a2b"][i % 5]} walk={t < halt ? t * 6 + i : 0} rot={go(i * 0.6) * 230} />)}
      </Svg>
      {/* 速さの表示 */}
      <div style={{ opacity: smooth(t, eq - 0.1, eq + 0.3) * (1 - smooth(t, halt - 0.1, halt + 0.1)) }}>
        <div style={{ position: "absolute", left: 215, top: 400, width: 650, height: 310, borderRadius: 36, background: "rgba(10,20,42,.72)" }} />
        <Label x={540} y={440} size={44}>{t < sp ? "赤道" : "東京"}</Label>
        <Label x={540} y={540} size={150} color={GOLD}>{Math.round(speed / 10) * 10}<span style={{ fontSize: 56 }}> km/h</span></Label>
        <Svg><g stroke={GOLD} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" transform={`translate(${Math.sin(t * 7) * 14} 0)`}><path d="M 380 650 L 690 650 M 650 615 L 695 650 L 650 685" /></g></Svg>
        <Label x={330} y={650} size={46}>東へ</Label>
      </div>
      <Label x={540} y={base - 105} o={smooth(t, halt, halt + 0.15) * (1 - smooth(t, halt + 1.4, halt + 2))} size={74} color="#FF7A5C">地面だけ 停止</Label>
    </AbsoluteFill>
  );
};

/** 数分後：音より速い暴風が街をなぎ倒す。 */
const Storm: React.FC<P> = ({ scene, t, dur }) => {
  const g = cueAt(scene, "gust");
  const k = smooth(t, g - 0.4, g + 0.5);
  const shake = 3 + 12 * k;
  return (
    <AbsoluteFill style={{ transform: `translate(${Math.sin(t * 60) * shake}px, ${Math.cos(t * 47) * shake * 0.5}px) scale(1.03)` }}>
      <Sky from={mix([62, 52, 48], [40, 24, 20], k)} to={mix([190, 150, 110], [168, 92, 48], k)} />
      <Svg>
        {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={((i * 260 + t * (500 + i * 40)) % 1900) - 400} cy={430 + (i % 4) * 95} rx={330} ry={62} fill="#5A4436" opacity={0.35} />)}
        <City base={1180} seed={4} min={4} max={8} wall={[92, 84, 80]} wall2={[140, 122, 104]} back="#8A6E58" off="rgba(20,14,12,.5)" lean={lerp(0.6, 4, k)} dmg={smooth(t, g - 0.2, dur + 0.8)} />
        <rect x={0} y={1178} width={1080} height={800} fill="#3A2F2A" />
        <Flakes n={90} t={t} vx={lerp(1500, 3200, k)} vy={60} color="#F1D9B8" r={6} stretch={lerp(120, 260, k)} o={0.75} seed={3} />
        {Array.from({ length: 26 }, (_, i) => {
          const q = ((t * (0.75 + (i % 5) * 0.13) + i * 0.237) % 1), s = 12 + (i % 6) * 9;
          return <rect key={i} x={-120 + q * 1400} y={560 + ((i * 97) % 640) - Math.sin(q * 3.1) * 120} width={s * 1.7} height={s} fill={["#2A211D", "#6B5648", "#A98B6C"][i % 3]} transform={`rotate(${t * 500 + i * 40} ${-120 + q * 1400} ${560 + ((i * 97) % 640)})`} opacity={k} />;
        })}
      </Svg>
      <Label x={540} y={470} o={smooth(t, g, g + 0.3)} size={96} color={GOLD}>音速 超え</Label>
    </AbsoluteFill>
  );
};

/** 数時間後：巨大津波が内陸の町をのみ込む。 */
const Wave: React.FC<P> = ({ scene, t, dur }) => {
  const r = cueAt(scene, "rise"), h = cueAt(scene, "hit");
  const up = smooth(t, r - 0.5, h), run = smooth(t, h - 0.2, dur + 0.5);
  const crest = lerp(1010, 540, up), front = lerp(120, 380, up) + run * 1000;
  const body = `M -60 1920 L -60 ${crest + 90} C ${front - 330} ${crest + 60} ${front - 260} ${crest - 10} ${front - 70} ${crest} C ${front + 70} ${crest + 10} ${front + 120} ${crest + 120} ${front + 60} ${crest + 190} C ${front + 70} ${crest + 110} ${front - 10} ${crest + 95} ${front - 60} ${crest + 170} C ${front - 120} ${crest + 330} ${front - 60} 1150 ${front + 130} 1190 L ${front + 620} 1920 Z`;
  return (
    <AbsoluteFill style={{ transform: `translate(${Math.sin(t * 50) * 6 * up}px, ${Math.cos(t * 43) * 5 * up}px) scale(1.02)` }}>
      <Sky from="#1C2B3D" to="#7C8B93" />
      <Svg>
        <defs><linearGradient id="wv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4FA3B5" /><stop offset=".35" stopColor="#1D5E7C" /><stop offset="1" stopColor="#0A2338" /></linearGradient></defs>
        <Hills base={1150} far="#5B6F7C" near="#435762" trees="#2C3E43" seed={12} />
        <rect x={0} y={1148} width={1080} height={800} fill="#3F5B3A" />
        {[[250, 0.9], [440, 1.1], [640, 0.95], [830, 1.15], [1010, 0.9]].map(([x, s], i) => { const q = clamp01((front - x + 90) / 260); return <House key={i} x={x + q * 240} y={1190 + (i % 2) * 26 - q * 130} s={s} rot={q * 34 * (i % 2 ? 1 : -1)} wall={["#D9C7A8", "#C9D3D6", "#E3D5C1"][i % 3]} roof={["#8A3B2E", "#3F4F63", "#6B4A2E"][i % 3]} />; })}
        {[340, 540, 735, 925].map((x, i) => { const q = clamp01((front - x + 60) / 240); return <Tree key={i} x={x + q * 160} y={1200} h={150} seed={i + 3} sway={q * 60} />; })}
        <path d={body} fill="#8FD0DA" opacity={0.5} transform="translate(34 14)" />
        <path d={body} fill="url(#wv)" />
        {Array.from({ length: 70 }, (_, i) => { const a = (i * 0.618) % 1, b = (i * 0.383 + t * 1.3) % 1; return <circle key={i} cx={front - 150 + a * 260 + b * 60} cy={crest - 18 + a * 160 + b * 90 - Math.sin(b * 3.14) * 90} r={5 + ((i * 7) % 17)} fill="#fff" opacity={(0.85 - b * 0.7) * up} />; })}
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${front - 420 - i * 150} 1900 C ${front - 380 - i * 130} 1400 ${front - 330 - i * 120} ${crest + 340} ${front - 190 - i * 110} ${crest + 110}`} stroke="#BFE7EC" strokeWidth={7} fill="none" opacity={0.28} />)}
        <Flakes n={60} t={t} vx={700} vy={300} color="#DDF1F4" r={4} seed={6} o={up * 0.8} />
      </Svg>
    </AbsoluteFill>
  );
};

/** 半年後：昼の側は灼熱、夜の側は極寒。 */
const Half: React.FC<P> = ({ scene, t }) => {
  const s = cueAt(scene, "split"), h = cueAt(scene, "hot"), c = cueAt(scene, "cold"), e = cueAt(scene, "edge");
  const cy = 830, hot = smooth(t, h - 0.2, h + 0.7), cold = smooth(t, c - 0.2, c + 0.7), lab = smooth(t, s, s + 0.5), ed = smooth(t, e + 0.3, e + 1);
  const R = 330, tx = 540 + R * 0.2;
  return (
    <AbsoluteFill>
      <Sky from="#02040B" to="#050914" stars={1} milky={0.25} x={-t * 3} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at -80px ${cy}px, rgba(255,${Math.round(210 - hot * 80)},${Math.round(130 - hot * 90)},${0.75}) 0, rgba(255,120,30,${0.12 + hot * 0.3}) 420px, transparent 900px)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 1160px ${cy}px, rgba(110,180,255,${cold * 0.42}) 0, transparent 700px)` }} />
      <Space earth={{ pos: [0, (960 - cy) / 192, 0], r: 1.72, spin: 4.0, tilt: 8, sun: [-1, 0.05, 0.2], split: 1, hot, cold, drift: 0.1 + t * 0.002 }} />
      <Svg>
        <g opacity={ed}><path d={`M 540 ${cy - R - 14} Q ${tx + 66} ${cy} 540 ${cy + R + 14}`} stroke={GOLD} strokeWidth={10} fill="none" strokeLinecap="round" /></g>
      </Svg>
      <Label x={165} y={455} o={lab} size={66} color="#FFD27A">昼 半年</Label>
      <Label x={915} y={455} o={lab} size={66} color="#A9CBFF">夜 半年</Label>
      <Label x={160} y={1200} o={hot} size={72} color="#FF9A55">灼熱</Label>
      <Label x={920} y={1200} o={cold} size={72} color="#BFE0FF">極寒</Label>
    </AbsoluteFill>
  );
};

/** その後：水が極へ集まり、赤道に大陸があらわれる。 */
const Ocean: React.FC<P> = ({ scene, t }) => {
  const d = cueAt(scene, "drain"), l = cueAt(scene, "land"), k = cueAt(scene, "sink");
  const cy = 830, sea = smooth(t, d, l + 1.6);
  const arrows = smooth(t, d, d + 0.4) * (1 - smooth(t, l + 1.2, l + 1.8));
  const lift = (t * 1.1) % 1;
  return (
    <AbsoluteFill>
      <Sky from="#02040B" to="#050914" stars={1} milky={0.3} x={-t * 4} />
      <Space earth={{ pos: [0, (960 - cy) / 192, 0], r: 1.78, spin: 5.5 - t * 0.075, tilt: 0, sun: [-0.45, 0.25, 0.95], sea, drift: 0.2 + t * 0.003 }} />
      <Svg>
        <g opacity={arrows} stroke="#7FE0FF" strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {[-190, 0, 190].map((x) => [1, -1].map((s) => <path key={`${x}${s}`} d={`M ${540 + x} ${cy - s * (40 + lift * 60)} l 0 ${-s * 95} m -28 ${s * 28} l 28 ${-s * 28} l 28 ${s * 28}`} opacity={1 - lift * 0.8} />))}
        </g>
      </Svg>
      <Label x={540} y={cy + 6} o={smooth(t, l + 0.4, l + 0.9) * (1 - smooth(t, k - 0.2, k + 0.1))} size={74} color={GOLD}>ひと続きの大陸</Label>
      <Label x={540} y={cy - 292} o={smooth(t, k, k + 0.5)} size={56} color="#9FE4FF">北の海</Label>
      <Label x={540} y={cy + 296} o={smooth(t, k + 0.2, k + 0.7)} size={56} color="#9FE4FF">南の海</Label>
    </AbsoluteFill>
  );
};

const Return: React.FC<P> = ({ scene, t }) => {
  const back = cueAt(scene, "back"), br = cueAt(scene, "brake"), ct = cueAt(scene, "count");
  const e = toPx(-1.0, -0.3), m = toPx(1.75, 1.6);
  const pull = smooth(t, br, br + 0.6), cnt = smooth(t, ct + 0.2, ct + 1.8);
  return (
    <AbsoluteFill>
      <Sky from="#02040B" to="#050914" stars={1} milky={0.28} x={-t * 5} />
      <Space
        earth={{ pos: [-1.0, -0.3, 0], r: 1.3, spin: 1.6 + smooth(t, back - 0.3, back + 0.6) * 0.6 + Math.max(0, t - back) * 0.55, tilt: 20, sun: [-0.5, 0.5, 0.9] }}
        moon={{ pos: [1.75, 1.6, 0], r: 0.52, sun: [-0.5, 0.35, 0.85], fade: smooth(t, br - 0.4, br + 0.3) }}
      />
      <Svg>
        <g opacity={pull}>
          {Array.from({ length: 7 }, (_, i) => { const q = 0.6 - (((i / 7) + t * 0.18) % 1) * 0.02 + ((i / 7 + t * 0.2) % 1) * 0.26; return <circle key={i} cx={lerp(e[0], m[0], q)} cy={lerp(e[1], m[1], q)} r={8} fill={GOLD} />; })}
        </g>
      </Svg>
      <Label x={790} y={1000} o={smooth(t, ct, ct + 0.4)} size={42} color="#DCE4F7">100年で 1日が</Label>
      <Label x={790} y={1085} o={smooth(t, ct, ct + 0.4)} size={92} color={GOLD}>+{(0.002 * cnt).toFixed(3)}<span style={{ fontSize: 48 }}> 秒</span></Label>
    </AbsoluteFill>
  );
};

/** 締め：星がめぐる夜空（地球が回っている証拠）。 */
const End: React.FC<P> = ({ t, dur }) => {
  const arcs = useMemo(() => { const R = rand(31); return Array.from({ length: 240 }, () => [14 + Math.sqrt(R()) * 1250, R() * 360, 0.6 + R() * 3.2, R()]); }, []);
  const a = 4 + 42 * smooth(t, -0.3, dur);
  const cx = 560, cy = 640;
  return (
    <AbsoluteFill>
      <Sky from="#040817" to="#24406E" end={60} />
      <Svg>
        <g fill="none" strokeLinecap="round">
          {arcs.map(([r, s, w, c], i) => { const p = (d: number) => `${cx + Math.cos((d * Math.PI) / 180) * r} ${cy + Math.sin((d * Math.PI) / 180) * r}`; return <path key={i} d={`M ${p(s)} A ${r} ${r} 0 0 0 ${p(s - a)}`} stroke={["#FFE3BD", "#CFE0FF", "#ffffff"][Math.floor(c * 3)]} strokeWidth={w} opacity={0.35 + c * 0.6} />; })}
        </g>
        <circle cx={cx} cy={cy} r={5} fill="#fff" />
        <Hills base={1180} far="#142443" near="#0C1730" trees="#060C1A" seed={3} />
        <path d="M 0 1920 L 0 1130 Q 300 1040 620 1160 T 1080 1190 L 1080 1920 Z" fill="#04070F" />
        <Person x={270} y={1100} h={190} fill="#04070F" /><Person x={362} y={1106} h={128} fill="#04070F" />
        <Grass x0={-10} x1={1090} y={1215} h={46} n={110} seed={4} t={t} colors={["#04070F"]} />
      </Svg>
    </AbsoluteFill>
  );
};

export const spinViews: Views = { hook: Hook, street: Street, storm: Storm, wave: Wave, half: Half, ocean: Ocean, return: Return, end: End };
