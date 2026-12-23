// ルール（画面にも通信にも触れない）。座標はメートル。x は右、z は手前（正面入口）が正。
// 一般客の動きは seed と時刻だけで決まるので、通信しなくても全員の画面で同じになる。

export const RULES = 1;            // 店の配置・客の動き・公開する状態の形を変えたら上げる
export const DURATION = 180;       // 1試合（秒）
export const CROWD = 26;           // 一般客の人数
export const WALK = 1.35;          // 一般客と同じ速さ
export const RUN = 3.5;
export const COAT_MAX = 3;         // 服の中に隠せる数
export const BONUS = [0, 1, 1.2, 1.5];
export const STEAL_TIME = 1.3;
export const RESTOCK = 25;         // 盗まれた商品が棚に戻るまで
export const WARN = 2.2;           // 商品が暴れる予告
export const APOLOGY = 5;          // 誤認したGメンが頭を下げている時間
export const DETAIN = 3;           // 声をかけられた客が止まる時間
export const REENTRY = 5;          // 店を出てから別の客として戻るまで
export const CAUGHT_OUT = 8;
export const DISGUISE = 3;
export const REACH = 2.4;          // 声をかけられる距離
export const FINE = 3000;          // 誤認の罰金 = 無実の客への慰謝料

/** speed: 隠している間の速さの倍率 / act: 暴れたときの動き / every: 暴れる間隔（秒） */
export const ITEMS = [
  { id: 'gum', name: 'ガム', price: 100, speed: 1, note: '何も起きない' },
  { id: 'bread', name: 'フランスパン', price: 1500, speed: 1, note: '襟から突き出る' },
  { id: 'melon', name: 'スイカ', price: 3000, speed: 0.78, note: '腹がふくらむ・足が遅くなる' },
  { id: 'clock', name: '目覚まし時計', price: 4000, speed: 1, act: 'ring', lasts: 2.6, every: 13, warn: '時計が鳴りそう！', note: 'ときどき鳴る' },
  { id: 'doll', name: 'しゃべる人形', price: 6000, speed: 1, act: 'doll', lasts: 2.4, every: 15, warn: '人形がしゃべりそう！', note: '勝手に自白する' },
  { id: 'crab', name: '生きたカニ', price: 9000, speed: 1, act: 'crab', lasts: 2, every: 11, warn: 'カニが暴れそう！', note: '体が勝手にカニ歩きする' },
  { id: 'tuna', name: '冷凍マグロ', price: 20000, speed: 0.62, note: '尾が飛び出る・水が垂れる・足が遅い' },
];
const ITEM = Object.fromEntries(ITEMS.map((item, i) => [item.id, i]));

/** 同じ値から同じ乱数列を作る。 */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const between = (rng, a, b) => a + rng() * (b - a);

// ---- 店の配置 ----

export const ROOM = { x: 14, z: 10, height: 3.3 };
export const SHELF_X = [-8.35, -4, 0, 4, 8.35];
export const SHELF_Z = [[-6.8, -1.1], [1.1, 4.6]];
export const TILLS = [-4, 0, 4];
const COLS = [-11.1, -6.2, -2, 2, 6.2, 11.1];      // 通路の中心（縦）
const ROWS = [-7.95, 0, 5.85, 8.9];                // 通路の中心（横）

const box = (kind, x0, x1, z0, z1, h) => ({ kind, x0, x1, z0, z1, h });
export const BOXES = [
  ...SHELF_X.flatMap((x) => SHELF_Z.map(([a, b]) => box('shelf', x - 0.7, x + 0.7, a, b, 1.75))),
  ...TILLS.map((x) => box('till', x - 0.7, x + 0.7, 6.7, 8, 1)),
  box('cooler', -9.4, 12.6, -10, -9.1, 1.2),
  box('produce', -14, -13.1, -7, 6.5, 1),
  box('wall-shelf', 13.1, 14, -5.6, 7.5, 1.9),
];

