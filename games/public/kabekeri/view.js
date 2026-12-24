// キャンバスへの描画。ゲームの進行には影響しない。
import { COLS, FLOOR_ROWS, ITEMS } from './course.js';
import { LINE_TOP, POWERS, STEAM_REACH, crowAt, floorAt, sideOf, steamAt } from './core.js';
import { INK, blendPose, drawCrow, drawCushion, drawLantern, drawRunner, drawSpice, drawStack, drawTray } from './art.js';
import { ZONES, ZONE_FLOORS, zoneAt } from './zones.js';

const FONT = '"Potta One", "Hiragino Maru Gothic ProN", sans-serif';
const CREAM = '#fff6e0', PAINT = '#ff5fa8', PAINT_DARK = '#d63a83', GOLD = '#ffc531';
const SIGNS = [
  ['#e2402b', '#fff6e0'], ['#2f4bb0', '#fff6e0'], ['#ffc531', '#1d1a33'], ['#fff6e0', '#e2402b'], ['#18806a', '#fff6e0'],
];
const WORDS = ['そば', '質', '歯科', '麻雀', '占い', '喫茶', 'ゆ', '薬', '整体', 'すし', '純喫茶', '将棋', '酒', '旅館', '金物店', '写真館', 'うなぎ', '大衆酒場', '家庭料理', '手打ちそば', '天ぷら定食', '二十四時間', '釣具と金魚', '家庭料理の店'];
const SPICE = { R: '#ff5a36', E: '#ffc531', N: '#49bf5c', M: '#2b8a68' };
export const COATS = ['#d8437a', '#e07b1f', '#1f9a7a', '#7a4fc0'];   // 分身の法被の色
const STREET = 5;                  // 地上にいるとき、道路が画面の下に見える高さ（マス）

const stage = document.getElementById('stage');
const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let u = 40, width = 0, height = 0, line = 0, left = 0, ground = 0;
let time = 0, camera = 0, shake = 0;
let bits = [], pops = [], trail = [], sags = new Map();
let pose = null, lean = 0, leanSpeed = 0, squash = 0, lastVx = 0;

/** マスごとに決まった 0〜1。 */
const noise = (x, y) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
};
const X = (x) => left + x * u;
const Y = (y) => line - (y - camera) * u;
const mix = (a, b, k) => a + (b - a) * k;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  width = stage.clientWidth;
  height = stage.clientHeight;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  u = Math.max(8, Math.floor(Math.min(width / (COLS + 3), height / 15) * ratio)) / ratio;
  left = Math.round((width - COLS * u) / 2);
  line = height * 0.6;
  ground = (height - STREET * u - line) / u;
  camera = Math.max(camera, ground);
  stage.style.setProperty('--u', `${u}px`);
}
new ResizeObserver(resize).observe(stage);
resize();
document.fonts?.load(`20px ${FONT}`, 'かべけり出前').catch(() => {});

export function reset() {
  camera = ground;
  bits = [];
  pops = [];
  trail = [];
  sags = new Map();
  pose = null;
  lean = leanSpeed = squash = lastVx = shake = 0;
}

// ---- 動きに合わせた演出 ----

function puff(x, y, count, dir, color = CREAM) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.random() - 0.5) * 2.4;
    const speed = 1.5 + Math.random() * 4;
    bits.push({ kind: 'dust', color, x, y: y + Math.random() * 0.4, vx: Math.cos(angle) * speed * dir, vy: Math.sin(angle) * speed, r: 0.1 + Math.random() * 0.14, life: 0.35 + Math.random() * 0.2, age: 0 });
  }
}

