// 「ひとり大勢」のルール。同じ路地に自分が何人も続けて挑み、前の自分は「分身」として同じ動きをくり返す。
//   ・倒れた原因（トゲ・カラス・換気扇）は、次の人からなくなる。つゆに飲まれた人は、つゆを飲んで勢いを弱める
//   ・倒れた場所には座布団が残り、さわると分身が上へ投げてくれる（その人が持っていたせいろももらえる）
//   ・動いている分身の頭は、上から踏むと高く跳ねる（どちらも1人につき1回。判定は core.js の meetMates）
import { Course } from './course.js';
import { Player } from './core.js';

export const TEAM_SIZE = 5;
const THIRST = 0.9;                // つゆに飲まれた人が1人いるごとの、つゆの速さの倍率

export class Team {
  constructor(seed) {
    this.course = new Course(seed);
    this.mates = [];               // [{ track, end, trays, killer, stomps, cause, best, floor }]
    this.next();
  }

  /** 次の人を地上に立たせる。 */
  next() {
    const thirsty = this.mates.filter((m) => m.cause === 'tsuyu').length;
    this.track = [];
    this.stomps = [];
    this.player = new Player(this.course, { rush: THIRST ** thirsty, mates: this.mates });
    return this.player;
  }

  /** Player を1刻み進めるたびに呼び、動きを残す。 */
  record(event) {
    const p = this.player;
    if (!p.started) return;
    this.track[p.time] = { x: p.x, y: p.y, vx: p.vx, vy: p.vy, mode: p.mode, side: p.side, face: p.face };
    if (event.stomp) this.stomps.push([p.time, event.stomp.id]);
  }

  /** 倒れた人を分身に加える。まだ続きがあれば true。 */
  finish() {
    const p = this.player;
    this.mates = [...this.mates, {
      track: this.track, stomps: this.stomps, end: { x: p.x, y: p.y },
      trays: p.trays, killer: p.killer, cause: p.cause, best: p.best, floor: p.floor,
    }];
    return this.mates.length < TEAM_SIZE;
  }

  get best() { return Math.max(0, ...this.mates.map((m) => m.best)); }
}
