import { useMemo } from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { branch, pine, ridge, type Seg } from "./moon/landScenes";
import { lerp, rand } from "./util";

export type RGB = [number, number, number];
export const mix = (a: RGB, b: RGB, p: number) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], Math.min(1, Math.max(0, p))))).join(",")})`;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const Svg: React.FC<{ children: React.ReactNode; o?: number }> = ({ children, o = 1 }) => (
  <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: o, overflow: "hidden" }}>{children}</svg>
);
export const Sky: React.FC<{ from: string; to: string; end?: number; stars?: number; milky?: number; x?: number }> = ({ from, to, end = 62, stars = 0, milky = 0, x = 0 }) => (
  <AbsoluteFill style={{ background: `linear-gradient(${from} 0, ${to} ${end}%)`, overflow: "hidden" }}>
    {stars > 0 ? <Img src={staticFile("moon/stars_few.png")} style={{ position: "absolute", left: -110 + x, top: -90, opacity: stars }} /> : null}
    {milky > 0 ? <Img src={staticFile("moon/milkyway.jpg")} style={{ position: "absolute", left: -170 + x, top: -330, height: 2300, opacity: milky, mixBlendMode: "screen" }} /> : null}
  </AbsoluteFill>
);

/** 立っている人（足元が x,y、身長 h）。 */
export const Person: React.FC<{ x: number; y: number; h?: number; fill?: string; walk?: number; o?: number; rot?: number }> = ({ x, y, h = 140, fill = "#0a0f1a", walk = 0, o = 1, rot = 0 }) => {
  const s = h / 140;
  const a = Math.sin(walk) * 9;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${rot} 0 -70)`} fill={fill} opacity={o}>
      <circle cx={0} cy={-125} r={14} />
      <path d="M -17 -104 Q 0 -113 17 -104 L 21 -52 L 14 -50 L 12 -44 L -12 -44 L -14 -50 L -21 -52 Z" />
      <path d={`M -11 -50 L ${-9 - a} 0 L ${0 - a} 0 L 1 -46 Z M 11 -50 L ${9 + a} 0 L ${0 + a} 0 L -1 -46 Z`} />
    </g>
  );
};