export function onEvent(event, p) {
  if (event.kick) {
    const { fromWall, just } = event.kick;
    squash = -0.3;
    puff(p.x - p.face * 0.4, p.y, just ? 9 : 5, p.face);
    if (just) {
      bits.push({ kind: 'ring', x: p.x - p.face * 0.4, y: p.y + 0.4, vx: 0, vy: 0, life: 0.3, age: 0 });
      if (p.combo > 1) pops.push({ text: `${p.combo}`, x: p.x - p.face * 0.1, y: p.y + 0.6, age: 0, big: Math.min(1.5, 0.75 + p.combo * 0.04) });
      if (p.combo > 4) shake = Math.max(shake, 0.05);
    } else if (fromWall) trail = [];
  }
  if (event.touch) { squash = 0.22; puff(p.x + p.side * 0.36, p.y + 0.2, 3, -p.side); }
  if (event.land) { squash = 0.35; puff(p.x, p.y, 3, 1); puff(p.x, p.y, 3, -1); }
  if (event.line) { sags.set(Math.floor(p.y), 1); squash = -0.35; }
  if (event.tray) {
    for (let i = 0; i < 6; i++) spark(event.tray, GOLD);
    if (Math.hypot(event.tray.x - p.x, event.tray.y - p.y) > 1.6) bits.push({ kind: 'fly', ...event.tray, vx: 0, vy: 0, life: 0.22, age: 0 });
  }
  if (event.item) {
    shake = 0.1;
    for (let i = 0; i < 16; i++) spark(event.item, SPICE[event.item.type]);
    bits.push({ kind: 'ring', x: event.item.x, y: event.item.y, vx: 0, vy: 0, life: 0.4, age: 0 });
  }
  if (event.smash) {
    shake = Math.max(shake, 0.12);
    for (let i = 0; i < 10; i++) spark(event.smash, i % 2 ? '#ff3b30' : CREAM);
  }
  if (event.lift || event.head) {
    const at = event.lift ?? event.head;
    shake = 0.15;
    squash = -0.4;
    for (let i = 0; i < 14; i++) spark(at, COATS[at.mate]);
    bits.push({ kind: 'ring', x: at.x, y: at.y, vx: 0, vy: 0, life: 0.4, age: 0 });
    pops.push({ text: 'よいしょ！', x: COLS / 2, y: at.y + 1.5, age: 0, big: 0.8 });
  }
  if (event.judge) {
    const { word, x, y } = event.judge;
    pops = pops.filter((o) => !o.judge);
    pops.push({ text: word, judge: true, x, y: y - 1.5, age: 0, big: word === '極' ? 1.15 : 0.85, color: word === '不可' ? '#b9b4c8' : word === '良' ? CREAM : GOLD });
    if (word === '極') bits.push({ kind: 'ring', x, y: y + 0.5, vx: 0, vy: 0, life: 0.35, age: 0 });
    if (word === '不可') {
      shake = Math.max(shake, 0.12);
      for (let i = 0; i < Math.min(8, event.spill); i++) bits.push({ kind: 'tray', x: p.x, y: p.y + 1.5 + i * 0.1, vx: (Math.random() - 0.5) * 11, vy: 5 + Math.random() * 6, turn: 0, spin: (Math.random() - 0.5) * 16, life: 1.2, age: 0 });
    }
  }
  if (event.goal) {
    for (let i = 0; i < 46; i++) bits.push({ kind: i % 4 ? 'paper' : 'tray', color: [GOLD, '#e2402b', '#2f4bb0', CREAM][i % 3], x: Math.random() * COLS, y: p.y + 2 + Math.random() * 3, vx: (Math.random() - 0.5) * 7, vy: 3 + Math.random() * 8, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 14, life: 1.8, age: 0 });
  }
  if (event.stomp) {
    squash = -0.3;
    shake = 0.12;
    for (let i = 0; i < 9; i++) bits.push({ kind: 'feather', x: event.stomp.x, y: event.stomp.y, vx: (Math.random() - 0.5) * 9, vy: Math.random() * 6, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 14, r: 0.2, life: 0.8, age: 0 });
    pops.push({ text: '+3', x: event.stomp.x, y: event.stomp.y + 0.3, age: 0, big: 0.9 });
  }
  if (event.hurt || event.dead) {
    shake = 0.35;
    const count = event.hurt ? 10 : Math.min(10, p.trays);
    for (let i = 0; i < count; i++) bits.push({ kind: 'tray', x: p.x, y: p.y + 1.5 + i * 0.1, vx: (Math.random() - 0.5) * 11, vy: 5 + Math.random() * 9, turn: 0, spin: (Math.random() - 0.5) * 16, life: 1.4, age: 0 });
    if ((event.hurt ?? event.dead) === 'tsuyu') {
      for (let i = 0; i < 20; i++) bits.push({ kind: 'drop', color: '#7a3d17', x: p.x + (Math.random() - 0.5), y: p.tsuyu, vx: (Math.random() - 0.5) * 9, vy: 4 + Math.random() * 9, r: 0.08 + Math.random() * 0.13, life: 0.9, age: 0 });
    }
  }
}
function spark({ x, y }, color) {
  const angle = Math.random() * Math.PI * 2;
  bits.push({ kind: 'dust', color, x, y, vx: Math.cos(angle) * 5, vy: Math.sin(angle) * 5, r: 0.09, life: 0.3, age: 0 });
}

/** 見た目だけの動きを進める。 */
function animate(elapsed, p) {
  time += elapsed;
  const falls = { drop: 22, tray: 30, feather: 6, paper: 9 };
  for (const b of bits) {
    b.age += elapsed;
    b.vy -= (falls[b.kind] ?? 0) * elapsed;
    if (!falls[b.kind]) { b.vx *= 1 - 6 * elapsed; b.vy *= 1 - 6 * elapsed; }
    if (b.kind === 'fly') {        // のりに引き寄せられたせいろ
      const k = Math.min(1, elapsed * 16);
      b.x += (p.x - b.x) * k;
      b.y += (p.y + 1.4 - b.y) * k;
    }
    b.x += b.vx * elapsed;
    b.y += b.vy * elapsed;
    b.turn += b.spin * elapsed;
  }
  bits = bits.filter((b) => b.age < b.life);
  for (const o of pops) o.age += elapsed;
  pops = pops.filter((o) => o.age < 0.7);
  for (const [row, s] of sags) (s < 0.02 ? sags.delete(row) : sags.set(row, s * (1 - 5 * elapsed)));
  shake = Math.max(0, shake - elapsed * 1.1);
  squash += -squash * Math.min(1, elapsed * 14);

  // せいろの揺れ：手が動いた反動で、ばねのように遅れてついてくる
  leanSpeed += (-(p.vx - lastVx) * 0.42 - lean * 190 * elapsed - leanSpeed * 7 * elapsed);
  lean = Math.max(-1.1, Math.min(1.1, lean + leanSpeed * elapsed));
  lastVx = p.vx;
}

// ---- 描画 ----

/** p: 描く位置に補間した Player / best: 自己ベストの高さ / title: タイトル画面か */
export function draw(p, { course, elapsed, best = 0, title = false, goal = null, team = false, song = null }) {
  if (elapsed) animate(elapsed, p);
  const aim = Math.max(ground, p.y + 0.6);
  camera += (aim - camera) * (1 - Math.exp(-elapsed * (aim > camera ? 7 : 9)));
  camera = Math.max(camera, ground);

  ctx.save();
  if (shake > 0 && !calm.matches) ctx.translate((Math.random() - 0.5) * shake * u, (Math.random() - 0.5) * shake * u);
  const low = Math.floor(camera - (height - line) / u) - 1;
  const high = Math.ceil(camera + line / u) + 1;
  drawSky(low, high, course.scenery);
  if (low < 5) drawShop();
  drawWires(low, high);
  drawWalls(course, low, high);
  for (const s of course.signs) if (s.y < high && s.y + s.h > low) drawSign(course, s);
  drawThings(course, low, high, p);
  if (best > 8 && best > low && best < high) drawBest(best);
  if (goal && goal.y > low - 3 && goal.y < high) drawGoal(goal);
  if (low < 14) drawNoren();
  if (team) drawMates(p, low, high);
  if (song) drawBeats(song, low, high);
  drawPlayer(p, elapsed, title);
  drawBits();
  if (low < 0) drawStreet();
  drawTsuyu(p.tsuyu, low);
  ctx.restore();
}

