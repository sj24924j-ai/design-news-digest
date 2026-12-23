import { Course, Player, STEP, formatHeight } from './core.js';
import { Rival, fromCode, toCode } from './replay.js';
import { Match, LIMIT, MAX_TAPS } from './online.js';
import { newCode, readCode } from '../shared/room.js';
import * as view from './view.js';
import * as sound from './sound.js';
import * as records from './records.js';

const TITLE = 'TOGE CLIMB';
const RIVAL_COLORS = ['#00e5ff', '#ffd400', '#ff8a00', '#b9a2ff'];
const DELAY = 30;                  // オンラインの相手は0.25秒遅らせて再生し、通信の揺れを隠す
const WIN_MARGIN = 0.1;            // オンラインで最後の1人が、この差（m）をつけたら決着
const SEND_EVERY = 12;             // オンラインで、タップがなくても記録を送る間隔（刻み）

const $ = (id) => document.getElementById(id);
const stage = $('stage');

// title | countdown | play | dying | waiting | result | paused
let screen = 'title';
let ghost = null;                  // ゴースト対戦中ならその記録
let room = null;                   // オンラインの部屋に入っていればその Match
let run;                           // 今のプレイ
let tap = false;
let clock = 0;                     // まだ物理に渡していない時間
let last = 0;
let lastReplay = null;             // 共有ボタンで送る記録

function show(name) {
  screen = name;
  stage.dataset.screen = name;
}

/** rivals: [{ name, taps, known, over, peer, height }] */
function newRun({ seed = Math.floor(Math.random() * 2 ** 32), rivals = [], online = false } = {}) {
  const course = new Course(seed);
  const player = new Player(course);
  run = {
    seed, course, player, online,
    before: { ...player },
    taps: [],
    step: 0,                       // 自分が進めた刻み
    time: 0,                       // 試合が始まってからの刻み（自分が終わっても進む）
    over: false,
    camera: 0,
    rivals: rivals.map((r, i) => {
      const color = RIVAL_COLORS[i % RIVAL_COLORS.length];
      return Object.assign(new Rival(course, { ...r, color }), { peer: r.peer, goal: r.height });
    }),
  };
  view.clear();
  tap = false;
  clock = 0;
  stage.dataset.mode = online ? 'online' : ghost ? 'ghost' : 'solo';
  $('rivals').replaceChildren(...run.rivals.map((r) => {
    const row = document.createElement('span');
    row.style.setProperty('--dot', r.color);
    return row;
  }));
}

/** タイトル画面。ゴースト対戦を選んでいれば、その相手と同じコースを用意する。 */
function toTitle() {
  newRun(ghost ? { seed: ghost.seed, rivals: [{ ...ghost, known: ghost.end, over: true }] } : {});
  $('versus').textContent = ghost ? `VS ${ghost.name}\n${formatHeight(ghost.height)}` : '';
  show('title');
}

function start() {
  hideToast();
  show('play');
  tap = true;
}

// ---- 進行 ----

function advance() {
  run.time++;
  if (screen === 'play') {
    const p = run.player;
    if (tap && run.online && run.taps.length >= MAX_TAPS) tap = false;
    if (tap) run.taps.push(run.step);
    run.before = { ...p };
    const event = p.step(tap);
    run.step++;
    if (event.jump) sound.jump();
    if (event.bounce) sound.bounce();
    if (event.dead) die();
    else if (run.online && (run.step >= LIMIT || hasWon())) finish();
    if (run.online && !run.over && (tap || run.step % SEND_EVERY === 0)) room?.sendTape(run.taps, run.step, false);
    tap = false;
  }
  for (const r of run.rivals) {
    if (!r.player.alive) continue;
    if (run.online) r.advance(run.time - DELAY, r.over || run.over ? 8 : 2);
    else r.advance(run.time);
    if (!r.player.alive) view.explode(r.player, r.color);
  }
}

