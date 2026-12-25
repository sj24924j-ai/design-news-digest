import { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import type { Views } from "../Short";
import { clamp01, Flakes, Grass, Hills, Person, Sky, Svg } from "../kit";
import { Space, toPx } from "../moon/globe";
import { GOLD, Label } from "../moon/hud";
import { cueAt, lerp, rand, smooth, type P } from "../util";
import { BlackHole, shadowPx } from "./blackhole";

/** 宇宙飛行士。st: 縦の伸び（足ほど強く伸びる）。原点は胸。 */
export const Astro: React.FC<{ x: number; y: number; s?: number; rot?: number; st?: number; o?: number; w?: number; filter?: string }> = ({ x, y, s = 1, rot = 0, st = 0, o = 1, w = 0, filter }) => {
  const thin = 1 / (1 + st * 0.42);
  // 高さ v の点を、下へ行くほど強く引き伸ばす
  const Y = (v: number) => (v < 0 ? v * (1 + st * 0.28) : v * (1 + st * 1.5) + v * v * 0.012 * st);
  const X = (v: number, y0: number) => v * lerp(1, thin, clamp01((y0 + 120) / 200)) + Math.sin(Y(y0) * 0.012 + w * 3) * st * 5;
  const pt = (a: number, b: number) => `${X(a, b).toFixed(1)} ${Y(b).toFixed(1)}`;
  const poly = (ps: number[][]) => {
    const out: string[] = [];
    ps.forEach(([a, b], i) => { const [c, d] = ps[(i + 1) % ps.length]; for (let k = 0; k < 24; k++) out.push(pt(lerp(a, c, k / 24), lerp(b, d, k / 24))); });
    return `M ${out.join(" L ")} Z`;
  };
  const sw = Math.sin(w) * 5;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o} style={{ filter }} strokeLinejoin="round">
      <path d={poly([[-42, -48], [42, -48], [42, 32], [-42, 32]])} fill="#8E99AD" stroke="#8E99AD" strokeWidth={10} />
      <path d={poly([[-30, -44], [-44, -34], [-78 - sw, 10], [-66 - sw, 22], [-28, -8]])} fill="#DDE4F0" stroke="#DDE4F0" strokeWidth={9} />
      <path d={poly([[30, -44], [44, -34], [78 + sw, 4], [66 + sw, 18], [28, -8]])} fill="#C6D0E0" stroke="#C6D0E0" strokeWidth={9} />
      <path d={poly([[-29, 26], [-1, 26], [-7 - sw, 112], [-32 - sw, 112]])} fill="#DDE4F0" stroke="#DDE4F0" strokeWidth={8} />
      <path d={poly([[1, 26], [29, 26], [32 + sw, 112], [7 + sw, 112]])} fill="#C6D0E0" stroke="#C6D0E0" strokeWidth={8} />
      <path d={poly([[-36 - sw, 108], [-5 - sw, 108], [-5 - sw, 124], [-38 - sw, 124]])} fill="#6E7A92" />
      <path d={poly([[5 + sw, 108], [36 + sw, 108], [38 + sw, 124], [5 + sw, 124]])} fill="#6E7A92" />
      <path d={poly([[-31, -48], [31, -48], [30, 32], [-30, 32]])} fill="#F3F6FB" stroke="#F3F6FB" strokeWidth={8} />
      <path d={poly([[-19, -22], [19, -22], [19, 2], [-19, 2]])} fill="#46546E" /><path d={poly([[-13, -17], [-3, -17], [-3, -9], [-13, -9]])} fill="#FF6B4A" /><path d={poly([[3, -17], [13, -17], [13, -9], [3, -9]])} fill="#5DE0A0" />
      <g transform={`translate(${X(0, -84)} ${Y(-84)}) scale(${lerp(1, thin, 0.18)} ${1 + st * 0.3})`}>
        <circle r={41} fill="#F3F6FB" /><ellipse cx={0} cy={2} rx={31} ry={26} fill="#1B2438" /><path d="M -22 -6 Q -12 -20 6 -20 Q -10 -10 -16 4 Z" fill="#FFC27A" opacity={0.85} />
      </g>
    </g>
  );
};

