// どのアプリからでも使える「部屋」。各自が自分の状態を公開し、全員が全員の最新の状態を見る。
//
//   const room = await joinRoom({ app: 'my-game', code: 'ABC234' });
//   room.set({ name: 'さくら', x: 10 });      // 自分の状態を更新（毎フレーム呼んでもよい）
//   room.onChange(() => room.people());       // [{ peer, me, away, state }]
//   room.onEnd = () => {};                    // 切れたあと満員などで戻れなくなったとき
//   room.leave();
//
// ・状態は1人4KBまで。差分ではなく常に「今の全体」を入れる（途中の1回が届かなくても困らない）。
// ・通信が切れても自動でつなぎ直す。その間、相手からは away: true に見え、10秒で一覧から消える。
// ・ほかの人の state は信用できない入力として扱う（形を確かめ、表示は textContent で）。

const INTERVAL = 50;               // 送信の最短間隔（ミリ秒）
const PING = 20_000;
const AWAY = 10_000;
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   // 見間違えやすい 0 O 1 I L を除く

const random = (length, letters) =>
  Array.from(crypto.getRandomValues(new Uint32Array(length)), (n) => letters[n % letters.length]).join('');

/** 推測されにくい部屋番号。 */
export const newCode = () => random(6, LETTERS);

/** 手入力された部屋番号を整える。形がおかしければ null。 */
export function readCode(text) {
  const code = String(text).normalize('NFKC').toUpperCase().replace(/[\s-]/g, '');
  return new RegExp(`^[${LETTERS}]{6}$`).test(code) ? code : null;
}

/** 入れたら Room を返す。満員なら 'full'、つながらなければ 'offline' を message に持つ例外。 */
export function joinRoom({ app, code, server = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}` }) {
  return new Promise((resolve, reject) => {
    const room = new Room(`${server}/rooms/${app}/${code}?key=${random(32, 'abcdefghijklmnopqrstuvwxyz0123456789')}`, code);
    const timer = setTimeout(() => { room.leave(); reject(new Error('offline')); }, 10_000);
    room.onWelcome = () => { clearTimeout(timer); resolve(room); };
    room.onEnd = (reason) => { clearTimeout(timer); reject(new Error(reason)); };
  });
}

class Room {
  constructor(url, code) {
    this.url = url;
    this.code = code;
    this.peer = null;
    this.connected = false;
    this.state = {};
    this.others = new Map();       // peer → { state, awaySince }
    this.listeners = new Set();
    this.retry = 0;
    this.sentAt = 0;
    this.stop = new AbortController();
    const { signal } = this.stop;
    const { document, window } = globalThis;
    // アプリを切り替えて戻ってきたら、待たずにつなぎ直す。離れる直前には送り残しを流す
    document?.addEventListener('visibilitychange', () => (document.hidden ? this.flush() : this.wake()), { signal });
    window?.addEventListener('online', () => this.wake(), { signal });
    window?.addEventListener('pageshow', () => this.wake(), { signal });
    window?.addEventListener('pagehide', () => this.socket?.close(1000), { signal });
    this.ping = setInterval(() => this.check(), PING);
    this.connect();
  }

  // ---- アプリが使うもの ----

  people() {
    return [
      { peer: this.peer, me: true, away: !this.connected, state: this.state },
      ...[...this.others].map(([peer, o]) => ({ peer, me: false, away: !!o.awaySince, state: o.state })),
    ];
  }

  set(patch) {
    this.state = { ...this.state, ...patch };
    this.dirty = true;
    const rest = this.sentAt + INTERVAL - Date.now();
    if (rest <= 0) this.flush();
    else this.timer ??= setTimeout(() => this.flush(), rest);
    this.changed();
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  leave() {
    if (this.ended) return;
    this.ended = true;
    this.stop.abort();
    clearInterval(this.ping);
    clearTimeout(this.timer);
    clearTimeout(this.reconnect);
    this.listeners.clear();
    this.socket?.close(1000);
  }

  // ---- 通信 ----

  connect() {
    clearTimeout(this.reconnect);
    const socket = new WebSocket(this.url);
    this.socket = socket;
    socket.onmessage = ({ data }) => {
      if (socket !== this.socket || this.ended) return;
      this.heardAt = Date.now();
      if (data !== 'pong') this.receive(JSON.parse(data));
    };
    socket.onclose = ({ code, reason }) => {
      if (socket !== this.socket || this.ended) return;
      this.connected = false;
      if (code === 4003 || code === 4001) {      // 満員、または同じページの別の接続に置き換わった
        const end = this.onEnd;
        this.leave();
        end?.(reason);
        return;
      }
      this.reconnect = setTimeout(() => this.connect(), Math.min(500 * 2 ** this.retry++, 8000));
      this.changed();
    };
  }

  receive({ type, peer, state, others }) {
    if (type === 'welcome') {
      this.peer = peer;
      this.connected = true;
      this.retry = 0;
      for (const id of this.others.keys()) if (!others.includes(id)) this.away(id);
      for (const id of others) if (!this.others.has(id)) this.others.set(id, { state: {} });
      this.dirty = true;
      this.flush();
      this.onWelcome?.();
    } else if (type === 'joined') {
      if (!this.others.has(peer)) this.others.set(peer, { state: {} });
      this.dirty = true;
      this.flush();
    } else if (type === 'state') {
      this.others.set(peer, { state });
    } else if (type === 'left') {
      this.others.delete(peer);
    } else if (type === 'lost') {
      this.away(peer);
    }
    this.changed();
  }

  away(peer) {
    const other = this.others.get(peer);
    if (!other || other.awaySince) return;
    const awaySince = Date.now();
    this.others.set(peer, { ...other, awaySince });
    setTimeout(() => {
      if (this.others.get(peer)?.awaySince === awaySince) {
        this.others.delete(peer);
        this.changed();
      }
    }, AWAY);
  }

  flush() {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (!this.dirty || !this.connected || this.socket.readyState !== WebSocket.OPEN) return;
    this.dirty = false;
    this.sentAt = Date.now();
    this.socket.send(JSON.stringify(this.state));
  }

  check() {
    if (!this.connected) return;
    if (Date.now() - this.heardAt > PING * 2.5) this.restart();     // つながっているように見えて切れている
    else if (this.socket.readyState === WebSocket.OPEN) this.socket.send('ping');
  }

  wake() {
    if (this.ended || globalThis.document?.hidden) return;
    if (this.socket.readyState > WebSocket.OPEN) this.connect();
    else this.probe();
  }

  /** 戻ってきた直後は、切れているのに気づいていないことがあるので確かめる。 */
  probe() {
    if (this.socket.readyState !== WebSocket.OPEN) return;
    const socket = this.socket;
    const asked = Date.now();
    socket.send('ping');
    setTimeout(() => {
      if (!this.ended && socket === this.socket && this.heardAt < asked) this.restart();
    }, 3000);
  }

  restart() {
    const old = this.socket;
    this.connected = false;
    this.connect();
    old.close();
    this.changed();
  }

  changed() {
    for (const fn of this.listeners) fn();
  }
}