/** ほかの全員が終わっていて、自分がその全員をはっきり追い越した。 */
const hasWon = () => run.rivals.every((r) => r.done && r.player.best + WIN_MARGIN < run.player.best);

function die() {
  show('dying');
  sound.crash();
  navigator.vibrate?.(60);
  view.explode(run.player, view.BALL);
  settle();
  if (!run.online) setTimeout(fadeToResult, 950);
  else setTimeout(() => screen === 'dying' && show('waiting'), 950);
}

/** オンラインで、生き残ったまま試合を終える（時間切れ・勝ち確定・画面を離れた）。 */
function finish() {
  settle();
  show('waiting');
}

function settle() {
  run.over = true;
  if (run.online) room?.sendTape(run.taps, run.step, true);
}

function fadeToResult() {
  if (run.ending) return;
  run.ending = true;
  $('fade').classList.add('on');
  setTimeout(() => {
    showResult();
    $('fade').classList.remove('on');
  }, 280);
}

function showResult() {
  const height = run.player.best;
  const isBest = records.add(height, { seed: run.seed, taps: run.taps, end: run.step });
  lastReplay = { ...records.lastReplay() };
  const others = run.rivals.map((r) => ({ name: r.name, height: r.goal ?? r.player.best }));
  const top = Math.max(...others.map((o) => o.height));

  $('final').textContent = formatHeight(height);
  $('verdict').textContent = !others.length ? '' : height > top ? 'WIN' : height < top ? 'LOSE' : 'DRAW';
  const bestLine = `${isBest ? 'NEW BEST' : 'BEST'}\n${formatHeight(records.best())}`;
  if (run.online) {
    $('best').textContent = [{ name: 'あなた', height }, ...others]
      .sort((a, b) => b.height - a.height)
      .map((o, i, all) => `${all.findIndex((x) => x.height === o.height) + 1}  ${o.name}  ${formatHeight(o.height)}`)
      .join('\n');
  } else if (ghost) {
    $('best').textContent = `VS ${ghost.name}\n${formatHeight(ghost.height)}`;
  } else {
    $('best').textContent = bestLine;
  }
  newRun();
  show('result');
}

let countdown = 0;
function startMatch({ seed, rivals }) {
  ghost = null;
  $('lobby').close();
  newRun({ seed, rivals, online: true });
  countdown = 3;
  $('count').textContent = '3';
  $('fade').classList.remove('on');
  show('countdown');
}

function frame(now) {
  const elapsed = Math.min((now - last) / 1000, 0.05);   // 処理落ち時に一気に進めない
  last = now;

  if (screen === 'countdown') {
    const before = Math.ceil(countdown);
    countdown -= elapsed / 0.8;
    if (countdown <= 0) start();
    else if (Math.ceil(countdown) !== before) {
      $('count').textContent = Math.ceil(countdown);
      sound.bell();
    }
  }
  if (run.online) {
    for (const r of run.rivals) {
      if (room) room.receive(r.peer, r);
      else r.over = true;          // 接続が切れた。届いた分までの記録で確定
    }
  }
  if (['play', 'dying', 'waiting'].includes(screen)) {
    clock += elapsed;
    while (clock >= STEP) {
      clock -= STEP;
      advance();
    }
    if (screen === 'waiting' && run.rivals.every((r) => r.done)) fadeToResult();
  }
  render(elapsed);
  requestAnimationFrame(frame);
}

