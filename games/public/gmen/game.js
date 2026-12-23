import { DURATION, FINE, ITEMS, SPOTS, makeCrowd, nearShelf, sales, scores, shopperAt, spotNear, target, yen } from './core.js';
import { World } from './actor.js';
import { GmenBot, ThiefBot } from './bots.js';
import { Match } from './match.js';
import { CAMERAS, View, cameraFor, loadAssets } from './view.js';
import { newCode, readCode } from '../shared/room.js';
import * as sound from './sound.js';

const $ = (id) => document.getElementById(id);
const body = document.body, page = body.dataset;
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(`gmen.${k}`)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(`gmen.${k}`, JSON.stringify(v)); } catch { /* 保存できなくても遊べる */ } },
};
const BRIEF = 6;                   // 試合前の説明（秒）
const BOTS = ['タカシ', 'ミホ', 'ゴロウ', 'サチエ'];

let view, game = null, match = null, demo = null, reel = null, last = performance.now();

// ---- 画面 ----

function show(screen) {
  page.screen = screen;
  view.resize(screen !== 'play');
  for (const id of ['brief', 'away']) delete page[id];
}
function flash(el, text, ms, kind = '') {
  el.textContent = text;
  el.className = `on ${kind}`;
  clearTimeout(el.timer);
  el.timer = setTimeout(() => { el.className = ''; }, ms);
}
const toast = (text) => flash($('toast'), text, 2200);
const alertBox = (text, kind, ms = 1600) => flash($('alert'), text, ms, kind);
const announce = (text) => { sound.chime(); flash($('pa'), `店内放送：${text}`, 5000); };
const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const time = (t) => { const s = Math.max(0, Math.ceil(t)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const place = ({ x, z }) => (z < -8.5 ? '鮮魚売場' : x < -12.5 ? '青果売場' : x > 12.5 ? '雑貨売場' : z > 4 ? 'レジ前' : '中央通路');

// ---- 試合 ----

function begin({ seed, roster, me, online = false }) {
  const world = new World(seed, roster), self = world.players[me];
  self.me = true;
  game = {
    world, self, me, online, start: performance.now() + BRIEF * 1000, t: -BRIEF, yaw: self.h, pitch: -0.08, tape: [], taped: -1,
    bots: online ? [] : world.players.map((p) => (p === self ? null : p.gmen ? new GmenBot(p) : new ThiefBot(p))),
    heard: new Map(), told: new Set(), sales: sales(seed), counted: 0, warned: 0,
  };
  view.clear();
  page.role = self.gmen ? 'gmen' : 'thief';
  show('play');
  page.brief = '';
  put($('brief-role'), self.gmen ? '万引きGメン' : '盗む客');
  put($('brief-text'), self.gmen
    ? `客のふりをして見張り、盗品を隠した客に声をかけよう。間違えると謝罪と慰謝料${yen(FINE)}。`
    : '赤い値札の商品を服に隠して、店の外へ。Gメンも客のふりをして、どこかで見ている。');
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) $('brief-text').append(document.createElement('br'), `画面をクリックして視点操作。WASDで移動、クリックで${self.gmen ? '声をかける' : '盗む、スペースで押さえる'}。`);
  put($('role'), self.gmen ? '万引きGメン' : '盗む客');
  $('hold').hidden = self.gmen;
  $('coat').hidden = self.gmen;
  $('run').setAttribute('aria-pressed', 'false');
  Object.assign(input, { run: false, action: false, hold: false, call: false, sx: 0, sz: 0 });
  sound.music(true);
}

function play(now, dt) {
  const { world, self } = game;
  if (!game.online && document.hidden) return;
  // ひとりの練習では、止まっていた時間を試合に数えない
  if (game.online) game.t = (now - game.start) / 1000; else game.t += dt;
  const { t } = game;

  if (t < 0) {
    const n = Math.ceil(-t);
    if (n !== game.counted) { game.counted = n; if (n <= 3) sound.tick(); }
    put($('brief-count'), String(n));
  } else if ('brief' in page) { delete page.brief; announce('いらっしゃいませ。ごゆっくりお買い物をお楽しみください'); }

  if (t >= 0 && t < DURATION) {
    world.players.forEach((p, i) => {
      if (p === self) p.step(t, dt, controls());
      else if (game.bots[i]) p.step(t, dt, game.bots[i].think(t, dt));
    });
  }
  if (game.online) match.sync(world, game.me, dt);
  if (t >= DURATION + (game.online ? 1 : 0)) return finish();

  const people = world.everyone(t);
  record(t);
  tell(people, t);
  const aimed = self.gmen && !self.stuck && !self.out ? target(self, people.filter((p) => p !== self)) : null;
  hud(t, aimed);

  const bob = self.m ? Math.sin(now / (self.m === 2 ? 75 : 130)) * 0.022 : 0;
  const cam = { kind: self.gmen ? 'eye' : 'back', x: self.x, z: self.z, h: game.yaw, pitch: game.pitch, bob };
  if (self.act === 'bow') cam.pitch = -0.55 + Math.sin((t - self.since) * 3.6) * -0.5;
  view.draw({ people, takes: world.takes, cam, t, dt, hide: self.gmen ? self.key : null, mark: aimed?.key });
}

/** 操作を、ルールが受け取る入力に直す。 */
function controls() {
  const { self } = game;
  const x = input.sx + (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const z = input.sz + (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const sin = Math.sin(game.yaw), cos = Math.cos(game.yaw);
  const main = input.action || keys.has('KeyE');
  const call = self.gmen && (input.call || (main && !input.held));
  input.call = false;
  input.held = main;
  return {
    dx: sin * z - cos * x, dz: cos * z + sin * x,
    face: self.gmen ? game.yaw : undefined,
    run: input.run || keys.has('ShiftLeft') || keys.has('ShiftRight'),
    hold: input.hold || keys.has('Space'),
    action: self.gmen ? input.feign || keys.has('KeyF') : main,
    call,
  };
}

/** 起きたことを、音と文字で知らせる。 */
function tell(people, t) {
  const { self, world, heard, told } = game;
  for (const p of people) {
    if (p.out || !p.act || heard.get(p.key) === p.since) continue;
    heard.set(p.key, p.since);
    const dx = p.x - self.x, dz = p.z - self.z, d = Math.hypot(dx, dz);
    if (t - p.since < 1) sound.ACTS[p.act]?.(Math.max(0, 1 - d / 17) ** 1.6, d < 0.3 ? 0 : -(dx * Math.cos(game.yaw) - dz * Math.sin(game.yaw)) / Math.max(d, 1.5));
  }
  const once = (id, at, until, fn) => { if (t >= at && t < until && !told.has(id)) { told.add(id); fn(); } };
  for (const s of game.sales) {
    once(`sale${s.t}`, s.t, s.until, () => { announce(`ただいまより${s.name}にてタイムセール！`); sound.music(true, true); });
    once(`end${s.t}`, s.until, s.until + 5, () => sound.music(true));
  }
  once('close', DURATION - 30, DURATION, () => announce('まもなく閉店のお時間です'));
  for (const p of world.players) for (const [s, at] of p.takes) {
    once(`${p.i}:${at}`, at + 4, at + 9, () => announce(`${place(SPOTS[s])}の「${ITEMS[SPOTS[s].item].name}」が1点、見当たりません`));
  }
  for (const n of self.news.splice(0)) {
    if (n.kind === 'stole') { sound.take(); alertBox(`${ITEMS[n.item].name}を服に入れた！`, '', 1100); }
    if (n.kind === 'escaped') { sound.cash(); alertBox(`${yen(n.value)} 持ち出し成功！`, 'good', 2000); }
    if (n.kind === 'burst') alertBox({ ring: '時計が鳴った!!', doll: '人形がしゃべった!!', crab: 'カニが暴れた!!' }[ITEMS[n.item].act], '', 1800);
    if (n.kind === 'arrest') { sound.cash(); alertBox('確保！', 'good', 2000); }
    if (n.kind === 'mistake') { sound.bad(); alertBox(n.who.gmen ? '同業者だった…' : `無実の客だった… −${yen(FINE)}`, '', 2400); }
    if (n.kind === 'caught') { sound.bad(); alertBox('Gメンに捕まった！', '', 2600); }
    if (n.kind === 'wronged') { if (!self.gmen) sound.cash(); alertBox(self.gmen ? '疑われた！' : `疑いが晴れた！ 慰謝料${yen(FINE)}`, 'good', 2400); }
    if (n.kind === 'back') { game.yaw = self.h; if (self.gmen) toast('別の客に着替えた'); }
  }
}

function hud(t, aimed) {
  const { self, world } = game, left = DURATION - Math.max(0, t);
  put($('clock'), time(left));
  $('clock').className = left <= 30 ? 'late' : '';
  put($('money'), yen(scores(world.players)[self.i]));

  const warn = self.pocket.warning(t), key = `${self.coat.join()}|${warn ? self.pocket.items.indexOf(warn) : ''}`;
  if (key !== game.coatKey) {
    game.coatKey = key;
    $('coat').replaceChildren(...[0, 1, 2].map((i) => {
      const li = document.createElement('li'), item = ITEMS[self.coat[i]];
      li.textContent = item?.name ?? '空き';
      li.className = item ? `full ${warn && self.pocket.items[i] === warn ? 'warn' : ''}` : '';
      return li;
    }));
  }
  if (warn && warn.next !== game.warned) { game.warned = warn.next; sound.warn(); alertBox(ITEMS[warn.item].warn, '', 1900); }
  $('hold').className = `key ${warn ? 'now' : ''}`;

  const act = $('act');
  let hint = '';
  if (self.gmen) {
    put(act, '声を\nかける');
    act.className = `key main ${aimed ? 'live' : ''}`;
    $('aim').className = aimed ? 'on' : '';
    if (self.act === 'bow') hint = '深くお詫び申し上げています…';
  } else {
    const spot = self.out ? -1 : spotNear(self.x, self.z, self.h, t, world.takes);
    put(act, spot >= 0 && !self.pocket.full ? '盗む' : '買う\nフリ');
    act.className = `key main ${spot >= 0 && !self.pocket.full ? 'live' : ''}`;
    if (self.act === 'steal') hint = 'そのまま押し続けて…';
    else if (spot >= 0) hint = self.pocket.full ? '服の中がいっぱい' : `${ITEMS[SPOTS[spot].item].name} ${yen(ITEMS[SPOTS[spot].item].price)}`;
    else if (self.pocket.full) hint = '入口から外へ！';
    act.disabled = spot < 0 && !nearShelf(self.x, self.z);
  }
  if (self.gmen) act.disabled = false;
  put($('hint'), hint);

  if (self.out) {
    page.away = '';
    const wait = Math.max(1, Math.ceil(self.backAt - t));
    put($('away-text'), self.gmen ? `着替え中… ${wait}` : `別の客に変装中… ${wait}`);
  } else delete page.away;
}

function quit() {
  sound.music(false);
  game = null;
  if (document.pointerLockElement) document.exitPointerLock();
  home();
}

// ---- 結果と、防犯カメラの再生 ----

function record(t) {
  const n = Math.floor(t * 10);
  if (t < 0 || n === game.taped) return;
  game.taped = n;
  game.tape.push({ t, p: game.world.players.map(({ key, x, z, h, m, act, since, look, coat, out }) => ({ key, x, z, h, m, act, since, look, coat, out })) });
}

/** 見せ場を選ぶ。 */
function highlights({ world, tape }) {
  const at = (i, t) => tape.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a), tape[0])?.p[i];
  const list = [];
  for (const p of world.players) {
    for (const [s, t] of p.takes) list.push({ t: t - 0.7, i: p.i, rank: ITEMS[SPOTS[s].item].price, text: `${p.name}、${ITEMS[SPOTS[s].item].name}を服の中へ` });
    for (const c of p.calls) {
      const who = c.who[0] === 'p' ? world.players[c.who.slice(1)]?.name : '一般のお客様';
      list.push(c.ok ? { t: c.t, i: p.i, rank: 15000, text: `Gメン${p.name}、${who}を確保` } : { t: c.t, i: p.i, rank: 14000, text: `Gメン${p.name}、${who}に平謝り` });
    }
    let act = '';
    for (const f of tape) {
      const now = f.p[p.i].act;
      if (now !== act && ['crab', 'ring', 'doll'].includes(now)) list.push({ t: f.t + 0.5, i: p.i, rank: 8000 + Math.random() * 4000, text: `${p.name}の服の中で${{ crab: 'カニが暴れる', ring: '時計が鳴る', doll: '人形がしゃべる' }[now]}` });
      act = now;
    }
  }
  const best = [];
  for (const h of list.sort((a, b) => b.rank - a.rank)) if (best.length < 6 && best.every((b) => Math.abs(b.t - h.t) > 3)) best.push(h);
  return best.sort((a, b) => a.t - b.t).map((h) => { const p = at(h.i, h.t); return { ...h, focus: p, cam: p ? cameraFor(p) : 0 }; });
}

function finish() {
  const done = game;
  game = null;
  sound.music(false);
  sound.cash();
  if (document.pointerLockElement) document.exitPointerLock();
  const points = scores(done.world.players);
  if (done.online) match.finish(points[done.me]);
  const order = done.world.players.map((p, i) => ({ p, score: points[i] })).sort((a, b) => b.score - a.score);
  put($('result-title'), !order[0].score ? '本日は平和な一日でした' : order[0].p === done.self ? '本日の売上トップ！' : `閉店：1位は${order[0].p.name}`);
  $('ranking').replaceChildren(...order.map(({ p, score }) => {
    const li = document.createElement('li'), name = document.createElement('span'), value = document.createElement('b'), note = document.createElement('small');
    name.textContent = `${p.name}${p.gmen ? '（Gメン）' : ''}`;
    value.textContent = yen(score);
    note.textContent = p.gmen ? `確保 ${p.calls.filter((c) => c.ok).length}回・誤認 ${p.calls.filter((c) => !c.ok).length}回`
      : `盗んだ数 ${p.takes.length}・捕まった回数 ${p.seized.length}${p.wronged ? `・慰謝料 ${p.wronged}回` : ''}`;
    if (p === done.self) li.className = 'me';
    li.append(name, value, note);
    return li;
  }));
  $('home').textContent = done.online ? '部屋を出る' : 'タイトルへ';
  reel = { ...done, clips: highlights(done), n: 0, t: -2 };
  view.clear();
  show('result');
}

function replay(dt) {
  const { clips, world, tape } = reel;
  if (!clips.length || !tape.length) { put($('caption'), ''); return drawDemo(dt); }
  const clip = clips[reel.n % clips.length];
  reel.t += dt;
  if (reel.t > 3) { reel.n++; reel.t = -2; view.clear(); return; }
  const t = Math.max(0, Math.min(DURATION, clip.t + reel.t));
  const n = Math.max(1, tape.findIndex((f) => f.t > t)), a = tape[n - 1], b = tape[n] ?? a;
  const k = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0;
  const players = a.p.map((p, i) => { const q = b.p[i]; return Math.hypot(q.x - p.x, q.z - p.z) > 1.5 ? p : { ...p, x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k }; });
  put($('caption'), clip.text);
  cctv(clip.cam, t);
  view.draw({ people: [...world.shoppers(t), ...players], takes: world.takes, cam: { kind: 'cctv', n: clip.cam, focus: clip.focus }, t, dt });
}

function cctv(n, t) {
  put($('cam-name'), `CAM ${String(n + 1).padStart(2, '0')}  ${CAMERAS[n].name}`);
  const s = Math.floor(t);
  put($('cam-time'), `19:${String(57 + Math.floor(s / 60)).padStart(2, '0').replace('60', '59')}:${String(s % 60).padStart(2, '0')}`);
}

function drawDemo(dt) {
  demo ??= { crowd: makeCrowd(Math.floor(Math.random() * 1e6)), t: 20 };
  demo.t = demo.t > DURATION - 5 ? 5 : demo.t + dt;
  const n = Math.floor(demo.t / 7) % CAMERAS.length;
  cctv(n, demo.t);
  view.draw({ people: demo.crowd.map((legs, i) => ({ key: `n${i}`, ...shopperAt(legs, demo.t) })), takes: [], cam: { kind: 'cctv', n }, t: demo.t, dt });
}

function home() {
  reel = null;
  view.clear();
  show('title');
}

// ---- 操作 ----

const input = { sx: 0, sz: 0, run: false, action: false, hold: false, call: false, feign: false, held: false };
const keys = new Set();
const turn = (dx, dy, k) => {
  if (!game) return;
  game.yaw -= dx * k;
  game.pitch = Math.max(-0.9, Math.min(0.5, game.pitch - dy * k * 0.8));
};

function bindControls() {
  const el = $('view'), stick = $('stick'), knob = stick.firstElementChild;
  let move = null, look = null;
  el.addEventListener('pointerdown', (e) => {
    if (page.screen !== 'play') return;
    if (e.pointerType === 'mouse') {
      if (document.pointerLockElement !== el) return void el.requestPointerLock?.()?.catch?.(() => {});
      if (e.button === 0) input.action = true;
      return;
    }
    el.setPointerCapture(e.pointerId);
    if (e.clientX < innerWidth * 0.45 && !move) {
      // 触れた所をスティックの中心にする
      move = { id: e.pointerId, x: e.clientX, y: e.clientY };
      Object.assign(stick.style, { left: `${e.clientX - 58}px`, top: `${e.clientY - 58}px`, bottom: 'auto' });
    } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  el.addEventListener('pointermove', (e) => {
    if (document.pointerLockElement === el) return turn(e.movementX, e.movementY, 0.0024);
    if (move?.id === e.pointerId) {
      const dx = e.clientX - move.x, dy = e.clientY - move.y, d = Math.hypot(dx, dy), k = d > 48 ? 48 / d : 1;
      input.sx = (dx * k) / 48; input.sz = (-dy * k) / 48;
      knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    } else if (look?.id === e.pointerId) {
      turn(e.clientX - look.x, e.clientY - look.y, 0.0062);
      look.x = e.clientX; look.y = e.clientY;
    }
  });
  const up = (e) => {
    if (e.pointerType === 'mouse') input.action = false;
    if (move?.id === e.pointerId) { move = null; input.sx = input.sz = 0; knob.style.transform = ''; stick.removeAttribute('style'); }
    if (look?.id === e.pointerId) look = null;
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);

  const hold = (id, on, off) => {
    const b = $(id);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); on(); });
    for (const type of ['pointerup', 'pointercancel']) b.addEventListener(type, off);
  };
  hold('act', () => { input.action = true; }, () => { input.action = false; });
  hold('hold', () => { input.hold = true; }, () => { input.hold = false; });
  $('run').onclick = () => { input.run = !input.run; $('run').setAttribute('aria-pressed', input.run); };
  addEventListener('keydown', (e) => {
    if (page.screen !== 'play' || e.metaKey || e.ctrlKey) return;
    keys.add(e.code);
    if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); Object.assign(input, { action: false, hold: false }); });
  addEventListener('contextmenu', (e) => { if (page.screen === 'play') e.preventDefault(); });
}

