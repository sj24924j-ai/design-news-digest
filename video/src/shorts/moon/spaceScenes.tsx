import { AbsoluteFill, Img, staticFile } from "remotion";
import { cueAt, ease, lerp, smooth, type P } from "../util";
import { Space, toPx } from "./globe";
import { fadeInOut, GOLD, Label, Note } from "./hud";

const Stars: React.FC<{ x?: number; o?: number; milky?: number }> = ({ x = 0, o = 1, milky = 0 }) => (
  <AbsoluteFill style={{ background: "#02040B", overflow: "hidden" }}>
    <Img src={staticFile("moon/stars_few.png")} style={{ position: "absolute", left: -110 + x, top: -90, opacity: o }} />
    <Img src={staticFile("moon/milkyway.jpg")} style={{ position: "absolute", left: -110 + x, top: -90, opacity: milky, mixBlendMode: "screen" }} />
  </AbsoluteFill>
);

/** 冒頭：地球の上に浮かぶ月が、砕けて消える。 */
export const Hook: React.FC<P> = ({ scene, t, dur }) => {
  const at = cueAt(scene, "vanish");
  const push = t / dur;
  const charge = smooth(t, at - 0.35, at);
  const gone = ease(t, at, 0.22);
  const p = (t - at) / 2.3;
  const flash = t > at ? Math.exp(-(t - at) * 7) : 0;
  const shake = t > at ? Math.exp(-(t - at) * 4) * 16 : 0;
  const r = lerp(1.62, 1.78, push) * (1 - 0.06 * charge) * (1 - gone);
  const my = 2.05;
  const [cx, cy] = toPx(0, my);
  return (
    <AbsoluteFill style={{ transform: `translate(${Math.sin(t * 90) * shake}px, ${Math.cos(t * 77) * shake}px)` }}>
      <Stars x={-push * 30} milky={0.28} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${cx}px ${cy}px, rgba(255,240,205,${0.26 * (1 - gone)}) 0, transparent 620px)` }} />
      <Space
        earth={{ pos: [0, -8.6 + push * 0.15, 0], r: 5.6, spin: 3.6 + t * 0.03, sun: [-0.5, 0.75, 0.75] }}
        moon={{ pos: [0, my, 0], r, spin: 0.05 * t, sun: [-0.65, 0.35, 0.85], glow: charge * 0.55 }}
        dust={{ pos: [0, my, 0], r: 1.7, p }}
      />
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${cx}px ${cy}px, rgba(255,250,235,${flash}) 0, rgba(255,225,170,${flash * 0.55}) 520px, transparent 1300px)` }} />
    </AbsoluteFill>
  );
};

