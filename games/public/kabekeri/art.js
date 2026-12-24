// 人物・せいろ・カラスなど、動くものの絵。座標はマス単位で、y は上向き。
export const INK = '#1d1a33';
const CREAM = '#fff6e0';
const INDIGO = '#2f4bb0', SKIN = '#ffcf9e', RED = '#e2402b', WHITE = '#ffffff';
const LACQUER = '#b5301f', SOBA = '#b79a7a', NORI = '#26332b';

// 関節の位置。足の裏の中心が原点で、進む向き（壁と反対）が +x
const POSES = {
  stand: { hip: [0, 0.45], neck: [0.02, 0.82], head: [0.05, 1.1], hand: [0.3, 1.42], elbow: [0.4, 1.0], back: [-0.3, 0.62], footA: [0.16, 0.05], kneeA: [0.14, 0.26], footB: [-0.16, 0.05], kneeB: [-0.12, 0.26] },
  wall: { hip: [-0.02, 0.4], neck: [0.1, 0.76], head: [0.17, 1.02], hand: [0.42, 1.36], elbow: [0.5, 0.94], back: [-0.32, 1.02], footA: [-0.3, 0.02], kneeA: [0.12, 0.12], footB: [-0.3, 0.44], kneeB: [0.02, 0.6] },
  rise: { hip: [-0.06, 0.46], neck: [0.12, 0.84], head: [0.2, 1.1], hand: [0.4, 1.46], elbow: [0.5, 1.05], back: [-0.28, 0.78], footA: [-0.52, 0.02], kneeA: [-0.28, 0.2], footB: [0.12, 0.12], kneeB: [0.26, 0.42] },
  fall: { hip: [0, 0.44], neck: [0.04, 0.8], head: [0.1, 1.06], hand: [0.32, 1.45], elbow: [0.46, 1.04], back: [-0.42, 1.0], footA: [0.3, 0.16], kneeA: [0.28, 0.42], footB: [-0.28, 0.04], kneeB: [-0.04, 0.2] },
  dead: { hip: [0, 0.5], neck: [0, 0.84], head: [0, 1.12], hand: [0.46, 1.2], elbow: [0.26, 0.98], back: [-0.46, 1.2], footA: [0.4, 0.05], kneeA: [0.22, 0.32], footB: [-0.4, 0.05], kneeB: [-0.22, 0.32] },
};

/** 姿勢をなめらかにつなぐ。rate は 0〜1。 */
export function blendPose(pose, name, rate) {
  const goal = POSES[name];
  if (!pose) return structuredClone(goal);
  for (const k in goal) for (const i of [0, 1]) pose[k][i] += (goal[k][i] - pose[k][i]) * rate;
  return pose;
}

