import { Course, FLOOR_ROWS } from './course.js';
import { MAX_TRAYS, PORTION, POWERS, Player, STEP, floorAt } from './core.js';
import { QUESTS, isOpen, starsOf } from './quests.js';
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
const HOW = {
  climb: '壁についたらタップで蹴る。長く押すと高くとぶ',
  spice: '飛んでいる途中で薬味をとると、パワーアップ！',
};
const SPICES = {
  R: { name: '七味ロケット！', effect: 'なんでも突き抜けて急上昇', color: '#ff5a36' },
  E: { name: 'えび天！', effect: '無敵。トゲもカラスも体当たり', color: '#ffc531' },
  N: { name: 'ねぎ！', effect: '空中でもタップで蹴れる', color: '#49bf5c' },
  M: { name: 'のり！', effect: 'せいろが吸いつく', color: '#2b8a68' },
};
const SPICE_RUSH = 1.35;           // 薬味モードは、つゆが速い
const FREEZE = 0.07;               // 踏んだときや身代わりのとき、一瞬だけ止める長さ（秒）

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

let screen = 'title';              // title | orders | play | dying | paused | result
let mode = records.mode();         // climb（ひたすら） | spice（薬味） | quest（注文帳）
let quest = null;                  // mode が quest のとき、QUESTS の1つ
let player, course, before;
let pressed = false, held = false;
let clock = 0, last = 0, freeze = 0, shownAt = 0;
let zone = 0;

function show(name) {
  screen = name;
  stage.dataset.screen = name;
  shownAt = performance.now();
}

const goalRow = () => (quest.floor - 1) * FLOOR_ROWS;
const seconds = (time) => `${time.toFixed(1)}秒`;

function newRun() {
  if (mode === 'quest') {
    course = new Course(quest.seed, quest.course);
    player = new Player(course, { rush: quest.rush, goal: goalRow() });
  } else {
    course = new Course(Math.floor(Math.random() * 2 ** 32), { items: mode === 'spice' });
    player = new Player(course, { rush: mode === 'spice' ? SPICE_RUSH : 1 });
  }
  before = { x: player.x, y: player.y, tsuyu: player.tsuyu };
  pressed = held = false;
  clock = freeze = zone = 0;
  $('tip').classList.remove('on');
  view.reset();
}

function toTitle() {
  if (mode === 'quest') mode = records.mode();
  quest = null;
  newRun();
  for (const id of ['climb', 'spice']) $(id).setAttribute('aria-pressed', id === mode);
  $('how').textContent = HOW[mode];
  $('best').textContent = records.best(mode) ? `自己ベスト ${floorAt(records.best(mode))}階` : '';
  show('title');
}

/** 地上に立った状態から。次のタップで飛び出す。 */
function ready() {
  newRun();
  sound.startMusic();
  show('play');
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
  if (event.stomp || event.smash) sound.stomp();
  if (event.stomp) freeze = FREEZE;
  if (event.spare) {
    sound.spare();
    banner(`せいろ${PORTION}枚！`, '身代わりが1つ増えた');
  }
  if (event.item) {
    const { name, effect } = SPICES[event.item.type];
    if (event.item.type === 'R') sound.rocket();
    else sound.spice();
    banner(name, effect);
  }
  if (event.hurt) {
    sound.hurt();
    navigator.vibrate?.(40);
    freeze = FREEZE;
    banner('身代わり！');
  }
  if (event.dead) die();
  if (event.goal) arrive();
  const now = zoneAt(floorAt(player.y));
  if (now > zone) {
    zone = now;
    if (!event.goal) banner(ZONES[(zone + course.scenery) % ZONES.length].name);
  }
}

function die() {
  sound.over();
  navigator.vibrate?.(80);
  freeze = 0.12;
  show('dying');
  $('tip').classList.remove('on');
  setTimeout(() => {
    if (quest) showMissed();
    else showHeight();
  }, 900);
}

function arrive() {
  sound.goal();
  banner('お届け！');
  show('dying');
  setTimeout(showDelivered, 1500);
}

// ---- 結果の伝票 ----

