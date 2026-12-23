// キャンバスへの描画。ゲームの進行には影響しない。
import { WIDTH, RADIUS, SLOT, SPIKE, FLOOR, ZONE, GRAVITY } from './core.js';

const UNIT = RADIUS;               // 画面上の 1u = ボールの半径
export const BALL = '#ff00ff';

// 10mごとの配色 [外枠, トゲ, 背景]。最初の3つは参考動画の実測値、以降はオリジナル
const ZONES = [
  [[141, 141, 141], [255, 255, 255], [75, 75, 75]],
  [[68, 140, 66], [98, 215, 98], [37, 74, 38]],
  [[68, 103, 103], [101, 154, 154], [39, 54, 58]],
  [[70, 92, 160], [122, 160, 255], [34, 42, 78]],
  [[112, 72, 150], [190, 130, 245], [54, 36, 74]],
  [[160, 66, 84], [255, 124, 140], [78, 34, 44]],
  [[170, 104, 46], [255, 178, 92], [80, 50, 28]],
  [[150, 140, 52], [240, 226, 96], [70, 66, 30]],
  [[44, 136, 146], [84, 226, 236], [24, 64, 72]],
  [[24, 24, 24], [120, 120, 120], [8, 8, 8]],
];

const stage = document.getElementById('stage');
const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
let u = 10, width = 0, height = 0, line = 0;
let colors;
let shards = [];

export function clear() {
  colors = ZONES[0].map((c) => [...c]);
  shards = [];
}
clear();

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  width = stage.clientWidth;
  height = stage.clientHeight;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  u = Math.min(width / 36, height / 72);
  line = height - 3.14 * u - (FLOOR / UNIT) * u;
  stage.style.setProperty('--u', `${u}px`);
  stage.style.setProperty('--line', `${line}px`);
}
new ResizeObserver(resize).observe(stage);
resize();

export function explode({ x, y }, color) {
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2;
    const speed = 3.4 + Math.random() * 0.8;
    shards.push({
      color, x: x + Math.cos(angle) * RADIUS * 0.6, y: y + Math.sin(angle) * RADIUS * 0.6,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      size: RADIUS * (0.25 + Math.random() * 0.4), turn: Math.random() * 6, spin: (Math.random() - 0.5) * 20,
    });
  }
}

/** 見た目だけの動き（色の変化・破片）を進める。 */
export function animate(elapsed, reached) {
  for (const s of shards) {
    s.vy -= GRAVITY * elapsed;
    s.x += s.vx * elapsed;
    s.y += s.vy * elapsed;
    s.turn += s.spin * elapsed;
  }
  const target = ZONES[Math.floor(reached / ZONE) % ZONES.length];
  const blend = 1 - Math.exp(-elapsed * 8);
  colors.forEach((c, i) => c.forEach((v, j) => { c[j] = v + (target[i][j] - v) * blend; }));
}

const css = (c) => `rgb(${c.map(Math.round).join()})`;

/**
 * course: コース / camera: カメラの高さ
 * balls: [{ x, y, color, faded, label }]（後のものほど手前）
 * marks: [{ y, color }] 相手の最終到達点に引く線
 */
export function draw({ course, camera, balls, marks }) {
  const scale = u / UNIT;
  const left = width / 2 - (WIDTH / 2) * scale;
  const right = left + WIDTH * scale;
  const floor = line + FLOOR * scale;
  const sx = (x) => left + x * scale;
  const sy = (y) => line - (y - camera) * scale;
  const [frameColor, spikeColor, fieldColor] = colors.map(css);

  ctx.fillStyle = frameColor;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = fieldColor;
  ctx.fillRect(left, 0, right - left, floor);

  ctx.save();
  ctx.beginPath();
  ctx.rect(left, 0, right - left, floor);
  ctx.clip();
  for (const mark of marks) {
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = mark.color;
    ctx.fillRect(left, sy(mark.y) - 1, right - left, 2);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = spikeColor;
  ctx.beginPath();
  const lowest = Math.floor((camera - FLOOR) / SLOT);
  const highest = Math.ceil((camera + line / scale) / SLOT);
  for (let slot = lowest; slot <= highest; slot++) {
    for (const side of [0, 1]) {
      if (!course.has(side, slot)) continue;
      const wall = side ? right : left;
      const tip = wall + (side ? -1 : 1) * SPIKE * scale;
      ctx.moveTo(wall, sy(slot * SLOT));
      ctx.lineTo(tip, sy((slot + 0.5) * SLOT));
      ctx.lineTo(wall, sy((slot + 1) * SLOT));
    }
  }
  for (let x = 0; x < WIDTH; x += SLOT) {
    ctx.moveTo(sx(x), floor);
    ctx.lineTo(sx(x + SLOT / 2), floor - SPIKE * scale);
    ctx.lineTo(sx(x + SLOT), floor);
  }
  ctx.fill();
  ctx.restore();

  for (const ball of balls) {
    const x = sx(ball.x);
    const y = sy(ball.y);
    ctx.fillStyle = ball.color;
    ctx.globalAlpha = ball.faded ? 0.65 : 1;
    ctx.beginPath();
    if (y < -u) triangle(x, 6 * u, -u);                       // 画面より上にいる
    else if (y > floor + u) triangle(x, floor - 3.5 * u, u);  // 画面より下にいる
    else ctx.arc(x, y, u, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  for (const s of shards) {
    ctx.save();
    ctx.fillStyle = s.color;
    ctx.translate(sx(s.x), sy(s.y));
    ctx.rotate(s.turn);
    const r = s.size * scale;
    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.5);
    ctx.lineTo(r, 0);
    ctx.lineTo(-r * 0.4, r * 0.6);
    ctx.fill();
    ctx.restore();
  }
}

function triangle(x, y, size) {
  ctx.moveTo(x, y + size);
  ctx.lineTo(x - Math.abs(size), y - size * 0.6);
  ctx.lineTo(x + Math.abs(size), y - size * 0.6);
}