function limb(ctx, points, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
}
function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
function shape(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

/** 出前の人。p は姿勢、tail は鉢巻きの端がなびく向き [x, y]。 */
export function drawRunner(ctx, p, { tail = [-0.4, 0.05], dead = false, blink = false, coat = INDIGO } = {}) {
  // 太い下描きを先に敷いて、どんな背景でも輪郭が見えるようにする
  for (const [grow, only] of [[0.2, CREAM], [0.1, INK], [0, null]]) {
    const c = (color) => only ?? color;
    const g = grow;
    limb(ctx, [p.neck, p.back], 0.13 + g, c(coat));
    disc(ctx, ...p.back, 0.075 + g / 2, c(SKIN));
    for (const [foot, knee] of [[p.footB, p.kneeB], [p.footA, p.kneeA]]) {
      limb(ctx, [p.hip, knee, foot], 0.15 + g, c('#25367f'));
      limb(ctx, [foot, [foot[0] + 0.1, foot[1]]], 0.13 + g, c(WHITE));
    }
    limb(ctx, [p.hip, p.neck], 0.36 + g, c(coat));
    limb(ctx, [[p.hip[0] + 0.05, p.hip[1] - 0.02], [p.hip[0] + 0.09, p.hip[1] + 0.13]], 0.24 + g, c(WHITE));
    // 鉢巻きの結び目
    const [hx, hy] = p.head;
    limb(ctx, [[hx - 0.24, hy + 0.1], [hx - 0.24 + tail[0] * 0.5, hy + 0.14 + tail[1] * 0.4], [hx - 0.24 + tail[0], hy + 0.1 + tail[1]]], 0.08 + g, c(RED));
    limb(ctx, [[hx - 0.24, hy + 0.1], [hx - 0.24 + tail[0] * 0.7, hy + 0.02 + tail[1]]], 0.07 + g, c(RED));
    disc(ctx, hx, hy, 0.28 + g / 2, c(SKIN));
    if (!only) {
      // 髪・鉢巻き・顔
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(hx, hy, 0.285, 0.3, Math.PI * 1.13);
      ctx.closePath();
      ctx.fill();
      shape(ctx, RED, [[hx - 0.285, hy + 0.05], [hx + 0.285, hy + 0.05], [hx + 0.24, hy + 0.18], [hx - 0.24, hy + 0.18]]);
      if (dead) {
        for (const ex of [hx + 0.02, hx + 0.19]) {
          limb(ctx, [[ex - 0.04, hy - 0.08], [ex + 0.04, hy]], 0.035, INK);
          limb(ctx, [[ex - 0.04, hy], [ex + 0.04, hy - 0.08]], 0.035, INK);
        }
        disc(ctx, hx + 0.1, hy - 0.17, 0.05, INK);
      } else {
        for (const ex of [hx + 0.04, hx + 0.2]) limb(ctx, [[ex, hy - 0.06], [ex, hy + (blink ? -0.055 : 0)]], 0.055, INK);
        limb(ctx, [[hx + 0.08, hy - 0.15], [hx + 0.17, hy - 0.15]], 0.035, '#b0412c');
      }
      disc(ctx, hx - 0.04, hy - 0.12, 0.045, '#ff9f80');
      // 法被の襟
      limb(ctx, [[p.neck[0] + 0.1, p.neck[1] + 0.03], [p.hip[0] + 0.12, p.hip[1] + 0.22]], 0.045, WHITE);
    }
    limb(ctx, [[p.neck[0] + 0.03, p.neck[1] - 0.04], p.elbow, p.hand], 0.13 + g, c(coat));
    disc(ctx, ...p.hand, 0.085 + g / 2, c(SKIN));
  }
}

const TRAY_H = 0.105;
/** 手の上に積んだせいろ。lean は一番下から10枚目までの、横へのずれ（マス）。 */
export function drawStack(ctx, [x, y], count, lean) {
  const at = (i) => x + lean * (i / 10) ** 1.5;
  const h = count * TRAY_H;
  if (!count) return;
  for (const [grow, color] of [[0.1, CREAM], [0.05, INK]]) {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) ctx.fillRect(at(i) - 0.33 - grow, y + 0.07 + i * TRAY_H - grow, 0.66 + grow * 2, TRAY_H + grow * 2);
  }
  for (let i = 0; i < count; i++) {
    const [cx, cy] = [at(i), y + 0.07 + i * TRAY_H];
    ctx.fillStyle = i % 10 === 9 ? '#ffc531' : LACQUER;      // 10枚ごとに金の段
    ctx.fillRect(cx - 0.33, cy, 0.66, TRAY_H - 0.015);
    ctx.fillStyle = SOBA;
    ctx.fillRect(cx - 0.27, cy + TRAY_H * 0.5, 0.54, TRAY_H * 0.36);
  }
  mound(ctx, at(count - 1), y + 0.07 + h - 0.02, 0.62);
}

