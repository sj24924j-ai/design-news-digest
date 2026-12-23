import test from 'node:test';
import assert from 'node:assert/strict';
import { Course, Player } from '../public/toge-climb/core.js';
import { Rival, decodeTaps, encodeTaps, fromCode, toCode } from '../public/toge-climb/replay.js';
import { LIMIT, MAX_TAPS, MAX_TRAPS } from '../public/toge-climb/online.js';

function play(seed, every, battle = false) {
  const player = new Player(new Course(seed, battle));
  const taps = [];
  const traps = [];
  let end = 0;
  for (; player.alive; end++) {
    const tap = end % every === 0;
    if (tap) taps.push(end);
    const trap = battle && end % 90 === 50;
    if (trap) traps.push(end);
    player.step(tap, trap);
  }
  return { player, replay: { seed, battle, taps, traps, end, name: 'さくら-1' } };
}

test('ゴーストのコードから、元のプレイが寸分違わず再現される', () => {
  for (let seed = 1; seed < 40; seed++) {
    const { player, replay } = play(seed * 1e8, 34 + (seed % 5), seed % 2 === 0);
    const read = fromCode(`こんな文章の\n${toCode(replay)}\nあいだでも`);
    assert.equal(read.height, player.best);
    assert.equal(read.name, 'さくら-1');
    assert.deepEqual([read.taps, read.traps, read.battle], [replay.taps, replay.traps, replay.battle]);
  }
});

test('壊れたコードは受け付けない', () => {
  for (const text of ['', 'こんにちは', 'TC2s-1-a---', 'TC2s-zzzzzzz-a-0--x', 'TC2s-1-zzzzz-0--x', 'TC2s-1-a-0..1--x', 'TC2s-1-a-1.0--x', 'TC2s-1-a-0-1.0-x', 'TC1-1-a-0-x']) {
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

test('連打し続けても、送る状態は4KBに収まる', () => {
  const taps = Array.from({ length: MAX_TAPS }, (_, i) => Math.floor((i * LIMIT) / MAX_TAPS));
  const traps = Array.from({ length: MAX_TRAPS }, (_, i) => Math.floor((i * LIMIT) / MAX_TRAPS));
  assert.ok(Buffer.byteLength(JSON.stringify({ v: 1, name: 'あ'.repeat(10), skin: 'rainbow', since: Date.now(), ready: false, match: { n: 1, seed: 2 ** 32, players: Array(8).fill('x'.repeat(16)) }, tape: { n: 1, t: encodeTaps(taps), x: encodeTaps(traps), s: LIMIT, o: false } })) < 3900);
});