/** 冒頭：降着円盤をまとったブラックホールへ落ちていく。 */
const Hook: React.FC<P> = ({ scene, t }) => {
  const at = cueAt(scene, "vanish");
  const k = smooth(t, at - 0.1, at + 1.5);
  const f = Math.max(0, t - at + 0.1);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <BlackHole t={t + 3} dist={lerp(15, 9.5, k) - t * 0.25} tilt={lerp(8, 13, k)} roll={-0.16} orbit={t * 0.05} y={690} zoom={1.7} />
      <Svg><Astro x={lerp(760, 575, clamp01(f / 1.7) ** 1.3)} y={lerp(1010, 715, clamp01(f / 1.7) ** 1.3) - Math.min(t, at) * 10} s={lerp(1.0, 0.1, clamp01(f / 1.7) ** 0.8)} rot={-18 + t * 14 + f * 90} w={t * 2} /></Svg>
    </AbsoluteFill>
  );
};

/** 天の川銀河（渦巻き）。 */
const Galaxy: React.FC<{ t: number; z: number; o: number }> = ({ t, z, o }) => {
  const ps = useMemo(() => {
    const R = rand(23);
    return Array.from({ length: 1500 }, (_, i) => {
      const core = i < 330;
      const r = core ? R() ** 1.6 * 95 : 60 + R() ** 0.8 * 440;
      const a = core ? R() * 6.28 : Math.log(r / 40) * 2.5 + Math.floor(R() * 4) * (Math.PI / 2) + (R() + R() + R() - 1.5) * 0.55;
      return [r, a, 1.2 + R() ** 3 * 4.2, R(), core ? 1 : 0];
    });
  }, []);
  return (
    <Svg o={o}>
      <defs><radialGradient id="gc"><stop offset="0" stopColor="#FFF2D0" /><stop offset=".25" stopColor="#FFD08A" stopOpacity=".7" /><stop offset="1" stopColor="#7A5AA0" stopOpacity="0" /></radialGradient></defs>
      <g transform={`translate(540 820) rotate(-18) scale(${z} ${z * 0.55})`}>
        <circle r={470} fill="url(#gc)" opacity={0.35} />
        <g transform={`rotate(${t * 4})`}>{ps.map(([r, a, s, c, core], i) => <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r} r={s} fill={core ? "#FFE7BA" : c < 0.12 ? "#FF9DB5" : c < 0.6 ? "#A9C8FF" : "#F2F5FF"} opacity={0.35 + c * 0.6} />)}</g>
        <circle r={150} fill="url(#gc)" />
      </g>
    </Svg>
  );
};

/** 天の川の中心へ：銀河 → 巨大ブラックホール → 星空のゆがみ。 */
const Approach: React.FC<P> = ({ scene, t, dur }) => {
  const m = cueAt(scene, "mass"), b = cueAt(scene, "bend");
  const g = smooth(t, m - 0.75, m + 0.05);
  const d = 1 - smooth(t, b - 0.3, b + 0.7);
  const num = smooth(t, m + 0.2, m + 0.6) * (1 - smooth(t, b - 0.5, b - 0.2));
  return (
    <AbsoluteFill style={{ background: "#02030A" }}>
      {g < 1 ? <><Sky from="#02030A" to="#050817" stars={0.8} x={-t * 4} /><Galaxy t={t} z={(1 + t * 0.06) * (1 + g * g * 9)} o={1 - g} /></> : null}
      {g > 0 ? <AbsoluteFill style={{ opacity: g }}><BlackHole t={t} dist={lerp(24, 11.8, smooth(t, m - 0.5, dur))} tilt={lerp(12, 4, smooth(t, b, dur))} orbit={lerp(-0.4, 1.5, clamp01((t - m) / (dur - m)))} roll={0.12} disk={d} band={1.5} y={850} zoom={2} gain={1 + 0.3 * (1 - d)} /></AbsoluteFill> : null}
      <Label x={540} y={440} o={num} size={42}>太陽の重さの</Label>
      <Label x={540} y={545} o={num} size={140} color={GOLD}>430万倍</Label>
    </AbsoluteFill>
  );
};

