import test from 'node:test';
import assert from 'node:assert/strict';
import { Course, Player } from '../core.js';
import { Rival, decodeTaps, encodeTaps, fromCode, toCode } from '../replay.js';
import { LIMIT, MAX_TAPS, Room } from '../online.js';
import { fakeClaude } from './fake-room.js';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function play(seed, every) {
  const player = new Player(new Course(seed));
  const taps = [];
  let end = 0;
  for (; player.alive; end++) {
    const tap = end % every === 0;
    if (tap) taps.push(end);
    player.step(tap);
  }
  return { player, replay: { seed, taps, end, name: 'さくら-1' } };
}

test('ゴーストのコードから、元のプレイが寸分違わず再現される', () => {
  for (let seed = 1; seed < 40; seed++) {
    const { player, replay } = play(seed * 1e8, 34 + (seed % 5));
    const read = fromCode(`こんな文章の\n${toCode(replay)}\nあいだでも`);
    assert.equal(read.height, player.best);
    assert.equal(read.name, 'さくら-1');
    assert.deepEqual(read.taps, replay.taps);
  }
});

test('壊れたコードは受け付けない', () => {
  for (const text of ['', 'こんにちは', 'TC1-1-a--', 'TC1-zzzzzzz-a-0-x', 'TC1-1-zzzzz-0-x', 'TC1-1-a-0..1-x', 'TC1-1-a-1.0-x', 'TC0-1-a-0-x']) {
    assert.equal(fromCode(text), null, text);
  }
  assert.equal(decodeTaps(undefined), null);
});

test('途中までしか届いていない記録は、届いた所で止まって待つ', () => {
  const { player, replay } = play(7, 35);
  const rival = new Rival(new Course(7));
  rival.taps = replay.taps.filter((t) => t < 60);
  rival.known = 60;
  for (let i = 0; i < 200; i++) rival.advance(i);
  assert.equal(rival.step, 60);
  assert.equal(rival.done, false);
  Object.assign(rival, { taps: replay.taps, known: replay.end, over: true });
  while (!rival.done) rival.advance(Infinity);
  assert.equal(rival.player.best, player.best);
});

test('連打し続けても、送る記録は4KBに収まる', () => {
  const taps = Array.from({ length: MAX_TAPS }, (_, i) => Math.floor((i * LIMIT) / MAX_TAPS));
  assert.ok(JSON.stringify({ v: 1, name: 'あ'.repeat(10), since: Date.now(), ready: false, match: { n: 1, seed: 2 ** 32, players: Array(8).fill('x'.repeat(16)) }, tape: { n: 1, t: encodeTaps(taps), s: LIMIT, o: false } }).length < 3900);
});

test('部屋: 全員準備OKで同じ試合が始まり、記録が届き、退出は離脱になる', async () => {
  const open = [];
  const enter = async (name) => {
    // connect() はページごとに1回だけつながるので、1プロセスで複数人を演じるため直接組み立てる
    const player = { name, starts: [] };
    const channel = await (await fakeClaude({ delay: 5 }).use('room')).join('match-1234');
    player.room = new Room(channel, '1234', { onChange() {}, onStart: (m) => player.starts.push(m), onLost() {} });
    await player.room.send({ v: 1, name, since: Date.now(), ready: false });
    open.push(player);
    await wait(30);
    return player;
  };
  const a = await enter('A');
  const b = await enter('B');
  const c = await enter('C');
  a.room.setReady(true);
  b.room.setReady(true);
  await wait(40);
  assert.equal(a.starts.length, 0, '全員そろうまでは始まらない');
  c.room.setReady(true);
  await wait(60);
  assert.deepEqual(open.map((p) => p.starts.length), [1, 1, 1]);
  assert.equal(new Set(open.map((p) => p.starts[0].seed)).size, 1);
  assert.deepEqual(a.starts[0].rivals.map((r) => r.name), ['B', 'C']);

  const { peer } = a.starts[0].rivals[0];
  const rival = new Rival(new Course(a.starts[0].seed));
  b.room.sendTape([0, 40], 50, false);
  await wait(30);
  a.room.receive(peer, rival);
  assert.deepEqual([rival.taps, rival.known, rival.over], [[0, 40], 50, false]);
  b.room.leave();
  await wait(30);
  a.room.receive(peer, rival);
  assert.equal(rival.over, true);

  // 残った2人で再戦。前の試合の情報が残っていても混ざらない
  a.room.setReady(true);
  await wait(30);
  assert.equal(a.starts.length, 1);
  c.room.setReady(true);
  await wait(60);
  assert.equal(a.starts.length, 2);
  assert.equal(c.starts.length, 2);
  assert.equal(a.starts[1].seed, c.starts[1].seed);
  assert.notEqual(a.starts[1].seed, a.starts[0].seed);
  a.room.leave();
  c.room.leave();
});
