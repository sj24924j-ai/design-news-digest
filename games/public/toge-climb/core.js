// ゲームのルールだけを持つ部分（描画・音・入力には一切触れない）。
// 同じ seed と同じタップ列なら必ず同じ結果になるので、対戦・ゴースト・リプレイの土台に使える。
// 単位はすべてメートルと秒。値は参考動画をフレーム単位で実測したもの。

export const STEP = 1 / 120;       // 物理の刻み幅
export const GRAVITY = 9.8;
export const JUMP = 3;             // タップ直後の上向き速度
export const SPEED = 2;            // 横移動の速さ
export const WIDTH = 2;            // 左右の壁の間隔
export const RADIUS = 1 / 16;      // ボールの半径
export const SLOT = 1 / 4;         // 側面トゲ1個分の高さ
export const SPIKE = 1 / 8;        // トゲの飛び出し量
export const FLOOR = 2.25;         // カメラ基準線から床までの距離
export const ZONE = 10;            // 色が変わる間隔

export const ITEM_RADIUS = 0.1;
export const SHIELD = 5 * 120;     // シールドの長さ（刻み）
const JET = 1.2 * 120;             // ジェットの長さ（刻み）
const JET_SPEED = 6;
const JET_SHIELD = 120;            // ジェットの直後に付く、短いシールド（刻み）
const TRAP_AHEAD = 6;              // 妨害のトゲは、この段数だけ上から始まる
const TRAP_LENGTH = 16;            // 妨害のトゲが続く段数

const FIRST_SLOT = 8;              // ここより下にはトゲを置かない
const CAMERA_FOLLOW = 0.5;

function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** トゲとアイテムの配置。複数のプレイヤーで1つのコースを共有できる。battle なら妨害アイテムも出る。 */
export class Course {
  constructor(seed, battle = false) {
    this.seed = seed;
    this.battle = battle;
    this.random = random(seed);
    this.itemRandom = random(seed ^ 0x5bd1e995);   // トゲとは別の乱数。アイテムを変えてもトゲの配置は変わらない
    this.items = [];               // [{ x, y, type }] 下から順
    this.sides = [[], []];         // [左, 右]。true ならその段にトゲがある
    this.run = [0, 0];
  }

  has(side, slot) {
    if (slot < FIRST_SLOT) return false;
    while (this.sides[0].length <= slot) this.addSlot();
    return this.sides[side][slot];
  }

  /** 高さ low〜high にあるアイテムを [番号, アイテム] で返す。 */
  itemsBetween(low, high) {
    while ((this.items.at(-1)?.y ?? 0) <= high) this.addItem();
    const found = [];
    for (let i = this.items.length - 1; i >= 0 && this.items[i].y >= low; i--) {
      if (this.items[i].y <= high) found.push([i, this.items[i]]);
    }
    return found;
  }

  addItem() {
    const gap = this.battle ? 3 + this.itemRandom() * 3 : 5 + this.itemRandom() * 4;
    const roll = this.itemRandom();
    const x = 0.4 + this.itemRandom() * (WIDTH - 0.8);
    const type = this.battle && roll < 0.45 ? 'attack' : roll < 0.75 ? 'shield' : 'jet';
    this.items.push({ x, y: (this.items.at(-1)?.y ?? 0) + gap, type });
  }

  addSlot() {
    const slot = this.sides[0].length;
    const height = slot * SLOT;
    const chance = Math.min(0.36 + height * 0.002, 0.52);
    const longest = height < 30 ? 3 : 4;   // 連続するトゲの上限。必ず通れる隙間を残す
    for (const side of [0, 1]) {
      const roll = this.random();
      const on = slot >= FIRST_SLOT && this.run[side] < longest && roll < chance;
      this.run[side] = on ? this.run[side] + 1 : 0;
      this.sides[side].push(on);
    }
  }
}

export class Player {
  constructor(course) {
    this.course = course;
    this.x = WIDTH / 2;
    this.y = 0;
    this.vx = SPEED;
    this.vy = 0;
    this.camera = 0;
    this.best = 0;                 // 到達した最高地点 = スコア
    this.alive = true;
    this.shield = 0;               // 残りの刻み
    this.jet = 0;
    this.safe = false;             // トゲに触れても平気
    this.attacks = 0;              // 妨害アイテムを取った回数
    // 次の2つは中身を書き換えず、必ず新しいものに置き換える（写しを取っても混ざらないように）
    this.taken = new Set();        // 取ったアイテムの番号
    this.traps = [];               // 妨害で増えたトゲの範囲 [{ from, to }]
  }

