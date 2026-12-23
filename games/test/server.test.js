import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { Course } from '../public/toge-climb/core.js';
import { Rival } from '../public/toge-climb/replay.js';
import { Match } from '../public/toge-climb/online.js';
import { joinRoom, newCode, readCode } from '../public/shared/room.js';
import { startServer } from './local-server.js';

let local, server;
before(async () => { local = await startServer(); server = `ws://${local.host}`; });
after(() => local?.stop());

async function until(check, what, ms = 3000) {
  const limit = Date.now() + ms;
  while (!check()) {
    if (Date.now() > limit) assert.fail(`待っても起きなかった: ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const key = 'k'.repeat(32);
const closeCode = (url, send) => new Promise((resolve) => {
  const ws = new WebSocket(url);
  ws.onopen = () => send?.(ws);
  ws.onclose = (e) => resolve(e.code);
});

test('部屋番号は手入力のゆれを直し、おかしなものは断る', () => {
  assert.equal(readCode(' ab c-２34 '), 'ABC234');
  for (const bad of ['', 'ABC', 'ABC10O', 'ABCDEFG', 'g=TC1']) assert.equal(readCode(bad), null);
  assert.equal(readCode(newCode())?.length, 6);
});

test('後から来た人にも全員の状態が届き、部屋やアプリをまたいでは届かない', async () => {
  const code = newCode();
  const a = await joinRoom({ app: 'x', code, server });
  a.set({ name: 'A', n: 1 });
  const b = await joinRoom({ app: 'x', code, server });
  const other = await joinRoom({ app: 'y', code, server });
  b.set({ name: 'B' });
  await until(() => b.people()[1]?.state.n === 1 && a.people()[1]?.state.name === 'B', '互いの状態');
  a.set({ n: 2 });
  a.set({ n: 3 });
  await until(() => b.people()[1].state.n === 3, '最後の状態');
  assert.equal(b.people()[1].state.name, 'A');
  assert.equal(other.people().length, 1);
  b.leave();
  await until(() => a.people().length === 1, '退出');
  a.leave();
  other.leave();
});

test('通信が切れても、同じ人として部屋に戻る', async () => {
  const code = newCode();
  const a = await joinRoom({ app: 'x', code, server });
  const b = await joinRoom({ app: 'x', code, server });
  b.set({ name: 'B' });
  await until(() => a.people()[1]?.state.name === 'B', 'Bの状態');
  const { peer } = a.people()[1];
  b.socket.close(3000);
  await until(() => a.people()[1]?.away, '切断が伝わる');
  b.set({ name: 'B2' });
  await until(() => a.people()[1]?.away === false && a.people()[1].state.name === 'B2', '復帰');
  assert.deepEqual(a.people().map((p) => p.peer), [a.peer, peer]);
  a.leave();
  b.leave();
});

test('8人で満員になる', async () => {
  const code = newCode();
  const rooms = await Promise.all(Array.from({ length: 8 }, () => joinRoom({ app: 'x', code, server })));
  await assert.rejects(joinRoom({ app: 'x', code, server }), { message: 'full' });
  rooms[0].leave();
  await wait(200);
  rooms[0] = await joinRoom({ app: 'x', code, server });
  rooms.forEach((r) => r.leave());
});

test('おかしな接続や大きすぎる・多すぎる送信は断る', async () => {
  const room = `${server}/rooms/x/${newCode()}`;
  assert.equal(await closeCode(`${room}?key=${key}`, (ws) => ws.send(JSON.stringify({ a: 'x'.repeat(5000) }))), 1009);
  assert.equal(await closeCode(`${room}?key=${key}`, (ws) => ws.send('[1]')), 1007);
  assert.equal(await closeCode(`${room}?key=${key}`, (ws) => { for (let i = 0; i < 200; i++) ws.send('{}'); }), 1008);
  const http = room.replace('ws:', 'http:');
  const upgrade = { Upgrade: 'websocket', Connection: 'Upgrade' };
  assert.equal((await fetch(`${http}?key=${key}`)).status, 426);
  assert.equal((await fetch(`http://${local.host}/rooms/x/bad!`)).status, 404);
  assert.equal(await statusOf(`${http}?key=short`, upgrade), 400);
  assert.equal(await statusOf(`${http}?key=${key}`, { ...upgrade, Origin: 'https://evil.example' }), 403);
});

// fetch では Upgrade を付けられないので http で直接送る
async function statusOf(url, headers) {
  const { get } = await import('node:http');
  return new Promise((resolve, reject) => {
    get(url, { headers: { ...headers, 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==' } }, (res) => { res.resume(); resolve(res.statusCode); })
      .on('error', reject);
  });
}

test('TOGE CLIMB: 全員準備OKで同じ試合が始まり、記録が届き、再戦できる', async () => {
  const code = newCode();
  const players = [];
  for (const name of ['A', 'B', 'C']) {
    const p = { name, starts: [] };
    p.match = await Match.join(code, name, { onChange() {}, onStart: (m) => p.starts.push(m), onLost() {} }, server);
    players.push(p);
    await wait(20);
  }
  const [a, b, c] = players;
  await until(() => players.every((p) => p.match.members().length === 3), '3人がそろう');
  a.match.setReady(true);
  b.match.setReady(true);
  await wait(150);
  assert.equal(a.starts.length, 0, '全員そろうまでは始まらない');
  c.match.setReady(true);
  await until(() => players.every((p) => p.starts.length === 1), '試合開始');
  assert.equal(new Set(players.map((p) => p.starts[0].seed)).size, 1);
  assert.deepEqual(a.starts[0].rivals.map((r) => r.name), ['B', 'C']);

  const { peer } = a.starts[0].rivals[0];
  const rival = new Rival(new Course(a.starts[0].seed));
  b.match.sendTape([0, 40], 50, false);
  await until(() => { a.match.receive(peer, rival); return rival.known === 50; }, '相手の記録');
  assert.deepEqual([rival.taps, rival.over], [[0, 40], false]);
  b.match.leave();
  await until(() => { a.match.receive(peer, rival); return rival.over; }, '退出で確定');

  a.match.setReady(true);
  await wait(150);
  assert.equal(a.starts.length, 1);
  c.match.setReady(true);
  await until(() => a.starts.length === 2 && c.starts.length === 2, '再戦');
  assert.equal(a.starts[1].seed, c.starts[1].seed);
  assert.notEqual(a.starts[1].seed, a.starts[0].seed);
  a.match.leave();
  c.match.leave();
});