const Clock: React.FC<{ x: number; y: number; r: number; a: number; c?: string; o?: number }> = ({ x, y, r, a, c = "#fff", o = 1 }) => (
  <g transform={`translate(${x} ${y})`} opacity={o}>
    <circle r={r} fill="rgba(8,14,30,.8)" stroke={c} strokeWidth={r * 0.09} />
    {Array.from({ length: 12 }, (_, i) => <line key={i} y1={-r * 0.82} y2={-r * 0.7} stroke={c} strokeWidth={r * 0.05} transform={`rotate(${i * 30})`} />)}
    <line y2={-r * 0.48} stroke={c} strokeWidth={r * 0.1} strokeLinecap="round" transform={`rotate(${a / 12})`} /><line y2={-r * 0.7} stroke={GOLD} strokeWidth={r * 0.07} strokeLinecap="round" transform={`rotate(${a})`} /><circle r={r * 0.09} fill={c} />
  </g>
);

/** 明るさだけを残して赤くする色の行列。 */
const RED = [0.3, 0.45, 0.15, 0, 0, 0.05, 0.08, 0.03, 0, 0, 0.03, 0.05, 0.02, 0, 0, 0, 0, 0, 1, 0];

/** 時間が遅くなる：遠くの時計は進み、落ちる人は止まって赤く消える。 */
const Time: React.FC<P> = ({ scene, t }) => {
  const s = cueAt(scene, "slow"), f = cueAt(scene, "freeze"), r = cueAt(scene, "red");
  const near = (x: number) => 420 * (1 - Math.exp(-Math.max(0, x) * 0.55));
  const fall = 1 - Math.exp(-Math.max(0, t) * 0.62);
  const red = smooth(t, r - 0.1, r + 1.0), gone = smooth(t, r + 1.1, r + 2.6);
  const lab = smooth(t, s + 0.2, s + 0.6);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <BlackHole t={t} dist={13} tilt={6} orbit={2 + t * 0.02} y={1120} zoom={2.2} disk={0.85} gain={0.9} />
      <AbsoluteFill style={{ background: "linear-gradient(rgba(0,0,0,.45) 0, transparent 55%)" }} />
      <Svg>
        <defs><filter id="red" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={RED.map((v, i) => lerp(i % 6 === 0 ? 1 : 0, v, red)).join(" ")} /></filter></defs>
        <g filter="url(#red)" opacity={1 - gone}>
          <Astro x={540} y={lerp(560, 905, fall)} s={lerp(1.15, 0.78, fall)} rot={8 * (1 - fall)} w={near(t) * 0.02} />
        </g>
        <Clock x={215} y={560} r={92} a={t * 420} o={lab} /><Clock x={865} y={560} r={92} a={near(t)} c={red > 0.5 ? "#FF8A6A" : "#fff"} o={lab * (1 - gone * 0.6)} />
      </Svg>
      <Label x={215} y={700} o={lab} size={40}>遠くの時計</Label>
      <Label x={865} y={700} o={lab} size={40}>あなたの時計</Label>
      <Label x={540} y={1075} o={smooth(t, f + 1.5, f + 1.9) * (1 - gone)} size={50} color={red > 0.4 ? "#FF7A5A" : "#9FD6FF"}>停止して見える</Label>
    </AbsoluteFill>
  );
};