// ---- メニューと部屋 ----

const myName = () => store.get('name', '');

function solo(gmen) {
  sound.unlock(); sound.click();
  const me = { name: myName() || 'あなた', gmen };
  const roster = gmen ? [me, ...BOTS.map((name) => ({ name, gmen: false }))] : [me, { name: 'ベテラン', gmen: true }, ...BOTS.slice(0, 2).map((name) => ({ name, gmen: false }))];
  store.last = gmen;
  begin({ seed: Math.floor(Math.random() * 2 ** 32), roster, me: 0 });
}

function lobby() {
  sound.unlock(); sound.click();
  $('name').value = myName();
  drawRoom();
  if (!$('lobby').open) $('lobby').showModal();
}

async function enter(code) {
  store.set('name', $('name').value.trim());
  for (const id of ['create', 'join']) $(id).inert = true;
  try {
    match = await Match.join(code, myName(), {
      onChange: drawRoom,
      onStart: (info) => { $('lobby').close(); reel = null; begin({ ...info, online: true }); },
      onLost: () => { toast('部屋との接続が切れました'); exit(); },
    });
    history.replaceState(null, '', `#${code}`);
  } catch (e) {
    toast(e.message === 'full' ? 'この部屋は満員です' : 'つながりませんでした。電波を確かめて、もう一度お試しください');
  }
  for (const id of ['create', 'join']) $(id).inert = false;
  drawRoom();
}