function render(elapsed) {
  const t = clock / STEP;
  const mix = (o, key) => o.before[key] + (o.player[key] - o.before[key]) * t;

  // 自分が終わったあとは、まだ登っている相手を映す
  const leader = screen === 'waiting'
    && run.rivals.filter((r) => !r.done).sort((a, b) => b.player.y - a.player.y)[0];
  const target = mix(leader || run, 'camera');
  run.camera = screen === 'waiting' ? run.camera + (target - run.camera) * Math.min(1, elapsed * 8) : target;

  const balls = run.rivals.filter((r) => r.player.alive)
    .map((r) => ({ x: mix(r, 'x'), y: mix(r, 'y'), color: r.color, faded: true }));
  const showsMe = run.player.alive && screen !== 'result';
  if (showsMe) balls.push({ x: mix(run, 'x'), y: mix(run, 'y'), color: view.BALL });
  const marks = run.rivals.filter((r) => r.goal || r.done)
    .map((r) => ({ y: r.goal ?? r.player.best, color: r.color }));

  if (screen !== 'paused') view.animate(elapsed, (leader || run).player.best);
  view.draw({ course: run.course, camera: run.camera, balls, marks });

  $('score').textContent = formatHeight(run.player.best);
  run.rivals.forEach((r, i) => {
    $('rivals').children[i].textContent = `${r.name} ${formatHeight(r.player.best)}`;
  });
  if (run.online) $('timer').textContent = Math.max(0, Math.ceil((LIMIT - run.time) * STEP));
}

// ---- 入力 ----

function touch() {
  sound.unlock();
  if (document.querySelector('dialog[open]')) return;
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
  if (screen === 'result') again();
  else touch();
});
// iOS の長押し選択とダブルタップ拡大を止める
stage.addEventListener('touchstart', (e) => {
  if (!e.target.closest('button, dialog')) e.preventDefault();
}, { passive: false });
stage.addEventListener('contextmenu', (e) => {
  if (!e.target.closest('input')) e.preventDefault();
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (run.online && ['play', 'countdown'].includes(screen)) finish();   // 対戦は止められないので、そこまでの記録で確定
  else if (screen === 'play') show('paused');
});

function again() {
  sound.bell();
  if (room) {
    toTitle();
    openLobby();
    room.setReady(true);
  } else {
    toTitle();
  }
}
$('again').addEventListener('click', (e) => { e.currentTarget.blur(); again(); });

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

// ---- パネル ----

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

function openPanel(title, nodes) {
  sound.bell();
  $('panel-title').textContent = title;
  $('panel-body').replaceChildren(...nodes);
  if (!$('panel').open) $('panel').showModal();
}
$('close').addEventListener('click', () => { sound.bell(); $('panel').close(); });

$('info').addEventListener('click', () => {
  openPanel('遊び方', [
    '画面のどこでもタップすると、ボールが跳ねます。',
    'ボールは左右の壁で自動的に跳ね返ります。トゲに触れるとおしまいです。',
    'GHOST：過去のプレイと同じコースで競争します。結果画面の共有ボタンで、友達に自分のゴーストを送れます。',
    'ONLINE：招待リンクを送った友達と60秒の対戦。落ちた高さ、または時間切れの高さで勝敗が決まります。',
  ].map((text) => el('p', { textContent: text })));
});

$('ranking').addEventListener('click', () => {
  openPanel('この端末のランキング', [el('ol', {}, ...records.top().map((r, i) => {
    const date = new Date(r.at);
    return el('li', {}, ...[i + 1, formatHeight(r.height), `${date.getMonth() + 1}/${date.getDate()}`]
      .map((text) => el('span', { textContent: text })));
  }))]);
});

$('share').addEventListener('click', () => shareGhost(lastReplay));

const link = (hash) => `${location.origin}${location.pathname}#${hash}`;

function shareGhost(replay) {
  const code = toCode({ ...replay, name: records.name() });
  return share(`${TITLE} で ${formatHeight(replay.height)} 登りました！このゴーストに挑戦してください\n${link(`g=${code}`)}`);
}

async function share(text) {
  try {
    await navigator.share({ text });
    return;
  } catch (error) {
    if (error.name === 'AbortError') return;   // 共有シートを閉じただけ
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('コピーしました。友達に送ってください');
  } catch {
    openPanel('この文章を友達に送ってください', [el('textarea', { value: text, readOnly: true, rows: 6, ariaLabel: '共有する文章' })]);
  }
}