/** lines: [[左, 右, 星があるか（星の行だけ）]] / main・home: ボタンの [文字, 押したときの動き] / retry: 「もう一度」を別に出すか */
function showSlip({ title, big, record, lines, main, home, retry = false }) {
  $('slip-title').textContent = title;
  $('reached').textContent = big;
  $('record').textContent = record;
  $('lines').replaceChildren(...lines.map(([left, right, star]) => el('div', { className: star === false ? 'off' : '' },
    el('dt', {}, ...(star === undefined ? [] : [el('i', { textContent: star ? '★' : '☆' })]), left),
    el('dd', { textContent: right }))));
  $('again').textContent = main[0];
  $('again').onclick = guard(main[1]);
  $('home').textContent = home[0];
  $('home').onclick = guard(home[1]);
  $('retry').hidden = !retry;
  show('result');
}
$('retry').onclick = guard(ready);

/** 倒れた瞬間の連打で、結果を飛ばさないようにする。 */
function guard(action) {
  return (e) => {
    e?.currentTarget?.blur?.();
    if (performance.now() - shownAt < 350) return;
    sound.button();
    action();
  };
}

function showHeight() {
  const isBest = records.add(mode, player.best);
  showSlip({
    title: CAUSES[player.cause],
    big: `${player.floor}階`,
    record: isBest && player.floor > 1 ? '自己ベスト更新！' : `自己ベスト ${floorAt(records.best(mode))}階`,
    lines: [
      ['壁を蹴った回数', `${player.kicks}回`],
      ['最大ジャスト連続', `${player.topCombo}回`],
      mode === 'spice' ? ['とった薬味', `${player.spices}個`] : ['残ったせいろ', `${player.trays}枚`],
    ],
    main: ['もう一度', ready],
    home: ['タイトルへ', toTitle],
  });
}

const starLines = (stars, time) => [
  [`${quest.who}に届ける`, '', stars[0]],
  [`${quest.par}秒以内`, time ? seconds(time) : '', stars[1]],
  [quest.extraText, '', stars[2]],
];

function showMissed() {
  showSlip({
    title: CAUSES[player.cause],
    big: `あと${quest.floor - player.floor}階`,
    record: `${quest.who}が待っています`,
    lines: starLines(records.quest(quest.id)?.stars ?? [false, false, false]),
    main: ['もう一度', ready],
    home: ['注文帳へ', openBook],
  });
}

function showDelivered() {
  const time = player.time * STEP;
  const stars = starsOf(quest, player, time);
  const fastest = records.deliver(quest.id, time, stars);
  const next = QUESTS[QUESTS.indexOf(quest) + 1];
  showSlip({
    title: `${quest.who}に届けました`,
    big: seconds(time),
    record: fastest ? '最速記録！' : `最速 ${seconds(records.quest(quest.id).time)}`,
    lines: starLines(stars, time),
    main: next ? ['次の注文へ', () => take(next)] : ['もう一度', ready],
    home: ['注文帳へ', openBook],
    retry: !!next,
  });
}

// ---- 注文帳 ----

function openBook() {
  const delivered = records.delivered();
  const won = QUESTS.flatMap((q) => records.quest(q.id)?.stars ?? []).filter(Boolean).length;
  $('stars').textContent = `お届け ${delivered}/${QUESTS.length}件　星 ${won}/${QUESTS.length * 3}`;
  $('list').replaceChildren(...QUESTS.map((q, i) => {
    const done = records.quest(q.id);
    if (!isOpen(i, delivered)) {
      return el('button', { disabled: true }, el('strong', { textContent: `${i + 1}. ？？？` }), el('span'), el('small', { textContent: '注文をもう少し届けると開きます' }));
    }
    const stars = el('span', { textContent: (done?.stars ?? [0, 0, 0]).map((s) => (s ? '★' : '☆')).join('') });
    stars.setAttribute('aria-label', `星${(done?.stars ?? []).filter(Boolean).length}つ`);
    return el('button', { onclick: () => { sound.button(); take(q); } },
      el('strong', { textContent: `${i + 1}. ${q.name}` }), stars,
      el('small', { textContent: `${q.floor}階の${q.who}` }), el('small', { textContent: done ? seconds(done.time) : '' }));
  }));
  show('orders');
}

function take(next) {
  mode = 'quest';
  quest = next;
  ready();
}

// ---- 画面の表示 ----

