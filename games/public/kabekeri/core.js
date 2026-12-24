// ゲームのルールだけを持つ部分（描画・音・入力には触れない）。長さの単位はマス、時間は秒。
// 同じ seed と同じ入力なら必ず同じ結果になる。
import { COLS, FLOOR_ROWS } from './course.js';

export const STEP = 1 / 120;       // 物理の刻み幅
export const HALF = 0.36;          // 体の幅の半分
export const TALL = 1.15;          // 体の高さ

const RUN = 13;                    // 壁を蹴ったときの横の速さ
const LEAP = 13;                   // 同じく上向きの速さ
const JUST_LEAP = 14.4;            // ジャストで蹴ったとき
const HOLD_GRAVITY = 26;           // 押し続けている間の、上昇中の重力（弱いので高く飛ぶ）
const RISE_GRAVITY = 62;           // 離したあとの、上昇中の重力
const FALL_GRAVITY = 45;
const FALL_MAX = 20;
const GRIP = 30;                   // 壁に着いてからこの刻みまでは、ずり落ちない（ペンキの壁では効かない）
const SLIDE = { speed: 2.2, gravity: 12 };
const PAINT = { speed: 9, gravity: 34 };
const BUFFER = 14;                 // 壁に着く前のタップを覚えておく長さ（刻み）
const JUST = 10;                   // 壁に着いてからこの刻みまでに蹴れば「ジャスト」
const LINE_BOUNCE = 19;            // 物干しロープで跳ねる速さ
const STOMP_BOUNCE = 15;
export const LINE_TOP = 0.5;       // ロープはマスの真ん中の高さ

export const PORTION = 10;         // せいろ10枚で、1回だけ身代わりになる
export const MAX_TRAYS = 30;
const CROW_TRAYS = 3;
const SAFE = 150;                  // 身代わりのあと、何にも当たらない長さ（刻み）

const STEAM = { period: 300, warn: 150, blow: 216 };   // 刻み。warn から震え、blow から吹く
export const STEAM_REACH = 2.6;
const CROW_SPEED = 2.4;

const TSUYU_START = -7;
const TSUYU_GAP = 12;              // つゆは、これ以上は引き離せない
const tsuyuSpeed = (floor) => Math.min(4.4, 1.6 + floor * 0.028);

export const floorAt = (y) => Math.max(1, Math.floor(y / FLOOR_ROWS) + 1);

/** 湯気の様子。power は 0（止まっている）〜1、warn は吹く直前か。 */
export function steamAt(row, t) {
  const phase = (t + row * 97) % STEAM.period;
  if (phase < STEAM.blow) return { power: 0, warn: phase >= STEAM.warn };
  return { power: Math.min(1, (phase - STEAM.blow) / 12, (STEAM.period - phase) / 12), warn: false };
}

/** カラスの位置。その行の空いている範囲を往復する。 */
export function crowAt(course, col, row, t) {
  let [low, high] = [col, col];
  while (!course.solid(low - 1, row)) low--;
  while (!course.solid(high + 1, row)) high++;
  const span = Math.max(0.01, high - low - 0.2);
  const way = (t * STEP * CROW_SPEED + row * 1.7) % (2 * span);
  return { x: low + 0.6 + (way < span ? way : 2 * span - way), y: row + 0.5, dir: way < span ? 1 : -1 };
}

/** そのマスに接している壁の向き（-1 左 / 1 右）。 */
export const sideOf = (course, col, row) => (course.solid(col - 1, row) ? -1 : 1);

export class Player {
  constructor(course) {
    this.course = course;
    this.t = 0;
    this.x = COLS / 2;
    this.y = 0;                    // 足の裏の高さ
    this.vx = 0;
    this.vy = 0;
    this.mode = 'ground';          // ground | wall | air
    this.side = -1;                // wall のとき、壁がある側
    this.face = 1;                 // 次に飛ぶ向き
    this.touched = 0;              // 壁に着いてからの刻み
    this.buffer = 0;
    this.best = 0;
    this.combo = 0;                // 続けて出したジャストの数
    this.topCombo = 0;
    this.kicks = 0;
    this.trays = 0;
    this.safe = 0;
    this.started = false;
    this.tsuyu = TSUYU_START;
    this.alive = true;
    this.cause = '';
    this.taken = new Set();        // 取ったせいろ・踏んだカラス。書き換えず、必ず置き換える（写しと混ざらないように）
  }

