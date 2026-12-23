// オンライン対戦の進行（画面には触れない）。通信そのものは shared/room.js が受け持つ。
// 一般客は seed から各自が同じものを作るので、送るのは自分の分だけ。
import { joinRoom } from '../shared/room.js';
import { ITEMS, RULES, SPOTS, DURATION } from './core.js';

const EVERY = 90;                  // 自分の位置を送る間隔（ミリ秒）
const ACTS = ['', 'grab', 'steal', 'belly', 'ring', 'doll', 'crab', 'bow', 'shout', 'caught', 'angry'];

export const cleanName = (name) => String(name ?? '').normalize('NFKC').replace(/[\p{C}\p{Z}]+/gu, ' ').trim().slice(0, 10) || 'ななし';

const r2 = (n) => Math.round(n * 100) / 100;

/** 送る形にする。取りこぼしに備えて、出来事も毎回すべて入れる。 */
export function pack(a, n) {
  return {
    n, x: r2(a.x), z: r2(a.z), h: r2(a.h), m: a.m, a: ACTS.indexOf(a.act), s: r2(a.since), l: a.look, c: a.coat, o: a.out ? 1 : 0,
    k: a.takes.slice(-40).map(([s, t]) => [s, r2(t)]), b: a.bank, w: a.wronged, r: a.seized.slice(-20).map(([by, v, t]) => [by, v, r2(t)]),
    g: a.calls.slice(-30).map((c) => [c.who, r2(c.t), c.ok ? 1 : 0]),
  };
}

const num = (v, lo, hi) => (Number.isFinite(v) && v >= lo && v <= hi);
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const list = (v, max, ok) => Array.isArray(v) && v.length <= max && v.every(ok);
const time = (v) => num(v, -10, DURATION + 60);

/** 届いた状態を確かめて反映する。おかしければ何もしない。 */
export function unpack(a, s, n) {
  const ok = s && s.n === n && num(s.x, -16, 16) && num(s.z, -12, 12) && num(s.h, -1e4, 1e4) && int(s.m, 0, 2) && int(s.a, 0, ACTS.length - 1)
    && time(s.s) && int(s.l, 0, 1e6) && list(s.c, 3, (i) => int(i, 0, ITEMS.length - 1)) && int(s.b, 0, 1e8) && int(s.w, 0, 99)
    && list(s.k, 40, (k) => Array.isArray(k) && int(k[0], 0, SPOTS.length - 1) && time(k[1]))
    && list(s.r, 20, (r) => Array.isArray(r) && int(r[0], 0, 7) && int(r[1], 0, 1e6) && time(r[2]))
    && list(s.g, 30, (g) => Array.isArray(g) && typeof g[0] === 'string' && /^[np]\d{1,2}$/.test(g[0]) && time(g[1]));
  if (!ok) return false;
  a.goal = { x: s.x, z: s.z, h: s.h };
  if (a.out || s.o) { a.x = s.x; a.z = s.z; }
  Object.assign(a, { m: s.m, act: ACTS[s.a], since: s.s, look: s.l, coat: s.c, out: s.o === 1, takes: s.k, bank: s.b, wronged: s.w, seized: s.r, calls: s.g.map(([who, t, ok]) => ({ who, t, ok: ok === 1 })) });
  return true;
}

export class Match {
  /** onChange(): 顔ぶれや準備が変わった / onStart({ seed, roster, me }): 試合開始 / onLost(): 部屋に戻れなくなった */
  static async join(code, name, handlers) {
    return new Match(await joinRoom({ app: 'gmen', code }), name, handlers);
  }

  constructor(room, name, { onChange, onStart, onLost }) {
    Object.assign(this, { room, code: room.code, onChange, onStart });
    this.ready = false;
    this.seen = 0;                 // 見たことのある最大の試合番号
    this.duty = 0;                 // Gメンをやった回数
    this.total = 0;
    this.match = null;
    this.sent = 0;
    room.set({ v: RULES, name: cleanName(name), since: Date.now(), ready: false, duty: 0, total: 0, match: null, play: null });
    room.onChange(() => this.update());
    room.onEnd = onLost;
  }