function exit() {
  match?.leave();
  match = null;
  history.replaceState(null, '', location.pathname);
  if ($('lobby').open) $('lobby').close();
  if (game?.online) quit(); else home();
}

function drawRoom() {
  if (match) page.room = ''; else delete page.room;
  if (!match) return;
  put($('room-code'), match.code);
  const all = match.members();
  $('members').replaceChildren(...all.map((m) => {
    const li = document.createElement('li'), state = document.createElement('span');
    li.append(`${m.name}${m.me ? '（自分）' : ''}${m.total ? `　${yen(m.total)}` : ''}`, state);
    state.textContent = m.away ? '接続中…' : m.ready ? '準備OK' : '準備中';
    li.className = m.ready ? 'ok' : '';
    return li;
  }));
  $('ready').firstElementChild.textContent = match.ready ? '準備を取り消す' : '準備OK';
  put($('room-note'), all.length < 2 ? '友達が入ると始められます。' : '全員が準備OKになると始まります。Gメンは毎回交代します。');
}

async function invite() {
  const url = `${location.origin}${location.pathname}#${match.code}`;
  try {
    if (navigator.share) await navigator.share({ title: 'お客様の中に', text: 'お客様の中に、万引き犯はいらっしゃいますか？', url });
    else { await navigator.clipboard.writeText(url); toast('招待リンクをコピーしました'); }
  } catch (e) { if (e.name !== 'AbortError') toast(`部屋番号 ${match.code} を伝えてください`); }
}

