import test from 'node:test';
import assert from 'node:assert/strict';
import { Course, Player, FLOOR, SHIELD } from '../public/toge-climb/core.js';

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

test('対戦で妨害を受け続けても、登れる道が残る', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const best = climb(seed, 40, true);
    assert.ok(best >= 40, `seed ${seed} は ${best.toFixed(2)}m で行き止まり`);
  }
});

/** 目の前に type のアイテムが1つだけあるコース。 */
function withItem(type) {
  const course = new Course(3, true);
  course.items = [{ x: 1, y: 0.2, type }, { x: 1, y: 1e6, type }];
  return new Player(course);
}

test('シールド中は床に落ちても平気で、切れてから落ちるとおしまい', () => {
  const p = withItem('shield');
  assert.equal(untilItem(p), 'shield');
  for (let i = 0; i < SHIELD - 1; i++) p.step(false);
  assert.equal(p.alive, true);
  for (let i = 0; i < 600 && p.alive; i++) p.step(false);
  assert.equal(p.alive, false);
});

test('ジェットは一気に登り、トゲに当たらず、着地の余裕がある', () => {
  const p = withItem('jet');
  assert.equal(untilItem(p), 'jet');
  const { y } = p;
  while (p.jet > 0) p.step(false);
  assert.ok(p.y - y > 6 && p.y - y < 8);
  for (let i = 0; i < 100; i++) p.step(false);
  assert.equal(p.alive, true);
});

test('妨害アイテムは対戦のコースにだけ出る。トゲの配置は同じ', () => {
  const [solo, battle] = [new Course(9), new Course(9, true)];
  const types = (course) => new Set(course.itemsBetween(0, 500).map(([, item]) => item.type));
  assert.deepEqual([...types(solo)].sort(), ['jet', 'shield']);
  assert.deepEqual([...types(battle)].sort(), ['attack', 'jet', 'shield']);
  for (let slot = 0; slot < 400; slot++) assert.equal(solo.has(0, slot), battle.has(0, slot));
});

function untilItem(p) {
  for (let i = 0; i < 200; i++) {
    const { item } = p.step(i === 0 || i === 40);
    if (item) return item;
  }
  return null;
}

// 1/12秒ごとに「タップする・しない」を枝分かれさせ、有望なものだけ残して探す
function climb(seed, goal, trapped = false) {
  const course = new Course(seed, trapped);
  if (trapped) course.items = [{ x: 0, y: 1e9, type: 'jet' }];   // アイテムに頼らずに登れるか
  let beam = [new Player(course)];
  let best = 0;
  for (let turn = 0; turn < 4000 && best < goal && beam.length; turn++) {
    const next = [];
    for (const p of beam) {
      for (const tap of [true, false]) {
        const q = Object.assign(new Player(course), p);
        for (let i = 0; i < 10 && q.alive; i++) q.step(tap && i === 0, trapped && i === 0 && turn % 20 === 0);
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