/** 出入口は2つ。x, z は店の外の点、in は店に入ってすぐの点。 */
export const DOORS = [
  { x: -11.1, z: 11.4, in: { x: -11.1, z: 9.2 }, line: 'z' },
  { x: 15.4, z: -7.95, in: { x: 13.2, z: -7.95 }, line: 'x' },
];
export const STAFF = { x: -11.1, z: -9.4 };        // Gメンが着替える従業員口
export const doorAt = (x, z) => (z > 9.75 && Math.abs(x + 11.1) < 1.3 ? 0 : x > 13.75 && Math.abs(z + 7.95) < 1.2 ? 1 : -1);
export const inStaffRoom = (x, z) => z < -9.15 && Math.abs(x + 11.1) < 1.3;

const end = (id, x, z, dir) => ({ item: ITEM[id], x, z: z + 0.25 * dir, y: 0.82, stand: { x, z: z + 0.95 * dir, h: dir > 0 ? Math.PI : 0 }, wagon: true });
const back = (id, x) => ({ item: ITEM[id], x, z: -9.45, y: 0.95, stand: { x, z: -8.62, h: Math.PI } });
/** 盗める商品の置き場所。h は立ったときの向き（0 = 手前向き）。 */
export const SPOTS = [
  back('tuna', 2), back('crab', -6.2), back('tuna', 9.5),
  { item: ITEM.melon, x: -13.5, z: 3, y: 0.95, stand: { x: -12.6, z: 3, h: -Math.PI / 2 } },
  { item: ITEM.bread, x: -13.5, z: -3.5, y: 0.95, stand: { x: -12.6, z: -3.5, h: -Math.PI / 2 } },
  { item: ITEM.doll, x: 13.45, z: 2.5, y: 1.05, stand: { x: 12.6, z: 2.5, h: Math.PI / 2 } },
  { item: ITEM.clock, x: 13.45, z: -2.5, y: 1.05, stand: { x: 12.6, z: -2.5, h: Math.PI / 2 } },
  end('clock', -4, 4.6, 1), end('gum', 0, 4.6, 1), end('bread', 4, 4.6, 1),
  end('doll', 0, -1.1, 1), end('gum', -8.35, 1.1, -1), end('crab', 8.35, -1.1, 1), end('melon', 4, 1.1, -1),
];
for (const s of SPOTS) if (s.wagon) BOXES.push(box('wagon', s.x - 0.5, s.x + 0.5, s.z - 0.25, s.z + 0.25, 0.8));

/** 一般客が立ち止まる場所。 */
const STANDS = [
  ...SHELF_X.flatMap((x) => SHELF_Z.flatMap(([a, b]) => {
    const list = [];
    for (let z = a + 0.6; z < b - 0.3; z += 1.1) {
      list.push({ x: x - 1.12, z, h: Math.PI / 2 }, { x: x + 1.12, z, h: -Math.PI / 2 });
    }
    return list;
  })),
  ...[-4, 0, 4.5, 6.8].map((x) => ({ x, z: -8.62, h: Math.PI })),
  ...[-5, -1, 1, 5].map((z) => ({ x: -12.6, z, h: -Math.PI / 2 })),
  ...[-4.5, 0, 4.5, 6].map((z) => ({ x: 12.6, z, h: Math.PI / 2 })),
];
const TILL_STANDS = TILLS.map((x) => ({ x: x - 1.15, z: 7.3, h: Math.PI / 2 }));

/** 近くの棚（買うフリができる場所）か。 */
export const nearShelf = (x, z) => BOXES.some((b) => b.kind !== 'till'
  && x > b.x0 - 0.8 && x < b.x1 + 0.8 && z > b.z0 - 0.8 && z < b.z1 + 0.8);