/** 引き返せない線：事象の地平面を、何も感じずに越える。 */
const Horizon: React.FC<P> = ({ scene, t, dur }) => {
  const l = cueAt(scene, "line"), c = cueAt(scene, "cross") + 1.0;
  const dist = lerp(12, 8, smooth(t, 0, dur)), zoom = 1.75, cy = 1130;
  const R = shadowPx(dist, zoom);
  const k = smooth(t, c - 1.8, c + 1.6);
  const y = lerp(545, cy - R + 205, k);
  const lab = smooth(t, l + 1.3, l + 1.7);
  const hit = t > c ? Math.exp(-(t - c) * 1.6) : 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <BlackHole t={t} dist={dist} tilt={7} orbit={-1 - t * 0.02} y={cy} zoom={zoom} disk={0.5} band={1.6} />
      <Svg>
        <circle cx={540} cy={cy} r={R - 4} fill="none" stroke={GOLD} strokeWidth={8} strokeDasharray="26 20" strokeDashoffset={-t * 26} opacity={lab} />
        <circle cx={540} cy={cy} r={R + hit * 40} fill="none" stroke="#fff" strokeWidth={5} opacity={hit * 0.3} />
        <Astro x={540} y={y} s={1.0} rot={Math.sin(t * 0.8) * 7} w={t * 1.6} />
        <path d="M 540 0 l -26 -34 h 16 v -44 h 20 v 44 h 16 Z" fill="#fff" transform={`translate(190 ${y + 40 + Math.sin(t * 5) * 8})`} opacity={(1 - k) * lab} />
      </Svg>
      <Label x={540} y={1035} o={lab} size={64} color={GOLD}>事象の地平面</Label>
      <Label x={790} y={y - 60} o={smooth(t, c + 0.2, c + 0.6)} size={52}>…？</Label>
    </AbsoluteFill>
  );
};

/** 12.8秒後：スパゲッティのように伸びる → 中心は「？」。 */
const Noodle: React.FC<P> = ({ scene, t }) => {
  const p = cueAt(scene, "pull"), s = cueAt(scene, "stretch"), u = cueAt(scene, "unknown");
  const st = 0.25 * smooth(t, p, p + 1.6) + 5.2 * smooth(t, s + 0.3, u - 0.1) ** 1.6;
  const gone = smooth(t, u - 0.3, u + 0.5), q = smooth(t, u + 0.2, u + 0.9);
  const ar = smooth(t, p + 0.2, p + 0.6) * (1 - smooth(t, s + 0.6, s + 1.1));
  const stars = useMemo(() => { const R = rand(8); return Array.from({ length: 170 }, () => [R() * 6.283, R(), R(), 0.4 + R()]); }, []);
  const ring = lerp(470, 210, clamp01(t / (u + 1)));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* 中から見上げた空は、丸く縮んでいく */}
      <AbsoluteFill style={{ background: `radial-gradient(circle at 540px 560px, rgba(120,150,230,.10) 0, rgba(150,170,255,.20) ${ring * 0.8}px, rgba(255,214,170,.62) ${ring}px, rgba(255,120,50,.16) ${ring * 1.13}px, transparent ${ring * 1.5}px)`, opacity: 1 - gone * 0.75 }} />
      <Svg>
        {stars.map(([a, r, c, v], i) => { const k = (r + t * 0.22 * v) % 1, d0 = lerp(ring * 0.9, 1500, k * k); return <line key={i} x1={540 + Math.cos(a) * d0} y1={560 + Math.sin(a) * d0} x2={540 + Math.cos(a) * d0 * (1 + 0.1 * k)} y2={560 + Math.sin(a) * d0 * (1 + 0.1 * k)} stroke={c > 0.5 ? "#BFD2FF" : "#FFD9B0"} strokeWidth={1.5 + k * 4} strokeLinecap="round" opacity={k * 0.55 * (1 - q)} />; })}
        <Astro x={540} y={lerp(720, 850, clamp01(st / 5)) + gone * 900} s={1.45} st={st} w={t * 1.4} o={1 - gone} />
        <g fill={GOLD} opacity={ar}>
          <path d="M 770 610 h 22 v 40 h 20 l -31 42 l -31 -42 h 20 Z" /><path d="M 760 830 h 42 v 120 h 34 l -55 74 l -55 -74 h 34 Z" />
        </g>
        {q > 0 ? Array.from({ length: 90 }, (_, i) => { const k = (i / 90 + t * 0.12) % 1, a = i * 2.4 + k * 7, r = (1 - k) * 520; return <circle key={i} cx={540 + Math.cos(a) * r} cy={840 + Math.sin(a) * r * 0.75} r={2 + (1 - k) * 5} fill={i % 3 ? "#8FB4FF" : GOLD} opacity={q * k * 0.9} />; }) : null}
      </Svg>
      <AbsoluteFill style={{ background: "linear-gradient(transparent 62%, rgba(0,0,0,.78) 72%)" }} />
      <Label x={850} y={650} o={ar} size={40} align="left">弱い</Label>
      <Label x={862} y={920} o={ar} size={56} align="left" color={GOLD}>強い</Label>
      <div style={{ transform: `scale(${0.7 + 0.3 * q})`, transformOrigin: "540px 840px" }}><Label x={540} y={840} o={q} size={360}>？</Label></div>
    </AbsoluteFill>
  );
};