let showing;
function banner(text, small = '') {
  $('banner').replaceChildren(text, ...(small ? [el('small', { textContent: small })] : []));
  showing?.cancel();
  showing = $('banner').animate([{ opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1, offset: 0.12 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], 1500);
}

/** 注文の条件と、はじめの数回だけの操作の説明。 */
function coach() {
  const p = player;
  let text = '';
  if (quest) text = p.started ? '' : `${quest.floor}階の${quest.who}まで\n★ ${quest.par}秒以内\n★ ${quest.extraText}`;
  else if (records.best('climb') > 40 || records.best('spice') > 40 || p.floor > 7) text = '';
  else if (p.kicks < 2 && p.mode === 'wall') text = 'いま！ タップで壁を蹴る';
  else if (p.kicks >= 2 && p.kicks < 6) text = '長く押すと、高くとぶ';
  else if (p.kicks >= 6 && p.kicks < 10) text = '壁についた瞬間に蹴ると「ジャスト」';
  if (text) $('tip').textContent = text;
  $('tip').classList.toggle('on', !!text);
}

const bars = Object.fromEntries(Object.keys(SPICES).map((type) => {
  const icon = el('canvas', { width: 90, height: 90 });
  view.paintSpice(icon, type);
  const bar = el('div', {}, icon, el('span'));
  bar.style.setProperty('--dot', SPICES[type].color);
  return [type, bar];
}));
$('powers').append(...Object.values(bars));

function drawHud() {
  $('hud').classList.toggle('off', !player.started);
  $('floor').textContent = `${player.floor}階`;
  $('order').textContent = quest ? `${quest.floor}階まで　${seconds(player.time * STEP)}` : '';
  const spare = Math.floor(player.trays / PORTION);
  $('count').textContent = player.trays === MAX_TRAYS ? '満杯' : `${player.trays % PORTION}/${PORTION}`;
  $('spare').textContent = spare ? `身代わり×${spare}` : '';
  for (const [type, bar] of Object.entries(bars)) {
    bar.style.display = player.powers[type] ? '' : 'none';
    bar.style.setProperty('--left', player.powers[type] / POWERS[type]);
  }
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
  view.draw(shown, {
    course, elapsed,
    best: quest ? 0 : records.best(mode),
    title: screen === 'title',
    goal: quest && { y: goalRow(), floor: quest.floor, who: quest.who },
  });
  drawHud();
  requestAnimationFrame(frame);
}

// ---- 入力 ----

function press() {
  sound.unlock();
  held = true;
  if (screen === 'title') {
    show('play');
    sound.startMusic();
    pressed = true;
  } else if (screen === 'play') pressed = true;
  else if (screen === 'paused') show('play');
}

const onPart = (e) => e.target.closest?.('button, .orders .slip');
let finger = null;                 // 最後に触れた指。両手で交互にたたいても、新しいほうを見る
stage.addEventListener('pointerdown', (e) => {
  if (onPart(e) || e.button > 0) return;
  finger = e.pointerId;
  press();
});
for (const type of ['pointerup', 'pointercancel']) {
  window.addEventListener(type, (e) => { if (e.pointerId === finger) held = false; });
}
const KEYS = ['Space', 'ArrowUp', 'Enter', 'KeyZ'];
document.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    if (screen === 'play') pause();
    else if (screen === 'orders') toTitle();
    return;
  }
  if (!KEYS.includes(e.code) || onPart(e)) return;
  e.preventDefault();
  if (e.repeat) return;
  if (screen === 'result') $('again').onclick();
  else press();
});
document.addEventListener('keyup', (e) => { if (KEYS.includes(e.code)) held = false; });
// iOS の長押し選択とダブルタップ拡大を止める
stage.addEventListener('touchstart', (e) => { if (!onPart(e)) e.preventDefault(); }, { passive: false });
stage.addEventListener('contextmenu', (e) => e.preventDefault());

function pause() {
  held = false;
  if (screen === 'play') show('paused');
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('blur', pause);

const onTap = (id, action) => $(id).addEventListener('click', (e) => { e.currentTarget.blur(); sound.button(); action(); });
for (const id of ['climb', 'spice']) {
  onTap(id, () => {
    mode = id;
    records.setMode(id);
    toTitle();
  });
}
onTap('book', openBook);
onTap('close', toTitle);
onTap('pause', pause);
onTap('quit', () => (quest ? openBook() : toTitle()));
onTap('sound', () => {
  records.setSound(!records.soundOn());
  applySound();
});
function applySound() {
  sound.enable(records.soundOn());
  $('sound').setAttribute('aria-pressed', records.soundOn());
}

applySound();
toTitle();
requestAnimationFrame((now) => { last = now; frame(now); });
