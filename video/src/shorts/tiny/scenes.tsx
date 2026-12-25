import { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { Views } from "../Short";
import { clamp01, Flakes, Grass, mix, Sky, Svg } from "../kit";
import { GOLD, Label } from "../moon/hud";
import { Arrow, Cross, Hero } from "../props";
import { Face } from "../sleep/scenes";
import { Glow, Thermo } from "../sun/scenes";
import { cueAt, lerp, rand, smooth, type P } from "../util";

/** 机の木目。 */
const Wood: React.FC<{ y: number; c?: string; d?: string }> = ({ y, c = "#C08A54", d = "#A06C3C" }) => (
  <g><rect x={-20} y={y} width={1120} height={1930 - y} fill={c} />{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M -20 ${y + 28 + i * 62} Q 260 ${y + 8 + i * 62 + (i % 3) * 16} 540 ${y + 34 + i * 62} T 1100 ${y + 22 + i * 62}`} stroke={d} strokeWidth={6 + (i % 3) * 3} fill="none" opacity={0.5} />)}<rect x={-20} y={y} width={1120} height={14} fill="#fff" opacity={0.25} /></g>
);

/** 冒頭：みるみる縮んで、500円玉より小さくなる。1cm = 150px */
const Hook: React.FC<P> = ({ scene, t }) => {
  const at = cueAt(scene, "vanish");
  const k = smooth(t, at - 0.05, at + 0.75), c = smooth(t, at + 0.45, at + 1.1);
  const shake = t > at && t < at + 0.7 ? Math.sin(t * 70) * 6 : 0;
  return (
    <AbsoluteFill style={{ background: "#D9E6EA" }}>
      <AbsoluteFill style={{ transform: `scale(${1 + k * k * 5})`, transformOrigin: "540px 1060px", opacity: 1 - c }}>
        <AbsoluteFill style={{ background: "linear-gradient(#F0E6D4, #E2D2B8 56%, #B98A5A 56.2%, #94683E)" }} />
        <Svg><rect x={90} y={330} width={330} height={400} fill="#9FD3F0" stroke="#fff" strokeWidth={20} /><path d="M 255 330 V 730 M 90 530 H 420" stroke="#fff" strokeWidth={12} /><rect x={720} y={420} width={300} height={650} fill="#8A5E3A" />{[0, 1, 2, 3].map((i) => <g key={i}><rect x={740} y={444 + i * 156} width={260} height={130} fill="#6B4528" />{[0, 1, 2, 3, 4, 5].map((j) => <rect key={j} x={748 + j * 40} y={464 + i * 156 + (j % 2) * 12} width={32} height={110 - (j % 2) * 12} fill={["#D9482B", "#2F6FB3", "#F2C230", "#5B8C5A", "#8A5AA8", "#E9E6DF"][(i + j) % 6]} />)}</g>)}</Svg>
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: c, background: "linear-gradient(#BFD4DC, #F3E9D8 58%)" }}>
        <Svg>
          <Wood y={1060} />
          <g transform="translate(-60 0)"><path d="M 860 -200 L 1010 -200 L 1080 840 L 1010 1010 L 940 860 Z" fill="#F2B53A" transform="rotate(8 900 900)" /><path d="M 940 860 L 1080 840 L 1010 1010 Z" fill="#F3D9B4" transform="rotate(8 900 900)" /><path d="M 988 956 L 1034 950 L 1010 1010 Z" fill="#33333A" transform="rotate(8 900 900)" /></g>
          <g transform="translate(265 865)"><circle r={199} fill="#B8923E" /><circle r={186} fill="#E3C062" /><circle r={158} fill="none" stroke="#B8923E" strokeWidth={6} /><text textAnchor="middle" y={44} fontSize={128} fontWeight={900} fill="#A67E2C" fontFamily="Noto Sans JP">500</text></g>
          <ellipse cx={600} cy={1066} rx={60} ry={11} fill="#000" opacity={0.3} />
        </Svg>
      </AbsoluteFill>
      <Svg><Hero x={lerp(540, 600, k) + shake} y={lerp(1110, 1066, k)} h={lerp(740, 150, k)} up={smooth(t, at - 0.1, at + 0.2) * 0.9} face={t > at ? "shout" : "ok"} />
        <g opacity={smooth(t, at + 0.9, at + 1.3)} stroke="#1B2A44" strokeWidth={7}><path d="M 700 916 V 1066 M 680 916 h 40 M 680 1066 h 40" /></g></Svg>
      <Label x={730} y={990} o={smooth(t, at + 0.9, at + 1.3)} size={64} align="left">1cm</Label>
      <AbsoluteFill style={{ background: "#fff", opacity: t > at ? 0.45 * Math.exp(-(t - at) * 6) : 0 }} />
    </AbsoluteFill>
  );
};

/** 落ちても平気：机からふわりと落ちて着地。 */
const Fall: React.FC<P> = ({ scene, t }) => {
  const a = cueAt(scene, "air"), T0 = 0.35, T1 = 2.5;
  const q = clamp01((t - T0) / (T1 - T0)), land = t > T1;
  const x = lerp(300, 640, 1 - (1 - q) ** 2), y = lerp(560, 1205, q ** 1.25);
  const zoom = smooth(t, a - 0.3, a + 0.3), u = Math.max(0, t - a);
  return (
    <AbsoluteFill>
      <Sky from="#DCE6EA" to="#F4E8D2" />
      {zoom < 1 ? <Svg o={1 - zoom}>
        {Array.from({ length: 8 }, (_, i) => <rect key={i} x={i * 150} y={0} width={70} height={1200} fill="#fff" opacity={0.25} />)}
        <Wood y={1200} c="#9B7048" d="#7D5532" />
        <rect x={-20} y={560} width={400} height={50} rx={8} fill="#8A5A34" /><rect x={-20} y={560} width={400} height={14} fill="#B27A4A" /><rect x={90} y={610} width={56} height={600} fill="#6E4526" />
        <path d={`M 300 560 Q 470 560 ${640} 1205`} stroke="#5B7C95" strokeWidth={7} strokeDasharray="4 22" strokeLinecap="round" fill="none" opacity={0.6} />
        {land ? Array.from({ length: 10 }, (_, i) => { const p = clamp01((t - T1) / 0.7), s = i % 2 ? 1 : -1; return <circle key={i} cx={640 + s * (30 + p * (40 + i * 14))} cy={1200 - p * 20 * (i % 3)} r={12 + p * 16} fill="#E6D6BC" opacity={0.7 * (1 - p)} />; }) : null}
        <Hero x={land ? 640 : x} y={land ? 1208 : y + 70} h={150} rot={land ? 0 : Math.sin(t * 5) * 26 + q * 340 * (1 - q)} up={land ? smooth(t, T1 + 0.1, T1 + 0.35) : 0.9} walk={land ? 0 : t * 9} face={land ? "ok" : "shout"} />
      </Svg> : null}
      {zoom > 0 ? <AbsoluteFill style={{ opacity: zoom }}>
        <Sky from="#7CC0E6" to="#E4F3F6" />
        <Svg>
          <Flakes n={50} t={t} vx={0.001} vy={-900} color="#fff" r={7} seed={3} o={0.8} />
          {[-250, -120, 0, 120, 250].map((d, i) => <Arrow key={d} x={540 + d} y={1230 + Math.sin(t * 6 + i) * 14} len={230 - Math.abs(d) * 0.35} rot={-90} c="#2F8FD0" w={30} o={smooth(u, 0.4 + i * 0.05, 0.8 + i * 0.05)} />)}
          <Hero x={540} y={970 + Math.sin(t * 2) * 14} h={430} up={0.95} walk={t * 4} rot={Math.sin(t * 2.2) * 7} />
        </Svg>
        <Label x={540} y={440} o={smooth(u, 0.6, 1.0)} size={86} color={GOLD}>空気がブレーキ</Label>
      </AbsoluteFill> : null}
      <Label x={640} y={960} o={land ? smooth(t, T1 + 0.05, T1 + 0.25) * (1 - zoom) : 0} size={92} color={GOLD}>無傷！</Label>
    </AbsoluteFill>
  );
};

const Berry: React.FC<{ x: number; y: number; s: number; rot?: number }> = ({ x, y, s, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${rot})`}><path d="M 0 120 Q -130 20 -104 -66 Q -60 -112 0 -92 Q 60 -112 104 -66 Q 130 20 0 120 Z" fill="#E23B3B" /><path d="M 0 120 Q 130 20 104 -66 Q 80 -96 40 -96 Q 90 0 0 120 Z" fill="#B92832" opacity={0.6} />{[[-60, -40], [-20, -50], [22, -48], [62, -38], [-42, 0], [0, -8], [42, 0], [-22, 42], [22, 42], [0, 80]].map(([a, b]) => <ellipse key={`${a}${b}`} cx={a} cy={b} rx={5} ry={9} fill="#FFE08A" />)}<path d="M 0 -92 Q -34 -140 -92 -116 Q -60 -92 -48 -70 Q -20 -96 0 -66 Q 20 -96 48 -70 Q 60 -92 92 -116 Q 34 -140 0 -92 Z" fill="#4C9A3E" /><path d="M 0 -96 Q 4 -128 18 -146" stroke="#3E7E32" strokeWidth={10} fill="none" strokeLinecap="round" /></g>
);

/** 力持ち：体重のわりの力は約170倍。 */
const Strong: React.FC<P> = ({ scene, t }) => {
  const l = cueAt(scene, "lift"), k = smooth(t, l - 0.1, l + 0.7);
  const v = Math.round(lerp(1, 170, smooth(t, 0.6, 2.4)));
  const w = Math.max(0, t - l - 0.8);
  const x = 540 + Math.sin(w * 0.9) * 190, bob = Math.abs(Math.sin(w * 5)) * 10;
  return (
    <AbsoluteFill>
      <Sky from="#F6D9A8" to="#FBEFD9" />
      <Svg>
        {Array.from({ length: 18 }, (_, i) => <path key={i} d="M 540 900 L 480 -400 L 600 -400 Z" fill="#fff" opacity={0.28} transform={`rotate(${i * 20 + t * 6} 540 900)`} />)}
        <Wood y={1220} />
        <ellipse cx={x} cy={1228} rx={150} ry={18} fill="#000" opacity={0.25} />
        <Berry x={lerp(820, x, k)} y={lerp(1090, 815, k) - bob} s={lerp(1.15, 1.45, k)} rot={lerp(14, 0, k) + Math.sin(w * 5) * 2} />
        <Hero x={k > 0 ? x : 540} y={1232 - bob * 0.4} h={250} up={k} walk={w > 0 ? w * 9 : 0} />
      </Svg>
      <Label x={540} y={430} o={smooth(t, 0.2, 0.6) * (1 - smooth(t, l + 0.2, l + 0.5))} size={50}>体重のわりの力</Label>
      <Label x={540} y={585} o={smooth(t, 0.4, 0.8) * (1 - smooth(t, l - 0.2, l + 0.1))} size={210} color={GOLD}><span style={{ fontSize: 90, color: "#fff" }}>約</span>{v}<span style={{ fontSize: 100 }}>倍</span></Label>
    </AbsoluteFill>
  );
};

/** 水が危ない：しずくに閉じ込められる。 */
const Water: React.FC<P> = ({ scene, t }) => {
  const st = cueAt(scene, "stick"), hit = 1.85;
  const k = smooth(t, hit, hit + 0.45), u = Math.max(0, t - hit);
  const wob = Math.exp(-u * 1.4) * Math.sin(u * 16) * 34 + Math.sin(t * 2.4) * 8;
  const rx = 268 + wob, ry = 262 - wob, dy = lerp(-250, 860, clamp01((t - 0.2) / (hit - 0.2)) ** 2);
  const cy = 965;
  return (
    <AbsoluteFill>
      <Sky from="#3F7FA6" to="#BFE0E4" end={70} />
      <Svg>
        <defs><radialGradient id="dp" cx=".38" cy=".3" r=".8"><stop offset="0" stopColor="#E9FBFF" stopOpacity=".55" /><stop offset=".55" stopColor="#6CC5E8" stopOpacity=".5" /><stop offset="1" stopColor="#1E78B0" stopOpacity=".82" /></radialGradient></defs>
        {[[120, 520, 90], [930, 460, 120], [860, 840, 70], [200, 860, 60]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.12} />)}
        <path d="M -20 1930 L -20 1230 Q 200 1150 540 1196 Q 860 1236 1100 1150 L 1100 1930 Z" fill="#4E9A4A" /><path d="M -20 1290 Q 300 1200 1100 1250" stroke="#8CCB74" strokeWidth={14} fill="none" />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M ${60 + i * 190} 1236 q 60 130 20 300`} stroke="#3C7E3C" strokeWidth={9} fill="none" />)}
        <Hero x={540 + (k > 0.9 ? Math.sin(t * 5) * 16 : 0)} y={1200 - k * 88} h={270} up={k > 0.5 ? 0.6 + 0.4 * Math.sin(t * 9) : 0.1 * t} walk={k > 0.5 ? t * 13 : 0} rot={k > 0.5 ? Math.sin(t * 3) * 14 : 0} face={t > 1.1 ? "shout" : "ok"} />
        {t < hit ? <path d={`M 540 ${dy - 330} Q 720 ${dy - 60} 700 ${dy + 60} A 164 164 0 0 1 380 ${dy + 60} Q 360 ${dy - 60} 540 ${dy - 330} Z`} fill="url(#dp)" stroke="#fff" strokeWidth={5} strokeOpacity={0.6} /> : null}
        {k > 0 ? <g opacity={k}><ellipse cx={540} cy={cy} rx={rx} ry={ry} fill="url(#dp)" stroke="#fff" strokeWidth={8} strokeOpacity={0.75} /><path d={`M ${540 - rx * 0.62} ${cy - ry * 0.5} Q ${540 - rx * 0.3} ${cy - ry * 0.86} ${540 + rx * 0.05} ${cy - ry * 0.86}`} stroke="#fff" strokeWidth={24} strokeLinecap="round" fill="none" opacity={0.8} />
          {Array.from({ length: 9 }, (_, i) => { const p = (i / 9 + t * 0.5) % 1; return <circle key={i} cx={540 + Math.sin(i * 2 + p * 6) * 60} cy={960 - p * 190} r={6 + (i % 3) * 5} fill="none" stroke="#fff" strokeWidth={4} opacity={1 - p} />; })}
          {Array.from({ length: 16 }, (_, i) => { const p = clamp01(u / 0.9), a = -0.2 - (i / 15) * 2.74; return <circle key={`s${i}`} cx={540 + Math.cos(a) * (250 + p * 330)} cy={cy + Math.sin(a) * (200 + p * 260) + p * p * 260} r={18 * (1 - p)} fill="#CDEFFB" />; })}</g> : null}
      </Svg>
      <Label x={540} y={440} o={smooth(t, st + 0.3, st + 0.7) * (1 - smooth(t, st + 3.5, st + 3.8))} size={86} color={GOLD}>水 ＞ 体重</Label>
      <Label x={540} y={440} o={smooth(t, st + 4.0, st + 4.4)} size={92} color="#D6F6FF">表面張力</Label>
    </AbsoluteFill>
  );
};

/** すぐに凍える：体の熱が逃げる → 食べ続けるトガリネズミ。 */
const Cold: React.FC<P> = ({ scene, t }) => {
  const s = cueAt(scene, "shrew"), e = cueAt(scene, "eat"), z = smooth(t, s - 0.35, s + 0.1);
  const v = lerp(37, 20, smooth(t, 0.5, 2.9));
  const munch = Math.sin(t * 18), n = clamp01((t - e) / 2.6);
  return (
    <AbsoluteFill>
      {z < 1 ? <AbsoluteFill><Sky from="#20406A" to="#A9C6DA" /><Svg>
        <Glow2 x={420} y={950} r={lerp(380, 190, clamp01(t / 3))} o={0.75 * (1 - clamp01(t / 3.4))} />
        <path d="M 0 1920 V 1200 Q 540 1160 1080 1206 V 1920 Z" fill="#DCE8F0" />
        {Array.from({ length: 12 }, (_, i) => { const p = (i / 12 + t * 0.55) % 1, a = (i / 12) * 6.283; return <path key={i} d="M -26 0 q 13 -22 26 0 t 26 0" stroke={mix([255, 120, 60], [255, 220, 160], p)} strokeWidth={13} fill="none" strokeLinecap="round" opacity={(1 - p) * (1 - clamp01((t - 2) / 1.6))} transform={`translate(${420 + Math.cos(a) * (130 + p * 250)} ${960 + Math.sin(a) * (150 + p * 250)}) rotate(${(a * 180) / Math.PI})`} />; })}
        <Hero x={420 + Math.sin(t * 40) * 4 * clamp01(t - 1)} y={1215} h={470} face="sad" cold={clamp01((t - 1) / 1.6)} />
        <Flakes n={90} t={t} vx={-260} vy={210} color="#fff" r={8} seed={7} o={0.85} />
      </Svg><Thermo x={860} y={800} v={v} o={smooth(t, 0.1, 0.5)} /></AbsoluteFill> : null}
      {z > 0 ? <AbsoluteFill style={{ opacity: z }}><Sky from="#4A3A2C" to="#8A6A48" /><Svg>
        <path d="M 0 1920 V 1190 Q 540 1150 1080 1200 V 1920 Z" fill="#4A3524" />
        {Array.from({ length: 26 }, (_, i) => <path key={i} d="M -34 0 Q 0 -30 40 0 Q 0 24 -34 0 Z" fill={["#B5703A", "#8E5428", "#C98A4A"][i % 3]} transform={`translate(${i * 43 + Math.sin(i * 7.3) * 30} ${1214 + Math.sin(i * 12.9) * 34 + (i % 3) * 26}) rotate(${Math.sin(i * 4.1) * 80}) scale(${0.8 + (i % 4) * 0.12})`} />)}
        <g transform={`translate(500 1010) scale(1.5) translate(0 ${munch * 1.5})`}>
          <path d="M -200 70 Q -290 70 -330 120" stroke="#8C6B56" strokeWidth={11} fill="none" strokeLinecap="round" />
          <path d="M -210 110 Q -230 -30 -100 -60 Q 20 -80 100 -20 Q 160 -10 232 46 Q 236 58 222 60 Q 160 84 110 84 Q 60 124 -60 122 Z" fill="#7A6458" /><path d="M -180 118 Q -100 80 40 90 Q 90 92 110 84 Q 60 124 -60 122 Z" fill="#C9B8A6" />
          <path d="M 60 -34 q -30 -40 10 -46 q 40 6 22 52 Z" fill="#A08474" /><circle cx={130} cy={8} r={8} fill="#140E0C" /><circle cx={133} cy={5} r={2.6} fill="#fff" /><circle cx={230} cy={50} r={11} fill="#E08A8A" />
          <path d="M 190 56 L 130 34 M 192 62 L 128 62 M 190 68 L 136 88" stroke="#E9DED0" strokeWidth={2.5} />
          <path d="M -120 118 l -14 22 h 40 M 20 118 l -4 22 h 38 M 86 98 l 36 28" stroke="#D8A08C" strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        {n < 1 ? <g transform={`translate(${890 + munch * 3} 1100) scale(${1.15 * (1 - ((n * 3) % 1) * 0.75)})`}><ellipse rx={52} ry={26} fill="#3B2A1E" /><path d="M -40 -8 Q 0 -44 40 -8" fill="#5A4030" />{[-24, 0, 24].map((d) => <path key={d} d={`M ${d} 18 l -8 24`} stroke="#3B2A1E" strokeWidth={6} />)}</g> : null}
      </Svg>
        <Label x={540} y={440} o={smooth(t, s + 0.6, s + 1.0) * (1 - smooth(t, e - 0.2, e + 0.1))} size={64}>体重 約2グラム</Label>
        <Label x={540} y={430} o={smooth(t, e, e + 0.4)} size={50}>1日に食べる量</Label><Label x={540} y={560} o={smooth(t, e + 0.1, e + 0.5)} size={116} color={GOLD}>体重の約2倍</Label>
      </AbsoluteFill> : null}
    </AbsoluteFill>
  );
};
const Glow2: React.FC<{ x: number; y: number; r: number; o: number }> = ({ x, y, r, o }) => <><defs><radialGradient id="hg"><stop offset="0" stopColor="#FF9A4A" /><stop offset="1" stopColor="#FF6A2A" stopOpacity="0" /></radialGradient></defs><circle cx={x} cy={y} r={r} fill="url(#hg)" opacity={o} /></>;

/** 声が届かない：高すぎる声。 */
const Voice: React.FC<P> = ({ scene, t }) => {
  const m = cueAt(scene, "mute"), k = smooth(t, 0.1, 1.8), z = smooth(t, m - 0.2, m + 0.4);
  return (
    <AbsoluteFill>
      <Sky from="#22305A" to="#7488B8" />
      <Svg>
        <g opacity={z}><path d="M 250 1930 Q 260 1160 470 1100 L 800 1100 Q 1010 1160 1020 1930 Z" fill="#4A6BA8" /><rect x={570} y={960} width={140} height={170} fill="#E3B48E" /><Face x={640} y={760} s={1.75} open={0.95} look={Math.sin(t * 1.6)} tilt={-5} /></g>
        <Wood y={1200} />
        <path d={`M 250 ${lerp(780, 1010, z)} ${Array.from({ length: 180 }, (_, i) => { const x = i / 180; return `L ${250 + x * lerp(760, 230, z)} ${lerp(780, 1010, z) + Math.sin(x * lerp(24, 230, k) * (1 - z * 0.72) - t * 22) * lerp(120, 60, k) * Math.sin(x * Math.PI) * (1 - z * 0.35)}`; }).join(" ")}`} stroke={GOLD} strokeWidth={8} fill="none" strokeLinejoin="round" />
        <Hero x={170} y={1212} h={lerp(330, 170, z)} up={0.55} face="shout" />
        <Cross x={490} y={1010} s={0.55} k={smooth(t, m + 1.2, m + 1.4)} />
      </Svg>
      <Label x={600} y={540} o={smooth(t, 0.3, 0.7) * (1 - z)} size={96} color={GOLD}>キーーーン</Label>
      <Label x={900} y={470} o={smooth(t, m + 1.2, m + 1.6)} size={100}>…？</Label>
    </AbsoluteFill>
  );
};

/** アリ（右向き）。 */
export const Ant: React.FC<{ x: number; y: number; s: number; w: number; c?: string }> = ({ x, y, s, w, c = "#241A18" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinecap="round">
    {[-26, 0, 26].map((d, i) => <g key={d} stroke={c} strokeWidth={6} fill="none"><path d={`M ${d * 0.5} -34 L ${d * 1.6 + Math.sin(w + i * 2) * 8} -56 L ${d * 2.5 + Math.sin(w + i * 2) * 14} 0`} /><path d={`M ${d * 0.5} -34 L ${d * 1.4 - Math.sin(w + i * 2) * 8} -50 L ${d * 2.1 - Math.sin(w + i * 2) * 14} 0`} opacity={0.6} /></g>)}
    <ellipse cx={-62} cy={-42} rx={44} ry={28} fill={c} /><ellipse cx={-74} cy={-52} rx={18} ry={8} fill="#fff" opacity={0.2} /><ellipse cx={2} cy={-38} rx={27} ry={17} fill={c} /><ellipse cx={50} cy={-46} rx={26} ry={22} fill={c} /><circle cx={58} cy={-52} r={5} fill="#F3E9D8" />
    <path d={`M 62 -62 Q 82 -100 ${108 + Math.sin(w) * 5} -92 M 54 -66 Q 66 -108 ${92 + Math.cos(w) * 5} -112`} stroke={c} strokeWidth={5} fill="none" /><path d="M 74 -36 q 16 4 14 14" stroke={c} strokeWidth={6} fill="none" />
  </g>
);

const Cat: React.FC<{ t: number; y: number }> = ({ t, y }) => {
  const look = Math.sin(t * 1.4) * 14;
  return (
    <g transform={`translate(540 ${y})`}>
      <path d="M -520 900 Q -540 260 -330 120 L 330 120 Q 540 260 520 900 Z" fill="#C9803A" />
      <path d="M -400 -40 L -420 -390 L -180 -250 Q 0 -300 180 -250 L 420 -390 L 400 -40 Q 420 250 0 270 Q -420 250 -400 -40 Z" fill="#E0954A" /><path d="M -376 -170 L -388 -330 L -262 -254 Z M 376 -170 L 388 -330 L 262 -254 Z" fill="#F3B6A0" />
      <path d="M -60 -266 L -44 -150 M 0 -272 L 0 -130 M 60 -266 L 44 -150 M -392 -20 l 110 24 M -390 60 l 100 6 M 392 -20 l -110 24 M 390 60 l -100 6" stroke="#A85E22" strokeWidth={28} strokeLinecap="round" />
      <path d="M -120 100 Q 0 40 120 100 Q 130 220 0 236 Q -130 220 -120 100 Z" fill="#FBEBD6" />
      {[-1, 1].map((s) => <g key={s} transform={`translate(${s * 170} -30)`}><ellipse rx={86} ry={78} fill="#F6E27A" stroke="#4A2C14" strokeWidth={12} /><ellipse cx={look} cy={14} rx={20 + 14 * Math.sin(t * 2.2) ** 2} ry={66} fill="#120C08" /><circle cx={look + 20} cy={-24} r={14} fill="#fff" /></g>)}
      <path d="M -30 92 H 30 L 0 124 Z" fill="#D8706A" /><path d="M 0 124 V 150 Q -34 184 -70 160 M 0 150 Q 34 184 70 160" stroke="#4A2C14" strokeWidth={10} fill="none" strokeLinecap="round" />
      {[-1, 1].map((s) => [0, 1, 2].map((i) => <path key={`${s}${i}`} d={`M ${s * 130} ${120 + i * 24} L ${s * 420} ${70 + i * 56}`} stroke="#fff" strokeWidth={6} opacity={0.85} />))}
    </g>
  );
};

/** まわりは怪獣：アリ・雨粒・ネコ。 */
const Enemy: React.FC<P> = ({ scene, t }) => {
  const r = cueAt(scene, "rain"), c = cueAt(scene, "cat");
  const rain = smooth(t, r - 0.2, r + 0.1) * (1 - smooth(t, c - 0.3, c + 0.1)), cat = smooth(t, c - 0.1, c + 1.1);
  const shake = t > c + 0.7 ? Math.exp(-(t - c - 0.7) * 2.5) * 14 * Math.sin(t * 60) : 0;
  const ant = 1 - smooth(t, r - 0.1, r + 0.4);
  const hx = lerp(330, 540, cat);
  return (
    <AbsoluteFill style={{ transform: `translate(0px, ${shake}px)` }}>
      <Sky from={mix([112, 178, 210], [70, 92, 116], rain)} to={mix([226, 240, 214], [160, 176, 180], rain)} />
      <Svg>
        {cat > 0 ? <Cat t={t} y={lerp(1700, 790, cat)} /> : null}
        <Grass x0={-20} x1={1100} y={1230} h={lerp(820, 300, cat)} n={26} seed={14} t={t * 0.8} colors={["#3E7F3C", "#57A04A", "#79BC5C"]} />
        <path d="M 0 1920 V 1200 Q 400 1170 1080 1210 V 1920 Z" fill="#6E5236" />{Array.from({ length: 22 }, (_, i) => <ellipse key={i} cx={(i * 197) % 1080} cy={1232 + ((i * 61) % 90)} rx={20 + (i % 4) * 9} ry={10 + (i % 3) * 5} fill={i % 2 ? "#8A6A48" : "#543C26"} />)}
        <Hero x={hx - rain * 60 * Math.sin(t * 5)} y={1222} h={lerp(300, 150, cat)} up={t > 1 ? 0.9 : 0.1} walk={rain > 0.5 ? t * 13 : 0} face="shout" />
        {ant > 0 ? <g opacity={ant}><g transform="translate(1440 0) scale(-1 1)"><Ant x={lerp(330, 660, smooth(t, 0, 1.3))} y={1228} s={1.0} w={t * 14} /></g></g> : null}
        {rain > 0 ? <g opacity={rain}>{Array.from({ length: 11 }, (_, i) => { const p = (i * 0.371 + (t - r) * 0.95) % 1, x = 60 + ((i * 283) % 1000), y = -120 + p * 1480; return y < 1200 ? <g key={i} transform={`translate(${x} ${y}) scale(${1 - 0.0004 * y})`}><circle r={56} fill="#8FD0EE" opacity={0.85} /><circle r={56} fill="none" stroke="#fff" strokeWidth={6} opacity={0.7} /><ellipse cx={-18} cy={-22} rx={16} ry={10} fill="#fff" opacity={0.9} /></g> : <g key={i} opacity={clamp01((1360 - y) / 160)}>{[-2, -1, 0, 1, 2].map((d) => <circle key={d} cx={x + d * (24 + (y - 1200) * 0.6)} cy={1196 - (96 - Math.abs(d) * 30) * Math.sin(clamp01((y - 1200) / 160) * 3.1)} r={16 - Math.abs(d) * 4} fill="#CDEFFB" />)}</g>; })}</g> : null}
      </Svg>
      <Label x={780} y={950} o={smooth(t, 0.7, 1.1) * ant} size={62} color={GOLD}>大型犬サイズ</Label>
      <Label x={540} y={460} o={rain * smooth(t, r + 0.5, r + 0.8)} size={76} color="#E4F7FF">直径 約50cm相当</Label>
    </AbsoluteFill>
  );
};

/** 現実：ゾウもネズミも、赤血球の大きさは同じくらい。違うのは数。 */
const Return: React.FC<P> = ({ scene, t }) => {
  const c = cueAt(scene, "cell"), n = cueAt(scene, "count");
  const k = smooth(t, c + 1.2, c + 1.8), m = smooth(t, n + 0.4, n + 2.4);
  const dots = useMemo(() => { const R = rand(12); return Array.from({ length: 260 }, () => { const a = R() * 6.283, r = Math.sqrt(R()); return [Math.cos(a) * r, Math.sin(a) * r, R()]; }); }, []);
  const Cell: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => <g><ellipse cx={x} cy={y} rx={r} ry={r * 0.86} fill="#D8392F" /><ellipse cx={x} cy={y} rx={r * 0.52} ry={r * 0.42} fill="#A8231F" /><ellipse cx={x - r * 0.4} cy={y - r * 0.5} rx={r * 0.22} ry={r * 0.12} fill="#fff" opacity={0.5} /></g>;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#1E2B50, #3C5480 58%, #131B30)" }}>
      <AbsoluteFill style={{ transform: `scale(${1 + t * 0.006})`, transformOrigin: "540px 860px" }}>
      <Svg>
        <path d="M 0 1920 V 1190 H 1080 V 1920 Z" fill="#1A243E" />
        {/* ゾウ */}
        <g transform="translate(350 1196) scale(1.12)" opacity={smooth(t, 0.1, 0.6)}><path d="M -230 0 V -230 Q -240 -370 -90 -380 L 60 -376 Q 130 -400 180 -340 Q 226 -290 214 -200 Q 208 -110 244 -76 L 226 -56 Q 176 -90 172 -190 Q 120 -170 92 -170 V 0 H 26 V -120 H -150 V 0 Z" fill="#8492A6" /><path d="M 30 -350 Q -40 -330 -20 -230 Q 30 -170 86 -226 Q 110 -300 30 -350 Z" fill="#6E7C90" /><path d="M 176 -206 q 30 34 66 22" stroke="#F4EFE0" strokeWidth={17} fill="none" strokeLinecap="round" /><circle cx={136} cy={-292} r={9} fill="#141A26" /><path d="M -230 -270 q -36 60 -18 130" stroke="#6E7C90" strokeWidth={9} fill="none" /></g>
        {/* ネズミ */}
        <g transform="translate(860 1196) scale(.42)" opacity={smooth(t, 0.3, 0.8)}><path d="M -150 -20 Q -260 0 -290 -70" stroke="#E0A79A" strokeWidth={13} fill="none" strokeLinecap="round" /><path d="M -160 0 Q -190 -150 -40 -160 Q 60 -160 110 -110 Q 180 -96 206 -44 Q 180 -8 110 0 Z" fill="#C9B6A2" /><circle cx={70} cy={-142} r={42} fill="#E3B3A4" /><circle cx={136} cy={-74} r={9} fill="#1B1412" /><circle cx={206} cy={-46} r={10} fill="#D8706A" /></g>
        {/* 虫めがね */}
        {[[320, 1], [800, 0]].map(([x, big], i) => <g key={i} opacity={k} transform={`translate(${x} 600) scale(${0.7 + 0.3 * k})`}><circle r={185} fill="#3A0E14" stroke="#fff" strokeWidth={14} />
          <g opacity={1 - m}><Cell x={0} y={0} r={96} /></g>
          <g opacity={m}>{big ? dots.map(([a, b, d], j) => d < m ? <circle key={j} cx={a * 168} cy={b * 168} r={10} fill={j % 2 ? "#E5483F" : "#C93028"} /> : null) : [[-60, -20], [40, -70], [70, 40], [-20, 80], [0, 0]].map(([a, b]) => <circle key={a} cx={a} cy={b} r={10} fill="#E5483F" />)}</g></g>)}
      </Svg></AbsoluteFill>
      <Label x={560} y={600} o={k * (1 - m)} size={110} color={GOLD}>≒</Label><Label x={560} y={600} o={m} size={110} color={GOLD}>≫</Label>
      <Label x={320} y={840} o={k} size={52}>ゾウ</Label><Label x={800} y={840} o={k} size={52}>ネズミ</Label>
    </AbsoluteFill>
  );
};

/** 締め：足もとの小さな行列。 */
const End: React.FC<P> = ({ scene, t }) => {
  const g = cueAt(scene, "go");
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + 0.05 * smooth(t, g - 1, g + 4)})`, transformOrigin: "540px 1200px" }}>
      <Sky from="#8CCBE8" to="#FFF3CE" end={64} />
      <Glow x={860} y={560} r={420} o={0.6} />
      <Svg>
        <Grass x0={-30} x1={1110} y={1190} h={760} n={34} seed={31} t={t * 0.7} colors={["#6DB35A", "#8CC96A", "#4F9A4A"]} />
        {/* 運動靴 */}
        <g transform="translate(250 1190)"><path d="M -150 -420 L 60 -420 L 70 -190 L -150 -190 Z" fill="#3A5C94" /><path d="M -170 -20 L -160 -210 Q -60 -240 76 -210 Q 110 -140 230 -110 Q 300 -90 300 -20 Z" fill="#F4F1E8" /><path d="M 76 -210 Q 110 -140 230 -110 Q 300 -90 300 -40 L 210 -40 Q 180 -110 60 -150 Z" fill="#E5573F" /><path d="M 60 -196 l 60 -22 M 92 -160 l 58 -26 M 134 -132 l 50 -30" stroke="#fff" strokeWidth={13} strokeLinecap="round" /><rect x={-182} y={-28} width={494} height={36} rx={16} fill="#fff" /></g>
        <path d="M 0 1920 V 1186 Q 400 1160 1080 1200 V 1920 Z" fill="#7A5C3C" />
        {[0, 1, 2, 3, 4, 5].map((i) => { const x = ((i * 210 + t * 70) % 1320) - 140; return <g key={i}><Ant x={x} y={1240 + Math.sin(x * 0.01) * 8} s={0.62} w={t * 13 + i} />{i % 2 ? <path d="M -50 0 Q 0 -70 60 -10 Q 10 26 -50 0 Z" fill="#58A646" transform={`translate(${x + 10} ${1172 + Math.sin(t * 6 + i) * 3})`} /> : <circle cx={x + 18} cy={1178 + Math.sin(t * 6 + i) * 3} r={24} fill="#F0D08A" />}</g>; })}
        <Grass x0={-30} x1={1110} y={1300} h={170} n={40} seed={8} t={t} colors={["#3E7F3C", "#57A04A"]} />
        {[[690, 700], [900, 860], [560, 860]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y + Math.sin(t + i) * 5})`}><circle r={24} fill="#DFF6FF" opacity={0.85} /><circle cx={-8} cy={-9} r={7} fill="#fff" /></g>)}
        <Flakes n={26} t={t} vx={26} vy={-16} color="#FFFBE0" r={6} seed={5} o={0.7} />
      </Svg>
    </AbsoluteFill>
  );
};

export const tinyViews: Views = { hook: Hook, fall: Fall, strong: Strong, water: Water, cold: Cold, voice: Voice, enemy: Enemy, return: Return, end: End };
