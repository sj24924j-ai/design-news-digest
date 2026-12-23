import { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { Views } from "../Short";
import { clamp01, Flakes, Grass, Hills, mix, Person, type RGB, Sky, Svg, Tree } from "../kit";
import { Space, toPx } from "../moon/globe";
import { GOLD, Label } from "../moon/hud";
import { cueAt, lerp, rand, smooth, type P } from "../util";

export const Glow: React.FC<{ x: number; y: number; r: number; o: number }> = ({ x, y, r, o }) => (
  <AbsoluteFill style={{ opacity: o, background: `radial-gradient(circle at ${x}px ${y}px, rgba(255,235,180,.95) 0, rgba(255,170,60,.55) ${r * 0.5}px, rgba(255,100,20,.2) ${r}px, transparent ${r * 1.9}px)` }} />
);

/** 冒頭：地球を照らす太陽が、つぶれるように消える。 */
const Hook: React.FC<P> = ({ scene, t }) => {
  const at = cueAt(scene, "vanish");
  const k = smooth(t, at - 0.12, at + 0.22), y = 1.9;
  const [cx, cy] = toPx(0, y);
  const flash = t > at + 0.18 ? Math.exp(-(t - at - 0.18) * 8) : 0;
  const swell = 1 + 0.07 * smooth(t, at - 0.5, at - 0.1);
  return (
    <AbsoluteFill>
      <Sky from="#03040B" to="#060A18" stars={0.4 + 0.6 * k} milky={0.55 * k} x={-t * 5} />
      <Glow x={cx} y={cy} r={620 * swell} o={(1 - k) * (0.92 + 0.08 * Math.sin(t * 7))} />
      <Space star={{ pos: [0, y, 0], r: 1.72 * swell * (1 - k), t }} earth={{ pos: [0, -8.6, 0], r: 5.6, spin: 3.6 + t * 0.03, sun: [0, 0.96, 0.32], sunI: 1 - k * 0.985 }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${cx}px ${cy}px, rgba(255,250,230,${flash}) 0, rgba(255,200,120,${flash * 0.5}) 240px, transparent 900px)` }} />
    </AbsoluteFill>
  );
};

const HOR = 1120;
/** 丘の風景。day: 明るさ(0〜1)、snow: 雪、leaf: 木の葉。 */
const Land: React.FC<{ t: number; day: number; snow?: number; leaf?: number; dusk?: number; milky?: number; people?: boolean; big?: boolean }> = ({ t, day, snow = 0, leaf = 1, dusk = 0, milky = 0, people = true, big = true }) => {
  const c = (n: RGB, d: RGB, s?: RGB) => { const m = (a: RGB, b: RGB, p: number) => a.map((v, i) => lerp(v, b[i], p)) as RGB; return mix(s ? m(n, m(n, s, 0.55 + day * 0.45), snow) : n, m(d, s ?? d, snow), day); };
  const dk = (a: RGB, b: RGB) => a.map((v, i) => lerp(v, b[i], dusk)) as RGB;
  return (
    <>
      <Sky from={mix([3, 5, 14], dk([58, 142, 214], [60, 74, 130]), day)} to={mix([14, 20, 40], dk([206, 233, 243], [255, 186, 120]), day)} stars={1 - day} milky={milky} x={-t * 3} />
      <Svg>
        <Hills base={HOR} far={c([30, 40, 70], [120, 160, 176], [150, 170, 200])} near={c([20, 28, 50], [84, 130, 110], [120, 142, 176])} trees={c([10, 15, 28], [44, 92, 62], [70, 92, 118])} seed={18} />
        <path d="M 0 1920 L 0 1130 Q 280 1070 600 1118 T 1080 1090 L 1080 1920 Z" fill={c([20, 28, 44], [92, 158, 78], [196, 212, 232])} />
        {big ? <Tree x={250} y={1135} h={470} seed={9} leaf={leaf} bark={c([10, 9, 12], [92, 62, 40])} colors={[c([9, 16, 20], [52, 122, 60], [120, 140, 150]), c([12, 22, 26], [74, 148, 70], [140, 160, 170]), c([15, 27, 30], [104, 172, 84], [160, 178, 188])]} sway={Math.sin(t) * 0.7} /> : null}
        {snow > 0 ? <Flakes n={90} t={t} vx={60} vy={230} color="#EAF2FF" r={6} seed={2} o={snow} /> : null}
        <Grass x0={-10} x1={1090} y={1155} h={64 * (1 - snow * 0.6)} n={150} seed={3} t={t} colors={[c([20, 28, 44], [72, 136, 62], [180, 198, 222]), c([26, 36, 54], [110, 176, 84], [210, 224, 240])]} />
        {people ? <><Person x={690} y={1150} h={150} fill={c([70, 82, 116], [38, 52, 84])} /><Person x={770} y={1155} h={98} fill={c([96, 70, 92], [150, 62, 56])} /></> : null}
      </Svg>
    </>
  );
};

/** 8分20秒後：まだ見えている太陽が、突然消えて夜になる。月も消える。 */
const Eight: React.FC<P> = ({ scene, t }) => {
  const c = cueAt(scene, "count"), d = cueAt(scene, "dark"), m = cueAt(scene, "moon") + 0.35;
  const k = smooth(t, d - 0.05, d + 0.22), day = 1 - k;
  const sec = Math.floor(500 * smooth(t, 0.1, d - 0.1));
  const moon = 1 - smooth(t, m, m + 0.35);
  return (
    <AbsoluteFill>
      <Land t={t} day={day} milky={0.75 * smooth(t, m, m + 1.6)} />
      <Glow x={800} y={650} r={300} o={day * 0.95} />
      <Svg>
        <circle cx={800} cy={650} r={78} fill="#FFFBE8" opacity={day} />
        <g opacity={moon * (0.35 + 0.65 * k)} transform="translate(420 610) rotate(24)"><path d="M 0 -58 A 58 58 0 0 1 0 58 A 30 58 0 0 0 0 -58 Z" fill="#FFF7E0" /></g>
      </Svg>
      <div style={{ opacity: smooth(t, 0, 0.4) * (1 - smooth(t, d + 1.2, d + 1.6)) }}>
        <Label x={540} y={470} size={128} color={k > 0.5 ? "#fff" : GOLD}>{Math.floor(sec / 60)}<span style={{ fontSize: 58 }}>分</span>{String(sec % 60).padStart(2, "0")}<span style={{ fontSize: 58 }}>秒</span></Label>
      </div>
      <Label x={420} y={712} o={smooth(t, d + 0.5, d + 0.8) * moon} size={40}>月</Label>
      {/* 光が届くまで */}
      <Svg o={smooth(t, c, c + 0.4) * (1 - smooth(t, d - 0.4, d - 0.1))}>
        {[0, 1, 2, 3, 4, 5].map((i) => { const q = (i / 6 + t * 0.4) % 1; return <circle key={i} cx={lerp(770, 716, q)} cy={lerp(740, 985, q)} r={11 * (1 - q * 0.4)} fill="#FFE08A" opacity={1 - q * 0.5} />; })}
      </Svg>
    </AbsoluteFill>
  );
};

/** 同じ瞬間：引力が消え、地球が軌道から外れて飛んでいく。 */
const Orbit: React.FC<P> = ({ scene, t }) => {
  const off = cueAt(scene, "free") + 1.5, fly = cueAt(scene, "fly");
  const cx = 540, cy = 810, W = 1.15;
  const pos = (rx: number, a: number) => [cx + Math.cos(a) * rx, cy + Math.sin(a) * rx * 0.55] as const;
  const rx = 330, a0 = 2.15, aT = (x: number) => a0 - x * W;
  const at = (x: number): readonly [number, number] => {
    if (x < off) return pos(rx, aT(x));
    const [px, py] = pos(rx, aT(off)), e = 0.01, [qx, qy] = pos(rx, aT(off - e));
    return [px + ((px - qx) / e) * (x - off), py + ((py - qy) / e) * (x - off)];
  };
  const z = smooth(t, fly, fly + 1.0);
  const [ex, ey] = at(t);
  const sx = lerp(ex, 540, z), sy = lerp(ey, 830, z);
  const sun = 1 - smooth(t, off - 0.35, off - 0.05);
  const trail = Array.from({ length: 40 }, (_, i) => at(t - i * 0.035)).map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ");
  return (
    <AbsoluteFill>
      <Sky from="#02030A" to="#050817" stars={1} milky={0.4} x={-t * 5 - z * 60} />
      <Glow x={cx} y={cy} r={210} o={sun * (1 - z)} />
      <Svg o={1 - z}>
        {[150, 235, 330, 445].map((r) => <ellipse key={r} cx={cx} cy={cy} rx={r} ry={r * 0.55} fill="none" stroke={r === 330 ? "#8FC5FF" : "#5F6E96"} strokeWidth={r === 330 ? 5 : 3} strokeDasharray={r === 330 ? undefined : "5 13"} opacity={0.7 * (0.35 + 0.65 * sun)} />)}
        <circle cx={cx} cy={cy} r={62 * sun} fill="#FFF3C4" />
        <circle cx={cx} cy={cy} r={64} fill="none" stroke="#AEBBDA" strokeWidth={4} strokeDasharray="13 12" opacity={1 - sun} />
        {[[150, 0.8, 9, "#C9A27A"], [235, 3.6, 13, "#E8C98A"], [445, 1.2, 14, "#D86B45"]].map(([r, a, s, c], i) => { const [x, y] = pos(r as number, (a as number) - Math.min(t, off) * W * (1.8 - i * 0.5)); return <circle key={i} cx={x} cy={y} r={s as number} fill={c as string} opacity={sun} />; })}
        <path d={trail} fill="none" stroke={GOLD} strokeWidth={9} strokeLinecap="round" opacity={0.85} />
      </Svg>
      {z > 0 ? <Svg o={z}><Flakes n={90} t={t} vx={-2300} vy={0} color="#CFE0FF" r={4} stretch={210} seed={5} o={0.75} /></Svg> : null}
      <Space earth={{ pos: [(sx - 540) / 192, (960 - sy) / 192, 0], r: lerp(0.26, 1.45, z), spin: 3 + t * 0.4, sun: [0.8, 0.4, 0.7], sunI: lerp(1, 0.2, Math.max(z, (1 - sun) * 0.75)), bright: 1.15 }} />
      <Label x={cx} y={cy} o={(1 - sun) * (1 - z)} size={34} color="#C7D3EE">太陽</Label>
      <Label x={540} y={470} o={z} size={150} color={GOLD}>30<span style={{ fontSize: 60 }}> km/秒</span></Label>
    </AbsoluteFill>
  );
};

export const Thermo: React.FC<{ x: number; y: number; v: number; o: number }> = ({ x, y, v, o }) => {
  const k = clamp01((v + 80) / 100);
  return (
    <>
      <Svg o={o}>
        <rect x={x - 27} y={y - 230} width={54} height={400} rx={27} fill="rgba(8,14,30,.75)" stroke="#fff" strokeWidth={6} /><circle cx={x} cy={y + 180} r={46} fill="rgba(8,14,30,.75)" stroke="#fff" strokeWidth={6} />
        <circle cx={x} cy={y + 180} r={33} fill={v > 0 ? "#FF6B4A" : "#5DB8FF"} /><rect x={x - 13} y={y + 165 - 370 * k} width={26} height={370 * k + 20} rx={12} fill={v > 0 ? "#FF6B4A" : "#5DB8FF"} />
        {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={x + 36} x2={x + 56} y1={y + 150 - i * 70} y2={y + 150 - i * 70} stroke="#fff" strokeWidth={5} />)}
      </Svg>
      <Label x={x} y={y - 290} o={o} size={92} color={v > 0 ? "#fff" : "#9FD6FF"}>{Math.round(v)}℃</Label>
    </>
  );
};

/** 1週間後：氷点下。植物が枯れていく。 */
const Week: React.FC<P> = ({ scene, t, dur }) => {
  const w = cueAt(scene, "wilt"), tr = cueAt(scene, "tree");
  const leaf = 1 - 1.01 * smooth(t, w, w + 2.8);
  const hl = smooth(t, tr, tr + 0.5) * (1 - smooth(t, tr + 2.6, tr + 3.1));
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + 0.05 * (t / dur)})`, transformOrigin: "300px 950px" }}>
      <Land t={t} day={0.2} snow={smooth(t, 0, 5)} leaf={leaf} milky={0.4} people={false} />
      <Svg>
        {Array.from({ length: 34 }, (_, i) => { const q = (t - w - i * 0.075) / 2.4; if (q < 0 || q > 1) return null; const x = 250 + (((i * 97) % 360) - 180) + q * 150 + Math.sin(q * 9 + i) * 26; return <ellipse key={i} cx={x} cy={760 + ((i * 53) % 210) + q * 330} rx={11} ry={6} fill={["#6B7F54", "#8A7A48", "#5C6B4A"][i % 3]} transform={`rotate(${q * 500 + i * 30} ${x} ${800 + q * 330})`} />; })}
        {/* しおれる花 */}
        {[560, 640, 720, 800].map((x, i) => { const q = smooth(t, w + i * 0.2, w + 1.8 + i * 0.2); return <g key={x} transform={`translate(${x} ${1160 + (i % 2) * 16})`}><path d={`M 0 0 Q ${q * 8} ${-60 + q * 10} ${q * 44} ${-104 + q * 62}`} stroke={mix([92, 150, 82], [84, 78, 62], q)} strokeWidth={7} fill="none" /><g transform={`translate(${q * 44} ${-104 + q * 62}) rotate(${q * 120}) scale(${1 - q * 0.3})`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={0} cy={-17} rx={10} ry={17} fill={mix([232, 142, 160], [98, 82, 74], q)} transform={`rotate(${a})`} />)}<circle r={9} fill={mix([242, 202, 90], [80, 68, 50], q)} /></g></g>; })}
        <ellipse cx={250} cy={840} rx={225} ry={330} fill="none" stroke={GOLD} strokeWidth={8} strokeDasharray="18 16" opacity={hl} />
      </Svg>
      <Label x={250} y={462} o={hl} size={60} color={GOLD}>数十年</Label>
      <Thermo x={880} y={800} v={lerp(15, -18, smooth(t, 0.1, 2.3))} o={smooth(t, 0, 0.4)} />
    </AbsoluteFill>
  );
};