/** 1.3秒後：最後の月の光が地球へ届くまで。光の帯の「しっぽ」が月から離れていく。 */
export const Light: React.FC<P> = ({ scene, t }) => {
  const start = 0.7;
  const arrive = cueAt(scene, "arrive") + 1.0;
  const k = Math.min(1, Math.max(0, (t - start) / (arrive - start)));
  const m: [number, number] = [775, 545];
  const e: [number, number] = [315, 1090];
  const at = (q: number): [number, number] => [lerp(m[0], e[0], q), lerp(m[1], e[1], q)];
  const tail = at(lerp(0.13, 0.79, k));
  const head = at(0.79);
  const hit = t > arrive ? Math.exp(-(t - arrive) * 2.5) : 0;
  const o = ease(t, 0.1, 0.5);
  return (
    <AbsoluteFill>
      <Stars x={-t * 4} milky={0.12} />
      <Space earth={{ pos: [-1.17, -0.68, 0], r: 1.05, spin: 3.4 + t * 0.08, sun: [0.8, 0.55, 0.65], bright: 1 + hit * 0.7 }} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="beam" gradientUnits="userSpaceOnUse" x1={tail[0]} y1={tail[1]} x2={head[0]} y2={head[1]}>
            <stop offset="0" stopColor="#FFF6DC" stopOpacity="1" />
            <stop offset="1" stopColor="#FFE9B0" stopOpacity="0.55" />
          </linearGradient>
          <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16" /></filter>
        </defs>
        <circle cx={m[0]} cy={m[1]} r={84} fill="rgba(255,255,255,.03)" stroke="#AEBBDA" strokeWidth={4} strokeDasharray="14 13" opacity={o} transform={`rotate(${t * 9} ${m[0]} ${m[1]})`} />
        <line x1={m[0]} y1={m[1]} x2={head[0]} y2={head[1]} stroke="#AEBBDA" strokeWidth={2} strokeDasharray="3 14" opacity={0.5 * o} />
        {k < 1 ? (
          <g opacity={o}>
            <line x1={tail[0]} y1={tail[1]} x2={head[0]} y2={head[1]} stroke="#FFD98A" strokeWidth={46} strokeLinecap="round" filter="url(#soft)" opacity={0.75} />
            <line x1={tail[0]} y1={tail[1]} x2={head[0]} y2={head[1]} stroke="url(#beam)" strokeWidth={13} strokeLinecap="round" />
            {Array.from({ length: 12 }, (_, i) => {
              const q = ((i / 12 + t * 0.35) % 1) * 0.66 + 0.13;
              if (q < lerp(0.13, 0.79, k)) return null;
              const [x, y] = at(q);
              return <circle key={i} cx={x} cy={y} r={9} fill="#fff" />;
            })}
            <circle cx={tail[0]} cy={tail[1]} r={21} fill="#fff" />
          </g>
        ) : null}
        <circle cx={e[0]} cy={e[1]} r={210 + (1 - hit) * 160} fill="none" stroke="#FFE3A3" strokeWidth={7} opacity={hit} />
      </svg>
      <Label x={m[0]} y={m[1]} o={o} size={34} color="#C7D3EE">消えた月</Label>
      <Label x={705} y={850} o={o} size={38} color="#C7D3EE" align="left">約38万km</Label>
      <Label x={700} y={960} o={o} size={92} color={GOLD} align="left">{(1.3 * k).toFixed(2)}<span style={{ fontSize: 46 }}> 秒</span></Label>
    </AbsoluteFill>
  );
};