function bindMenu() {
  $('solo-thief').onclick = () => solo(false);
  $('solo-gmen').onclick = () => solo(true);
  $('online').onclick = lobby;
  $('help').onclick = () => { sound.unlock(); $('rules').showModal(); $('rules').scrollTop = 0; };
  $('rules-close').onclick = () => $('rules').close();
  const mute = (on) => { sound.enable(on); store.set('sound', on); $('sound').setAttribute('aria-pressed', on); $('sound').textContent = on ? '音 あり' : '音 なし'; };
  $('sound').onclick = () => { sound.unlock(); mute(!store.get('sound', true)); };
  mute(store.get('sound', true));
  $('quit').onclick = () => { if (game?.online) exit(); else quit(); };
  $('home').onclick = () => { if (match) exit(); else home(); };
  $('again').onclick = () => { if (match) lobby(); else solo(store.last); };
  $('create').onclick = () => enter(newCode());
  $('join').onsubmit = (e) => { e.preventDefault(); const code = readCode($('code').value); if (code) enter(code); else toast('部屋番号は6文字です'); };
  $('invite').onclick = invite;
  $('ready').onclick = () => { sound.unlock(); sound.click(); match.setReady(!match.ready); };
  $('name').onchange = () => { store.set('name', $('name').value.trim()); match?.rename(myName()); };
  $('lobby-close').onclick = () => { if (match) { match.setReady(false); if (page.screen === 'title') return exit(); } $('lobby').close(); };
  $('goods').replaceChildren(...ITEMS.map((i) => { const li = document.createElement('li'); for (const v of [i.name, yen(i.price), i.note]) { const s = document.createElement('span'); s.textContent = v; li.append(s); } return li; }));
}