type Bld = { x: number; w: number; slabs: number; cols: number; tone: number; hs: number; seed: number };
const SLAB = 78;
const makeCity = (seed: number, n: number, min: number, max: number) => {
  const R = rand(seed);
  const out: Bld[] = [];
  let x = -50;
  for (let i = 0; i < n && x < 1120; i++) {
    const w = 92 + R() * 92;
    out.push({ x, w, slabs: Math.round(lerp(min, max, R() ** 1.2)), cols: Math.floor(w / 30), tone: R(), hs: R(), seed: Math.floor(R() * 1e6) });
    x += w + 4 + R() * 14;
  }
  return out;
};
const hash = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** 街並み。lights: 明かりの残り(0〜1)、dmg: 上の階から東(右)へ崩れる、green: 草木に覆われる。 */
export const City: React.FC<{ base: number; seed?: number; min?: number; max?: number; wall: RGB; wall2: RGB; back: string; off?: string; on?: string; lights?: number; dmg?: number; lean?: number; green?: number; leaf?: string[] }> = ({ base, seed = 4, min = 3, max = 8, wall, wall2, back, off = "rgba(0,0,0,.28)", on = "#FFD98A", lights = 0, dmg = 0, lean = 0, green = 0, leaf = ["#1F4D2B", "#2F6B38", "#3F8546"] }) => {
  const { front, far, blobs } = useMemo(() => {
    const R = rand(seed + 77);
    const f = makeCity(seed, 14, min, max);
    return {
      front: f,
      far: makeCity(seed + 9, 16, min + 1, max + 2),
      blobs: f.map((b) => Array.from({ length: 26 }, () => { const k = R() ** 1.5; return [b.x + (R() < 0.5 ? R() * 0.3 : 0.7 + R() * 0.3) * b.w, k, 15 + R() * 26, R()]; })),
    };
  }, [seed, min, max]);
  return (
    <g>
      {far.map((b, i) => <rect key={i} x={b.x - 30} y={base - b.slabs * SLAB * 0.92} width={b.w} height={b.slabs * SLAB} fill={back} opacity={dmg > 0 ? 1 - dmg * 0.7 : 1} />)}
      {front.map((b, bi) => (
        <g key={bi} transform={`rotate(${lean * (0.5 + b.hs)} ${b.x + b.w / 2} ${base})`}>
          {Array.from({ length: b.slabs }, (_, k) => {
            const p = clamp01(dmg * 2.1 - (1 - k / b.slabs) * 0.85 - b.hs * 0.35);
            const y = base - (k + 1) * SLAB;
            if (p >= 1) return null;
            return (
              <g key={k} transform={p > 0 ? `translate(${p * p * 1100} ${p * p * 260}) rotate(${p * 95 * (b.hs - 0.2)} ${b.x + b.w / 2} ${y + 40})` : undefined}>
                <rect x={b.x} y={y} width={b.w} height={SLAB + 1} fill={mix(wall, wall2, b.tone)} />
                {Array.from({ length: b.cols * 2 }, (_, w) => {
                  const c = w % b.cols, r = Math.floor(w / b.cols);
                  const lit = hash(b.seed + k * 13, w) < 0.58 && lights > b.hs * 0.8 + hash(w + k * 7, b.seed) * 0.2;
                  return <rect key={w} x={b.x + 10 + c * ((b.w - 14) / b.cols)} y={y + 13 + r * 38} width={14} height={20} fill={lit ? on : off} />;
                })}
              </g>
            );
          })}
        </g>
      ))}
      {green > 0 ? front.map((b, bi) => blobs[bi].map(([x, k, r, c], i) => k < green ? <circle key={`${bi}-${i}`} cx={x} cy={base - k * b.slabs * SLAB} r={r * clamp01((green - k) * 5) * 1.25} fill={leaf[Math.floor(c * leaf.length)]} /> : null)) : null}
    </g>
  );
};

/** 広葉樹。leaf: 葉の量(0〜1)。 */
export const Tree: React.FC<{ x: number; y: number; h: number; seed: number; leaf?: number; bark?: string; colors?: string[]; r?: number; sway?: number }> = ({ x, y, h, seed, leaf = 1, bark = "#3B2A1E", colors = ["#2C6A35", "#3E8A44", "#55A354"], r = 0.085, sway = 0 }) => {
  const { segs, tips } = useMemo(() => {
    const R = rand(seed);
    const sg: Seg[] = [], tp: [number, number][] = [];
    branch(0, 0, -Math.PI / 2, h * 0.3, h * 0.07, 4, R, sg, tp);
    return { segs: sg, tips: tp.flatMap(([a, b]) => [[a, b, R()], [a + (R() - 0.5) * h * 0.13, b + (R() - 0.5) * h * 0.13, R()]]) };
  }, [seed, h]);
  return (
    <g transform={`translate(${x} ${y}) rotate(${sway})`}>
      <g stroke={bark} strokeLinecap="round">{segs.map(([a, b, c, d, w], i) => <line key={i} x1={a} y1={b} x2={c} y2={d} strokeWidth={w} />)}</g>
      {tips.map(([a, b, c], i) => c < leaf ? <circle key={i} cx={a} cy={b} r={h * r * (0.7 + c * 0.6)} fill={colors[Math.floor(c * 97) % colors.length]} opacity={0.92} /> : null)}
    </g>
  );
};

