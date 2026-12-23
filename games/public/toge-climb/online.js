// オンライン対戦の進行（画面には触れない）。通信そのものは shared/room.js が受け持つ。
// 全員が「自分の今の状態」だけを公開し、届いた全員分の状態から各自が同じ結論を出す。
import { joinRoom } from '../shared/room.js';
import { RULES, cleanName, decodeTaps, encodeTaps } from './replay.js';

export const MAX_TRAPS = 60;       // 1試合で受ける妨害の上限
export const LIMIT = 120 * 60;     // 1試合の長さ（刻み） = 60秒
export const MAX_TAPS = 1300;      // 1回に送れる量（4KB）を超えないための上限
const SILENCE = 8000;              // これだけ記録が届かなければ離脱とみなす（ミリ秒）

export class Match {
  /** onChange(): 顔ぶれや準備状態が変わった / onStart({ seed, rivals }): 試合開始 / onLost(): 部屋に戻れなくなった */
  static async join(code, { name, skin }, handlers, server) {
    return new Match(await joinRoom({ app: 'toge-climb', code, server }), { name, skin }, handlers);
  }

  constructor(room, { name, skin }, { onChange, onStart, onLost }) {
    Object.assign(this, { room, code: room.code, onChange, onStart });
    this.ready = false;
    this.seen = 0;                 // 見たことのある最大の試合番号
    this.match = null;
    this.heard = new Map();        // peer → 最後に記録が進んだ時刻
    room.set({ v: RULES, name: cleanName(name), skin, since: Date.now(), ready: false, match: null, tape: null });
    room.onChange(() => this.update());
    room.onEnd = onLost;
  }

  get connected() { return this.room.connected; }

  /** 古い（または新しい）版のゲームを開いている人がいる。 */
  get mismatched() { return this.room.people().some((p) => !p.me && !p.away && p.state.v && p.state.v !== RULES); }

  members() {
    return this.room.people()
      .filter((p) => p.state.v === RULES)
      .map(({ peer, me, away, state }) => ({
        peer,
        me,
        away,
        name: cleanName(state.name),
        skin: String(state.skin ?? ''),
        since: Number(state.since) || 0,
        ready: state.ready === true && !away,
        playing: !!state.tape && state.tape.o !== true,
        match: validMatch(state.match),
        tape: state.tape,
      }))
      .sort((a, b) => a.since - b.since || (a.peer < b.peer ? -1 : 1));
  }

  setReady(ready) {
    this.update();                 // 準備する前に見えている試合は、過去のものとして数えておく
    this.ready = ready;
    this.room.set({ ready });
  }

  update() {
    const all = this.members();
    const me = all.find((m) => m.me);
    const newest = all.map((m) => m.match).filter((m) => m && m.n > this.seen).sort((a, b) => b.n - a.n)[0];
    if (newest) this.seen = newest.n;

    if (this.ready) {
      if (newest?.players.includes(me.peer)) return this.start(newest, all, null);
      // 全員の準備がそろったら、最も早く入った人が代表して試合を作る
      if (!newest && all.length >= 2 && all.every((m) => m.ready) && all[0].me) {
        const match = {
          n: ++this.seen,
          seed: Math.floor(Math.random() * 2 ** 32),
          players: all.map((m) => m.peer),
        };
        return this.start(match, all, match);
      }
    }
    this.onChange();
  }

  start(match, all, publish) {
    this.ready = false;
    this.match = match;
    const rivals = all.filter((m) => !m.me && match.players.includes(m.peer));
    this.heard = new Map(rivals.map((m) => [m.peer, Date.now()]));
    this.room.set({ ready: false, match: publish, tape: { n: match.n, t: '', x: '', s: 0, o: false } });
    this.onStart({ seed: match.seed, rivals: rivals.map(({ peer, name, skin }) => ({ peer, name, skin })) });
  }

  /** 自分の記録を公開する。毎回、最初からの全体を送るので途中が欠けても困らない。 */
  sendTape({ taps, traps, step }, over) {
    this.room.set({ tape: { n: this.match.n, t: encodeTaps(taps), x: encodeTaps(traps), s: step, o: over } });
  }

  /** 届いている相手の記録を Rival に反映する。 */
  receive(peer, rival) {
    if (rival.over) return;
    const member = this.members().find((m) => m.peer === peer);
    const tape = member?.tape;
    if (tape && tape.n === this.match.n && Number.isInteger(tape.s) && tape.s >= rival.known && tape.s <= LIMIT) {
      const taps = decodeTaps(tape.t);
      const traps = decodeTaps(tape.x);
      if (taps && traps && taps.length <= MAX_TAPS && traps.length <= MAX_TRAPS) {
        if (tape.s > rival.known) this.heard.set(peer, Date.now());
        rival.taps = taps;
        rival.traps = traps;
        rival.known = tape.s;
        rival.over = tape.o === true;
      }
    }
    // 退出、または長い音信不通。届いた分までの記録で確定する
    if (!member || Date.now() - this.heard.get(peer) > SILENCE) rival.over = true;
  }

  leave() { this.room.leave(); }
}

function validMatch(match) {
  const ok = match && Number.isInteger(match.n) && match.n > 0 && match.n < 1e6
    && Number.isInteger(match.seed) && match.seed >= 0 && match.seed < 2 ** 32
    && Array.isArray(match.players);
  return ok ? match : null;
}