/** 壁や棚にめり込まない位置に直す。 */
export function resolve(x, z, r = 0.3) {
  for (let i = 0; i < 2; i++) {
    for (const b of BOXES) {
      const dx = x - Math.max(b.x0, Math.min(b.x1, x));
      const dz = z - Math.max(b.z0, Math.min(b.z1, z));
      const d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 1e-6) { x += (dx / d) * (r - d); z += (dz / d) * (r - d); continue; }
      const out = [[x - b.x0, -1, 0], [b.x1 - x, 1, 0], [z - b.z0, 0, -1], [b.z1 - z, 0, 1]].sort((p, q) => p[0] - q[0])[0];
      x += out[1] * (out[0] + r); z += out[2] * (out[0] + r);
    }
  }
  const atA = Math.abs(x + 11.1) < 1.1, atB = Math.abs(z + 7.95) < 0.95;
  x = Math.max(-ROOM.x + r, Math.min(atB && x > 13 ? 14.6 : ROOM.x - r, x));
  z = Math.max(-ROOM.z + r, Math.min(atA && z > 9 ? 10.6 : ROOM.z - r, z));
  return { x, z };
}

/** 2点の間に、目線をさえぎる棚がないか。 */
export function canSee(a, b) {
  for (const c of BOXES) {
    if (c.h < 1.5) continue;
    let t0 = 0, t1 = 1;
    for (const [p, d, lo, hi] of [[a.x, b.x - a.x, c.x0, c.x1], [a.z, b.z - a.z, c.z0, c.z1]]) {
      if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) t0 = 2; continue; }
      const u = (lo - p) / d, v = (hi - p) / d;
      t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
    }
    if (t0 < t1) return false;
  }
  return true;
}

/** 通路だけを通る道順。通路は格子なので、曲がり角の候補をすべて比べて一番短いものを選ぶ。 */
export function route(from, to, rng = () => 0.5) {
  const join = (p) => {
    const cx = COLS.reduce((a, b) => (Math.abs(b - p.x) < Math.abs(a - p.x) ? b : a));
    const rz = ROWS.reduce((a, b) => (Math.abs(b - p.z) < Math.abs(a - p.z) ? b : a));
    return Math.abs(cx - p.x) <= Math.abs(rz - p.z) || (p.z > 6.6 && p.z < 8.1)
      ? { at: { x: cx, z: p.z }, nodes: ROWS.map((z) => ({ x: cx, z })), col: cx }
      : { at: { x: p.x, z: rz }, nodes: COLS.map((x) => ({ x, z: rz })), row: rz };
  };
  const a = join(from), b = join(to);
  const gap = (p, q) => Math.abs(p.x - q.x) + Math.abs(p.z - q.z);
  let best = null;
  if ((a.col !== undefined && a.col === b.col) || (a.row !== undefined && a.row === b.row)) best = { d: 0, via: [] };
  else {
    for (const p of a.nodes) for (const q of b.nodes) {
      const d = gap(a.at, p) + gap(p, q) + gap(q, b.at) + rng() * 1.5;
      if (!best || d < best.d) best = { d, via: [p, rng() < 0.5 ? { x: p.x, z: q.z } : { x: q.x, z: p.z }, q] };
    }
  }
  // 毎回少しずれた所を歩かせる。棚にかかるなら、ずれを小さくしてやり直す
  let path;
  for (const spread of [0.7, 0.35, 0]) {
    const points = [a.at, ...best.via, b.at].map((p) => resolve(p.x + (rng() - 0.5) * spread, p.z + (rng() - 0.5) * spread));
    path = [{ x: from.x, z: from.z }];
    for (const p of points) if (gap(p, path.at(-1)) > (spread ? 0.75 : 0.01)) path.push(p);   // 近すぎる点は省く
    path.push({ x: to.x, z: to.z });
    if (path.every((p, i) => !i || clear(path[i - 1], p))) break;
  }
  return path;
}

/** 2点の間をまっすぐ歩けるか。 */
function clear(a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.15);
  for (let i = 1; i < n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n;
    if (BOXES.some((c) => x > c.x0 - 0.12 && x < c.x1 + 0.12 && z > c.z0 - 0.12 && z < c.z1 + 0.12)) return false;
  }
  return true;
}

export const heading = (dx, dz) => Math.atan2(dx, dz);

// ---- 一般客 ----