/** 1年後：マイナス70度以下、海が表面から凍る。 */
const Year: React.FC<P> = ({ scene, t }) => {
  const ic = cueAt(scene, "ice");
  const plates = useMemo(() => {
    const R = rand(41), out: { pts: string; cx: number; cy: number; d: number; c: number }[] = [];
    for (let r = 0; r < 9; r++) {
      const y = 985 + r * r * 9 + r * 26, h = 40 + r * 19, w = 120 + r * 44;
      for (let i = -1; i < 1080 / w + 1; i++) {
        const cx = i * w + (r % 2) * w * 0.5 + (R() - 0.5) * w * 0.2;
        const n = 7;
        const pts = Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2 + R() * 0.4; return `${cx + Math.cos(a) * w * 0.6 * (0.85 + R() * 0.25)},${y + Math.sin(a) * h * 0.7 * (0.85 + R() * 0.25)}`; }).join(" ");
        out.push({ pts, cx, cy: y, d: Math.min(1, Math.abs(cx - 540) / 700) * -0.8 + 0.8 + R() * 0.5, c: R() });
      }
    }
    return out;
  }, []);
  const v = lerp(-18, -73, smooth(t, 0.1, 2.0));
  return (
    <AbsoluteFill>
      <Sky from="#02040C" to="#16264A" end={52} stars={1} milky={0.95} x={-t * 3} />
      <Svg>
        <defs><linearGradient id="fs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1B3A5C" /><stop offset="1" stopColor="#040B1A" /></linearGradient></defs>
        <path d="M 640 975 L 700 800 L 748 862 L 800 742 L 872 880 L 910 846 L 980 975 Z" fill="#5E7FA6" /><path d="M 800 742 L 872 880 L 910 846 L 980 975 L 830 975 Z" fill="#3D5B82" />
        <rect x={0} y={970} width={1080} height={960} fill="url(#fs)" />
        {plates.map((p, i) => { const q = smooth(t, ic - 0.6 + p.d, ic + 0.4 + p.d); return q > 0 ? <g key={i} transform={`translate(${p.cx} ${p.cy}) scale(${q}) translate(${-p.cx} ${-p.cy})`}><polygon points={p.pts} fill="#4C6C92" transform="translate(0 9)" /><polygon points={p.pts} fill={mix([140, 172, 206], [196, 218, 238], p.c)} /></g> : null; })}
        {/* 氷に閉ざされた船 */}
        <g transform={`translate(330 1090) rotate(${lerp(Math.sin(t * 2) * 2.5, -9, smooth(t, ic, ic + 1.2))})`}><path d="M -190 -50 L 200 -50 L 160 26 L -150 26 Z" fill="#7A2F2A" /><path d="M -190 -50 L 200 -50 L 192 -32 L -182 -32 Z" fill="#D8E4F2" /><rect x={-130} y={-130} width={130} height={80} fill="#AEBBCB" /><rect x={-110} y={-180} width={70} height={50} fill="#93A2B5" /><rect x={-78} y={-232} width={24} height={52} fill="#7A2F2A" />{[0, 1, 2, 3].map((i) => <rect key={i} x={-118 + i * 30} y={-112} width={16} height={18} fill="#22304a" />)}{[0, 1, 2].map((i) => <rect key={i} x={22 + i * 54} y={-92} width={48} height={42} fill={["#8A5A33", "#3F6A86", "#5d7a4c"][i]} />)}<path d="M -130 -130 L 0 -130 L 0 -120 L -130 -118 Z M -110 -180 L -40 -180 L -40 -172 L -110 -170 Z M 22 -92 L 178 -92 L 178 -82 L 22 -84 Z" fill="#EAF2FB" /></g>
        <Flakes n={80} t={t} vx={620} vy={150} color="#DDEBFF" r={5} seed={6} o={0.8} />
      </Svg>
      <Label x={540} y={500} o={smooth(t, 0, 0.4)} size={170} color="#9FD6FF">{Math.round(v) <= -70 ? "-70" : Math.round(v)}<span style={{ fontSize: 76 }}>℃{v < -70 ? " 以下" : ""}</span></Label>
    </AbsoluteFill>
  );
};