// ---- 起動 ----

function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (game) play(now, dt);
  else if (reel) replay(dt);
  else drawDemo(dt);
  requestAnimationFrame(loop);
}

// 看板の文字を描く前に、フォントを読み込む（読めなければ端末のフォントで続ける）
const letters = 'お菓子カップ麺調味料飲日用品鮮魚・精肉青果もちゃ雑貨客様入口従業員専0123456789¥,ガムフランスパイ目覚まし時計しゃべる人形生きたニ冷凍マグロジリ!ヌスレタヨ！テーコノヒトドボウオネハッナワシャ申訳ございせん？何ですか店長を呼びなさ買前けど、み…出来心クョプふぁちょと防犯ラ作動スマイルト長ポ５倍デ私服警備員巡回は罪本日特売開店準';
await Promise.race([document.fonts.load('40px "Dela Gothic One"', letters), new Promise((r) => setTimeout(r, 4000))]).catch(() => {});
try {
  await loadAssets((v) => { $('load-bar').value = v; $('loaded').textContent = `${Math.round(v * 100)}%`; });
} catch (e) {
  $('loading').querySelector('p').textContent = '読み込めませんでした。通信を確認して、開き直してください。';
  throw e;
}
try {
  view = new View($('view'));
} catch (e) {
  page.screen = 'title';
  toast('この端末では3Dの画面を表示できません');
  throw e;
}
addEventListener('resize', () => view.resize());
bindControls();
bindMenu();
home();
requestAnimationFrame(loop);
const invited = readCode(location.hash.slice(1));
if (invited) { lobby(); if (myName()) enter(invited); else { $('code').value = invited; $('name').focus(); } }
