import { useMemo } from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { cueAt, ease, lerp, rand, smooth, type P } from "../util";
import { GOLD, Label } from "./hud";

export const HORIZON = 1120;

/** 山の稜線（中点変位）。 */
export const ridge = (seed: number, base: number, amp: number, rough: number) => {
  const R = rand(seed);
  let pts = [R() * amp, R() * amp];
  let a = amp;
  for (let i = 0; i < 8; i++) {
    a *= rough;
    const n: number[] = [];
    pts.forEach((p, j) => {
      n.push(p);
      if (j < pts.length - 1) n.push((p + pts[j + 1]) / 2 + (R() - 0.5) * a);
    });
    pts = n;
  }
  const step = 1180 / (pts.length - 1);
  return `M -50 ${HORIZON} ` + pts.map((p, i) => `L ${-50 + i * step} ${base - p}`).join(" ") + ` L 1130 ${HORIZON} Z`;
};

export const pine = (x: number, y: number, h: number, R: () => number) => {
  let d = `M ${x - h * 0.02} ${y} L ${x - h * 0.02} ${y - h * 0.1} `;
  const n = 9;
  const l: string[] = [], r: string[] = [];
  for (let i = 0; i < n; i++) {
    const k = i / n, w = h * 0.21 * (1 - k) * (0.8 + R() * 0.4);
    const yy = y - h * (0.08 + 0.9 * k);
    l.push(`L ${x - w} ${yy} L ${x - w * 0.42} ${yy - h * 0.055}`);
    r.unshift(`L ${x + w * 0.42} ${yy - h * 0.055} L ${x + w} ${yy}`);
  }
  d += l.join(" ") + ` L ${x} ${y - h} ` + r.join(" ") + ` L ${x + h * 0.02} ${y - h * 0.1} L ${x + h * 0.02} ${y} Z`;
  return d;
};