/** 生き残った人は：地熱で暖をとるドームの町。地面の下にはマグマ。 */
const Heat: React.FC<P> = ({ t, dur }) => (
  <AbsoluteFill style={{ transform: `scale(${1 + 0.04 * (t / dur)})` }}>
    <Sky from="#02040C" to="#1A2546" stars={1} milky={0.8} x={-t * 3} />
    <Svg>
      <defs>
        <linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2A2230" /><stop offset=".45" stopColor="#5B2420" /><stop offset="1" stopColor="#FF7A1F" /></linearGradient>
        <radialGradient id="dm" cx=".5" cy=".9" r=".9"><stop offset="0" stopColor="#FFE9A8" /><stop offset=".6" stopColor="#FFA94A" stopOpacity=".85" /><stop offset="1" stopColor="#7A4A3A" stopOpacity=".6" /></radialGradient>
      </defs>
      <Hills base={1010} far="#2C3C62" near="#1E2B4A" seed={52} />
      {Array.from({ length: 36 }, (_, i) => { const q = (i / 36 + t * 0.13) % 1, s = i % 3; return <circle key={i} cx={[205, 560, 900][s] + Math.sin(i * 4 + t) * 14 + q * 90} cy={[790, 740, 800][s] - q * 330} r={16 + q * 66} fill="#EDF3FF" opacity={0.3 * (1 - q)} />; })}
      {[205, 560, 900].map((x, i) => <path key={x} d={`M ${x - 26} 1010 L ${x - 16} ${[790, 740, 800][i]} L ${x + 16} ${[790, 740, 800][i]} L ${x + 26} 1010 Z`} fill="#46506B" />)}
      <path d="M 0 1920 L 0 1010 Q 280 985 560 1008 T 1080 996 L 1080 1920 Z" fill="url(#mg)" />
      <path d="M 0 1030 L 0 1008 Q 280 983 560 1006 T 1080 994 L 1080 1018 Q 820 1040 560 1030 T 0 1034 Z" fill="#C9D8EE" />
      {[[120, 84], [340, 130], [690, 150], [960, 96]].map(([x, r], i) => <g key={x}><circle cx={x} cy={1006} r={r * 1.9} fill="#FFB45A" opacity={0.13 + 0.03 * Math.sin(t * 3 + i)} /><path d={`M ${x - r} 1012 A ${r} ${r} 0 0 1 ${x + r} 1012 Z`} fill="url(#dm)" stroke="#FFE3B0" strokeWidth={5} />{[-0.5, 0, 0.5].map((k) => <path key={k} d={`M ${x + r * k * 1.2} 1012 Q ${x + r * k} ${1012 - r * 0.7} ${x} ${1012 - r}`} stroke="#FFE3B0" strokeWidth={3} fill="none" opacity={0.7} />)}{[-0.45, 0, 0.42].map((k, j) => <Person key={k} x={x + r * k} y={1012} h={r * 0.4 + j * 5} fill="#5A2F22" />)}</g>)}
      {/* 地下から熱を引き上げる管 */}
      {[205, 560, 900].map((x, i) => <g key={x}><path d={`M ${x} 1015 L ${x} 1290`} stroke="#8892A8" strokeWidth={20} /><path d={`M ${x} 1290 L ${x} 1015`} stroke="#FFB04A" strokeWidth={9} strokeDasharray="26 30" strokeDashoffset={-t * 130 - i * 20} strokeLinecap="round" /></g>)}
      {Array.from({ length: 26 }, (_, i) => <ellipse key={i} cx={(i * 211 + t * 12) % 1200 - 60} cy={1330 + ((i * 67) % 460)} rx={60 + (i % 5) * 26} ry={12 + (i % 3) * 7} fill="#FFC25A" opacity={0.18 + 0.12 * Math.sin(t * 2 + i)} />)}
      <Flakes n={60} t={t} vx={120} vy={170} color="#EAF2FF" r={5} seed={9} o={0.6} />
    </Svg>
  </AbsoluteFill>
);