/** 草むら。grow 0〜1。 */
export const Grass: React.FC<{ x0: number; x1: number; y: number; h: number; n: number; seed: number; grow?: number; t?: number; colors?: string[] }> = ({ x0, x1, y, h, n, seed, grow = 1, t = 0, colors = ["#2F6B38", "#4C8F46", "#6FAE55"] }) => {
  const blades = useMemo(() => { const R = rand(seed); return Array.from({ length: n }, () => [lerp(x0, x1, R()), 0.4 + R() * 0.6, (R() - 0.5) * 0.7, R(), R() * 10]); }, [x0, x1, n, seed]);
  return (
    <g>
      {blades.map(([x, k, b, c, dy], i) => {
        const hh = h * k * clamp01(grow * 1.6 - c * 0.6);
        const s = b * hh + Math.sin(t * 1.6 + x * 0.02) * hh * 0.08;
        return hh > 1 ? <path key={i} d={`M ${x - 4} ${y + dy} Q ${x + s * 0.3} ${y - hh * 0.6} ${x + s} ${y - hh + dy} Q ${x + s * 0.3 + 5} ${y - hh * 0.5} ${x + 4} ${y + dy} Z`} fill={colors[Math.floor(c * colors.length)]} /> : null;
      })}
    </g>
  );
};

/** 遠くの山と針葉樹の影。 */
export const Hills: React.FC<{ base: number; far: string; near: string; trees?: string; seed?: number }> = ({ base, far, near, trees, seed = 3 }) => {
  const s = useMemo(() => {
    const R = rand(seed + 40);
    let d = "";
    for (let i = 0; i < 40; i++) d += pine(-40 + (i / 39) * 1160 + (R() - 0.5) * 22, 1128, 55 + R() * 75, R);
    return { a: ridge(seed, 1080, 300, 0.56), b: ridge(seed + 6, 1110, 190, 0.55), d };
  }, [seed]);
  return <g transform={`translate(0 ${base - 1120})`}><path d={s.a} fill={far} /><path d={s.b} fill={near} />{trees ? <path d={s.d} fill={trees} /> : null}<rect x={0} y={1108} width={1080} height={130} fill={trees ?? near} /></g>;
};

/** 雪・灰・火の粉など、流れる粒。vx,vy は1秒あたりのpx。 */
export const Flakes: React.FC<{ n: number; t: number; vx: number; vy: number; color: string; r?: number; seed?: number; o?: number; stretch?: number }> = ({ n, t, vx, vy, color, r = 5, seed = 1, o = 1, stretch = 0 }) => {
  const ps = useMemo(() => { const R = rand(seed); return Array.from({ length: n }, () => [R(), R(), R(), R()]); }, [n, seed]);
  const wrap = (v: number, m: number) => ((v % m) + m) % m;
  return (
    <g opacity={o}>
      {ps.map(([a, b, c, d], i) => {
        const k = 0.5 + c;
        const x = wrap(a * 1280 + vx * t * k, 1280) - 100, y = wrap(b * 1960 + vy * t * k + Math.sin(t + i) * 12, 1960) - 20;
        return stretch ? <line key={i} x1={x} y1={y} x2={x - stretch * k * Math.sign(vx)} y2={y} stroke={color} strokeWidth={1 + d * r} strokeLinecap="round" opacity={0.2 + d * 0.6} /> : <circle key={i} cx={x} cy={y} r={1 + d * r} fill={color} opacity={0.3 + d * 0.6} />;
      })}
    </g>
  );
};

export const House: React.FC<{ x: number; y: number; s?: number; wall?: string; roof?: string; rot?: number; lit?: boolean }> = ({ x, y, s = 1, wall = "#D9C7A8", roof = "#8A3B2E", rot = 0, lit = false }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${rot})`}>
    <rect x={-70} y={-92} width={140} height={92} fill={wall} />
    <path d="M -88 -88 L 0 -152 L 88 -88 Z" fill={roof} />
    <rect x={-14} y={-52} width={30} height={52} fill="#5A4030" />
    <rect x={-54} y={-66} width={28} height={28} fill={lit ? "#FFD98A" : "#5B7C95"} /><rect x={28} y={-66} width={28} height={28} fill={lit ? "#FFD98A" : "#5B7C95"} />
  </g>
);