const TELLS = ['sneeze', 'phone', 'belly', 'stretch', 'look'];        // まぎらわしい動き
export const ACT_TIME = { grab: 1.3, sneeze: 1.4, phone: 3.5, belly: 2, stretch: 1.8, look: 1.5 };

/** タイムセール。店内の客が一斉に走る。 */
export function sales(seed) {
  const rng = random(seed ^ 0x5a1e);
  const places = [{ x: -2, z: 0, name: 'お菓子売場' }, { x: 6.2, z: -7.95, name: '鮮魚売場' }, { x: -6.2, z: 5.85, name: 'レジ前' }, { x: 11.1, z: 0, name: '雑貨売場' }, { x: -11.1, z: 0, name: '青果売場' }];
  const first = Math.floor(rng() * places.length);
  const second = (first + 1 + Math.floor(rng() * (places.length - 1))) % places.length;
  return [{ t: 55, until: 72, ...places[first] }, { t: 118, until: 135, ...places[second] }];
}

export function makeCrowd(seed, count = CROWD, until = DURATION + 10) {
  const events = sales(seed);
  return Array.from({ length: count }, (_, i) => makeShopper(random(seed + i * 7919 + 1), events, until));
}

function makeShopper(rng, events, until) {
  const legs = [];
  const speed = WALK * between(rng, 0.93, 1.07);
  let t = -between(rng, 0, 12), look = Math.floor(rng() * 1e6);
  let at = { ...pick(rng, STANDS) };
  const stay = (d, act = '', extra = {}) => {
    legs.push({ t, d, x0: at.x, z0: at.z, x1: at.x, z1: at.z, h: at.h, m: 0, act, look, ...extra });
    t += d;
  };
  const go = (to, m = 1) => {
    const path = route(at, to, rng);
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]];
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      if (d < 0.01) continue;
      const time = d / (m === 2 ? RUN * 0.95 : speed);
      legs.push({ t, d: time, x0: a.x, z0: a.z, x1: b.x, z1: b.z, h: heading(b.x - a.x, b.z - a.z), m, act: '', look });
      t += time;
    }
    at = { ...to };
  };
  const browse = () => {
    stay(between(rng, 0.6, 2.6));
    const act = rng() < 0.72 ? 'grab' : pick(rng, TELLS);
    stay(ACT_TIME[act], act);
    stay(between(rng, 0.4, 2.4));
    if (rng() < 0.35) { stay(ACT_TIME.grab, 'grab'); stay(between(rng, 0.3, 1.5)); }
  };
  const hurry = () => {
    const sale = events.find((e) => t >= e.t && t < e.until - 5 && !e.skip?.has(legs));
    if (!sale) return;
    (sale.skip ??= new Set()).add(legs);
    if (rng() < 0.2) return;                         // 興味のない客もいる
    const a = rng() * Math.PI * 2, r = between(rng, 0.3, 1.5);
    const p = resolve(sale.x + Math.sin(a) * r, sale.z + Math.cos(a) * r);
    go({ ...p, h: heading(sale.x - p.x, sale.z - p.z) }, 2);
    while (t < sale.until) stay(ACT_TIME.grab, 'grab');
  };

  browse();
  while (t < until) {
    for (let n = 2 + Math.floor(rng() * 4); n > 0 && t < until; n--) {
      hurry();
      go(rng() < 0.3 ? pick(rng, SPOTS).stand : pick(rng, STANDS));
      hurry();
      browse();
    }
    if (rng() < 0.65) { go(pick(rng, TILL_STANDS)); stay(between(rng, 2.5, 5)); }
    go(pick(rng, DOORS));
    stay(between(rng, 2, 7), '', { out: true });
    look = Math.floor(rng() * 1e6);
    at = { ...pick(rng, DOORS) };
  }
  return legs;
}

