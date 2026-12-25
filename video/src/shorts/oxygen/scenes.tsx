import { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { Views } from "../Short";
import { City, clamp01, Flakes, Grass, Hills, mix, Person, Sky, Svg, Tree } from "../kit";
import { Space, toPx } from "../moon/globe";
import { GOLD, Label } from "../moon/hud";
import { Check, Cross, Flame, Mol, Smoke, Warn } from "../props";
import { Face } from "../sleep/scenes";
import { Car } from "../spin/scenes";
import { Glow } from "../sun/scenes";
import { cueAt, lerp, rand, smooth, type P } from "../util";

/** 冒頭：地球を包む酸素の分子が、はじけて消える。 */
const Hook: React.FC<P> = ({ scene, t }) => {
  const at = cueAt(scene, "vanish");
  const q = clamp01((t - at) / 0.9), k = smooth(t, at, at + 0.5);
  const [cx, cy] = toPx(0, 1.45);
  const ps = useMemo(() => { const R = rand(5); return Array.from({ length: 54 }, () => [R() * 6.283, 400 + R() * 150, 0.45 + R() * 0.55, R(), R() * 360]); }, []);
  return (
    <AbsoluteFill>
      <Sky from="#02040B" to="#070B18" stars={1} milky={0.3} x={-t * 5} />
      <Space earth={{ pos: [0, 1.45, 0], r: 1.85 * (1 + 0.02 * t), spin: 2.3 + t * 0.16, sun: [-0.45, 0.4, 0.8], bright: 1.08 - 0.25 * k }} />
      <Svg>
        {q < 1 ? ps.map(([a, r, s, d, rot], i) => { const an = a + t * (0.1 + d * 0.12), rr = r + q * q * 520; return <Mol key={i} x={cx + Math.cos(an) * rr} y={cy + Math.sin(an) * rr} s={s * (1 - q)} rot={rot + t * 60 + q * 300} o={(1 - q * q) * clamp01((1130 - cy - Math.sin(an) * rr) / 60)} />; }) : null}
        <circle cx={cx} cy={cy} r={380 + q * 620} fill="none" stroke="#FFB4A8" strokeWidth={16 * (1 - q)} opacity={q > 0 ? 1 - q : 0} />
      </Svg>
      <AbsoluteFill style={{ background: "#fff", opacity: t > at ? 0.35 * Math.exp(-(t - at) * 6) : 0 }} />
    </AbsoluteFill>
  );
};

/** 四つの火：ろうそく・ガスコンロ・たき火・暖炉。k: 炎の大きさ。q: 消えてからの秒。 */
const Fires: React.FC<{ t: number; k: number; q: number }> = ({ t, k, q }) => {
  const box = (x: number, y: number, c: string, warm: string, children: React.ReactNode) => (
    <g transform={`translate(${x} ${y})`}><rect width={470} height={400} rx={30} fill={c} /><rect width={470} height={400} rx={30} fill={warm} opacity={0.42 * k} />{children}<rect width={470} height={400} rx={30} fill="none" stroke="#fff" strokeWidth={6} opacity={0.16} /></g>
  );
  return (
    <>
      {box(60, 420, "#1C1830", "#C7682A", <><rect x={196} y={190} width={78} height={170} rx={8} fill="#F4EAD6" /><path d="M 196 200 q 18 40 30 0 q 14 60 26 0 q 12 30 22 0 v -10 h -78 Z" fill="#FFF9EC" /><rect x={232} y={166} width={6} height={28} fill="#2A2020" /><rect x={150} y={354} width={170} height={18} rx={9} fill="#B98A3A" /><Flame x={235} y={176} s={0.72} t={t} k={k} /><Smoke x={235} y={162} q={q} s={0.55} /></>)}
      {box(550, 420, "#20262E", "#2F5AA8", <><path d="M 130 150 h 210 v 96 q 0 20 -20 20 h -170 q -20 0 -20 -20 Z" fill="#B7C0CA" /><rect x={118} y={138} width={234} height={20} rx={8} fill="#DCE3EA" /><rect x={340} y={172} width={92} height={18} rx={9} fill="#3A424C" /><rect x={60} y={326} width={350} height={50} rx={10} fill="#5A6470" />{[-72, -36, 0, 36, 72].map((d) => <Flame key={d} x={235 + d} y={322} s={0.3} t={t} k={k} blue />)}<rect x={140} y={316} width={190} height={14} fill="#15191E" /><Smoke x={235} y={140} q={q * 0.5} s={0.3} /></>)}
      {box(60, 840, "#131D2A", "#B5521E", <><path d="M 0 330 Q 230 300 470 334 V 370 Q 470 400 440 400 H 30 Q 0 400 0 370 Z" fill="#26301F" />{[-1, 1].map((s) => <rect key={s} x={130} y={308} width={210} height={30} rx={14} fill={s > 0 ? "#6B4426" : "#523218"} transform={`rotate(${s * 14} 235 322)`} />)}<Flame x={235} y={316} s={1.25} t={t} k={k} /><Flame x={190} y={320} s={0.7} t={t + 2} k={k} /><Flame x={284} y={320} s={0.75} t={t + 4} k={k} /><Smoke x={235} y={290} q={q} s={0.95} /></>)}
      {box(550, 840, "#3A2A22", "#D0692A", <><rect x={60} y={60} width={350} height={340} fill="#7A4A38" />{Array.from({ length: 6 }, (_, r) => Array.from({ length: 5 }, (_, c) => <rect key={`${r}${c}`} x={62 + c * 72 - (r % 2) * 36} y={62 + r * 58} width={68} height={52} fill={(r + c) % 3 ? "#8C5641" : "#6E4030"} />))}<rect x={0} y={60} width={62} height={340} fill="#3A2A22" /><rect x={36} y={40} width={398} height={34} rx={6} fill="#C9A882" /><path d="M 110 400 V 200 Q 235 110 360 200 V 400 Z" fill="#120C0A" /><rect x={160} y={362} width={150} height={24} rx={12} fill="#5A3620" /><Flame x={235} y={372} s={1.05} t={t + 1} k={k} /><Flame x={190} y={374} s={0.62} t={t + 3} k={k} /><Smoke x={235} y={340} q={q} s={0.7} /></>)}
    </>
  );
};

/** 1秒：火が消え、気圧が下がって耳がツンとする。 */
const Fire: React.FC<P> = ({ scene, t }) => {
  const e = cueAt(scene, "ear"), off = 1.15;
  const k = 1 - smooth(t, off, off + 0.18), p = smooth(t, e - 0.35, e + 0.05);
  const pr = Math.round(lerp(0, 21, smooth(t, e + 0.1, e + 1.3)));
  const zing = t > e + 1.7 ? 0.6 + 0.4 * Math.sin(t * 16) : 0;
  return (
    <AbsoluteFill style={{ background: mix([12, 12, 22], [44, 26, 20], k) }}>
      {p < 1 ? <Svg><Fires t={t} k={k} q={t - off} /></Svg> : null}
      {p > 0 ? (
        <AbsoluteFill style={{ opacity: p, background: "linear-gradient(#22406A, #6C93B4 58%, #1A2A40)" }}>
          <Svg>
            <path d="M 210 1930 Q 220 1310 420 1270 L 660 1270 Q 860 1310 870 1930 Z" fill="#3E7A6A" /><rect x={476} y={1150} width={128} height={150} fill="#E3B48E" />
            <Face x={540} y={1000} s={1.62} open={zing ? 0.35 : 1} tilt={zing ? Math.sin(t * 30) * 1.6 : 0} />
            {[-1, 1].map((s) => [0, 1, 2].map((i) => <path key={`${s}${i}`} d={`M ${540 + s * (300 + i * 58)} ${940 - i * 34} Q ${540 + s * (336 + i * 66)} 1020 ${540 + s * (300 + i * 58)} ${1100 + i * 34}`} stroke={GOLD} strokeWidth={15} fill="none" strokeLinecap="round" opacity={zing * (1 - i * 0.22)} />))}
          </Svg>
          <Label x={540} y={440} size={50}>空気の量</Label><Label x={540} y={570} size={170} color={GOLD}>{pr ? "−" : ""}{pr}<span style={{ fontSize: 90 }}>%</span></Label>
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill style={{ background: "#fff", opacity: t > off ? 0.22 * Math.exp(-(t - off) * 8) : 0 }} />
    </AbsoluteFill>
  );
};

const Jet: React.FC<{ x: number; y: number; s: number; rot: number; on: number; t: number }> = ({ x, y, s, rot, on, t }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M -330 -20 L -396 -168 L -330 -168 L -236 -34 Z" fill="#D9482B" />
    <path d="M -372 -8 Q -350 -52 -250 -56 L 270 -56 Q 372 -48 402 2 Q 366 46 270 50 L -210 50 Q -330 36 -372 -8 Z" fill="#F5F8FB" /><path d="M -372 -8 Q -350 8 -260 10 L 398 8 Q 366 46 270 50 L -210 50 Q -330 36 -372 -8 Z" fill="#C5D0DC" />
    {Array.from({ length: 16 }, (_, i) => <rect key={i} x={-210 + i * 29} y={-28} width={15} height={20} rx={6} fill="#39506E" />)}<path d="M 322 -36 Q 356 -26 374 -10 L 326 -10 Z" fill="#27394F" />
    <path d="M -350 -16 L -430 22 L -390 26 L -300 0 Z" fill="#AEBBC9" />
    <path d="M 90 14 L -140 176 L -76 176 L 210 20 Z" fill="#97A7B8" />
    <g transform="translate(66 96)"><path d="M -70 -28 L 62 -34 Q 78 0 62 34 L -70 28 Z" fill="#E7EDF3" /><ellipse cx={64} rx={15} ry={34} fill="#5B6A7B" /><g transform={`translate(64 0) scale(.4 1) rotate(${on > 0.05 ? t * 1400 : t * 60})`}>{[0, 45, 90, 135].map((a) => <rect key={a} x={-3} y={-30} width={6} height={60} fill="#26303C" transform={`rotate(${a})`} />)}</g><path d={`M -70 -20 L ${-70 - 210 * on} 0 L -70 20 Z`} fill="#FFB45A" opacity={0.75 * on} /></g>
  </g>
);

/** 2秒：エンジンが止まっても、飛行機はしばらく滑空する。 */
const Plane: React.FC<P> = ({ scene, t }) => {
  const g = cueAt(scene, "glide"), off = 1.0;
  const on = 1 - smooth(t, off, off + 0.35), k = smooth(t, g - 0.2, g + 1.4);
  const x = 520 + Math.sin(t * 0.7) * 12, y = lerp(760, 850, k) + Math.sin(t * 1.6) * 8;
  return (
    <AbsoluteFill>
      <Sky from="#2C78C4" to="#CDE8F5" end={75} />
      <Svg>
        {Array.from({ length: 9 }, (_, i) => { const w = ((i * 263 - t * (150 + (i % 3) * 120)) % 1700 + 1700) % 1700 - 300, yy = 430 + ((i * 197) % 900); return <g key={i} fill="#fff" opacity={0.5 + (i % 3) * 0.18} transform={`translate(${w} ${yy}) scale(${0.8 + (i % 3) * 0.5})`}><ellipse rx={150} ry={30} /><circle cx={-46} cy={-22} r={44} /><circle cx={28} cy={-34} r={58} /><circle cx={88} cy={-14} r={34} /></g>; })}
        <path d={`M ${x + 380} ${y + 60} Q 1010 ${y + 110} 1120 ${y + 190}`} stroke={GOLD} strokeWidth={12} strokeDasharray="6 30" strokeLinecap="round" fill="none" opacity={k} strokeDashoffset={-t * 60} />
        <Jet x={x} y={y} s={1.02} rot={lerp(-3, 5, k)} on={on} t={t} />
        {t > off ? Array.from({ length: 7 }, (_, i) => { const q = (i / 7 + (t - off) * 0.5) % 1; return <circle key={i} cx={x - 40 - q * 420} cy={y + 96 - q * 34} r={18 + q * 50} fill="#5A6470" opacity={0.4 * (1 - q) * (1 - k * 0.8)} />; }) : null}
      </Svg>
      <Label x={540} y={1090} o={smooth(t, off, off + 0.3) * (1 - smooth(t, g - 0.2, g + 0.1))} size={72} color="#fff">エンジン停止</Label>
      <Label x={540} y={1090} o={smooth(t, g + 0.8, g + 1.2)} size={72} color={GOLD}>滑空中…</Label>
    </AbsoluteFill>
  );
};

/** 3秒：オゾン層が消え、紫外線が地上へ届く。 */
const Ozone: React.FC<P> = ({ scene, t }) => {
  const u = cueAt(scene, "uv"), ok = cueAt(scene, "ok");
  const gone = smooth(t, u - 0.1, u + 0.7);
  const Y = 690, os = useMemo(() => { const R = rand(4); return Array.from({ length: 34 }, (_, i) => [(i * 67) % 1120 - 20, (R() - 0.5) * 100, R() * 360, 0.5 + R() * 0.3]); }, []);
  const c = smooth(t, ok + 1.0, ok + 1.4);
  return (
    <AbsoluteFill>
      <Sky from="#0A1A44" to="#A9D6EE" end={64} stars={0.5} />
      <Glow x={900} y={450} r={230} o={0.9} />
      <Svg>
        <circle cx={900} cy={450} r={70} fill="#FFFBE0" />
        <path d={`M -20 ${Y + 20} Q 540 ${Y - 60} 1100 ${Y + 20}`} stroke="#6FE3FF" strokeWidth={130} fill="none" opacity={0.26 * (1 - gone)} />
        {gone < 1 ? os.map(([x, y, r, s], i) => <g key={i} transform={`translate(${x + Math.sin(t + i) * 10} ${Y - 15 + y * 0.7 - gone * 160 * (i % 3)}) rotate(${r + t * 30}) scale(${s * (1 - gone)})`}><circle cx={-24} cy={12} r={22} fill="#7FE0F5" /><circle cx={24} cy={12} r={22} fill="#5CC6EA" /><circle cy={-14} r={22} fill="#A9F0FC" /></g>) : null}
        {/* 紫外線 */}
        {[130, 330, 530, 730, 930].map((x, i) => { const len = lerp(Y - 60, 1150, smooth(t, u + 0.1 + i * 0.08, u + 1.1 + i * 0.08)), top = 420; const n = Math.max(2, Math.round((len - top) / 14)); return <g key={x} opacity={0.92 * smooth(t, 0.4, 0.9) * (x > 760 ? 0.55 : 1)}><path d={`M ${x} ${top} ${Array.from({ length: n }, (_, j) => `L ${x + Math.sin(j * 0.9 - t * 12) * 15} ${top + ((j + 1) / n) * (len - top - 24)}`).join(" ")}`} stroke="#B06BFF" strokeWidth={11} fill="none" strokeLinecap="round" /><path d={`M ${x - 26} ${len - 34} L ${x} ${len} L ${x + 26} ${len - 34} Z`} fill="#B06BFF" /></g>; })}
        <Hills base={1180} far="#7FA3A6" near="#5B8A74" trees="#2F5B45" seed={12} />
        <path d="M 0 1920 L 0 1190 Q 300 1150 600 1186 T 1080 1172 L 1080 1920 Z" fill="#4E8A48" />
        {[[250, 190, "#7A2F3B"], [430, 170, "#26324a"], [640, 196, "#8a5a2b"], [830, 180, "#2F5D50"]].map(([x, h, f], i) => <Person key={i} x={x as number} y={1224} h={h as number} fill={f as string} />)}
        <Check x={540} y={790} s={1.25} k={c} />
      </Svg>
      <AbsoluteFill style={{ background: "#7A3BD0", opacity: 0.16 * gone * (1 - c) }} />
      <Label x={300} y={Y - 125} o={smooth(t, 0.3, 0.7) * (1 - gone)} size={66} color="#D6F6FF">オゾン層</Label>
      <Label x={540} y={520} o={smooth(t, u + 0.4, u + 0.8) * (1 - smooth(t, ok, ok + 0.3))} size={84} color="#E3C6FF">紫外線</Label>
      <Label x={540} y={955} o={c} size={62}>数秒なら大丈夫</Label>
    </AbsoluteFill>
  );
};

/** その噂、本当？：空は暗くならない。 */
const Rumor: React.FC<P> = ({ scene, t }) => {
  const no = cueAt(scene, "no"), n = cueAt(scene, "n2");
  const d = smooth(t, 0.7, 1.8) * (1 - smooth(t, no, no + 0.4));
  const bar = smooth(t, n + 0.1, n + 1.2), x = smooth(t, no, no + 0.2) * (1 - smooth(t, n - 0.4, n - 0.1));
  const lost = smooth(t, n + 1.6, n + 2.3);
  return (
    <AbsoluteFill>
      <Sky from={mix([62, 142, 212], [2, 3, 8], d)} to={mix([202, 230, 244], [14, 16, 30], d)} stars={0.8 * d} />
      <Svg>
        <circle cx={850} cy={530} r={64} fill="#FFF6D0" opacity={1 - d * 0.7} />
        {[0, 1, 2].map((i) => <g key={i} fill="#fff" opacity={0.85 * (1 - d)} transform={`translate(${((i * 420 + t * 16) % 1400) - 150} ${600 + i * 70})`}><ellipse rx={120} ry={26} /><circle cx={-20} cy={-18} r={40} /><circle cx={34} cy={-22} r={46} /></g>)}
        <City base={1210} seed={14} min={2} max={4} wall={d > 0.5 ? [22, 26, 40] : [120, 138, 160]} wall2={d > 0.5 ? [34, 38, 56] : [206, 196, 180]} back={mix([150, 184, 206], [16, 20, 34], d)} off="rgba(30,50,80,.5)" />
        <rect x={0} y={1206} width={1080} height={720} fill={mix([74, 90, 84], [10, 12, 20], d)} />
        <Cross x={540} y={740} s={1.7} k={x} />
        {bar > 0 ? <g opacity={clamp01(bar * 4)}>
          <rect x={90} y={730} width={900} height={150} rx={24} fill="rgba(6,14,34,.72)" />
          <rect x={105} y={745} width={870 * 0.78 * bar} height={120} rx={14} fill="#4C8DE0" />
          <g opacity={1 - lost}><rect x={105 + 870 * 0.785} y={745} width={870 * 0.2 * bar} height={120} rx={12} fill="#E5483F" /></g>
          <rect x={105 + 870 * 0.785} y={745} width={870 * 0.205} height={120} rx={12} fill="none" stroke="#FF9A90" strokeWidth={5} strokeDasharray="14 12" opacity={lost} />
        </g> : null}
        {Array.from({ length: 16 }, (_, i) => <Mol key={i} kind="n2" x={90 + ((i * 263) % 900)} y={500 + ((i * 89) % 190) + Math.sin(t + i) * 14} s={0.55} rot={i * 50 + t * 40} o={bar * 0.9} />)}
      </Svg>
      <Label x={540} y={560} o={smooth(t, 0.2, 0.6) * (1 - smooth(t, no - 0.2, no))} size={80} color="#C7D3EE">「空が真っ暗に！？」</Label>
      <Label x={440} y={806} o={bar} size={84}>窒素 78%</Label>
      <Label x={875} y={806} o={bar * (1 - lost)} size={44}>酸素</Label>
    </AbsoluteFill>
  );
};

/** 4秒：血液の中の酸素でしのぐ。息を吸うのは危険。 */
const Body: React.FC<P> = ({ scene, t }) => {
  const b = cueAt(scene, "breath"), f = cueAt(scene, "faint");
  const p = smooth(t, b - 0.35, b + 0.05), fa = smooth(t, f + 0.6, f + 3.2);
  const beat = 1 + 0.09 * Math.max(0, Math.sin(t * 7)) ** 4;
  const veins = ["M 540 700 V 470", "M 540 690 Q 440 660 400 760 T 350 960", "M 540 690 Q 640 660 680 760 T 730 960", "M 540 720 V 930 Q 540 990 480 1040 T 460 1290", "M 540 930 Q 540 990 600 1040 T 620 1290"];
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#101A38, #22335C 60%, #0A1020)" }}>
      {p < 1 ? (
        <Svg><g transform="translate(54 130) scale(.9)">
          <g transform="translate(540 1330) scale(6.7)"><circle cy={-125} r={14} fill="#33476F" /><path d="M -17 -104 Q 0 -113 17 -104 L 24 -84 L 34 -48 L 27 -46 L 17 -76 L 14 -44 L -14 -44 L -17 -76 L -27 -46 L -34 -48 L -24 -84 Z" fill="#33476F" stroke="#33476F" strokeWidth={4} strokeLinejoin="round" /><path d="M -13 -48 L -18 0 L -7 0 L 0 -42 L 7 0 L 18 0 L 13 -48 Z" fill="#33476F" /></g>
          <g transform="translate(0 40)">
            {veins.map((d, i) => <g key={i}><path d={d} stroke="#7A2436" strokeWidth={26} fill="none" strokeLinecap="round" /><path d={d} stroke="#FF6A5A" strokeWidth={12} fill="none" strokeDasharray="4 34" strokeDashoffset={-t * 130} strokeLinecap="round" /></g>)}
            <g transform={`translate(560 700) scale(${beat * 1.15})`}><path d="M 0 60 Q -84 0 -60 -44 Q -34 -78 0 -40 Q 34 -78 60 -44 Q 84 0 0 60 Z" fill="#F0483F" stroke="#FFB0A4" strokeWidth={7} /></g>
          </g>
          </g>{[[190, 680], [890, 640], [210, 1040], [880, 1020]].map(([x, y], i) => <Mol key={i} x={x} y={y + Math.sin(t * 2 + i) * 12} s={1} rot={i * 70 + t * 40} o={smooth(t, 0.5 + i * 0.2, 0.9 + i * 0.2)} />)}
        </Svg>
      ) : null}
      {p > 0 ? (
        <AbsoluteFill style={{ opacity: p, background: "linear-gradient(#2A3448, #4A5568 60%, #161C28)" }}>
          <AbsoluteFill style={{ filter: `blur(${fa * 9}px)`, transform: `rotate(${fa * 7}deg) scale(${1 + fa * 0.06})` }}>
            <Svg>
              <path d="M 220 1930 Q 230 1330 430 1290 L 650 1290 Q 850 1330 860 1930 Z" fill="#8a5a2b" /><rect x={482} y={1160} width={116} height={150} fill="#D9B096" />
              <Face x={540} y={980} s={1.62} open={lerp(1, 0.1, fa)} red={fa * 0.35} />
              {Array.from({ length: 16 }, (_, i) => { const q = (i / 16 + t * 0.42) % 1, s = i % 2 ? 1 : -1; const sx = 540 + s * (430 - ((i * 37) % 120)), sy = 760 + ((i * 131) % 500); return <Mol key={i} kind="n2" x={lerp(sx, 540, q)} y={lerp(sy, 1110, q)} s={0.62 * (1 - q * 0.6)} rot={i * 40 + t * 80} o={Math.sin(q * Math.PI)} />; })}
            </Svg>
          </AbsoluteFill>
          <Svg><Warn x={540} y={560} s={1.05 + 0.06 * Math.sin(t * 11)} o={1 - fa} /></Svg>
          <AbsoluteFill style={{ background: "#000", opacity: fa * 0.62 }} />
        </AbsoluteFill>
      ) : null}
      <Label x={540} y={425} o={smooth(t, 0.8, 1.2) * (1 - p)} size={56} color="#FFC2B8">血液の中の酸素</Label>
    </AbsoluteFill>
  );
};

/** 5秒後：酸素は戻るが、火もエンジンも止まったまま。 */
const Back: React.FC<P> = ({ scene, t }) => {
  const d = cueAt(scene, "dark"), s = cueAt(scene, "still");
  const p = smooth(t, d - 0.35, d), q = smooth(t, s - 0.35, s + 0.05);
  const ps = useMemo(() => { const R = rand(9); return Array.from({ length: 60 }, () => [R() * 1080, 380 + R() * 900, 0.45 + R() * 0.6, R() * 360, R()]); }, []);
  const back = (o: number) => <>{ps.map(([x, y, sc, r, k], i) => { const a = smooth(t, 0.05 + k * 0.5, 0.6 + k * 0.6); return <Mol key={i} x={x + Math.sin(t + i) * 14} y={lerp(y - 800, y, a) + Math.sin(t * 1.3 + i) * 12} s={sc * a} rot={r + t * 40} o={a * o} />; })}</>;
  const blink = Math.sin(t * 7) > 0 ? 1 : 0.15;
  return (
    <AbsoluteFill>
      <Sky from="#3E8ED4" to="#D5ECF6" end={70} />
      <Svg><Hills base={1200} far="#8FB2B8" near="#6A9A86" trees="#3E6E54" seed={19} /><rect x={0} y={1290} width={1080} height={700} fill="#47704A" />{back(1 - p)}</Svg>
      {p > 0 ? <AbsoluteFill style={{ opacity: p, background: "#0F1018" }}><Svg><Fires t={t} k={0} q={(t - d + 0.6) * 0.8} />{ps.slice(0, 14).map(([x, y, sc, r], i) => <Mol key={i} x={x + Math.sin(t + i) * 14} y={y} s={sc * 0.8} rot={r + t * 40} o={0.55} />)}</Svg></AbsoluteFill> : null}
      {q > 0 ? (
        <AbsoluteFill style={{ opacity: q }}>
          <Sky from="#5C7FA8" to="#E8D6BC" end={60} />
          <Svg>
            <City base={960} seed={8} min={3} max={6} wall={[112, 124, 142]} wall2={[188, 178, 166]} back="#A8BACA" off="rgba(30,44,70,.6)" />
            <rect x={0} y={956} width={1080} height={970} fill="#565B66" /><rect x={0} y={956} width={1080} height={26} fill="#C9CDD1" />
            {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={i * 170 - 30} y={1130} width={96} height={13} fill="#F3EFD9" />)}
            {[["#D9482B", 190, 1090], ["#2F6FB3", 560, 1084], ["#F2C230", 920, 1090], ["#E9E6DF", 330, 1262], ["#5B8C5A", 780, 1258]].map(([c, x, y], i) => <g key={i} transform={`translate(${x} ${y}) scale(1.5)`}><Car x={0} y={0} c={c as string} /><circle cx={-84} cy={-34} r={16} fill="#FF9A2E" opacity={blink * 0.85} /><circle cx={84} cy={-34} r={16} fill="#FF9A2E" opacity={blink * 0.85} /></g>)}
            {[[90, 1040], [690, 1036]].map(([x, y]) => <Person key={x} x={x} y={y} h={150} fill="#26324a" />)}
          </Svg>
          <Label x={540} y={480} size={92} color={GOLD}>再始動が必要</Label>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

/** 現実：24億年ほど前から、小さな生き物がためてきた酸素。 */
const Return: React.FC<P> = ({ scene, t }) => {
  const o = cueAt(scene, "old"), p = smooth(t, o - 0.4, o + 0.4), lab = smooth(t, o + 0.2, o + 0.7);
  const v = lerp(24, 0, smooth(t, o + 1.4, o + 4.2));
  const yr = v < 0.4 ? "いま" : `約${Math.round(v)}億年前`;
  return (
    <AbsoluteFill>
      <Sky from="#02040B" to="#070B18" stars={1} milky={0.35} x={-t * 4} />
      {p < 1 ? <Space earth={{ pos: [0, 0.4, 0], r: 1.95, spin: 2.6 + t * 0.2, sun: [-0.4, 0.45, 0.8] }} /> : null}
      {p > 0 ? (
        <AbsoluteFill style={{ opacity: p, background: "linear-gradient(#3FB6C9 0, #1B7FA3 34%, #0A3F63 70%, #051F38)" }}>
          <Svg>
            {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${120 + i * 210} -20 L ${40 + i * 230 + Math.sin(t * 0.6 + i) * 40} 1300 L ${190 + i * 230 + Math.sin(t * 0.6 + i) * 40} 1300 L ${210 + i * 210} -20 Z`} fill="#fff" opacity={0.07} />)}
            {/* 藍藻がつくった岩（ストロマトライト） */}
            {[[150, 230, 200], [400, 270, 260], [690, 250, 220], [930, 240, 270]].map(([x, w, h], i) => <g key={i} transform={`translate(${x} 1290)`}><path d={`M ${-w / 2} 40 Q ${-w * 0.62} ${-h} 0 ${-h} Q ${w * 0.62} ${-h} ${w / 2} 40 Z`} fill="#6E6A4A" />{[0.82, 0.62, 0.42].map((k) => <path key={k} d={`M ${-w * 0.5} ${-h * k + 60} Q 0 ${-h * k - 50} ${w * 0.5} ${-h * k + 60}`} stroke="#4E4A34" strokeWidth={8} fill="none" />)}<path d={`M ${-w * 0.5} ${-h * 0.62} Q ${-w * 0.42} ${-h} 0 ${-h - 4} Q ${w * 0.42} ${-h} ${w * 0.5} ${-h * 0.62} Q 0 ${-h * 0.98} ${-w * 0.5} ${-h * 0.62} Z`} fill="#3FAE6A" /></g>)}
            <rect x={0} y={1310} width={1080} height={620} fill="#2A3A38" />
            {Array.from({ length: 9 }, (_, i) => { const x = 110 + ((i * 211) % 880), y = 640 + ((i * 137) % 340) + Math.sin(t + i) * 20; return <g key={i} transform={`translate(${x} ${y}) rotate(${i * 41 + Math.sin(t * 0.7 + i) * 20})`}>{Array.from({ length: 7 }, (_, j) => <circle key={j} cx={(j - 3) * 26} cy={Math.sin(j * 0.8 + t * 2 + i) * 8} r={17} fill={j % 3 ? "#5CC98A" : "#8BE8A8"} stroke="#1E6E4C" strokeWidth={4} />)}</g>; })}
            {Array.from({ length: 34 }, (_, i) => { const q = (i / 34 + t * 0.14) % 1; return <Mol key={i} x={(i * 173) % 1080 + Math.sin(q * 9 + i) * 24} y={1180 - q * 900} s={0.3 + (i % 3) * 0.12} rot={i * 60 + t * 50} o={Math.sin(q * Math.PI) * 0.95} />; })}
          </Svg>
        </AbsoluteFill>
      ) : null}
      <Label x={540} y={500} o={lab} size={112} color={GOLD}>{yr}</Label>
    </AbsoluteFill>
  );
};

/** 締め：木の下で、ひと息。 */
const End: React.FC<P> = ({ scene, t }) => {
  const l = cueAt(scene, "leaf"), k = smooth(t, l - 0.2, l + 1);
  return (
    <AbsoluteFill>
      <Sky from="#5FB1E4" to="#FFF0CF" end={66} />
      <Glow x={820} y={600} r={380} o={0.55} />
      <Svg>
        <Hills base={1140} far="#A9CBC8" near="#7DB08E" trees="#4F8A62" seed={27} />
        <path d="M 0 1920 L 0 1170 Q 320 1110 640 1160 T 1080 1140 L 1080 1920 Z" fill="#5C9E50" />
        <Tree x={330} y={1180} h={700} seed={12} sway={Math.sin(t) * 0.5} r={0.085} />
        <Person x={800} y={1190} h={270} fill="#2B3550" />
        <Grass x0={-10} x1={1090} y={1206} h={62} n={150} seed={6} t={t} />
        {Array.from({ length: 24 }, (_, i) => { const q = (i / 24 + t * 0.13) % 1, a = i * 1.7; return <Mol key={i} x={lerp(330 + Math.cos(a) * 230, 805, q) + Math.sin(q * 8 + i) * 26} y={lerp(690 + Math.sin(a) * 160, 960, q) - Math.sin(q * Math.PI) * 60} s={0.34 + (i % 3) * 0.09} rot={i * 50 + t * 40} o={k * Math.sin(q * Math.PI)} />; })}
        <Flakes n={26} t={t} vx={40} vy={18} color="#FFFDE8" r={5} seed={5} o={0.6} />
      </Svg>
    </AbsoluteFill>
  );
};

export const oxygenViews: Views = { hook: Hook, fire: Fire, plane: Plane, ozone: Ozone, rumor: Rumor, body: Body, back: Back, return: Return, end: End };