function drawSky(low, high, scenery) {
  const zone = Math.max(0, camera / FLOOR_ROWS / ZONE_FLOORS) + scenery;
  const now = ZONES[Math.floor(zone) % ZONES.length];
  const next = ZONES[(Math.floor(zone) + 1) % ZONES.length];
  const k = Math.max(0, Math.min(1, (zone % 1 - 0.9) / 0.1));   // 次の景色の少し手前から色が変わる
  const colors = [0, 1].map((i) => rgb(now.sky[i]).map((v, j) => Math.round(mix(v, rgb(next.sky[i])[j], k))));
  const fill = ctx.createLinearGradient(0, 0, 0, height);
  fill.addColorStop(0, `rgb(${colors[0]})`);
  fill.addColorStop(1, `rgb(${colors[1]})`);
  ctx.fillStyle = fill;
  ctx.fillRect(-u, -u, width + 2 * u, height + 2 * u);

  const stars = mix(now.stars, next.stars, k);
  if (stars > 0) {
    ctx.fillStyle = CREAM;
    for (let i = 0; i < 46; i++) {
      const y = ((noise(i, 1) * 24 - camera * 0.04) % 24 + 24) % 24;
      ctx.globalAlpha = stars * (0.35 + 0.65 * Math.abs(Math.sin(time * 1.3 + i)));
      const r = noise(i, 3) > 0.85 ? 0.09 : 0.045;
      ctx.fillRect(X(noise(i, 2) * COLS), height - y * u, r * u, r * u);
    }
    ctx.globalAlpha = 1;
  }
  // 遠くの景色。手前よりゆっくり動く。夜までは建物、朝からは雲
  const clouds = Math.floor(zone) % ZONES.length;
  ctx.fillStyle = mixHex(now.far, next.far, k);
  const slow = 0.3;
  for (let i = Math.floor(low * slow / 6) - 2; i < high * slow / 6 + 4; i++) {
    const y = Y(0) + camera * u * (1 - slow) * -1 - i * 6 * u;
    if (clouds === 3 || clouds === 4) cloud(X(noise(i, 9) * COLS), y, (1 + noise(i, 8)) * u);
    else if (clouds === 5) { ctx.beginPath(); ctx.arc(X(noise(i, 9) * COLS), y, (0.4 + noise(i, 7)) * u, 0, 7); ctx.fill(); }
    else {
      ctx.globalAlpha = 0.55;
      const x = X(noise(i, 9) * COLS * 0.55);
      const cols = 3 + Math.floor(noise(i, 8) * 3);
      const [w, h] = [cols * 0.6 * u, 7 * u * (1 + noise(i, 7) * 0.6)];
      ctx.fillRect(x, y, w, h);
      ctx.fillRect(x + w * 0.3, y - 0.5 * u, 0.7 * u, 0.5 * u);
      const front = ctx.fillStyle;
      ctx.fillStyle = `rgb(${colors[1]})`;
      for (let n = 0; n < cols * 7; n++) {
        if (noise(i * 31 + n, 6) < 0.6) ctx.fillRect(x + (0.17 + (n % cols) * 0.6) * u, y + (0.5 + Math.floor(n / cols) * 0.95) * u, 0.26 * u, 0.4 * u);
      }
      ctx.fillStyle = front;
      ctx.globalAlpha = 1;
    }
  }
}
const mixHex = (a, b, k) => `rgb(${rgb(a).map((v, i) => Math.round(mix(v, rgb(b)[i], k)))})`;

