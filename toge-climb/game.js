import { Course, Player, STEP, GRAVITY, WIDTH, RADIUS, SLOT, SPIKE, FLOOR, ZONE, formatHeight } from './core.js';
import * as sound from './sound.js';
import * as records from './records.js';

const TITLE = 'TOGE CLIMB';
const BALL = '#ff00ff';
const UNIT = RADIUS;               // 画面上の 1u = ボールの半径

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

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const canvas = $('view');
const ctx = canvas.getContext('2d');

let screen = 'title';              // title | play | dying | result | paused
let course, player, before;
let shards = [];
let colors = ZONES[0].map((c) => [...c]);
let tap = false;
let clock = 0;                     // まだ物理に渡していない時間
let last = 0;
let u = 10, width = 0, height = 0, line = 0;

function show(name) {
  screen = name;
  stage.dataset.screen = name;
}

function reset() {
  course = new Course((Math.random() * 2 ** 32) >>> 0);
  player = new Player(course);
  before = { ...player };
  shards = [];
  colors = ZONES[0].map((c) => [...c]);
  tap = false;
  clock = 0;
}

function start() {
  show('play');
  tap = true;
}

function die() {
  show('dying');
  sound.crash();
  navigator.vibrate?.(60);
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2;
    const speed = 3.4 + Math.random() * 0.8;
    shards.push({
      x: player.x + Math.cos(angle) * RADIUS * 0.6, y: player.y + Math.sin(angle) * RADIUS * 0.6,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      size: RADIUS * (0.25 + Math.random() * 0.4), turn: Math.random() * 6, spin: (Math.random() - 0.5) * 20,
    });
  }
  const height = player.best;
  setTimeout(() => $('fade').classList.add('on'), 950);
  setTimeout(() => showResult(height), 1230);
}

function showResult(height) {
  const isBest = records.add(height);
  $('final').textContent = formatHeight(height);
  $('best-label').textContent = isBest ? 'NEW BEST' : 'BEST';
  $('best').textContent = formatHeight(records.best());
  reset();
  show('result');
  $('fade').classList.remove('on');
}

function toTitle() {
  sound.bell();
  reset();
  show('title');
}

// ---- 進行 ----

function frame(now) {
  const elapsed = Math.min((now - last) / 1000, 0.05);   // 処理落ち時に一気に進めない
  last = now;

  if (screen === 'play') {
    clock += elapsed;
    while (clock >= STEP && screen === 'play') {
      clock -= STEP;
      before = { ...player };
      const event = player.step(tap);
      tap = false;
      if (event.jump) sound.jump();
      if (event.bounce) sound.bounce();
      if (event.dead) die();
    }
  } else if (screen === 'dying') {
    for (const s of shards) {
      s.vy -= GRAVITY * elapsed;
      s.x += s.vx * elapsed;
      s.y += s.vy * elapsed;
      s.turn += s.spin * elapsed;
    }
  }

  const target = ZONES[Math.floor(player.best / ZONE) % ZONES.length];
  const blend = screen === 'paused' ? 0 : 1 - Math.exp(-elapsed * 8);
  colors.forEach((c, i) => c.forEach((v, j) => { c[j] = v + (target[i][j] - v) * blend; }));

  draw();
  requestAnimationFrame(frame);
}

// ---- 描画 ----

const css = (c) => `rgb(${c.map(Math.round).join()})`;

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

function draw() {
  const t = screen === 'play' || screen === 'paused' ? clock / STEP : 1;
  const mix = (key) => before[key] + (player[key] - before[key]) * t;
  const camera = mix('camera');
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

  ctx.fillStyle = BALL;
  if (screen === 'dying') {
    for (const s of shards) {
      ctx.save();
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
  } else if (screen !== 'result') {
    ctx.beginPath();
    ctx.arc(sx(mix('x')), sy(mix('y')), u, 0, Math.PI * 2);
    ctx.fill();
  }

  $('score').textContent = formatHeight(player.best);
}

// ---- 入力 ----

function touch() {
  sound.unlock();
  if ($('panel').open) return;
  if (screen === 'title') start();
  else if (screen === 'play') tap = true;
  else if (screen === 'paused') show('play');
}

stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button, dialog') || e.button > 0) return;
  touch();
});
document.addEventListener('keydown', (e) => {
  if (e.repeat || !['Space', 'ArrowUp', 'Enter'].includes(e.code)) return;
  if (e.target.closest?.('button, dialog')) return;
  e.preventDefault();
  if (screen === 'result') toTitle();
  else touch();
});
// iOS の長押し選択とダブルタップ拡大を止める
stage.addEventListener('touchstart', (e) => {
  if (!e.target.closest('button, dialog')) e.preventDefault();
}, { passive: false });
stage.addEventListener('contextmenu', (e) => e.preventDefault());

document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'play') show('paused');
});

$('again').addEventListener('click', (e) => { e.currentTarget.blur(); toTitle(); });

$('sound').addEventListener('click', (e) => {
  records.setSound(!records.soundOn());
  applySound();
  sound.bell();
  e.currentTarget.blur();
});
function applySound() {
  sound.enable(records.soundOn());
  $('sound').setAttribute('aria-pressed', records.soundOn());
}

$('info').addEventListener('click', () => {
  openPanel('遊び方', [
    '画面のどこでもタップすると、ボールが跳ねます。',
    'ボールは左右の壁で自動的に跳ね返ります。トゲに触れるとおしまいです。',
    '10m登るごとに景色の色が変わります。',
  ].map((text) => Object.assign(document.createElement('p'), { textContent: text })));
});

$('ranking').addEventListener('click', () => {
  const list = document.createElement('ol');
  records.top().forEach((r, i) => {
    const row = document.createElement('li');
    const date = new Date(r.at);
    for (const text of [i + 1, formatHeight(r.height), `${date.getMonth() + 1}/${date.getDate()}`]) {
      row.append(Object.assign(document.createElement('span'), { textContent: text }));
    }
    list.append(row);
  });
  openPanel('この端末のランキング', [list]);
});

function openPanel(title, nodes) {
  sound.bell();
  $('panel-title').textContent = title;
  $('panel-body').replaceChildren(...nodes);
  $('panel').showModal();
}
$('close').addEventListener('click', () => { sound.bell(); $('panel').close(); });

$('share').addEventListener('click', async () => {
  const text = `${TITLE} で ${$('final').textContent} 登りました！`;
  try {
    await navigator.share({ text });
    return;
  } catch (error) {
    if (error.name === 'AbortError') return;   // 共有シートを閉じただけ
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('スコアをコピーしました');
  } catch {
    toast('この画面では共有できません');
  }
});

let toastTimer;
function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), 1800);
}

// ---- 起動 ----

new ResizeObserver(resize).observe(stage);
resize();
applySound();
reset();
requestAnimationFrame((now) => { last = now; frame(now); });
navigator.serviceWorker?.register('sw.js').catch(() => {});   // オフライン用。使えない環境では何もしない