  get floor() { return floorAt(this.best); }

  /** 1刻み進める。press は押した瞬間、held は押している間。起きたことを返す。 */
  step(press, held) {
    const event = {};
    if (!this.alive) return event;
    this.t++;
    this.buffer = press ? BUFFER : Math.max(0, this.buffer - 1);
    if (this.safe > 0) this.safe--;
    if (this.buffer > 0 && this.mode !== 'air') this.leap(event);

    if (this.mode === 'wall') this.slide();
    else if (this.mode === 'air') this.fly(held, event);

    this.best = Math.max(this.best, this.y);
    this.pickUp(event);
    this.meetHazards(event);
    if (this.started && this.alive) this.riseTsuyu(event);
    return event;
  }

  leap(event) {
    const fromWall = this.mode === 'wall';
    const just = fromWall && this.touched <= JUST;
    this.combo = just ? this.combo + 1 : 0;
    this.topCombo = Math.max(this.topCombo, this.combo);
    if (fromWall) {
      this.face = -this.side;
      this.kicks++;
    }
    this.vx = RUN * this.face;
    this.vy = just ? JUST_LEAP : LEAP;
    this.mode = 'air';
    this.buffer = 0;
    this.started = true;
    event.kick = { fromWall, just };
  }

  /** 体の、下から low〜high の部分が、x の列でビルに重なるか。 */
  blocked(col, low, high) {
    for (let row = Math.floor(this.y + low); row <= Math.floor(this.y + high); row++) {
      if (this.course.solid(col, row)) return true;
    }
    return false;
  }

  slide() {
    this.touched++;
    const wet = this.course.cell(Math.floor(this.x), Math.floor(this.y + 0.5)) === 'p';
    const { speed, gravity } = wet ? PAINT : SLIDE;
    this.vy = this.vy > 0 ? Math.max(0, this.vy - RISE_GRAVITY * STEP) : !wet && this.touched <= GRIP ? 0 : Math.max(-speed, this.vy - gravity * STEP);
    this.moveY();
    if (this.mode === 'wall' && !this.blocked(Math.floor(this.x + this.side * (HALF + 0.05)), 0.1, 0.9)) {
      this.mode = 'air';           // 壁が途切れたら、その側へ流れる
      this.vx = this.side * 4;
    }
  }

  fly(held, event) {
    const gravity = this.vy <= 0 ? FALL_GRAVITY : held ? HOLD_GRAVITY : RISE_GRAVITY;
    this.vy = Math.max(-FALL_MAX, this.vy - gravity * STEP);
    this.moveX();
    if (this.mode === 'air' && this.vy < 0 && this.landOnLine()) {
      this.vy = LINE_BOUNCE;
      event.line = true;
    }
    this.moveY();
    if (this.mode === 'wall') event.touch = true;
    if (this.mode === 'ground') event.land = true;
  }

  moveX() {
    this.x += this.vx * STEP;
    const side = Math.sign(this.vx);
    const col = Math.floor(this.x + side * HALF);
    if (!this.blocked(col, 0.02, TALL - 0.02)) return;
    if (!this.blocked(col, 0.45, TALL - 0.02)) {       // 足先だけ引っかかったら、乗り上げる
      this.y = Math.floor(this.y + 0.45);
      this.vy = Math.max(0, this.vy);
      return;
    }
    if (!this.blocked(col, 0.02, 0.9)) {               // 頭だけ当たったら、下をくぐる
      this.y = Math.floor(this.y + TALL) - TALL - 1e-6;
      return;
    }
    this.x = side > 0 ? col - HALF : col + 1 + HALF;
    this.mode = 'wall';
    this.side = side;
    this.touched = 0;
    this.vx = 0;
    if (this.vy > 0) this.vy *= 0.55;
  }

  moveY() {
    const y = this.y + this.vy * STEP;
    const cols = [Math.floor(this.x - HALF + 0.02), Math.floor(this.x + HALF - 0.02)];
    const hit = (row) => cols.some((col) => this.course.solid(col, row));
    if (this.vy < 0 && hit(Math.floor(y))) {
      this.y = Math.floor(y) + 1;
      this.vx = 0;
      this.vy = 0;
      this.mode = 'ground';
      this.combo = 0;
      this.face = this.wayOut(Math.floor(y));
    } else if (this.vy > 0 && hit(Math.floor(y + TALL))) {
      // 天井では止まらず、下面に沿って滑る。角を抜けたら、残った勢いでまた上がる
      this.y = Math.floor(y + TALL) - TALL - 1e-6;
    } else {
      this.y = y;
    }
  }