/** 湖のある夜景。moon: 月明かり、milky: 天の川、eyes/birds: 動物。 */
export const NightLand: React.FC<{ t: number; moon: number; milky: number; animals?: number; zoom?: number }> = ({ t, moon, milky, animals = 0, zoom = 1 }) => {
  const shapes = useMemo(() => {
    const R = rand(5);
    const trees: string[] = [];
    for (let i = 0; i < 46; i++) {
      const x = -40 + (i / 45) * 1160 + (R() - 0.5) * 22;
      const edge = Math.abs(x - 560) / 560;
      trees.push(pine(x, HORIZON + 8, 60 + edge * edge * 250 * (0.7 + R() * 0.5) + R() * 34, R));
    }
    const eyes = Array.from({ length: 9 }, () => [40 + R() * 1000, HORIZON - 14 - R() * 34, R() * 6, 0.7 + R() * 0.6]);
    const birds = Array.from({ length: 15 }, () => [R() * 6.28, 0.5 + R(), R(), R()]);
    return { far: ridge(3, HORIZON - 40, 300, 0.56), mid: ridge(9, HORIZON - 10, 190, 0.55), trees: trees.join(" "), eyes, birds };
  }, []);
  const mx = 640, my = 640;
  const lit = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], moon))).join(",")})`;
  const sky = (
    <>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${lit([3, 5, 13], [17, 32, 66])} 0, ${lit([9, 15, 32], [58, 88, 134])} 100%)` }} />
      <Img src={staticFile("moon/stars_few.png")} style={{ position: "absolute", left: -110 - t * 3, top: -90, opacity: 0.85 }} />
      <Img src={staticFile("moon/milkyway.jpg")} style={{ position: "absolute", left: -110 - t * 3, top: -330, opacity: milky * 0.88, mixBlendMode: "screen" }} />
      <div style={{ position: "absolute", inset: 0, opacity: moon, background: `radial-gradient(circle at ${mx}px ${my}px, rgba(255,244,214,.62) 0, rgba(190,210,245,.26) 230px, transparent 720px)` }} />
      <Img src={staticFile("moon/moon_disc.png")} style={{ position: "absolute", left: mx - 150, top: my - 150, width: 300, height: 300, opacity: moon, filter: "brightness(1.18)" }} />
      <svg width={1080} height={HORIZON} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={shapes.far} fill={lit([10, 14, 27], [50, 72, 112])} />
        <path d={shapes.mid} fill={lit([6, 9, 18], [27, 42, 70])} />
        <path d={shapes.trees} fill={lit([2, 3, 7], [8, 14, 26])} />
      </svg>
    </>
  );
  return (
    <AbsoluteFill style={{ background: "#02040A", overflow: "hidden", transform: `scale(${zoom})`, transformOrigin: "540px 900px" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: HORIZON, overflow: "hidden" }}>{sky}</div>
      {/* 湖面の映り込み */}
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id="ripple" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.055" numOctaves={2} seed={3} result="n" />
          <feOffset in="n" dy={0} dx={0} />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={26 + 8 * Math.sin(t * 1.7)} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div style={{ position: "absolute", left: 0, top: HORIZON, width: 1080, height: 800, overflow: "hidden", filter: "url(#ripple) brightness(.62) blur(1.5px)" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: HORIZON, transform: "scaleY(-1)" }}>{sky}</div>
      </div>
      <div style={{ position: "absolute", left: 0, top: HORIZON, width: 1080, height: 800, background: "linear-gradient(rgba(150,180,230,.10), rgba(2,4,10,.25) 25%, rgba(2,4,10,.92))" }} />
      {/* 桟橋に立つ人 */}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs><radialGradient id="lamp"><stop offset="0" stopColor="#FFE2A0" /><stop offset=".12" stopColor="#FFB84D" stopOpacity=".8" /><stop offset="1" stopColor="#FF9A2E" stopOpacity="0" /></radialGradient></defs>
        <g fill={lit([1, 2, 4], [4, 7, 14])}>
          <path d="M 690 1262 L 1080 1240 L 1080 1262 L 690 1276 Z" />
          {[720, 820, 930, 1040].map((x) => <rect key={x} x={x} y={1262 - (x - 690) * 0.03} width={9} height={70} />)}
          <circle cx={770} cy={1127} r={16} />
          <circle cx={799} cy={1208} r={90 + Math.sin(t * 9) * 4} fill="url(#lamp)" opacity={1 - moon} />
          <path d="M 754 1150 Q 770 1138 786 1150 L 790 1205 L 783 1206 L 782 1262 L 772 1262 L 770 1212 L 767 1262 L 757 1263 L 757 1206 L 750 1204 Z" />
        </g>
        {animals > 0 ? (
          <g>
            {shapes.eyes.map(([x, y, ph, s], i) => {
              const blink = Math.abs(Math.sin(t * 0.9 + ph)) < 0.09 ? 0.1 : 1;
              const o = ease(t, 0, 0.1) * Math.min(1, Math.max(0, animals * 3 - i * 0.22));
              const dx = Math.sin(t * 0.7 + ph) * 9;
              return (
                <g key={i} opacity={o} fill="#FFD76B">
                  <ellipse cx={x + dx} cy={y} rx={5 * s} ry={5 * s * blink} />
                  <ellipse cx={x + dx + 19 * s} cy={y} rx={5 * s} ry={5 * s * blink} />
                </g>
              );
            })}
            {shapes.birds.map(([ph, sp, a, b], i) => {
              // 群れが行き先を見失い、ばらばらの輪を描く
              const c = animals;
              const x = lerp(-120 + t * 0 + i * 46, 300 + a * 520, c) + Math.cos(t * 1.5 * sp + ph) * 150 * c;
              const y = lerp(820 - i * 12, 620 + b * 240, c) + Math.sin(t * 2.1 * sp + ph * 2) * 78 * c;
              const f = Math.sin(t * 13 + ph * 3) * 15;
              return <path key={i} d={`M ${x - 26} ${y - f} Q ${x - 11} ${y - 9} ${x} ${y + 3} Q ${x + 11} ${y - 9} ${x + 26} ${y - f}`} fill="none" stroke="#C9D6F2" strokeWidth={6} strokeLinecap="round" opacity={Math.min(1, c * 2)} />;
            })}
          </g>
        ) : null}
      </svg>
    </AbsoluteFill>
  );
};