function cloud(x, y, r) {
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  for (const [dx, dy, k] of [[-1, 0, 0.55], [-0.3, -0.35, 0.7], [0.5, -0.15, 0.62], [1.1, 0.05, 0.45]]) {
    ctx.moveTo(x + dx * r + k * r, y + dy * r);
    ctx.arc(x + dx * r, y + dy * r, k * r, 0, 7);
  }
  ctx.rect(x - 1.3 * r, y, 2.7 * r, 0.5 * r);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawWires(low, high) {
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 0.05 * u;
  for (let i = Math.max(1, Math.floor(low / 13)); i <= high / 13; i++) {
    const [a, b] = [i * 13 + noise(i, 4) * 5, i * 13 + noise(i, 5) * 5];
    for (const gap of [0, 0.35]) {
      ctx.beginPath();
      ctx.moveTo(X(0), Y(a + gap));
      ctx.quadraticCurveTo(X(COLS / 2), Y((a + b) / 2 - 1.4 + gap), X(COLS), Y(b + gap));
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

const rect = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };

function drawWalls(course, low, high) {
  const first = -Math.ceil(left / u) - 1;
  const end = COLS - first;
  const isWall = (x, y) => y < 0 || x < 0 || x >= COLS || course.cell(x, y) === '#';
  // 出っ張りは、つながっている側のビルの一部として塗る
  const sideAt = (x, y) => {
    if (x < 0) return 0;
    if (x >= COLS) return 1;
    let c = x;
    while (c >= 0 && isWall(c, y)) c--;
    return c < 0 ? 0 : 1;
  };
  for (let y = Math.max(0, low); y <= high; y++) {
    const floor = floorAt(y);
    const { walls } = ZONES[(zoneAt(floor) + course.scenery) % ZONES.length];
    for (let x = first; x < end; x++) {
      if (!isWall(x, y)) continue;
      const wall = walls[sideAt(x, y)];
      const [sx, sy] = [X(x), Y(y + 1)];
      rect(wall.base, sx, sy, u + 0.6, u + 0.6);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(u, u);
      wall.paint(ctx, 0, 0, x === -1 && y % FLOOR_ROWS < 2 ? 0.5 : noise(x, y));   // 階の数字の下は無地に
      if (y % (FLOOR_ROWS * ZONE_FLOORS) === 0 && y > 0) { ctx.fillStyle = wall.dark; ctx.fillRect(0, 0.55, 1.02, 0.45); ctx.fillStyle = wall.edge; ctx.fillRect(0, 0.45, 1.02, 0.12); }
      ctx.restore();
    }
    // 広い画面で見える、ビルの窓
    if (y % FLOOR_ROWS === 1) for (const side of [0, 1]) if (walls[side].window) drawWindows(walls[side], side, y, side ? end : first);
  }
  for (let y = Math.max(0, low); y <= high; y++) {
    const floor = floorAt(y);
    const { walls } = ZONES[(zoneAt(floor) + course.scenery) % ZONES.length];
    for (let x = -1; x <= COLS; x++) {
      if (!isWall(x, y)) continue;
      const wall = walls[sideAt(x, y)];
      const open = (dx, dy) => !isWall(x + dx, y + dy);
      const [sx, sy] = [X(x), Y(y + 1)];
      const [e, k] = [0.16 * u, 0.07 * u];
      if (open(0, -1)) { rect(wall.dark, sx, sy + u - e, u + 0.6, e); rect(INK, sx, sy + u - k, u + 0.6, k); }
      if (open(1, 0)) { rect(wall.edge, sx + u - e, sy, e, u + 0.6); rect(INK, sx + u - k, sy, k, u + 0.6); }
      if (open(-1, 0)) { rect(wall.edge, sx, sy, e, u + 0.6); rect(INK, sx, sy, k, u + 0.6); }
      if (open(0, 1)) { rect(wall.edge, sx, sy, u + 0.6, e); rect(INK, sx, sy, u + 0.6, k); }
    }
    if (y % FLOOR_ROWS === 1) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = walls[0].label;
      ctx.font = `${0.42 * u}px ${FONT}`;
      ctx.fillText(floor, X(-0.55), Y(y + 0.5));
      ctx.font = `${0.26 * u}px ${FONT}`;
      ctx.fillText('階', X(-0.55), Y(y + 0.08));
    }
  }
}

function drawWindows(wall, side, y, edge) {
  const [frame, glass] = wall.window;
  for (let i = 0; i < Math.abs(edge) / 3; i++) {
    const x = side ? COLS + 1.9 + i * 3 : -3.5 - i * 3;
    const lit = noise(Math.round(x * 5), y) < 0.65;
    rect(frame, X(x) - 0.1 * u, Y(y + 1.9), 1.8 * u, 1.9 * u);
    rect(lit ? glass : '#39405e', X(x), Y(y + 1.8), 1.6 * u, 1.7 * u);
    rect(frame, X(x + 0.75), Y(y + 1.8), 0.1 * u, 1.7 * u);
  }
}

function drawSign(course, { x, y, w, h, pick }) {
  const [back, front] = SIGNS[Math.floor(pick * 997) % SIGNS.length];
  // 壁までの金具
  ctx.fillStyle = INK;
  for (const at of [y + 0.6, y + h - 0.6]) {
    const row = Math.floor(at);
    let [a, b] = [x, x + w];
    while (!course.solid(a - 1, row)) a--;
    while (!course.solid(b, row)) b++;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(X(a), Y(at) - 0.05 * u, (b - a) * u, 0.1 * u);
  }
  ctx.globalAlpha = 1;
  const [sx, sy, sw, sh] = [X(x), Y(y + h), w * u, h * u];
  rect(INK, sx, sy, sw, sh);
  rect(back, sx + 0.08 * u, sy + 0.08 * u, sw - 0.16 * u, sh - 0.16 * u);
  ctx.strokeStyle = front;
  ctx.lineWidth = 0.06 * u;
  if (w > 1) ctx.strokeRect(sx + 0.2 * u, sy + 0.2 * u, sw - 0.4 * u, sh - 0.4 * u);
  const fits = WORDS.filter((word) => word.length <= Math.floor(h / Math.min(w * 0.8, 1.6)) && word.length >= Math.floor(h / (w * 1.6)));
  const word = (fits.length ? fits : WORDS)[Math.floor(pick * 7919) % (fits.length || WORDS.length)];
  const step = Math.min((h - 0.5) / word.length, w === 1 ? 1.4 : w * 1.05);
  ctx.fillStyle = front;
  ctx.font = `${Math.min(step * 0.95, w * 0.78) * u}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [...word].forEach((char, i) => ctx.fillText(char, sx + sw / 2, sy + sh / 2 + (i - (word.length - 1) / 2) * step * u));
}

/** マスの中の小物を、1マス = 1、y は上向きの座標で描く。 */
function local(x, y, paint, flip = 1) {
  ctx.save();
  ctx.translate(X(x), Y(y));
  ctx.scale(u * flip, -u);
  paint();
  ctx.restore();
}

function drawThings(course, low, high, p) {
  for (let y = Math.max(0, low); y <= high; y++) {
    const cells = course.row(y);
    if (cells.includes('=')) drawLaundry(course, cells, y);
    for (let x = 0; x < COLS; x++) {
      const c = cells[x];
      if (c === '.' || c === '#' || c === 'S' || c === '=') continue;
      const side = c === 'o' || c === 'b' || ITEMS.includes(c) ? 0 : sideOf(course, x, y);
      const wall = side < 0 ? x : x + 1;
      if (c === 'x') p.taken.has(y * COLS + x) || local(wall, y, spikes, -side);
      else if (c === 'p') local(wall, y, () => paintPatch(course.cell(x, y + 1) === 'p', course.cell(x, y - 1) === 'p', noise(x, y)), -side);
      else if (c === 'v') local(wall, y, () => vent(p.taken.has(y * COLS + x) ? { power: 0, warn: false } : steamAt(y, p.t)), -side);
      else if (p.taken.has(y * COLS + x)) continue;
      else if (ITEMS.includes(c)) drawFloatingSpice(c, x + 0.5, y + 0.5);
      else if (c === 'o') local(x + 0.5, y + 0.45 + Math.sin(time * 3 + x + y) * 0.06, () => drawTray(ctx, 0, 0));
      else if (c === 'b') { const crow = crowAt(course, x, y, p.t); local(crow.x, crow.y, () => drawCrow(ctx, 0, 0, crow.dir, time + y)); }
    }
  }
}

function drawFloatingSpice(type, x, y) {
  local(x, y + Math.sin(time * 3.5) * 0.08, () => {
    // まわりの光で、せいろより目立たせる
    ctx.save();
    ctx.rotate(time * 0.8);
    ctx.fillStyle = CREAM;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 0.62 : 0.92 + Math.sin(time * 5) * 0.05;
      ctx.lineTo(Math.cos((i / 16) * Math.PI * 2) * r, Math.sin((i / 16) * Math.PI * 2) * r);
    }
    ctx.fill();
    ctx.restore();
    drawSpice(ctx, type, 1.08);
  });
}

function spikes() {
  ctx.lineJoin = 'round';
  const needles = (grow, color) => {
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.lineWidth = grow;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const y = 0.03 + i * 0.235;
      ctx.moveTo(0.05, y);
      ctx.lineTo(0.46, y + 0.117);
      ctx.lineTo(0.05, y + 0.235);
    }
    ctx.fill();
    if (grow) ctx.stroke();
  };
  needles(0.2, '#fff6e0');
  needles(0.1, INK);
  needles(0, '#ff3b30');
  ctx.fillStyle = '#ffd9d2';
  ctx.beginPath();
  for (let i = 0; i < 4; i++) { const y = 0.03 + i * 0.235; ctx.moveTo(0.05, y + 0.12); ctx.lineTo(0.4, y + 0.125); ctx.lineTo(0.05, y + 0.21); }
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillRect(-0.02, 0, 0.12, 1);
}

function paintPatch(above, below, r) {
  const wide = 0.2;
  ctx.fillStyle = PAINT;
  ctx.fillRect(-0.16, below ? -0.01 : 0.12, wide + 0.14, above ? 1.02 : 0.88);
  ctx.beginPath();
  ctx.arc(0.02, 0.2 + r * 0.6, 0.23, 0, 7);
  ctx.fill();
  if (!below) for (const [x, long] of [[-0.09, 0.3], [0.06, 0.55]]) { ctx.beginPath(); ctx.roundRect(x - 0.07, 0.3 - long, 0.14, long, 0.07); ctx.fill(); }
  ctx.fillStyle = PAINT_DARK;
  ctx.fillRect(-0.16, below ? 0 : 0.12, 0.05, above ? 1 : 0.86);
  ctx.fillStyle = '#ffd3e6';
  ctx.beginPath();
  ctx.roundRect(0.05, 0.3, 0.06, 0.45, 0.03);
  ctx.fill();
}

function vent({ power, warn }) {
  const jolt = warn ? Math.sin(time * 70) * 0.03 : 0;
  if (power > 0) {
    for (let i = 0; i < 13; i++) {
      const k = (i / 13 + time * 1.7) % 1;
      ctx.globalAlpha = 0.9 * power * (1 - k * 0.55);
      ctx.fillStyle = i % 3 ? '#ffffff' : '#ffe1d0';
      ctx.beginPath();
      ctx.arc(0.4 + k * (STEAM_REACH - 0.5) * power, 0.5 + Math.sin(i * 2.4 + time * 9) * 0.13 * (0.5 + k), 0.2 + k * 0.2, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (warn) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 3; i++) { const k = (time * 3 + i / 3) % 1; ctx.globalAlpha = 0.8 * (1 - k); ctx.beginPath(); ctx.arc(0.45 + k * 0.5, 0.5, 0.08 + k * 0.1, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0.02 + jolt, 0.44, 0.96);
  ctx.fillStyle = warn || power ? '#ff7a3c' : '#aab3c4';
  ctx.fillRect(0, 0.09 + jolt, 0.37, 0.82);
  ctx.fillStyle = INK;
  for (let i = 0; i < 4; i++) ctx.fillRect(0.06, 0.18 + i * 0.18 + jolt, 0.31, 0.08);
}

function drawLaundry(course, cells, y) {
  const sag = (sags.get(y) ?? 0) * 0.7 * Math.cos(time * 26);
  const [a, b] = [cells.indexOf('='), cells.lastIndexOf('=') + 1];
  const top = Y(y + LINE_TOP);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.08 * u;
  ctx.beginPath();
  ctx.moveTo(X(0), top - 0.1 * u);
  ctx.quadraticCurveTo(X((a + b) / 2), top + (0.12 + sag) * u, X(COLS), top - 0.1 * u);
  ctx.stroke();
  // 手ぬぐいがあるところだけ跳ねる
  for (let i = 0; i < (b - a) * 2; i++) {
    const x = a + i / 2;
    const swing = Math.sin(time * 2.2 + i * 0.7) * 0.06;
    const [sx, sy, w, h] = [X(x) + 0.02 * u, top + sag * 0.5 * u, 0.47 * u, (0.8 + (i % 2) * 0.12) * u];
    ctx.fillStyle = INK;
    skewed(sx - 0.05 * u, sy - 0.05 * u, w + 0.1 * u, h + 0.1 * u, swing);
    ctx.fillStyle = i % 2 ? '#ffffff' : '#2fb6a8';
    skewed(sx, sy, w, h, swing);
    ctx.fillStyle = i % 2 ? '#2fb6a8' : '#ffffff';
    skewed(sx + swing * 0.5 * u, sy + h * 0.55, w, 0.1 * u, swing * 0.2);
  }
  rect(GOLD, X(a), top - 0.08 * u + sag * 0.5 * u, (b - a) * u, 0.12 * u);
}
function skewed(x, y, w, h, k) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w + k * u, y + h);
  ctx.lineTo(x + k * u, y + h);
  ctx.fill();
}

function drawBest(y) {
  const sy = Y(y);
  for (let i = 0; i < COLS * 2; i++) rect(i % 2 ? '#e2402b' : '#ffffff', X(i / 2), sy - 0.06 * u, u / 2 + 0.5, 0.12 * u);
  ctx.font = `${0.42 * u}px ${FONT}`;
  const text = `自己ベスト ${floorAt(y)}階`;
  const w = ctx.measureText(text).width + 0.5 * u;
  rect('#e2402b', X(COLS / 2) - w / 2, sy - 0.38 * u, w, 0.72 * u);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, X(COLS / 2), sy);
}

/** 注文の届け先。窓から顔を出して待っている。 */
function drawGoal({ y, floor, who }) {
  const sy = Y(y);
  for (let i = 0; i < COLS * 2; i++) {
    rect(INK, X(i / 2), sy - 0.02 * u, u / 2 + 0.5, 0.05 * u);
    ctx.fillStyle = i % 2 ? '#ffffff' : '#e2402b';
    ctx.beginPath();
    ctx.moveTo(X(i / 2 + 0.03), sy);
    ctx.lineTo(X(i / 2 + 0.47), sy);
    ctx.lineTo(X(i / 2 + 0.25), sy + (0.42 + Math.sin(time * 4 + i) * 0.04) * u);
    ctx.fill();
  }
  rect(INK, X(1.15), Y(y + 3.05), 2.7 * u, 2.3 * u);
  rect('#8a5a34', X(1.22), Y(y + 2.98), 2.56 * u, 2.16 * u);
  rect('#ffe9a6', X(1.4), Y(y + 2.8), 2.2 * u, 1.8 * u);
  local(2.5, y + 1.0, () => {
    const wave = Math.sin(time * 9) * 0.16;
    ctx.lineCap = 'round';
    for (const [w, color] of [[0.3, INK], [0.19, '#ffcf9e']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(0.45, 0.3); ctx.lineTo(0.78 + wave, 1.15); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.45, 0.3); ctx.lineTo(-0.78 + wave, 1.15); ctx.stroke();
    }
    for (const [r, color] of [[0.56, INK], [0.5, '#ffcf9e']]) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0.85, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(0, 0.92, 0.51, 0.1, Math.PI - 0.1); ctx.fill();
    ctx.fillStyle = '#e2402b';
    ctx.beginPath(); ctx.arc(0, 0.66, 0.17, Math.PI, 0); ctx.fill();
    ctx.fillStyle = INK;
    for (const x of [-0.2, 0.2]) { ctx.beginPath(); ctx.arc(x, 0.8, 0.055, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ff9f80';
    for (const x of [-0.33, 0.33]) { ctx.beginPath(); ctx.arc(x, 0.68, 0.06, 0, 7); ctx.fill(); }
  });
  rect('#5b3624', X(1.22), Y(y + 1.12), 2.56 * u, 0.3 * u);
  const text = `${floor}階 ${who}`;
  ctx.font = `${Math.min(0.42, 4 / text.length) * u}px ${FONT}`;
  const w = ctx.measureText(text).width + 0.5 * u;
  rect(INK, X(COLS / 2) - w / 2 - 0.06 * u, Y(y + 3.76), w + 0.12 * u, 0.76 * u);
  rect(CREAM, X(COLS / 2) - w / 2, Y(y + 3.7), w, 0.64 * u);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, X(COLS / 2), Y(y + 3.38));
}

// ---- 地上 ----

/** 路地の奥の店と、動かないエレベーター。 */
function drawShop() {
  rect('#8a4a35', X(0), Y(3.7), COLS * u, 3.7 * u);
  rect(INK, X(0), Y(4), COLS * u, 0.36 * u);
  // そば屋の入口
  rect(INK, X(0.2), Y(3), 2.1 * u, 3 * u);
  rect('#ffdf94', X(0.3), Y(2.9), 1.9 * u, 2.9 * u);
  for (let i = 0; i <= 5; i++) rect('#6b3524', X(0.3 + i * 0.364), Y(2.9), 0.08 * u, 2.9 * u);
  rect('#6b3524', X(0.3), Y(1.1), 1.9 * u, 0.1 * u);
  rect('#6b3524', X(0.3), Y(0.35), 1.9 * u, 0.35 * u);
  for (let i = 0; i < 3; i++) rect('#2f4bb0', X(0.33 + i * 0.62), Y(3), 0.58 * u, 0.85 * u);
  // エレベーター
  rect(INK, X(2.6), Y(3), 2.2 * u, 3 * u);
  rect('#aab3c4', X(2.7), Y(2.9), 2 * u, 2.9 * u);
  rect('#8a94a8', X(2.9), Y(2.55), 1.6 * u, 2.55 * u);
  rect(INK, X(3.67), Y(2.55), 0.06 * u, 2.55 * u);
  local(3.75, 1.6, () => {
    ctx.rotate(0.07);
    ctx.fillStyle = INK;
    ctx.fillRect(-0.87, -0.47, 1.74, 0.94);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-0.82, -0.42, 1.64, 0.84);
    ctx.scale(1, -1);
    ctx.fillStyle = '#e2402b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `0.52px ${FONT}`;
    ctx.fillText('故障中', 0, 0.02);
  });
}

function drawStreet() {
  const top = Y(0);
  rect('#4a4560', -u, top, width + 2 * u, height - top + 2 * u);
  rect('#6d6786', -u, top, width + 2 * u, 0.28 * u);
  rect(INK, -u, top, width + 2 * u, 0.07 * u);
}

const TITLE = [...'かべけり出前'];
function drawNoren() {
  const high = Math.min(12.3, ground + line / u - 0.5);      // 背の低い画面では下げて、必ず見えるようにする
  const low = high - 2.9;
  rect(INK, X(0), Y(high + 0.12), COLS * u, 0.26 * u);
  rect('#c79a4b', X(0), Y(high + 0.06), COLS * u, 0.14 * u);
  const w = (COLS - 0.3) / TITLE.length;
  TITLE.forEach((char, i) => {
    const swing = Math.sin(time * 1.6 + i * 0.5) * 0.09;
    const x = X(0.18 + i * w);
    const [sw, sh] = [(w - 0.06) * u, (high - low) * u];
    ctx.fillStyle = INK;
    skewed(x - 0.05 * u, Y(high), sw + 0.1 * u, sh + 0.06 * u, swing);
    ctx.fillStyle = i < 4 ? '#2f4bb0' : '#e2402b';
    skewed(x, Y(high), sw, sh, swing);
    ctx.save();
    ctx.translate(x + sw / 2 + swing * 0.55 * u, Y((low + high) / 2 - 0.1));
    ctx.rotate(-swing * 0.3);
    ctx.scale(1, 1.7);
    ctx.fillStyle = CREAM;
    ctx.font = `${u * w * 0.94}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(char, 0, 0);
    ctx.restore();
  });
}