  /** 出っ張りに乗ったとき、次に飛ぶ向き。壁につながっていない側。 */
  wayOut(row) {
    const reaches = (way) => {
      let col = Math.floor(this.x);
      while (col >= 0 && col < COLS && this.course.solid(col, row)) col += way;
      return col < 0 || col >= COLS;
    };
    const [left, right] = [reaches(-1), reaches(1)];
    if (left === right) return this.face;
    return left ? 1 : -1;
  }

  landOnLine() {
    const next = this.y + this.vy * STEP;
    const top = Math.floor(this.y - LINE_TOP) + LINE_TOP;
    return next < top && this.y >= top && this.course.cell(Math.floor(this.x), Math.floor(top)) === '=';
  }

  pickUp(event) {
    const col = Math.floor(this.x);
    for (let row = Math.floor(this.y); row <= Math.floor(this.y + TALL); row++) {
      for (let c = col - 1; c <= col + 1; c++) {
        const id = row * COLS + c;
        if (this.course.cell(c, row) !== 'o' || this.taken.has(id)) continue;
        if (Math.abs(c + 0.5 - this.x) > 0.8) continue;
        this.taken = new Set(this.taken).add(id);
        this.trays = Math.min(MAX_TRAYS, this.trays + 1);
        event.tray = { x: c + 0.5, y: row + 0.5 };
      }
    }
  }

  meetHazards(event) {
    const [x0, x1, y0, y1] = [this.x - HALF, this.x + HALF, this.y, this.y + TALL];
    const touches = (l, r, b, t) => x1 > l && x0 < r && y1 > b && y0 < t;
    for (let row = Math.floor(y0) - 1; row <= Math.floor(y1) + 1; row++) {
      const cells = this.course.row(Math.max(0, row));
      for (let col = 0; row >= 0 && col < COLS; col++) {
        const c = cells[col];
        if (c === 'x') {
          const left = sideOf(this.course, col, row) < 0 ? col : col + 0.7;
          if (touches(left, left + 0.3, row + 0.2, row + 0.8)) this.hurt('spike', event);
        } else if (c === 'v') {
          if (steamAt(row, this.t).power < 0.5) continue;
          const left = sideOf(this.course, col, row) < 0 ? col : col + 1 - STEAM_REACH;
          if (touches(left, left + STEAM_REACH, row + 0.2, row + 0.8)) this.hurt('steam', event);
        } else if (c === 'b' && !this.taken.has(row * COLS + col)) {
          const crow = crowAt(this.course, col, row, this.t);
          if (!touches(crow.x - 0.4, crow.x + 0.4, crow.y - 0.28, crow.y + 0.3)) continue;
          if (this.mode === 'air' && this.vy < 0 && this.y > crow.y - 0.15) {
            this.taken = new Set(this.taken).add(row * COLS + col);
            this.trays = Math.min(MAX_TRAYS, this.trays + CROW_TRAYS);
            this.vy = STOMP_BOUNCE;
            event.stomp = crow;
          } else {
            this.hurt('crow', event);
          }
        }
      }
    }
  }

  riseTsuyu(event) {
    this.tsuyu = Math.max(this.tsuyu + tsuyuSpeed(this.floor) * STEP, this.y - TSUYU_GAP);
    if (this.y > this.tsuyu - 0.3) return;
    this.safe = 0;
    this.hurt('tsuyu', event);
    if (!this.alive) return;
    this.vy = 26;                  // 身代わりがあれば、つゆから飛び出す
    this.vx = 0;
    this.mode = 'air';
    this.vx = this.face * 3;
  }

  hurt(cause, event) {
    if (this.safe > 0 || !this.alive) return;
    if (this.trays >= PORTION) {
      this.trays -= PORTION;
      this.safe = SAFE;
      this.combo = 0;
      event.hurt = cause;
    } else {
      this.alive = false;
      this.cause = cause;
      event.dead = cause;
    }
  }
}