  /** 1刻み進める。trap は妨害を受けた刻み。起きたことを { jump, bounce, dead, item } で返す。 */
  step(tap, trap = false) {
    const event = { jump: false, bounce: false, dead: false, item: null };
    if (!this.alive) return event;

    if (trap) {
      const from = Math.max(Math.floor(this.y / SLOT) + TRAP_AHEAD, this.traps.at(-1)?.to ?? 0);
      this.traps = [...this.traps, { from, to: from + TRAP_LENGTH }];
    }
    if (this.jet > 0) {
      this.vy = JET_SPEED;
      if (--this.jet === 0) {
        this.vy = JUMP;
        this.shield = Math.max(this.shield, JET_SHIELD);
      }
    } else {
      if (tap) {
        this.vy = JUMP;
        event.jump = true;
      }
      if (this.shield > 0) this.shield--;
    }
    this.vy -= GRAVITY * STEP;
    this.y += this.vy * STEP;
    this.x += this.vx * STEP;

    if (this.x < RADIUS || this.x > WIDTH - RADIUS) {
      const wall = this.x < RADIUS ? RADIUS : WIDTH - RADIUS;
      this.x = 2 * wall - this.x;
      this.vx = -this.vx;
      event.bounce = true;
    }

    this.best = Math.max(this.best, this.y);
    this.camera += Math.max(0, this.y - this.camera) * CAMERA_FOLLOW;

    event.item = this.pickUp();

    const hit = this.hitsSpike();
    if (this.jet > 0 || this.shield > 0) this.safe = true;
    else if (!hit) this.safe = false;     // 切れた瞬間にトゲの中にいたら、抜けるまでは守る
    if (hit && !this.safe) {
      this.alive = false;
      event.dead = true;
    }
    // 守られている間は、床のトゲの上で跳ね返る
    const floor = this.camera - FLOOR + SPIKE + RADIUS;
    if (this.safe && this.y < floor) {
      this.y = floor;
      this.vy = JUMP;
    }
    return event;
  }

  pickUp() {
    const reach = RADIUS + ITEM_RADIUS;
    for (const [i, item] of this.course.itemsBetween(this.y - reach, this.y + reach)) {
      const dx = this.x - item.x;
      const dy = this.y - item.y;
      if (this.taken.has(i) || dx * dx + dy * dy > reach * reach) continue;
      this.taken = new Set(this.taken).add(i);
      if (item.type === 'shield') this.shield = SHIELD;
      else if (item.type === 'jet') this.jet = JET;
      else this.attacks++;
      return item.type;
    }
    return null;
  }

  trapAt(slot) {
    for (let i = this.traps.length - 1; i >= 0; i--) {
      if (slot >= this.traps[i].from && slot < this.traps[i].to) return this.traps[i];
    }
    return null;
  }

  /** この人にとってのトゲ。妨害された範囲は、左右それぞれ4段に1つの隙間だけになる。 */
  hasSpike(side, slot) {
    const trap = this.trapAt(slot);
    return trap ? (slot - trap.from) % 4 !== side * 2 + 1 : this.course.has(side, slot);
  }

  hitsSpike() {
    // 床のトゲは隙間なく並ぶので、山と谷の形をそのまま判定する
    const above = this.y - (this.camera - FLOOR);
    if (above < SPIKE + RADIUS) {
      const near = Math.floor(this.x / SLOT);
      for (let i = near - 1; i <= near + 1; i++) {
        if (hitsTriangle(above, this.x - (i + 0.5) * SLOT)) return true;
      }
    }
    const near = Math.floor(this.y / SLOT);
    for (const side of [0, 1]) {
      const depth = side === 0 ? this.x : WIDTH - this.x;
      if (depth > SPIKE + RADIUS) continue;
      for (let slot = near - 1; slot <= near + 1; slot++) {
        if (this.hasSpike(side, slot) && hitsTriangle(depth, this.y - (slot + 0.5) * SLOT)) return true;
      }
    }
    return false;
  }
}

/** 底辺が壁、先端が内側を向いた直角二等辺三角形とボールの当たり判定。
 *  depth: 壁からボール中心までの距離、along: トゲの中心線からのずれ */
function hitsTriangle(depth, along) {
  const a = Math.abs(along);
  if (depth + a <= SPIKE) return true;
  // 斜辺 (0, SPIKE)-(SPIKE, 0) までの最短距離
  const t = Math.min(1, Math.max(0, (depth - a + SPIKE) / (2 * SPIKE)));
  // Math.hypot は端末によって誤差が違い、対戦相手との結果がずれるので使わない
  const dx = depth - t * SPIKE;
  const dy = a - (1 - t) * SPIKE;
  return dx * dx + dy * dy < RADIUS * RADIUS;
}

export const formatHeight = (m) => `${m.toFixed(2)}m`;
