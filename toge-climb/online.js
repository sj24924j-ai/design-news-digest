// オンライン対戦の進行（画面には触れない）。
// 通信は claude.ai の room 機能を使う。別のサーバーに載せ替えるときは connect() だけ差し替えればよい。
// 全員が「自分の今の状態」だけを公開し、届いた全員分の状態から各自が同じ結論を出す。
import { RULES, cleanName, decodeTaps, encodeTaps } from './replay.js';

export const LIMIT = 120 * 60;     // 1試合の長さ（刻み） = 60秒
export const MAX_TAPS = 1400;      // 1回に送れる量（4KB）を超えないための上限
const SILENCE = 8000;              // これだけ音沙汰がなければ離脱とみなす（ミリ秒）

let lobby;
/** 使えない環境では null。 */
export function connect() {
  lobby ??= Promise.race([
    Promise.resolve(globalThis.claude?.use?.('room')).then((room) => room ?? null, () => null),
    new Promise((resolve) => setTimeout(resolve, 12000, null)),
  ]).then((room) => {
    if (!room) lobby = undefined;  // 次に押したときにもう一度試す
    return room;
  });
  return lobby;
}

export const randomCode = () => String(Math.floor(Math.random() * 9000) + 1000);

export class Room {
  /** onChange(): 顔ぶれや準備状態が変わった / onStart(match): 試合開始 / onLost(): 部屋との接続が切れた */
  static async join(code, name, handlers) {
    const server = await connect();
    if (!server) return null;
    const room = new Room(await server.join(`match-${code}`), code, handlers);
    await room.send({ v: RULES, name: cleanName(name), since: Date.now(), ready: false, match: null, tape: null });
    return room;
  }

  constructor(channel, code, { onChange, onStart, onLost }) {
    Object.assign(this, { channel, code, onChange, onStart, onLost });
    this.ready = false;
    this.seen = 0;                 // 見たことのある最大の試合番号
    this.match = null;
    this.heard = new Map();        // peer → { known, at }
    this.off = channel.onPeers(() => this.update(), () => this.lost());
  }

  send(patch) {
    return this.channel.presence(patch).catch(() => {});   // 次の送信で最新の状態に追いつく
  }

  members() {
    return this.channel.peers()
      .filter((p) => p.kind === 'viewer' && p.presence.v === RULES)
      .map((p) => ({
        peer: p.peer,
        me: p.sameTab,
        name: cleanName(p.presence.name),
        since: Number(p.presence.since) || 0,
        ready: p.presence.ready === true,
        playing: !!p.presence.tape && p.presence.tape.o !== true,
        match: validMatch(p.presence.match),
        tape: p.presence.tape,
      }))
      .sort((a, b) => a.since - b.since || (a.peer < b.peer ? -1 : 1));
  }

  setReady(ready) {
    this.update();                 // 準備する前に見えている試合は、過去のものとして数えておく
    this.ready = ready;
    this.send({ ready });
    this.update();
  }

  update() {
    if (this.closed) return;
    const all = this.members();
    const me = all.find((m) => m.me);
    const newest = all.map((m) => m.match).filter((m) => m && m.n > this.seen).sort((a, b) => b.n - a.n)[0];
    if (newest) this.seen = newest.n;

    if (this.ready && me) {
      if (newest?.players.includes(me.peer)) return this.start(newest, all, null);
      // 全員の準備がそろったら、最も早く入った人が代表して試合を作る
      const everyone = all.length >= 2 && all.every((m) => (m.me ? this.ready : m.ready));
      if (!newest && everyone && all[0].me) {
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
    this.heard.clear();
    this.send({ ready: false, match: publish, tape: { n: match.n, t: '', s: 0, o: false } });
    const rivals = all.filter((m) => !m.me && match.players.includes(m.peer));
    rivals.forEach((m) => this.heard.set(m.peer, { known: 0, at: Date.now() }));
    this.onStart({ seed: match.seed, rivals: rivals.map(({ peer, name }) => ({ peer, name })) });
  }

  /** 自分の記録を公開する。毎回、最初からの全体を送るので途中が欠けても困らない。 */
  sendTape(taps, step, over) {
    this.send({ tape: { n: this.match.n, t: encodeTaps(taps), s: step, o: over } });
  }

  /** 届いている相手の記録を Rival に反映する。 */
  receive(peer, rival) {
    if (rival.over) return;
    const heard = this.heard.get(peer);
    const member = this.members().find((m) => m.peer === peer);
    const tape = member?.tape;
    if (tape && tape.n === this.match.n && Number.isInteger(tape.s) && tape.s >= rival.known && tape.s <= LIMIT) {
      const taps = decodeTaps(tape.t);
      if (taps && taps.length <= MAX_TAPS) {
        if (tape.s > rival.known) heard.at = Date.now();
        rival.taps = taps;
        rival.known = tape.s;
        rival.over = tape.o === true;
      }
    }
    if (!member || Date.now() - heard.at > SILENCE) rival.over = true;   // 離脱。届いた分までの記録で確定
  }

  lost() {
    if (this.closed) return;
    this.closed = true;
    this.onLost();
  }

  leave() {
    this.closed = true;
    this.off();
    this.channel.leave().catch(() => {});
  }
}

function validMatch(match) {
  const ok = match && Number.isInteger(match.n) && match.n > 0 && match.n < 1e6
    && Number.isInteger(match.seed) && match.seed >= 0 && match.seed < 2 ** 32
    && Array.isArray(match.players);
  return ok ? match : null;
}