  get connected() { return this.room.connected; }

  members() {
    return this.room.people().filter((p) => p.state.v === RULES).map(({ peer, me, away, state }) => ({
      peer, me, away, name: cleanName(state.name), since: Number(state.since) || 0, ready: state.ready === true && !away,
      duty: Number(state.duty) || 0, total: int(state.total, -1e8, 1e8) ? state.total : 0, busy: !!state.play, match: valid(state.match), play: state.play,
    })).sort((a, b) => a.since - b.since || (a.peer < b.peer ? -1 : 1));
  }

  setReady(ready) {
    this.update();                 // 準備する前に見えている試合は、過去のものとして数えておく
    this.ready = ready;
    this.room.set({ ready });
  }

  rename(name) { this.room.set({ name: cleanName(name) }); }

  update() {
    const all = this.members(), me = all.find((m) => m.me);
    const newest = all.map((m) => m.match).filter((m) => m && m.n > this.seen).sort((a, b) => b.n - a.n)[0];
    if (newest) this.seen = newest.n;
    if (this.ready && me) {
      if (newest?.players.includes(me.peer)) return this.start(newest, all, null);
      // 全員の準備がそろったら、最も早く入った人が代表して試合を作る
      if (!newest && all.length >= 2 && all.every((m) => m.ready) && all[0].me) {
        // Gメンは、やった回数が少ない人から選ぶ
        const order = all.map((m) => ({ m, k: m.duty + Math.random() * 0.5 })).sort((a, b) => a.k - b.k).map(({ m }) => m.peer);
        const match = { n: ++this.seen, seed: Math.floor(Math.random() * 2 ** 32), players: all.map((m) => m.peer), gmen: order.slice(0, all.length >= 6 ? 2 : 1) };
        return this.start(match, all, match);
      }
    }
    this.onChange();
  }

  start(match, all, publish) {
    const mine = match.players.indexOf(this.room.peer);
    if (match.gmen.includes(this.room.peer)) this.duty++;
    this.ready = false;
    this.match = match;
    this.sent = 0;
    this.room.set({ ready: false, match: publish, duty: this.duty, play: null });
    const names = new Map(all.map((m) => [m.peer, m.name]));
    this.onStart({ seed: match.seed, me: mine, roster: match.players.map((p) => ({ name: names.get(p) ?? 'ななし', gmen: match.gmen.includes(p) })) });
  }

  /** 自分の状態を送り、ほかの人の状態を取り込む。 */
  sync(world, me, dt) {
    const now = Date.now();
    if (now - this.sent >= EVERY) { this.sent = now; this.room.set({ play: pack(world.players[me], this.match.n) }); }
    const people = new Map(this.room.people().map((p) => [p.peer, p.state]));
    this.match.players.forEach((peer, i) => {
      if (i === me) return;
      const a = world.players[i], s = people.get(peer);
      if (!s) { a.out = true; return; }                            // 退出した
      if (s.play && s.play !== a.last) { a.last = s.play; unpack(a, s.play, this.match.n); }
      if (!a.goal) return;
      const k = Math.min(1, dt * 11), far = Math.hypot(a.goal.x - a.x, a.goal.z - a.z) > 2;
      a.x += (a.goal.x - a.x) * (far ? 1 : k); a.z += (a.goal.z - a.z) * (far ? 1 : k); a.h = a.goal.h;
    });
  }

  finish(score) {
    this.total += score;
    this.room.set({ total: this.total });
  }

  leave() { this.room.leave(); }
}

function valid(m) {
  const names = (v, lo, hi) => Array.isArray(v) && v.length >= lo && v.length <= hi && v.every((p) => typeof p === 'string' && p.length < 65);
  return m && int(m.n, 1, 1e6) && int(m.seed, 0, 2 ** 32 - 1) && names(m.players, 2, 8) && names(m.gmen, 1, 2) && m.gmen.every((g) => m.players.includes(g)) ? m : null;
}