export const Night: React.FC<P> = ({ scene, t, dur }) => {
  const dark = cueAt(scene, "dark");
  const mw = cueAt(scene, "milkyway");
  const an = cueAt(scene, "animals");
  return <NightLand t={t} moon={1 - smooth(t, dark - 0.15, dark + 0.35)} milky={smooth(t, mw - 1.0, mw + 0.9)} animals={smooth(t, an, an + 1.4)} zoom={1.02 + 0.06 * (t / dur)} />;
};

export const End: React.FC<P> = ({ t, dur }) => <NightLand t={t} moon={1} milky={0} zoom={1.1 - 0.08 * smooth(t, 0, dur)} />;

/** 数日後：潮の満ち引きが約3分の1に。海岸を横から見た断面。 */
export const Tide: React.FC<P> = ({ scene, t }) => {
  const sh = cueAt(scene, "shrink");
  const fl = cueAt(scene, "flat");
  const FULL = 135;
  const amp = FULL * lerp(1, 1 / 3, smooth(t, sh, sh + 1.7));
  const mid = 1000;
  const level = mid - amp * Math.sin((t / 2.5) * Math.PI * 2);
  // 海底と浜：左が深く、右へ向かって上がる
  const ground = (x: number) => {
    const deep = 1290 - 150 * smooth(x, 0, 380);
    const flat = Math.max(0, x - 330) * 0.44;
    const dune = 75 * smooth(x, 900, 1080);
    return deep - flat - dune;
  };
  const xAt = (y: number) => { for (let x = 0; x <= 1080; x += 2) if (ground(x) <= y) return x; return 1080; };
  const wave = (x: number, ph: number) => Math.sin(x / 58 + t * 2.6 + ph) * 6 + Math.sin(x / 23 - t * 3.4 + ph) * 2.6;
  const surf = (ph: number, dy: number) => { let d = `M 0 1920 `; for (let x = 0; x <= 1080; x += 12) d += `L ${x} ${level + dy + wave(x, ph)} `; return d + "L 1080 1920 Z"; };
  let gd = "M 0 1920 ";
  for (let x = 0; x <= 1080; x += 10) gd += `L ${x} ${ground(x)} `;
  gd += "L 1080 1920 Z";
  const hiX = xAt(mid - amp), loX = xAt(mid + amp);
  const hi0 = xAt(mid - FULL), lo0 = xAt(mid + FULL);
  let band = `M ${loX} ${ground(loX)} `;
  for (let x = loX; x <= hiX; x += 4) band += `L ${x} ${ground(x) - 1} `;
  band += `L ${hiX} ${ground(hiX) + 26} `;
  for (let x = hiX; x >= loX; x -= 4) band += `L ${x} ${ground(x) + 26} `;
  const bx = 185, tiltB = Math.sin(t * 2.2) * 4;
  const big = smooth(t, sh + 1.6, sh + 2.1) * (1 - smooth(t, fl - 0.35, fl));
  const sunB = smooth(t, sh + 3.0, sh + 3.6);
  const flO = smooth(t, fl - 0.2, fl + 0.4);
  const cramped = smooth(t, fl + 0.6, fl + 2.6);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#12294D 0, #38608E 26%, #E9A56B 47%, #F6CE96 56%)", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 860 - 420, top: 560 - 420, width: 840, height: 840, borderRadius: 840, background: `radial-gradient(circle, rgba(255,240,200,${0.75 + sunB * 0.25}) 0, rgba(255,205,130,.35) 26%, transparent 66%)`, transform: `scale(${1 + 0.18 * sunB})` }} />
      <div style={{ position: "absolute", left: 860 - 66, top: 560 - 66, width: 132, height: 132, borderRadius: 132, background: "#FFF7DF" }} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3FA6C4" /><stop offset=".35" stopColor="#176A92" /><stop offset="1" stopColor="#06203C" /></linearGradient>
          <linearGradient id="sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D9B27C" /><stop offset=".3" stopColor="#9C7447" /><stop offset="1" stopColor="#2F2218" /></linearGradient>
        </defs>
        {/* 消えた月 */}
        <circle cx={235} cy={545} r={74} fill="rgba(255,255,255,.06)" stroke="#fff" strokeWidth={4} strokeDasharray="13 12" opacity={0.75} transform={`rotate(${t * 9} 235 545)`} />
        <path d={surf(1.4, -10)} fill="#6CC3D6" opacity={0.5} />
        <g transform={`translate(${bx} ${level + wave(bx, 0) - 4}) rotate(${tiltB})`}>
          <path d="M -88 -16 L 88 -16 Q 74 34 40 36 L -44 36 Q -76 32 -88 -16 Z" fill="#F4EFE4" /><path d="M -88 -16 L 88 -16 L 84 -4 L -84 -4 Z" fill="#D9482B" />
          <rect x={-4} y={-150} width={8} height={136} fill="#5A4030" /><path d="M 8 -146 L 78 -34 L 8 -34 Z" fill="#fff" /><path d="M -8 -128 L -54 -34 L -8 -34 Z" fill="#F0D9B5" />
        </g>
        <path d={surf(0, 0)} fill="url(#sea)" opacity={0.9} />
        <path d={gd} fill="url(#sand)" />
        <path d={band} fill="#57E3C0" opacity={flO * 0.95} />
        {/* もとの干潟の範囲 */}
        <g opacity={flO} stroke="#fff" strokeWidth={5} strokeDasharray="10 9"><line x1={lo0} y1={ground(lo0) - 6} x2={lo0} y2={ground(lo0) + 62} /><line x1={hi0} y1={ground(hi0) - 6} x2={hi0} y2={ground(hi0) + 62} /></g>
        {/* カニと鳥：狭くなった干潟に押し込まれ、鳥は飛び去る */}
        {[0, 1, 2, 3].map((i) => {
          const wide = lerp(lo0 + 30, hi0 - 20, (i + 0.5) / 4), tight = lerp(loX - 8, hiX + 8, (i + 0.5) / 4);
          const x = lerp(wide, tight, ease(t, fl + 0.3, 1.2)) + Math.sin(t * 7 + i * 2) * 5;
          return (
            <g key={i} opacity={flO} transform={`translate(${x} ${ground(x) - 15}) rotate(-23) scale(1.2)`}>
              <ellipse rx={19} ry={12} fill="#E5472F" /><circle cx={-6} cy={-15} r={3.5} fill="#1a1a1a" /><circle cx={6} cy={-15} r={3.5} fill="#1a1a1a" />
              <path d={`M -18 -4 q -14 -4 -13 -17 M 18 -4 q 14 -4 13 -17 M -14 8 l -10 9 M -6 11 l -5 10 M 14 8 l 10 9 M 6 11 l 5 10`} stroke="#E5472F" strokeWidth={5} fill="none" strokeLinecap="round" />
            </g>
          );
        })}
        {[0, 1].map((i) => {
          const bx0 = 690 + i * 120, k = smooth(t, fl + 1.5 + i * 0.25, fl + 3.6 + i * 0.25);
          const x = bx0 + k * 340, y = ground(bx0) - 58 - k * 520, f = Math.sin(t * 15 + i) * 26 * Math.min(1, k * 8);
          return k < 0.02 ? (
            <g key={i} opacity={flO} transform={`translate(${x} ${ground(bx0)})`} stroke="#fff" fill="none" strokeLinecap="round">
              <path d="M -5 4 L -3 -46 M 9 4 L 7 -46" stroke="#33302c" strokeWidth={4} /><path d="M 44 -52 Q 18 -92 -12 -74 Q -20 -48 6 -42 Q 26 -40 44 -52 Z" fill="#fff" strokeWidth={3} /><path d="M -8 -66 Q -30 -84 -16 -104 Q -8 -118 -20 -124" strokeWidth={9} /><path d="M -24 -125 l -27 7" stroke="#F2A51E" strokeWidth={6} />
            </g>
          ) : (
            <path key={i} d={`M ${x - 52} ${y - f} Q ${x - 22} ${y - 18} ${x} ${y + 6} Q ${x + 22} ${y - 18} ${x + 52} ${y - f}`} stroke="#fff" strokeWidth={12} fill="none" strokeLinecap="round" />
          );
        })}
        {/* 満ち引きの幅 */}
        <g stroke={GOLD} strokeWidth={8} strokeLinecap="round" opacity={ease(t, 0.3, 0.5) * (1 - flO)}>
          <line x1={470} x2={470} y1={mid - amp} y2={mid + amp} /><line x1={447} x2={493} y1={mid - amp} y2={mid - amp} /><line x1={447} x2={493} y1={mid + amp} y2={mid + amp} />
        </g>
      </svg>
      <Label x={235} y={545} size={34} o={0.95}>月</Label>
      <Label x={860} y={690} size={40} o={sunB * (1 - flO)} color="#fff">太陽の引力</Label>
      <Label x={540} y={560} size={190} o={big * (1 - sunB * 0)} color={GOLD}><span style={{ display: "inline-block", transform: `scale(${1.25 - 0.25 * big})` }}>1/3</span></Label>
      <Label x={(lo0 + hi0) / 2} y={1232} size={50} o={flO} color="#8FF5DB"><span style={{ opacity: 1 - 0.15 * cramped }}>干潟（ひがた）</span></Label>
    </AbsoluteFill>
  );
};