/** 数十万年後：地軸が揺れ、季節が極端になる。 */
export const Axis: React.FC<P> = ({ scene, t }) => {
  const tiltAt = cueAt(scene, "tilt");
  const w = cueAt(scene, "wobble");
  const hotAt = cueAt(scene, "hot");
  const coldAt = cueAt(scene, "cold");
  // 23.4度 → ゆっくり振れ幅が大きくなる
  const tilt = 23.4 - 11.4 * smooth(t, w, w + 1.9) + 26 * smooth(t, w + 1.7, hotAt + 0.2) - 12 * smooth(t, coldAt + 1.2, coldAt + 4);
  const hot = smooth(t, hotAt - 0.1, hotAt + 0.5) * (1 - smooth(t, coldAt - 0.15, coldAt + 0.35)) + smooth(t, coldAt + 1.9, coldAt + 2.5) * (1 - smooth(t, coldAt + 3.1, coldAt + 3.7));
  const cold = smooth(t, coldAt - 0.1, coldAt + 0.5) * (1 - smooth(t, coldAt + 1.9, coldAt + 2.5)) + smooth(t, coldAt + 3.1, coldAt + 3.7);
  const axis = ease(t, tiltAt - 0.2, 0.8);
  const cy = 850;
  const rad = (d: number) => (d * Math.PI) / 180;
  const R = 425;
  const tip = [540 + Math.sin(rad(tilt)) * R, cy - Math.cos(rad(tilt)) * R];
  const guide = axis * (1 - 0.35 * Math.max(hot, cold));
  const moonO = fadeInOut(t, tiltAt + 4.3, w + 0.3, 0.6);
  return (
    <AbsoluteFill>
      <Stars x={-t * 5} milky={0.3} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 540px ${cy}px, rgba(255,95,20,${hot * 0.5}) 0, rgba(120,20,0,${hot * 0.35}) 900px, transparent 1300px)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 540px ${cy}px, rgba(120,190,255,${cold * 0.42}) 0, rgba(10,50,110,${cold * 0.35}) 900px, transparent 1300px)` }} />
      <Space earth={{ pos: [0, (960 - cy) / 192, 0], r: 1.55, spin: 3.5 + t * 0.42, tilt, sun: [-0.6, 0.3, 0.9], hot: hot * 0.8, cold: cold * 0.62, axis }} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g opacity={guide}>
          <line x1={540} y1={cy - R - 10} x2={540} y2={cy - 312} stroke="#fff" strokeWidth={4} strokeDasharray="10 12" opacity={0.8} />
          <path d={`M 540 ${cy - R + 40} A ${R - 40} ${R - 40} 0 0 1 ${540 + Math.sin(rad(tilt)) * (R - 40)} ${cy - Math.cos(rad(tilt)) * (R - 40)}`} fill="none" stroke={GOLD} strokeWidth={7} />
        </g>
        <g opacity={moonO}>
          <circle cx={150} cy={cy} r={62} fill="none" stroke="#DCE4F7" strokeWidth={4} strokeDasharray="12 11" />
          <line x1={222} y1={cy} x2={222 + 150 * moonO} y2={cy} stroke={GOLD} strokeWidth={7} strokeDasharray="4 15" strokeLinecap="round" />
        </g>
      </svg>
      <Label x={150} y={cy} o={moonO} size={38}>月</Label>
      <Label x={Math.min(930, tip[0] + 120)} y={tip[1] + 10} o={axis} size={72} color={GOLD}>{tilt.toFixed(1)}°</Label>
      {/* 冷え込みは雪、灼熱は赤い塵 */}
      <svg width={1080} height={1920} style={{ position: "absolute", opacity: Math.max(hot * 0.8, cold) }}>
        {Array.from({ length: 90 }, (_, i) => {
          const a = Math.sin(i * 127.1) * 43758.5, b = Math.sin(i * 311.7) * 24634.6;
          const fx = a - Math.floor(a), fy = b - Math.floor(b);
          const sp = 120 + fx * 260;
          const y = cold >= hot ? (fy * 1920 + t * sp) % 1920 : 1920 - ((fy * 1920 + t * sp) % 1920);
          return <circle key={i} cx={fx * 1080 + Math.sin(t * 1.4 + i) * 26} cy={y} r={2 + fy * 6} fill={cold >= hot ? "#fff" : "#FF9A3C"} opacity={0.35 + fx * 0.5} />;
        })}
      </svg>
      <Note o={smooth(t, w + 0.8, w + 1.3)}>{`※${scene.note as string}`}</Note>
    </AbsoluteFill>
  );
};

/** 現実：月は戻る。ただし少しずつ離れている。 */
export const Return: React.FC<P> = ({ scene, t, dur }) => {
  const back = cueAt(scene, "back");
  const rec = cueAt(scene, "recede");
  const b = smooth(t, back - 0.2, back + 0.9);
  const k = smooth(t, rec, dur);
  const x = lerp(0.62, 1.55, k), y = lerp(1.0, 1.85, k);
  const r = lerp(0.98, 0.8, k) * (0.6 + 0.4 * b);
  const [mx, my] = toPx(x, y);
  const e: [number, number] = toPx(-1.25, -0.95);
  const ruler = smooth(t, rec, rec + 0.6);
  const cm = 3.8 * smooth(t, rec + 0.3, rec + 2.6);
  return (
    <AbsoluteFill>
      <Stars x={-t * 5} milky={0.25} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${mx}px ${my}px, rgba(255,240,205,${0.24 * b}) 0, transparent 430px)` }} />
      <Space
        earth={{ pos: [-1.25, -0.95, 0], r: 1.3, spin: 3.4 + t * 0.12, sun: [-0.5, 0.5, 0.9] }}
        moon={{ pos: [x, y, 0], r: b > 0 ? r : 0, sun: [-0.5, 0.35, 0.85], fade: b, glow: (1 - b) * 0.7 }}
      />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <line x1={lerp(e[0], mx, 0.46)} y1={lerp(e[1], my, 0.46)} x2={lerp(e[0], mx, lerp(0.46, 0.7, ruler))} y2={lerp(e[1], my, lerp(0.46, 0.7, ruler))} stroke={GOLD} strokeWidth={9} strokeLinecap="round" strokeDasharray="2 20" opacity={ruler} />
      </svg>
      <Label x={800} y={1000} o={ruler} size={104} color={GOLD}>+{cm.toFixed(1)}<span style={{ fontSize: 54 }}> cm</span></Label>
      <Label x={800} y={1090} o={ruler} size={42} color="#DCE4F7">毎年</Label>
    </AbsoluteFill>
  );
};