function mound(ctx, x, y, w) {
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(x, y, w / 2, 0.2, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#cdb08d';
  ctx.beginPath();
  ctx.ellipse(x, y, w / 2 - 0.05, 0.15, 0, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#94765a';
  ctx.lineWidth = 0.022;
  for (const k of [0.45, 0.75]) {
    ctx.beginPath();
    ctx.ellipse(x, y, (w / 2 - 0.05) * k, 0.15 * k, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = NORI;
  for (const [dx, dy] of [[-0.09, 0.1], [0.02, 0.12], [0.1, 0.08], [-0.02, 0.06]]) ctx.fillRect(x + dx, y + dy, 0.07, 0.025);
}

/** 路地に浮いている、1枚のせいろ。 */
export function drawTray(ctx, x, y, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.fillStyle = CREAM;
  ctx.fillRect(-0.4, -0.27, 0.8, 0.29);
  ctx.beginPath();
  ctx.ellipse(0, 0, 0.36, 0.25, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillRect(-0.365, -0.235, 0.73, 0.22);
  ctx.fillStyle = LACQUER;
  ctx.fillRect(-0.33, -0.2, 0.66, 0.15);
  ctx.fillStyle = '#e06a45';
  ctx.fillRect(-0.33, -0.09, 0.66, 0.04);
  mound(ctx, 0, -0.03, 0.64);
  ctx.restore();
}

/** 座布団。size 1 で幅がおよそ1.6マス。 */
export function drawCushion(ctx, color) {
  shape(ctx, INK, [[-0.86, -0.2], [-0.72, 0.02], [-0.8, 0.22], [0.8, 0.22], [0.72, 0.02], [0.86, -0.2]]);
  shape(ctx, color, [[-0.74, -0.13], [-0.64, 0.02], [-0.7, 0.15], [0.7, 0.15], [0.64, 0.02], [0.74, -0.13]]);
  limb(ctx, [[-0.5, 0.08], [0.5, 0.08]], 0.05, '#ffffff88');
  for (const x of [-0.78, 0.78]) limb(ctx, [[x, -0.16], [x * 1.08, -0.34]], 0.08, '#ffc531');
}

/** 壁の提灯。result は出来ばえ（'' はまだ）。 */
export function drawLantern(ctx, result) {
  const lit = result === '極' ? '#ffd23f' : result === '良' ? '#ffa64d' : result === '不可' ? '#6d6880' : '#e2402b';
  if (result === '極' || result === '良') { ctx.globalAlpha = 0.35; disc(ctx, 0, 0, 0.72, '#ffe98a'); ctx.globalAlpha = 1; }
  shape(ctx, INK, [[-0.2, 0.46], [0.2, 0.46], [0.2, -0.46], [-0.2, -0.46]]);
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.ellipse(0, 0, 0.42, 0.4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = lit;
  ctx.beginPath(); ctx.ellipse(0, 0, 0.35, 0.33, 0, 0, 7); ctx.fill();
  for (const y of [-0.14, 0.02, 0.18]) limb(ctx, [[-0.27, y], [0.27, y]], 0.03, '#1d1a3355');
}

/** 薬味。白い丸の中に、七味 R・えび天 E・ねぎ N・のり M の絵。size 1 で直径1マス。 */
export function drawSpice(ctx, type, size = 1) {
  ctx.save();
  ctx.scale(size, size);
  disc(ctx, 0, 0, 0.56, INK);
  disc(ctx, 0, 0, 0.5, { R: '#ffd23f', E: '#8fe0ff', N: '#ffe9f0', M: '#ffb46b' }[type]);
  if (type === 'R') {
    limb(ctx, [[-0.2, 0.2], [0.02, 0.08], [0.16, -0.1], [0.2, -0.3]], 0.27, INK);
    limb(ctx, [[-0.2, 0.2], [0.02, 0.08], [0.16, -0.1], [0.2, -0.3]], 0.18, RED);
    limb(ctx, [[-0.24, 0.24], [-0.32, 0.34]], 0.1, '#2c8a43');
    limb(ctx, [[-0.12, 0.2], [0.02, 0.12]], 0.05, WHITE);
  } else if (type === 'E') {
    shape(ctx, INK, [[0.1, 0.16], [0.44, 0.42], [0.42, 0.06]]);
    shape(ctx, RED, [[0.16, 0.17], [0.38, 0.33], [0.37, 0.12]]);
    limb(ctx, [[-0.22, -0.2], [-0.02, -0.04], [0.14, 0.14]], 0.38, INK);
    limb(ctx, [[-0.22, -0.2], [-0.02, -0.04], [0.14, 0.14]], 0.28, '#f2a93b');
    for (const [x, y] of [[-0.28, -0.2], [-0.14, -0.2], [-0.12, -0.06], [0.02, -0.08], [0.06, 0.08], [0.16, 0.08]]) disc(ctx, x, y, 0.045, '#ffe08a');
  } else if (type === 'N') {
    limb(ctx, [[-0.2, -0.3], [0.1, 0.1]], 0.24, INK);
    limb(ctx, [[0.1, 0.1], [0.08, 0.38]], 0.18, INK);
    limb(ctx, [[0.1, 0.1], [0.34, 0.26]], 0.18, INK);
    limb(ctx, [[0.1, 0.1], [0.08, 0.38]], 0.1, '#2c9a4a');
    limb(ctx, [[0.1, 0.1], [0.34, 0.26]], 0.1, '#49bf5c');
    limb(ctx, [[-0.04, -0.09], [0.1, 0.1]], 0.16, '#a6e07a');
    limb(ctx, [[-0.2, -0.3], [-0.04, -0.09]], 0.16, WHITE);
  } else {
    shape(ctx, INK, [[-0.34, -0.26], [0.26, -0.34], [0.34, 0.26], [-0.26, 0.34]]);
    shape(ctx, '#1f4a3a', [[-0.28, -0.21], [0.21, -0.28], [0.28, 0.21], [-0.21, 0.28]]);
    for (const k of [-0.1, 0.06]) limb(ctx, [[-0.18, k], [-0.06, k + 0.06], [0.06, k - 0.02], [0.18, k + 0.04]], 0.045, '#5fa07f');
  }
  ctx.restore();
}

/** カラス。くちばしが進む向き。 */
export function drawCrow(ctx, x, y, dir, time) {
  const flap = Math.sin(time * 14);
  ctx.save();
  ctx.translate(x, y + flap * 0.03);
  ctx.scale(dir, 1);
  for (const [g, only] of [[0.14, CREAM], [0, null]]) {
    const c = (color) => only ?? color;
    limb(ctx, [[-0.3, 0.02], [-0.5, 0.08]], 0.16 + g, c('#262244'));
    ctx.fillStyle = c('#262244');
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.34 + g / 2, 0.23 + g / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    disc(ctx, 0.28, 0.13, 0.17 + g / 2, c('#262244'));
    ctx.lineJoin = 'round';
    limb(ctx, [[0.42, 0.13], [0.56, 0.08]], 0.11 + g, c('#ffb020'));
    limb(ctx, [[-0.02, 0.06], [-0.16, 0.06 + flap * 0.36], [-0.32, 0.04 + flap * 0.44]], 0.17 + g, c('#4b4580'));
  }
  disc(ctx, 0.33, 0.17, 0.055, WHITE);
  disc(ctx, 0.35, 0.17, 0.03, '#e2402b');
  limb(ctx, [[0.24, 0.27], [0.4, 0.22]], 0.035, '#262244');
  ctx.restore();
}