// ---- 人物と演出 ----

/** 前に挑んだ自分たち。飛んでいる間は同じ動きをくり返し、倒れた所まで来たら座布団に座る。 */
function drawMates(p, low, high) {
  p.mates.forEach((mate, i) => {
    const lifted = p.helped.has(`座${i}`);
    const seat = mate.end;
    const seatX = Math.max(0.9, Math.min(COLS - 0.9, seat.x));
    const sitting = p.time >= mate.track.length;
    if (seat.y > low - 2 && seat.y < high + 1) {
      ctx.globalAlpha = lifted ? 0.4 : 1;
      local(seatX, seat.y + (lifted ? 0 : Math.sin(time * 3 + i) * 0.06), () => drawCushion(ctx, COATS[i]));
      ctx.globalAlpha = 1;
    }
    const at = sitting ? { ...seat, x: seatX, y: seat.y + 0.2, mode: 'ground', face: 1, vx: 0, vy: 0 } : mate.track[p.started ? p.time : 0];
    if (at.y < low - 2 || at.y > high) return;
    // 地上では横に並び、飛び出したら本当の位置に重なる
    const spread = p.started ? Math.max(0, 1 - p.time / 30) : 1;
    const x = at.x + [-0.9, 0.9, -1.7, 1.7][i] * spread;
    const face = at.mode === 'wall' ? -at.side : at.mode === 'air' && at.vx ? Math.sign(at.vx) : at.face;
    const name = !p.started || at.mode === 'ground' ? 'stand' : at.mode === 'wall' ? 'wall' : at.vy > -3 ? 'rise' : 'fall';
    ctx.globalAlpha = sitting || !p.started ? 1 : 0.72;
    local(x, p.started ? at.y : 0, () => drawRunner(ctx, blendPose(null, name, 1), { tail: [-0.36, 0.05], blink: (time + i) % 2.7 < 0.12, coat: COATS[i] }), face);
    ctx.globalAlpha = 1;
    const label = `${i + 1}`;
    ctx.font = `${0.42 * u}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(X(x), Y((p.started ? at.y : 0) + 1.65), 0.32 * u, 0, 7); ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.fillText(label, X(x), Y((p.started ? at.y : 0) + 1.65));
  });
}

/** おはやし出前の提灯と、たたく瞬間に閉じる輪。 */
function drawBeats(run, low, high) {
  run.notes.forEach((n, i) => {
    if (n.y < low - 1 || n.y > high || !i) return;
    local(n.edge + n.side * 0.42, n.y + 0.55, () => drawLantern(ctx, run.results[i]));
  });
  for (let i = run.next; run.alive && i < Math.min(run.notes.length, run.next + 2); i++) {
    const n = run.notes[i];
    const wait = n.time - run.time;
    if (wait > 0.9 || wait < -0.12) continue;
    const near = i === run.next;
    ctx.globalAlpha = near ? 1 : 0.45;
    const [x, y, r] = [X(n.x), Y(n.y + 0.55), (0.75 + Math.max(0, wait) * 2.6) * u];
    for (const [w, color] of [[0.2, INK], [0.1, near ? GOLD : CREAM]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w * u;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
    }
    ctx.globalAlpha = near ? 0.5 : 0.25;
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 0.07 * u;
    ctx.beginPath(); ctx.arc(x, y, 0.75 * u, 0, 7); ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawPlayer(p, elapsed, title) {
  if (!p.alive && p.cause === 'tsuyu') return;
  const name = !p.alive ? 'dead' : p.mode === 'ground' ? 'stand' : p.mode === 'wall' ? 'wall' : p.vy > -3 ? 'rise' : 'fall';
  pose = blendPose(pose, name, 1 - Math.exp(-elapsed * (name === 'rise' ? 38 : 28)));
  const face = p.mode === 'wall' ? -p.side : p.mode === 'air' && p.vx ? Math.sign(p.vx) : p.face;

  if ((p.combo > 1 || p.powers.N) && p.mode === 'air') trail.push([p.x, p.y + 0.5, time]);
  trail = trail.filter(([, , at]) => time - at < 0.28);
  for (let i = 1; i < trail.length; i++) {
    if (Math.abs(trail[i][0] - trail[i - 1][0]) > 1) continue;
    const k = 1 - (time - trail[i][2]) / 0.28;
    ctx.strokeStyle = p.powers.N ? '#6fd36a' : p.combo >= 10 ? '#ff6b4a' : p.combo >= 5 ? GOLD : CREAM;
    ctx.globalAlpha = 0.75 * k;
    ctx.lineWidth = 0.5 * k * u;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(X(trail[i - 1][0]), Y(trail[i - 1][1]));
    ctx.lineTo(X(trail[i][0]), Y(trail[i][1]));
    ctx.stroke();
  }
  ctx.globalAlpha = p.safe > 0 && p.alive && time % 0.16 < 0.07 ? 0.35 : 1;

  drawAura(p);
  const breath = p.mode === 'ground' ? Math.sin(time * 4) * 0.02 : 0;
  local(p.x, p.y, () => {
    if (!p.alive) ctx.rotate(-0.5);
    ctx.scale(1 + squash * 0.6, 1 - squash * 0.6 + breath);
    const tail = p.mode === 'air' ? [-0.42, -p.vy * 0.022] : p.mode === 'wall' ? [-0.16, 0.3] : [-0.3, -0.1 + Math.sin(time * 3) * 0.05];
    if (p.alive) drawStack(ctx, [pose.hand[0], pose.hand[1]], Math.max(p.trays, title ? 3 : 0), lean * face);
    drawRunner(ctx, pose, { tail, dead: !p.alive, blink: time % 3.1 < 0.12 });
  }, face);
  ctx.globalAlpha = 1;
}

/** 効いている薬味を、体のまわりに見せる。切れる前は点滅する。 */
function drawAura(p) {
  const shows = (type) => p.alive && p.powers[type] > 0 && (p.powers[type] > POWERS[type] * 0.2 || time % 0.2 < 0.12);
  local(p.x, p.y + 0.6, () => {
    if (shows('E')) {
      ctx.save();
      ctx.rotate(-time * 3);
      for (const [r, color] of [[1.18, '#f2a93b'], [1.02, '#ffe98a']]) {
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        for (let i = 0; i < 20; i++) ctx.lineTo(Math.cos((i / 20) * Math.PI * 2) * (i % 2 ? r : r * 0.82), Math.sin((i / 20) * Math.PI * 2) * (i % 2 ? r : r * 0.82));
        ctx.fill();
      }
      ctx.restore();
    }
    if (shows('M')) {
      ctx.strokeStyle = '#2b8a68';
      ctx.lineWidth = 0.09;
      for (let i = 0; i < 3; i++) {
        const k = 1 - ((time * 1.4 + i / 3) % 1);
        ctx.globalAlpha = 1 - k;
        ctx.beginPath(); ctx.arc(0, 0, 0.7 + k * 1.7, 0, 7); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (p.alive && p.powers.R) {
      for (const [w, h, color] of [[0.62, 3.4, '#ff5a36'], [0.42, 2.5, '#ffa52e'], [0.22, 1.6, '#fff0a0']]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-w, -0.4);
        ctx.quadraticCurveTo(-w * 0.9, -h * 0.6, Math.sin(time * 40) * 0.12, -h * (0.9 + Math.sin(time * 55) * 0.1));
        ctx.quadraticCurveTo(w * 0.9, -h * 0.6, w, -0.4);
        ctx.fill();
      }
    }
  });
}

function drawBits() {
  for (const b of bits) {
    const k = 1 - b.age / b.life;
    if (b.kind === 'ring') {
      ctx.strokeStyle = GOLD;
      ctx.globalAlpha = k;
      ctx.lineWidth = 0.14 * k * u;
      ctx.beginPath();
      ctx.ellipse(X(b.x), Y(b.y), (1.2 - k) * 0.7 * u, (1.2 - k) * 1.3 * u, 0, 0, 7);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (b.kind === 'fly') {
      local(b.x, b.y, () => drawTray(ctx, 0, 0, 0.9));
    } else if (b.kind === 'paper') {
      local(b.x, b.y, () => { ctx.rotate(b.turn); ctx.fillStyle = b.color; ctx.fillRect(-0.13, -0.08, 0.26, 0.16 * Math.abs(Math.cos(b.turn * 1.3)) + 0.03); });
    } else if (b.kind === 'tray') {
      local(b.x, b.y, () => { ctx.rotate(b.turn); drawTray(ctx, 0, 0, 0.8); });
    } else if (b.kind === 'feather') {
      local(b.x, b.y, () => { ctx.rotate(b.turn); ctx.fillStyle = '#4b4580'; ctx.beginPath(); ctx.ellipse(0, 0, 0.22 * k, 0.07, 0, 0, 7); ctx.fill(); });
    } else {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(X(b.x), Y(b.y), b.r * k * u, 0, 7);
      ctx.fill();
    }
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const o of pops) {
    const k = Math.min(1, o.age / 0.12);
    ctx.globalAlpha = Math.min(1, (0.7 - o.age) / 0.2);
    ctx.font = `${o.big * (1.5 - 0.5 * k) * u}px ${FONT}`;
    const [x, y] = [X(Math.max(0.6, Math.min(COLS - 0.6, o.x))), Y(o.y + 0.6 + o.age * 1.2)];
    ctx.lineWidth = 0.2 * u;
    ctx.strokeStyle = INK;
    ctx.strokeText(o.text, x, y);
    ctx.fillStyle = o.color ?? GOLD;
    ctx.fillText(o.text, x, y);
  }
  ctx.globalAlpha = 1;
}

/** せり上がってくる、そばつゆ。 */
function drawTsuyu(level, low) {
  if (level < low - 1 || level < -0.4) return;     // 道路より下にある間は見えない
  const wave = (x, k) => Math.sin(x * 1.3 + time * 2.4 + k) * 0.13 + Math.sin(x * 2.9 - time * 1.7 + k) * 0.06;
  const surface = (lift, k) => {
    ctx.beginPath();
    for (let x = 0; x <= COLS + 0.01; x += 0.25) ctx.lineTo(X(x), Y(level + lift + wave(x, k)));
    ctx.lineTo(X(COLS), height + u);
    ctx.lineTo(X(0), height + u);
    ctx.fill();
  };
  ctx.fillStyle = INK;
  surface(0.22, 0);
  ctx.fillStyle = '#e39a4a';
  surface(0.12, 0);
  const fill = ctx.createLinearGradient(0, Y(level), 0, Y(level - 7));
  fill.addColorStop(0, '#9c5420');
  fill.addColorStop(1, '#4a2212');
  ctx.fillStyle = fill;
  surface(-0.06, 0);
  // めん
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = i % 2 ? '#d8bb94' : '#c5a27a';
    ctx.lineWidth = 0.13 * u;
    ctx.beginPath();
    for (let x = 0.3; x <= COLS - 0.3; x += 0.2) ctx.lineTo(X(x), Y(level - 1.1 - i * 0.55 + Math.sin(x * 2 + i * 1.7 + time * 1.5) * 0.22));
    ctx.stroke();
  }
  // ねぎ・なると
  for (let i = 0; i < 7; i++) {
    const x = 0.5 + ((i * 1.37 + Math.sin(time * 0.5 + i) * 0.3) % (COLS - 1));
    const [sx, sy] = [X(x), Y(level + wave(x, 0) + 0.02)];
    const [r, naruto] = [i === 3 ? 0.42 : 0.2, i === 3];
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(sx, sy, (r + 0.06) * u, (r * 0.55 + 0.06) * u, 0, 0, 7); ctx.fill();
    ctx.fillStyle = naruto ? '#ffffff' : '#6fbf4b';
    ctx.beginPath(); ctx.ellipse(sx, sy, r * u, r * 0.55 * u, 0, 0, 7); ctx.fill();
    ctx.lineWidth = 0.07 * u;
    ctx.strokeStyle = naruto ? '#ff6f9f' : '#e9ffd6';
    ctx.beginPath(); ctx.ellipse(sx, sy, r * 0.5 * u, r * 0.26 * u, 0, 0, naruto ? 5 : 7); ctx.stroke();
  }
  // 湯気
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 6; i++) {
    const k = (time * 0.35 + i / 6) % 1;
    ctx.globalAlpha = 0.3 * Math.sin(k * Math.PI);
    ctx.beginPath();
    ctx.arc(X(0.4 + i * COLS / 6 + Math.sin(time + i) * 0.2), Y(level + 0.3 + k * 1.8), (0.25 + k * 0.4) * u, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** 画面の部品に薬味の絵を描く。 */
export function paintSpice(target, type) {
  const c = target.getContext('2d');
  c.setTransform(target.width / 1.16, 0, 0, -target.height / 1.16, target.width / 2, target.height / 2);
  c.clearRect(-1, -1, 2, 2);
  drawSpice(c, type);
}
