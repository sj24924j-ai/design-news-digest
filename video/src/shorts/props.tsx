import { GOLD } from "./moon/hud";
import { clamp01 } from "./kit";

/** 分子の模型。o2=赤、n2=青、co2=黒と赤。 */
export const Mol: React.FC<{ x: number; y: number; s?: number; rot?: number; kind?: "o2" | "n2" | "co2"; o?: number }> = ({ x, y, s = 1, rot = 0, kind = "o2", o = 1 }) => {
  const at = kind === "co2" ? [[-46, 24, "#E5483F"], [0, 30, "#4A5262"], [46, 24, "#E5483F"]] : [[-19, 27, kind === "o2" ? "#E5483F" : "#4C8DE0"], [19, 27, kind === "o2" ? "#F0665A" : "#6BA6F0"]];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}>
      {at.map(([cx, r, c], i) => <g key={i}><circle cx={cx as number} r={r as number} fill={c as string} /><circle cx={(cx as number) - 8} cy={-9} r={(r as number) * 0.28} fill="#fff" opacity={0.55} /></g>)}
    </g>
  );
};

/** 炎。k: 大きさ(0〜1)。 */
export const Flame: React.FC<{ x: number; y: number; s: number; t: number; k?: number; blue?: boolean }> = ({ x, y, s, t, k = 1, blue }) => {
  if (k <= 0.01) return null;
  const w = Math.sin(t * 9 + x) * 9, h = 1 + 0.07 * Math.sin(t * 13 + x * 2);
  const c = blue ? ["#2F6BFF", "#6FB4FF", "#D8F0FF"] : ["#FF6A1F", "#FFB02E", "#FFF2B8"];
  return (
    <g transform={`translate(${x} ${y}) scale(${s * k} ${s * k * h})`}>
      <path d={`M -46 0 Q -62 -62 ${-10 + w} -170 Q 6 -110 34 -92 Q 66 -46 44 0 Q 0 22 -46 0 Z`} fill={c[0]} />
      <path d={`M -30 0 Q -38 -46 ${w * 0.7} -112 Q 12 -72 26 -52 Q 40 -24 28 0 Q 0 14 -30 0 Z`} fill={c[1]} />
      <path d={`M -14 0 Q -18 -26 ${w * 0.4} -58 Q 18 -24 14 0 Q 0 8 -14 0 Z`} fill={c[2]} />
    </g>
  );
};

/** 火が消えたあとの煙。q: 消えてからの秒。 */
export const Smoke: React.FC<{ x: number; y: number; q: number; s?: number }> = ({ x, y, q, s = 1 }) =>
  q <= 0 ? null : <g>{Array.from({ length: 9 }, (_, i) => { const p = (i / 9 + q * 0.32) % 1; return <circle key={i} cx={x + Math.sin(p * 7 + i) * 20 * s} cy={y - p * 230 * s} r={(9 + p * 34) * s} fill="#C9CFD8" opacity={0.42 * (1 - p) * clamp01(q * 3) * clamp01(3.2 - q * 0.6)} />; })}</g>;

export const Check: React.FC<{ x: number; y: number; s?: number; k: number }> = ({ x, y, s = 1, k }) => (
  <g transform={`translate(${x} ${y}) scale(${s * (1.5 - 0.5 * k)})`} opacity={k}><circle r={88} fill="#2FA66A" stroke="#fff" strokeWidth={10} /><path d="M -40 2 L -12 32 L 42 -30" stroke="#fff" strokeWidth={20} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
);
export const Cross: React.FC<{ x: number; y: number; s?: number; k: number }> = ({ x, y, s = 1, k }) => (
  <g transform={`translate(${x} ${y}) scale(${s * (1.7 - 0.7 * k)})`} opacity={k}><path d="M -90 -90 L 90 90 M 90 -90 L -90 90" stroke="#fff" strokeWidth={54} strokeLinecap="round" /><path d="M -90 -90 L 90 90 M 90 -90 L -90 90" stroke="#E5382F" strokeWidth={36} strokeLinecap="round" /></g>
);
export const Warn: React.FC<{ x: number; y: number; s?: number; o?: number }> = ({ x, y, s = 1, o = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}><path d="M 0 -92 L 104 84 L -104 84 Z" fill="#FFC21A" stroke="#1B1508" strokeWidth={12} strokeLinejoin="round" /><rect x={-10} y={-34} width={20} height={66} rx={8} fill="#1B1508" /><circle cy={56} r={12} fill="#1B1508" /></g>
);
/** 太い矢印。長さ len、rot=0 で右向き。 */
export const Arrow: React.FC<{ x: number; y: number; len: number; rot?: number; c?: string; w?: number; o?: number }> = ({ x, y, len, rot = 0, c = GOLD, w = 18, o = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={o} fill={c}><rect x={0} y={-w / 2} width={Math.max(0, len - w * 1.6)} height={w} /><path d={`M ${len - w * 1.8} ${-w * 1.5} L ${len} 0 L ${len - w * 1.8} ${w * 1.5} Z`} /></g>
);

/** 小さくなった主人公。足元が x,y、身長 h。up: 腕を上げる(0〜1)。 */
export const Hero: React.FC<{ x: number; y: number; h: number; up?: number; walk?: number; rot?: number; face?: "ok" | "sad" | "shout"; cold?: number; o?: number }> = ({ x, y, h, up = 0, walk = 0, rot = 0, face = "ok", cold = 0, o = 1 }) => {
  const a = Math.sin(walk) * 18;
  const skin = cold > 0.5 ? "#B9CBE8" : "#F6CDA8";
  const arm = (s: number) => { const hx = s * (46 - 8 * up) + (s > 0 ? a : -a) * 0.5 * (1 - up), hy = -92 - 112 * up; return <g key={s}><path d={`M ${s * 24} -136 Q ${s * (46 + 8 * up)} ${-122 - 20 * up} ${hx} ${hy}`} stroke="#C9402F" strokeWidth={17} fill="none" strokeLinecap="round" /><circle cx={hx} cy={hy} r={10} fill={skin} /></g>; };
  return (
    <g transform={`translate(${x} ${y}) scale(${h / 200}) rotate(${rot} 0 -100)`} opacity={o}>
      <g stroke="#2E4A7A" strokeWidth={22} strokeLinecap="round"><path d={`M -13 -80 L ${-14 - a} -14`} /><path d={`M 13 -80 L ${14 + a} -14`} /></g>
      <ellipse cx={-10 - a} cy={-6} rx={18} ry={9} fill="#F4F1E8" /><ellipse cx={18 + a} cy={-6} rx={18} ry={9} fill="#F4F1E8" />
      {arm(-1)}{arm(1)}
      <rect x={-30} y={-148} width={60} height={76} rx={18} fill="#E5573F" /><rect x={-30} y={-118} width={60} height={11} fill="#FFE3C2" />
      <circle cy={-172} r={28} fill={skin} /><path d="M -29 -170 Q -32 -204 0 -203 Q 32 -204 29 -170 Q 20 -190 2 -188 Q -18 -190 -29 -170 Z" fill="#3A2820" />
      <circle cx={-10} cy={-170} r={3.6} fill="#241A18" /><circle cx={10} cy={-170} r={3.6} fill="#241A18" />
      {face === "shout" ? <ellipse cy={-155} rx={8} ry={8} fill="#7A2A26" /> : <path d={face === "ok" ? "M -9 -158 Q 0 -150 9 -158" : "M -9 -153 Q 0 -161 9 -153"} stroke="#7A2A26" strokeWidth={3.6} fill="none" strokeLinecap="round" />}
    </g>
  );
};
