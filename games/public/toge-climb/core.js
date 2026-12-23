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

/** トゲの配置。複数のプレイヤーで1つのコースを共有できる。 */
export class Course {
  constructor(seed) {
    this.seed = seed;
    this.random = random(seed);
    this.sides = [[], []];         // [左, 右]。true ならその段にトゲがある
    this.run = [0, 0];
  }

  has(side, slot) {
    if (slot < FIRST_SLOT) return false;
    while (this.sides[0].length <= slot) this.addSlot();
    return this.sides[side][slot];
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
  }

  /** 1刻み進める。起きたことを { jump, bounce, dead } で返す。 */
  step(tap) {
    const event = { jump: false, bounce: false, dead: false };
    if (!this.alive) return event;

    if (tap) {
      this.vy = JUMP;
      event.jump = true;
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

    if (this.hitsSpike()) {
      this.alive = false;
      event.dead = true;
    }
    return event;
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
        if (this.course.has(side, slot) && hitsTriangle(depth, this.y - (slot + 0.5) * SLOT)) return true;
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