let toastTimer;
function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  if ($('toast').showPopover) {                // ダイアログより手前に出す
    if ($('toast').matches(':popover-open')) $('toast').hidePopover();
    $('toast').showPopover();
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 2200);
}
function hideToast() {
  $('toast').classList.remove('on');
  $('toast').hidePopover?.();
}

// ---- ゴースト対戦 ----

function nameField() {
  const input = el('input', {
    id: 'name', value: records.name(), maxLength: 10, placeholder: 'プレイヤー', autocomplete: 'off',
  });
  input.addEventListener('input', () => records.setName(input.value.trim()));
  return el('label', { textContent: 'あなたの名前' }, input);
}

$('ghost').addEventListener('click', openGhosts);
function openGhosts() {
  const row = (label, replay, ...extra) => el('div', { className: 'row' },
    el('button', {
      className: 'pick',
      onclick() {
        ghost = { ...replay, name: label };
        $('panel').close();
        sound.bell();
        toTitle();
      },
    }, el('span', { textContent: label }), el('span', { textContent: formatHeight(replay.height) })), ...extra);

  const send = (replay) => el('button', { className: 'side', textContent: '送る', onclick: () => shareGhost(replay) });
  const best = records.bestReplay();
  const latest = records.lastReplay();
  const mine = [
    best && row('自分のベスト', best, send(best)),
    latest && row('直前のプレイ', latest, send(latest)),
  ].filter(Boolean);
  const friends = records.friends().map((replay) => row(replay.name, replay, el('button', {
    className: 'side', textContent: '消す',
    onclick() { records.removeFriend(replay); openGhosts(); },
  })));

  const input = el('textarea', { id: 'code', rows: 2, placeholder: '友達から届いた文章を貼り付け', ariaLabel: '友達のゴースト' });
  openPanel('ゴースト対戦', [
    ...(mine.length ? mine : [el('p', { textContent: '1回遊ぶと、自分のゴーストと対戦できるようになります。' })]),
    ...friends,
    input,
    el('button', {
      textContent: '友達のゴーストを追加',
      onclick() {
        const replay = fromCode(input.value);
        if (!replay) return toast('ゴーストを読み取れませんでした');
        records.addFriend(replay);
        openGhosts();
        toast(`${replay.name} のゴーストを追加しました`);
      },
    }),
    nameField(),
  ]);
}
$('solo').addEventListener('click', () => { sound.bell(); ghost = null; toTitle(); });

// ---- オンライン対戦 ----

$('online').addEventListener('click', () => { sound.bell(); openLobby(); });

let invited = null;                // 招待リンクで開いたときの部屋番号

function openLobby() {
  drawLobby();
  if (!$('lobby').open) $('lobby').showModal();
}

function drawLobby(status = '') {
  $('lobby-title').textContent = room ? `部屋 ${room.code}` : invited ? '対戦に招待されています' : 'オンライン対戦';
  if (room) return drawRoom();
  const note = el('p', { className: 'status', textContent: status });
  $('lobby-leave').textContent = 'とじる';
  if (invited) {
    $('lobby-body').replaceChildren(nameField(), el('button', { textContent: '参加する', onclick: () => enter(invited) }), note);
    return;
  }
  const code = el('input', { id: 'room-code', maxLength: 9, placeholder: '部屋番号', autocomplete: 'off', autocapitalize: 'characters', ariaLabel: '部屋番号' });
  $('lobby-body').replaceChildren(
    nameField(),
    el('button', { textContent: '部屋をつくる', onclick: () => enter(newCode()) }),
    el('div', { className: 'row' }, code, el('button', {
      className: 'side', textContent: '入る',
      onclick() {
        const value = readCode(code.value);
        if (value) enter(value);
        else toast('6文字の部屋番号を入れてください');
      },
    })),
    note,
  );
}

