import { Course } from './course.js';
import { PORTION, Player, STEP, floorAt } from './core.js';
import { ZONES, zoneAt } from './zones.js';
import * as view from './view.js';
import * as sound from './sound.js';
import * as records from './records.js';

const CAUSES = {
  spike: '鳥よけのトゲにささった',
  crow: 'カラスにやられた',
  steam: '換気扇の湯気でやけどした',
  tsuyu: 'そばつゆにのまれた',
};
const FREEZE = 0.07;               // 踏んだときや身代わりのとき、一瞬だけ止める長さ（秒）

const $ = (id) => document.getElementById(id);
const stage = $('stage');

let screen = 'title';              // title | play | dying | paused | result
let player, course, before;
let pressed = false, held = false;
let clock = 0, last = 0, freeze = 0, shownAt = 0;
let zone = 0;

function show(name) {
  screen = name;
  stage.dataset.screen = name;
  shownAt = performance.now();
}

function newRun() {
  course = new Course(Math.floor(Math.random() * 2 ** 32));
  player = new Player(course);
  before = { x: player.x, y: player.y, tsuyu: player.tsuyu };
  pressed = held = false;
  clock = freeze = zone = 0;
  $('tip').classList.remove('on');
  view.reset();
}

function toTitle() {
  newRun();
  $('best').textContent = records.best() ? `自己ベスト ${floorAt(records.best())}階` : '';
  show('title');
}

function start() {
  show('play');
  sound.startMusic();
  pressed = true;
}

// ---- 進行 ----

function advance() {
  before = { x: player.x, y: player.y, tsuyu: player.tsuyu };
  const event = player.step(pressed, held);
  pressed = false;
  view.onEvent(event, player);
  if (event.kick) sound.kick(player.combo);
  if (event.touch) sound.touch();
  if (event.tray) sound.tray();
  if (event.line) sound.spring();
  if (event.stomp) { sound.stomp(); freeze = FREEZE; }
  if (event.hurt) {
    sound.hurt();
    navigator.vibrate?.(40);
    freeze = FREEZE;
    banner('身代わり！');
  }
  if (event.dead) die();
  const now = zoneAt(floorAt(player.y));
  if (now > zone) {
    zone = now;
    banner(ZONES[zone % ZONES.length].name);
  }
}

function die() {
  sound.over();
  navigator.vibrate?.(80);
  freeze = 0.12;
  show('dying');
  $('tip').classList.remove('on');
  setTimeout(() => {
    const earlier = records.best();
    const isBest = records.add(player.best);
    $('slip-title').textContent = CAUSES[player.cause];
    $('reached').textContent = `${player.floor}階`;
    $('record').textContent = isBest && player.floor > 1 ? '自己ベスト更新！' : `自己ベスト ${floorAt(Math.max(earlier, player.best))}階`;
    $('kicks').textContent = `${player.kicks}回`;
    $('combo').textContent = `${player.topCombo}回`;
    $('left').textContent = `${player.trays}枚`;
    show('result');
  }, 900);
}

let showing;
function banner(text) {
  $('banner').textContent = text;
  showing?.cancel();
  showing = $('banner').animate([{ opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1, offset: 0.12 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], 1500);
}

/** はじめの数回だけ、操作を教える。 */
function coach() {
  const p = player;
  const text = records.best() > 40 || p.floor > 7 ? ''
    : p.kicks < 2 && p.mode === 'wall' ? 'いま！ タップで壁を蹴る'
    : p.kicks >= 2 && p.kicks < 6 ? '長く押すと、高くとぶ'
    : p.kicks >= 6 && p.kicks < 10 ? '壁についた瞬間に蹴ると「ジャスト」' : '';
  if (text) $('tip').textContent = text;
  $('tip').classList.toggle('on', !!text);
}

function frame(now) {
  let elapsed = Math.min((now - last) / 1000, 0.05);   // 処理落ち時に一気に進めない
  last = now;
  if (screen === 'paused') elapsed = 0;
  if (freeze > 0) {
    freeze -= elapsed;
    elapsed = 0;
  }
  if (screen === 'play') {
    clock += elapsed;
    while (clock >= STEP && screen === 'play' && freeze <= 0) {
      clock -= STEP;
      advance();
    }
    coach();
    sound.playMusic(player.floor);
  }
  const t = screen === 'play' ? clock / STEP : 1;
  const shown = Object.create(player, Object.fromEntries(['x', 'y', 'tsuyu'].map((k) =>
    [k, { value: before[k] + (player[k] - before[k]) * t }])));
  view.draw(shown, { course, elapsed, best: records.best(), title: screen === 'title' });

  $('floor').textContent = `${player.floor}階`;
  $('count').textContent = player.trays;
  const spare = Math.floor(player.trays / PORTION);
  if (spare) $('trays').dataset.ready = spare;
  else delete $('trays').dataset.ready;
  requestAnimationFrame(frame);
}

// ---- 入力 ----

function press() {
  sound.unlock();
  held = true;
  if (screen === 'title') start();
  else if (screen === 'play') pressed = true;
  else if (screen === 'paused') show('play');
}

let finger = null;                 // 最後に触れた指。両手で交互にたたいても、新しいほうを見る
stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button') || e.button > 0) return;
  finger = e.pointerId;
  press();
});
for (const type of ['pointerup', 'pointercancel']) {
  window.addEventListener(type, (e) => { if (e.pointerId === finger) held = false; });
}
const KEYS = ['Space', 'ArrowUp', 'Enter', 'KeyZ'];
document.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && screen === 'play') return show('paused');
  if (!KEYS.includes(e.code) || e.target.closest?.('button')) return;
  e.preventDefault();
  if (e.repeat) return;
  if (screen === 'result') again();
  else press();
});
document.addEventListener('keyup', (e) => { if (KEYS.includes(e.code)) held = false; });
// iOS の長押し選択とダブルタップ拡大を止める
stage.addEventListener('touchstart', (e) => { if (!e.target.closest('button')) e.preventDefault(); }, { passive: false });
stage.addEventListener('contextmenu', (e) => e.preventDefault());

function pause() {
  held = false;
  if (screen === 'play') show('paused');
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('blur', pause);

function again() {
  if (performance.now() - shownAt < 350) return;       // 倒れた瞬間の連打で飛ばさない
  sound.button();
  newRun();
  sound.startMusic();
  show('play');                    // 地上に立った状態から。次のタップで飛び出す
}
$('again').addEventListener('click', (e) => { e.currentTarget.blur(); again(); });

$('sound').addEventListener('click', (e) => {
  records.setSound(!records.soundOn());
  applySound();
  sound.button();
  e.currentTarget.blur();
});
function applySound() {
  sound.enable(records.soundOn());
  $('sound').setAttribute('aria-pressed', records.soundOn());
}

applySound();
toTitle();
requestAnimationFrame((now) => { last = now; frame(now); });
