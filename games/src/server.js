// すべてのアプリが共通で使う対戦サーバー。アプリの中身は何も知らず、
// 同じ部屋の人どうしの「今の状態」（JSON）を中継するだけ。
//   wss://<ホスト>/rooms/<アプリ名>/<部屋番号>?key=<ページごとの秘密の値>
// public/ 以下のファイルは Cloudflare が直接返すので、ここには届かない。
import { DurableObject } from 'cloudflare:workers';

const MAX_PEOPLE = 8;
const MAX_BYTES = 4096;            // 1人の状態の上限
const RATE = 40;                   // 1人が1秒に送れる回数
const BURST = 80;
const SILENCE = 60_000;            // これだけ応答のない接続は切れたとみなす

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const [, app, code] = /^\/rooms\/([a-z0-9-]{1,32})\/([A-Z0-9]{4,12})$/.exec(url.pathname) ?? [];
    if (!app) return new Response('Not found', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket only', { status: 426 });
    // ほかのサイトのページからこのサーバーを使わせない
    const origin = request.headers.get('Origin');
    if (origin && new URL(origin).host !== url.host) return new Response('Forbidden', { status: 403 });
    if (!/^[a-z0-9]{16,64}$/.test(url.searchParams.get('key') ?? '')) return new Response('Bad key', { status: 400 });
    const { success } = await env.JOINS.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'local' });
    if (!success) return new Response('Too many requests', { status: 429 });
    return env.ROOMS.getByName(`${app}/${code}`).fetch(request);
  },
};

/** 1部屋 = 1インスタンス。状態は保存しない（休止から復帰しても困らないよう、参加者名だけ接続に添える）。 */
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.budgets = new Map();      // 接続 → 送信回数の残り
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async fetch(request) {
    const peer = await publicId(new URL(request.url).searchParams.get('key'));
    const { 0: client, 1: server } = new WebSocketPair();
    this.dropSilent();

    // 同じページからの再接続なら、古い接続と置き換える
    for (const ws of this.ctx.getWebSockets(peer)) ws.close(4001, 'replaced');
    const others = this.open().filter((ws) => nameOf(ws) !== peer);
    if (others.length >= MAX_PEOPLE) {
      server.accept();
      server.close(4003, 'full');
      return new Response(null, { status: 101, webSocket: client });
    }

    this.ctx.acceptWebSocket(server, [peer]);
    server.serializeAttachment({ peer, since: Date.now() });
    server.send(JSON.stringify({ type: 'welcome', peer, others: [...new Set(others.map(nameOf))] }));
    // 受け取った人は自分の状態を送り直すので、サーバーが状態を覚えておく必要がない
    this.broadcast({ type: 'joined', peer }, peer);
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, message) {
    if (!this.withinBudget(ws)) return ws.close(1008, 'too many messages');
    if (typeof message !== 'string' || new TextEncoder().encode(message).length > MAX_BYTES) return ws.close(1009, 'too large');
    let state;
    try { state = JSON.parse(message); } catch { /* 下で弾く */ }
    if (state === null || typeof state !== 'object' || Array.isArray(state)) return ws.close(1007, 'bad message');
    this.dropSilent();
    this.broadcast({ type: 'state', peer: nameOf(ws), state }, nameOf(ws));
  }

  webSocketClose(ws, code) {
    this.gone(ws, code === 1000);
    try { ws.close(1000); } catch { /* すでに閉じている */ }
  }

  webSocketError(ws) {
    this.gone(ws, false);
  }

  /** 自分から退出したなら left、通信が切れただけなら lost を知らせる。 */
  gone(ws, onPurpose) {
    this.budgets.delete(ws);
    const peer = nameOf(ws);
    if (this.open().some((other) => other !== ws && nameOf(other) === peer)) return;   // もう再接続している
    this.broadcast({ type: onPurpose ? 'left' : 'lost', peer }, peer);
  }

  open() {
    return this.ctx.getWebSockets().filter((ws) => ws.readyState === WebSocket.READY_STATE_OPEN);
  }

  broadcast(message, except) {
    const text = JSON.stringify(message);
    for (const ws of this.open()) {
      if (nameOf(ws) === except) continue;
      try { ws.send(text); } catch { /* 閉じかけの接続 */ }
    }
  }

  dropSilent() {
    const now = Date.now();
    for (const ws of this.open()) {
      const heard = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? ws.deserializeAttachment().since;
      if (now - heard > SILENCE) {
        this.gone(ws, false);
        ws.close(4000, 'silent');
      }
    }
  }

  withinBudget(ws) {
    const now = Date.now();
    const budget = this.budgets.get(ws) ?? { left: BURST, at: now };
    budget.left = Math.min(BURST, budget.left + ((now - budget.at) / 1000) * RATE) - 1;
    budget.at = now;
    this.budgets.set(ws, budget);
    return budget.left >= 0;
  }
}

const nameOf = (ws) => ws.deserializeAttachment().peer;

/** 秘密の値から、ほかの人に見せてよい参加者名を作る（他人になりすませないようにする）。 */
async function publicId(key) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return [...new Uint8Array(hash).slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