/** 小さいほど危険：境界に着く前に引き裂かれる。 */
const Small: React.FC<P> = ({ scene, t, dur }) => {
  const tr = cueAt(scene, "tear") + 0.85;
  const st = 0.15 * smooth(t, 0.6, 2) + 0.55 * smooth(t, tr - 1.6, tr) ** 1.5;
  const b = clamp01((t - tr) / 1.3);
  const bits = useMemo(() => { const R = rand(31); return Array.from({ length: 60 }, () => [(R() - 0.5) * 90, R(), R() * 6, 6 + R() * 15, R()]); }, []);
  const lab = smooth(t, 0.4, 0.8) * (1 - smooth(t, tr - 1.2, tr - 0.8));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <BlackHole t={t * 1.6} dist={lerp(30, 25, t / dur)} tilt={14} orbit={t * 0.05} roll={0.1} y={1130} zoom={1.7} band={1.2} />
      <Svg>
        <Astro x={540} y={lerp(530, 545, smooth(t, 0, tr))} s={0.95} st={st} rot={0} w={t * 2} o={1 - smooth(t, tr - 0.02, tr + 0.08)} />
        {b > 0 && b < 1 ? bits.map(([x, y, a, s, c], i) => { const k = b * b; const y0 = 480 + y * 460, yy = lerp(y0, 1120, k * (0.5 + y * 0.5) + 0.0), xx = 540 + x * (1 - k) + Math.sin(a + b * 9) * 40 * (1 - k); return <rect key={i} x={xx - s / 2} y={yy - s / 2} width={s * (1 - b * 0.7)} height={s * (1 + b)} rx={3} fill={c < 0.6 ? "#E8EDF6" : c < 0.85 ? "#8E99AD" : "#FFB06A"} opacity={1 - b * b} transform={`rotate(${a * 60 + b * 300} ${xx} ${yy})`} />; }) : null}
        <path d="M 400 1045 L 330 985 L 290 985" stroke="#fff" strokeWidth={5} fill="none" opacity={lab} transform="translate(60 20)" />
      </Svg>
      <Label x={330} y={1005} o={lab} size={48} align="right" color={GOLD}>太陽の約10倍</Label>
      <AbsoluteFill style={{ background: "#fff", opacity: t > tr ? 0.35 * Math.exp(-(t - tr) * 9) : 0 }} />
    </AbsoluteFill>
  );
};