let drawn = '';
function drawRoom() {
  const members = room.members();
  // 相手のプレイ中は通知が毎秒何十回も届く。表示が変わるときだけ作り直す（ボタンを押せなくしないため）
  const state = JSON.stringify([room.code, room.ready, room.connected, members.map((m) => [m.peer, m.name, m.ready, m.playing, m.away])]);
  if (state === drawn && $('lobby-body').querySelector('ol')) return;
  drawn = state;
  const alone = members.length < 2;
  const text = !room.connected ? '通信が切れました。つなぎ直しています…'
    : alone ? '招待リンクを友達に送ってください。開くだけで参加できます。'
    : room.ready ? '全員の準備ができると始まります。' : '準備ができたら押してください。';
  const status = (m) => (m.away ? '接続待ち' : m.playing ? '対戦中' : m.ready ? '準備OK' : '待機中');
  $('lobby-body').replaceChildren(
    el('ol', {}, ...members.map((m) => el('li', {},
      el('span', { textContent: m.ready ? '●' : '○' }),
      el('span', { textContent: m.me ? `${m.name}（あなた）` : m.name }),
      el('span', { textContent: status(m) })))),
    el('p', { textContent: text }),
    el('button', {
      textContent: '招待リンクを送る', className: alone ? '' : 'plain',
      onclick: () => share(`${TITLE} で対戦しよう！リンクを開くと参加できます\n${link(room.code)}`),
    }),
    el('button', {
      textContent: room.ready ? '準備をやめる' : '準備OK', className: alone ? 'plain' : '',
      onclick() { sound.bell(); room.setReady(!room.ready); },
    }),
  );
  $('lobby-leave').textContent = '部屋を出る';
}

function setRoom(value) {
  room = value;
  stage.toggleAttribute('data-room', !!room);
  // 部屋にいる間は、画面を読み込み直しても戻れるように番号を残す
  history.replaceState(null, '', room ? `#${room.code}` : location.pathname);
}

const FAILURES = {
  full: 'この部屋は満員です。',
  offline: '接続できませんでした。通信状態を確かめて、もう一度お試しください。',
};

let entering = false;
async function enter(code) {
  if (entering) return;
  entering = true;
  sound.bell();
  drawLobby('接続しています…');
  let joined = null;
  let failure = '';
  try {
    joined = await Match.join(code, records.name(), {
      onChange: () => { if (room && $('lobby').open) drawRoom(); },
      onStart: startMatch,
      onLost: () => { setRoom(null); toast('部屋に戻れませんでした'); if ($('lobby').open) drawLobby(); },
    });
  } catch (error) {
    failure = FAILURES[error.message] ?? FAILURES.offline;
  }
  entering = false;
  if (joined && !$('lobby').open) return joined.leave();   // 接続を待つ間に閉じられた
  if (joined) {
    invited = null;
    setRoom(joined);
  }
  drawLobby(failure);
}

function leaveLobby() {
  sound.bell();
  room?.leave();
  invited = null;
  setRoom(null);
  $('lobby').close();
}
$('lobby-leave').addEventListener('click', leaveLobby);
$('lobby').addEventListener('cancel', (e) => { e.preventDefault(); leaveLobby(); });
$('exit').addEventListener('click', () => { leaveLobby(); toTitle(); });

// ---- 起動 ----

/** 友達から届いたリンク。#部屋番号 なら対戦への招待、#g=コード ならゴーストへの挑戦。 */
function openLink() {
  const hash = location.hash.slice(1);
  const code = readCode(hash);
  if (room || !['title', 'result'].includes(screen)) return;
  if (code) {
    invited = code;
    openLobby();
  } else if (hash.startsWith('g=')) {
    ghost = fromCode(hash);
    history.replaceState(null, '', location.pathname);
    if (ghost) records.addFriend(ghost);
    else toast('ゴーストを読み取れませんでした');
    toTitle();
  }
}
window.addEventListener('hashchange', openLink);

applySound();
toTitle();
openLink();
requestAnimationFrame((now) => { last = now; frame(now); });
navigator.serviceWorker?.register('sw.js').catch(() => {});   // オフライン用。使えない環境では何もしない