/** 時刻 t の一般客。stops は声をかけられた時刻の一覧（その間は止まり、以後の予定がずれる）。 */
export function shopperAt(legs, t, stops = []) {
  let own = t, held = null;
  for (const s of stops) {
    if (s > t) continue;
    own -= Math.min(DETAIN, t - s);
    if (t - s < DETAIN) held = s;
  }
  let lo = 0, hi = legs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (legs[mid].t <= own) lo = mid; else hi = mid - 1;
  }
  const leg = legs[lo];
  const k = Math.max(0, Math.min(1, (own - leg.t) / leg.d));
  const base = { x: leg.x0 + (leg.x1 - leg.x0) * k, z: leg.z0 + (leg.z1 - leg.z0) * k, h: leg.h, look: leg.look, out: !!leg.out, coat: [] };
  return held !== null ? { ...base, m: 0, act: 'angry', since: held } : { ...base, m: leg.m, act: leg.act, since: leg.t + (t - own) };
}

// ---- 服の中 ----

/** 盗んだ商品を隠している服。商品は予告のあとに暴れ、その瞬間に押さえていれば防げる。 */
export class Coat {
  constructor(rng = Math.random) {
    this.rng = rng;
    this.items = [];               // { item, next }
  }

  get list() { return this.items.map((i) => i.item); }
  get full() { return this.items.length >= COAT_MAX; }
  get speed() { return this.items.reduce((s, i) => s * ITEMS[i.item].speed, 1); }
  get value() { return worth(this.list); }

  add(item, t) {
    const every = ITEMS[item].every;
    this.items.push({ item, next: every ? t + every * between(this.rng, 0.45, 0.8) : Infinity });
  }

  empty() {
    const { value } = this;
    this.items = [];
    return value;
  }

  /** もうすぐ暴れる商品。 */
  warning(t) {
    return this.items.filter((i) => i.next - t < WARN).sort((a, b) => a.next - b.next)[0] ?? null;
  }

  /** 今暴れ出した商品の番号。なければ -1。 */
  step(t, holding) {
    let burst = -1;
    for (const i of this.items) {
      if (t < i.next) continue;
      i.next = t + ITEMS[i.item].every * between(this.rng, 0.8, 1.2);
      if (!holding) burst = i.item;
    }
    return burst;
  }
}

export const worth = (list) => Math.round(list.reduce((s, i) => s + ITEMS[i].price, 0) * BONUS[Math.min(list.length, COAT_MAX)]);

/** その置き場所に商品が残っているか。takes は全員の [置き場所, 時刻]。 */
export const inStock = (spot, t, takes) => !takes.some(([s, at]) => s === spot && t >= at && t - at < RESTOCK);

/** 目の前にある盗める商品。 */
export function spotNear(x, z, h, t, takes) {
  let best = -1, bestD = 1.5;
  SPOTS.forEach((s, i) => {
    const dx = s.x - x, dz = s.z - z, d = Math.hypot(dx, dz);
    if (d < bestD && Math.cos(heading(dx, dz) - h) > 0.2 && inStock(i, t, takes)) { best = i; bestD = d; }
  });
  return best;
}

/** 声をかけられる相手。people は { x, z, out, act } の配列。 */
export function target(me, people) {
  let best = null, bestA = 0.42;
  for (const p of people) {
    if (p.out || p.act === 'caught' || p.act === 'angry') continue;      // もう対応中の客
    const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz);
    if (d > REACH || d < 0.05) continue;
    const a = Math.abs(Math.atan2(Math.sin(heading(dx, dz) - me.h), Math.cos(heading(dx, dz) - me.h)));
    if (a < bestA && canSee(me, p)) { best = p; bestA = a; }
  }
  return best;
}

/** 試合の成績。players は { gmen, bank, wronged, seized: [[Gメンの番号, 金額, 時刻]], calls: [{ ok }] } の配列。 */
export function scores(players) {
  return players.map((p, i) => (p.gmen
    ? players.reduce((s, q) => s + q.seized.reduce((v, [by, value]) => v + (by === i ? value : 0), 0), 0) - FINE * p.calls.filter((c) => !c.ok).length
    : p.bank + FINE * p.wronged));
}

export const yen = (n) => `${n < 0 ? '−' : ''}¥${Math.abs(n).toLocaleString('ja-JP')}`;