/** 現実：いちばん近くても1560光年先。 */
const Return: React.FC<P> = ({ scene, t }) => {
  const n = cueAt(scene, "near"), f = cueAt(scene, "far");
  const k = smooth(t, n, n + 1.0), num = smooth(t, f, f + 0.4);
  const [ex, ey] = toPx(-1.35, -0.85);
  const hx = 850, hy = 560;
  const ly = Math.round(1560 * smooth(t, f - 0.1, f + 1.3));
  return (
    <AbsoluteFill>
      <Sky from="#02040B" to="#070B18" stars={1} milky={0.35} x={-t * 4} />
      <Space earth={{ pos: [-1.35, -0.85, 0], r: 1.0, spin: 2.2 + t * 0.2, sun: [-0.5, 0.6, 0.65] }} />
      <Svg>
        <line x1={ex + 150} y1={ey - 170} x2={lerp(ex + 150, hx - 95, k)} y2={lerp(ey - 170, hy + 100, k)} stroke={GOLD} strokeWidth={8} strokeDasharray="4 22" strokeLinecap="round" strokeDashoffset={-t * 30} opacity={k} />
        <g transform={`translate(${hx} ${hy}) scale(${k})`}>
          <circle r={92} fill="none" stroke="#FF9A3D" strokeWidth={4} opacity={0.25} /><ellipse rx={128} ry={26} fill="none" stroke="#FFB45A" strokeWidth={15} transform="rotate(-14)" /><circle r={56} fill="#000" stroke="#FFD9A0" strokeWidth={8} /><path d="M -127 6 A 128 26 0 0 0 127 6" transform="rotate(-14)" fill="none" stroke="#FFE0A8" strokeWidth={13} />
        </g>
      </Svg>
      <Label x={ex} y={ey - 235} o={smooth(t, 0.3, 0.7)} size={46}>地球</Label>
      <Label x={hx} y={hy + 150} o={k} size={38} color="#FFE0A8">Gaia BH1</Label>
      <Label x={705} y={985} o={num} size={46}>約</Label>
      <Label x={735} y={1085} o={num} size={132} color={GOLD}>{ly}<span style={{ fontSize: 66 }}>光年</span></Label>
    </AbsoluteFill>
  );
};

/** 締め：夏の夜、南の空の天の川を見上げる。 */
const End: React.FC<P> = ({ scene, t }) => {
  const m = cueAt(scene, "mark");
  const q = (t * 0.55) % 1, o = smooth(t, m, m + 0.5);
  return (
    <AbsoluteFill>
      <Sky from="#040817" to="#1B2B52" stars={1} milky={1} x={-t * 4} />
      <Svg>
        <circle cx={610} cy={700} r={30 + q * 95} fill="none" stroke={GOLD} strokeWidth={6} opacity={o * (1 - q)} /><circle cx={610} cy={700} r={30} fill="#000" stroke={GOLD} strokeWidth={6} opacity={o} />
        <Hills base={1130} far="#18264A" near="#101A36" trees="#0A1226" seed={33} />
        <path d="M 0 1920 L 0 1150 Q 300 1095 620 1145 T 1080 1125 L 1080 1920 Z" fill="#060B18" />
        <Person x={330} y={1125} h={180} fill="#02040A" /><Person x={425} y={1128} h={122} fill="#02040A" />
        <Grass x0={-10} x1={1090} y={1172} h={54} n={130} seed={12} t={t} colors={["#060B18", "#0A1224", "#0E1830"]} />
        <Flakes n={22} t={t} vx={16} vy={-14} color="#D8F58A" r={4} seed={4} o={0.55} />
      </Svg>
      <Label x={610} y={835} o={o} size={42} color="#FFE9C2">天の川の中心</Label>
    </AbsoluteFill>
  );
};

export const holeViews: Views = { hook: Hook, approach: Approach, time: Time, horizon: Horizon, noodle: Noodle, small: Small, return: Return, end: End };