/** 氷の下で：熱水噴出孔のまわりで命が続く。 */
const Deep: React.FC<P> = ({ scene, t }) => {
  const v = cueAt(scene, "vent");
  const k = smooth(t, v - 1.2, v + 0.6);
  const vents = [[330, 1210, 300, 1], [640, 1240, 390, 2], [860, 1225, 240, 3]];
  const chim = (x: number, y: number, h: number, s: number) => { const R = rand(s * 7); let l = `M ${x - 74} ${y} `, r = ""; for (let i = 1; i <= 7; i++) { const q = i / 7, w = lerp(74, 20, q); l += `L ${x - w - R() * 16} ${y - h * q} `; r = `L ${x + w + R() * 16} ${y - h * q} ` + r; } return `${l}${r}L ${x + 74} ${y} Z`; };
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#0E3C5C 0, #072441 30%, #020A16 75%)" }}>
      <AbsoluteFill style={{ opacity: k, background: "radial-gradient(ellipse 640px 460px at 600px 1080px, rgba(255,140,50,.5) 0, rgba(200,70,20,.2) 55%, transparent 100%)" }} />
      <Svg>
        {/* 頭上の分厚い氷 */}
        <path d={`M 0 0 L 1080 0 L 1080 400 ${Array.from({ length: 13 }, (_, i) => `L ${1080 - i * 90} ${395 + ((i * 47) % 62) + Math.sin(i * 2) * 14}`).join(" ")} L 0 420 Z`} fill="#A9CFE6" /><path d={`M 0 0 L 1080 0 L 1080 250 ${Array.from({ length: 13 }, (_, i) => `L ${1080 - i * 90} ${235 + ((i * 31) % 50)}`).join(" ")} L 0 250 Z`} fill="#D9EDF8" />
        {[120, 380, 610, 900].map((x) => <path key={x} d={`M ${x} 0 l 26 120 l -34 90 l 44 130`} stroke="#7FB1D0" strokeWidth={6} fill="none" opacity={0.6} />)}
        {Array.from({ length: 46 }, (_, i) => <circle key={i} cx={(i * 191) % 1080 + Math.sin(t + i) * 8} cy={470 + ((i * 127 + t * 22) % 800)} r={1.5 + (i % 4)} fill="#CFE9F5" opacity={0.4} />)}
        <path d="M 0 1920 L 0 1215 Q 200 1170 430 1215 T 830 1220 T 1080 1190 L 1080 1920 Z" fill="#0B1520" />
        <g opacity={0.25 + 0.75 * k}>
          {vents.map(([x, y, h, s]) => Array.from({ length: 24 }, (_, i) => { const q = (i / 24 + t * 0.2 + s * 0.13) % 1; return <circle key={`${s}-${i}`} cx={x + Math.sin(i * 2.7 + t * 1.3) * (10 + q * 62)} cy={y - h - q * 400} r={18 + q * 62} fill={mix([92, 74, 68], [26, 34, 46], q)} opacity={0.5 * (1 - q) * k} />; }))}
          {vents.map(([x, y, h, s]) => <g key={s}><path d={chim(x, y, h, s)} fill="#5E4742" /><path d={`M ${x - 46} ${y} L ${x - 22} ${y - h * 0.6} L ${x - 12} ${y - h} L ${x + 14} ${y - h} L ${x + 4} ${y - h * 0.5} Z`} fill="#9A6048" opacity={0.75} /><ellipse cx={x} cy={y - h} rx={24} ry={9} fill="#FFB45A" opacity={0.7 + 0.3 * Math.sin(t * 6 + s)} /></g>)}
          {/* チューブワーム */}
          {Array.from({ length: 34 }, (_, i) => { const x = 90 + ((i * 83) % 930), h = 70 + ((i * 37) % 95), y = 1235 + ((i * 19) % 34), s = Math.sin(t * 1.5 + i) * 13; return <g key={i} strokeLinecap="round" fill="none"><path d={`M ${x} ${y} Q ${x + s * 0.3} ${y - h * 0.6} ${x + s} ${y - h}`} stroke="#E9E2D4" strokeWidth={14} />{[-1, 0, 1].map((j) => <path key={j} d={`M ${x + s} ${y - h} q ${j * 5 + s * 0.3} -18 ${j * 15 + s * 0.6} -${36 - Math.abs(j) * 6}`} stroke={j ? "#C92A2A" : "#F0584A"} strokeWidth={9} />)}</g>; })}
          {/* エビとカニ */}
          {Array.from({ length: 9 }, (_, i) => { const x = 480 + Math.sin(t * 0.6 + i * 1.9) * 330, y = 1010 + Math.cos(t * 0.8 + i * 2.3) * 130; return <g key={i} transform={`translate(${x} ${y}) scale(${Math.cos(t * 0.6 + i * 1.9) > 0 ? 1 : -1} 1)`}><path d="M -24 6 Q -10 -16 14 -10 Q 26 -6 22 4 Q 0 0 -14 12 Z" fill="#FFD9CC" /><path d="M 20 -4 l 26 -12 M 20 -2 l 28 0" stroke="#FFD9CC" strokeWidth={2.5} /></g>; })}
          {[210, 505, 770].map((x, i) => <g key={x} transform={`translate(${x + Math.sin(t * 1.2 + i) * 22} 1256) scale(1.5)`}><ellipse rx={19} ry={12} fill="#F4EDE6" /><path d="M -18 -4 q -14 -4 -13 -17 M 18 -4 q 14 -4 13 -17 M -14 8 l -10 9 M -6 11 l -5 10 M 14 8 l 10 9 M 6 11 l 5 10" stroke="#F4EDE6" strokeWidth={5} fill="none" strokeLinecap="round" /></g>)}
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const Return: React.FC<P> = ({ scene, t }) => {
  const b = cueAt(scene, "back");
  const k = smooth(t, b - 0.2, b + 0.9), num = smooth(t, b + 0.7, b + 1.3);
  const [cx, cy] = toPx(0.95, 1.25);
  return (
    <AbsoluteFill>
      <Sky from="#02040B" to="#070B18" stars={1 - 0.6 * k} milky={0.4 * (1 - k * 0.5)} x={-t * 4} />
      <Glow x={cx} y={cy} r={520} o={k * (0.94 + 0.06 * Math.sin(t * 3))} />
      <Space star={{ pos: [0.95, 1.25, 0], r: 1.3 * k, t, bright: 1 }} earth={{ pos: [-1.5, -0.95, 0], r: 0.82, spin: 3.2 + t * 0.25, sun: [0.75, 0.6, 0.35], sunI: 0.06 + 0.94 * k }} />
      <Label x={705} y={1085} o={num} size={44} color="#FFE9C2">あと 約</Label>
      <Label x={705} y={1180} o={num} size={124} color={GOLD}>50億年</Label>
    </AbsoluteFill>
  );
};

/** 締め：朝日をあびる人。 */
const End: React.FC<P> = ({ t, dur }) => {
  const d = smooth(t, -0.6, dur * 0.8);
  const y = lerp(1010, 760, d);
  return (
    <AbsoluteFill>
      <Land t={t} day={0.35 + 0.65 * d} dusk={1 - d * 0.55} people />
      <Glow x={760} y={y} r={400} o={0.92} />
      <Svg>
        <circle cx={760} cy={y} r={76} fill="#FFFBE8" />
        <g opacity={0.2 * d} fill="#FFF1C4">{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M 760 ${y} L ${760 + Math.cos(i * 0.5236 + t * 0.05) * 1500} ${y + Math.sin(i * 0.5236 + t * 0.05) * 1500} L ${760 + Math.cos(i * 0.5236 + 0.14 + t * 0.05) * 1500} ${y + Math.sin(i * 0.5236 + 0.14 + t * 0.05) * 1500} Z`} />)}</g>
      </Svg>
    </AbsoluteFill>
  );
};

export const sunViews: Views = { hook: Hook, eight: Eight, orbit: Orbit, week: Week, year: Year, heat: Heat, deep: Deep, return: Return, end: End };
