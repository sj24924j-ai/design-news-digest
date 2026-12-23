import test from 'node:test';
import assert from 'node:assert/strict';
import { Course, Player, FLOOR } from '../public/toge-climb/core.js';

test('1回のジャンプは参考動画と同じ 0.45m', () => {
  const p = new Player(new Course(1));
  p.step(true);
  while (p.vy > 0) p.step(false);
  assert.equal(p.best.toFixed(2), '0.45');
});

test('タップしなければ床のトゲに落ちる', () => {
  const p = new Player(new Course(1));
  let steps = 0;
  while (p.alive && steps < 1000) { p.step(false); steps++; }
  assert.equal(p.alive, false);
  assert.ok(p.y < 0 && p.y > -FLOOR);
});

test('同じ seed と同じタップなら結果も同じ', () => {
  const play = () => {
    const p = new Player(new Course(42));
    for (let i = 0; i < 5000 && p.alive; i++) p.step(i % 33 === 0);
    return [p.x, p.y, p.best, p.alive];
  };
  assert.deepEqual(play(), play());
});

test('どのコースも 100m まで登れる道がある', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const best = climb(seed, 100);
    assert.ok(best >= 100, `seed ${seed} は ${best.toFixed(2)}m で行き止まり`);
  }
});

// 1/12秒ごとに「タップする・しない」を枝分かれさせ、有望なものだけ残して探す
function climb(seed, goal) {
  const course = new Course(seed);
  let beam = [new Player(course)];
  let best = 0;
  for (let turn = 0; turn < 4000 && best < goal && beam.length; turn++) {
    const next = [];
    for (const p of beam) {
      for (const tap of [true, false]) {
        const q = Object.assign(new Player(course), p);
        for (let i = 0; i < 10 && q.alive; i++) q.step(tap && i === 0);
        if (q.alive) next.push(q);
      }
    }
    // 高さだけで選ぶと全滅しやすいので、近い状態は1つにまとめて多様性を残す
    const seen = new Map();
    for (const q of next) seen.set(`${q.y.toFixed(1)}/${q.vy.toFixed(0)}/${q.vx}`, q);
    beam = [...seen.values()].sort((a, b) => b.y - a.y).slice(0, 80);
    best = Math.max(best, ...beam.map((q) => q.best));
  }
  return best;
}