export type Seg = [number, number, number, number, number];
export const branch = (x: number, y: number, a: number, len: number, w: number, d: number, R: () => number, out: Seg[], tips: [number, number][]) => {
  const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
  out.push([x, y, x2, y2, w]);
  if (d === 0) { tips.push([x2, y2]); return; }
  const n = R() < 0.35 ? 3 : 2;
  for (let i = 0; i < n; i++) branch(x2, y2, a + (i - (n - 1) / 2) * (0.62 + R() * 0.25) + (R() - 0.5) * 0.3, len * (0.7 + R() * 0.16), w * 0.72, d - 1, R, out, tips);
};

/** 数か月後：サンゴの一斉産卵が、合図を失って止まる。 */
export const Coral: React.FC<P> = ({ scene, t }) => {
  const sp = cueAt(scene, "spawn");
  const si = cueAt(scene, "silence");
  const { corals, eggs, fish } = useMemo(() => {
    const R = rand(21);
    const defs: [number, number, number, number, string, string][] = [
      [130, 1330, 116, 5, "#5C4F9E", "#9C8BE8"], [930, 1340, 124, 5, "#2C7C86", "#69D6CF"], [360, 1370, 96, 5, "#C25B3F", "#FFA477"], [720, 1375, 100, 5, "#B23F75", "#FF8FBE"], [545, 1400, 80, 4, "#B98A2D", "#FFD978"],
    ];
    const tips: [number, number][] = [];
    const cs = defs.map(([x, y, len, d, c0, c1]) => {
      const segs: Seg[] = [];
      const own: [number, number][] = [];
      for (let k = 0; k < 3; k++) branch(x + (k - 1) * 26, y, -Math.PI / 2 + (k - 1) * 0.5, len, 30, d - 1, R, segs, own);
      tips.push(...own);
      return { segs, own, c0, c1 };
    });
    const e = Array.from({ length: 330 }, () => { const s = tips[Math.floor(R() * tips.length)]; return [s[0], s[1], R() * 1.5, 130 + R() * 190, R() * 6.28, 5 + R() * 8]; });
    const f = Array.from({ length: 11 }, () => [R() * 1080, 640 + R() * 330, 0.7 + R() * 0.7, R() * 6.28]);
    return { corals: cs, eggs: e, fish: f };
  }, []);
  const gone = smooth(t, si - 0.1, si + 1.0);
  const lit = 1 - gone;
  return (
    <AbsoluteFill style={{ background: "#020B18", overflow: "hidden" }}>
      <AbsoluteFill style={{ background: "linear-gradient(#2E86B8 0, #0F4C80 30%, #072748 65%, #03101F 100%)", opacity: 0.22 + 0.78 * lit }} />
      <AbsoluteFill style={{ opacity: lit, background: "radial-gradient(ellipse 560px 420px at 600px 120px, rgba(235,248,255,.85), rgba(150,215,245,.3) 45%, transparent 75%)" }} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E8F8FF" stopOpacity=".55" /><stop offset="1" stopColor="#9FDDF5" stopOpacity="0" /></linearGradient>
          <radialGradient id="egg"><stop offset="0" stopColor="#FFF0F4" /><stop offset=".55" stopColor="#FF9DB8" /><stop offset="1" stopColor="#FF6F98" /></radialGradient>
          <filter id="b"><feGaussianBlur stdDeviation="14" /></filter>
        </defs>
        <g filter="url(#b)" opacity={lit}>
          {[0, 1, 2, 3, 4, 5].map((i) => { const x = 330 + i * 110 + Math.sin(t * 0.5 + i) * 26, s = (i - 2.4) * 135; return <path key={i} d={`M ${x - 22} -20 L ${x + 26} -20 L ${x + s + 92} 1330 L ${x + s - 74} 1330 Z`} fill="url(#ray)" opacity={0.42 + 0.25 * Math.sin(t * 1.1 + i * 1.8)} />; })}
        </g>
        {fish.map(([x, y, s, ph], i) => { const px = ((x + t * 55 * s) % 1240) - 80, py = y + Math.sin(t * 1.3 + ph) * 16; return <path key={i} transform={`translate(${px} ${py}) scale(${s * 1.3})`} d={`M 30 0 Q 8 -17 -18 0 L -36 ${-12 + Math.sin(t * 11 + ph) * 4} L -34 ${12 + Math.sin(t * 11 + ph) * 4} L -18 0 Q 8 17 30 0 Z`} fill="#0A2F52" opacity={0.75} />; })}
        <path d="M 0 1920 L 0 1330 Q 160 1290 320 1350 T 640 1370 T 1080 1310 L 1080 1920 Z" fill="#061727" />
        <g style={{ filter: `saturate(${1 - 0.78 * gone}) brightness(${1 - 0.52 * gone})` }}>
          {corals.map((c, i) => (
            <g key={i} strokeLinecap="round" transform={`rotate(${Math.sin(t * 0.9 + i) * 0.7} ${c.segs[0][0]} ${c.segs[0][1]})`}>
              {c.segs.map(([a, b, d, e, w], k) => <line key={k} x1={a} y1={b} x2={d} y2={e} stroke={c.c0} strokeWidth={w} />)}
              {c.segs.map(([a, b, d, e, w], k) => <line key={k} x1={a - w * 0.16} y1={b} x2={d - w * 0.16} y2={e} stroke={c.c1} strokeWidth={w * 0.42} opacity={0.75} />)}
              {c.own.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={7} fill="#fff" opacity={0.75} />)}
            </g>
          ))}
        </g>
        <path d="M 0 1920 L 0 1405 Q 200 1370 420 1415 T 820 1420 T 1080 1385 L 1080 1920 Z" fill="#030D18" />
        {eggs.map(([x, y, d, v, ph, r], i) => { const q = t - sp - d * 0.8; if (q < 0) return null; const py = y - v * q * (0.6 + 0.4 * Math.min(1, q)); return <circle key={i} cx={x + Math.sin(q * 1.6 + ph) * 22} cy={py} r={r * Math.min(1, q * 4)} fill="url(#egg)" opacity={Math.max(0, 1 - gone * 1.25)} />; })}
      </svg>
    </AbsoluteFill>
  );
};
