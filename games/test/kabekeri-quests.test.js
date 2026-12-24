import test from 'node:test';
import assert from 'node:assert/strict';
import { Course, FLOOR_ROWS } from '../public/kabekeri/course.js';
import { Player, STEP } from '../public/kabekeri/core.js';
import { QUESTS, isOpen, starsOf } from '../public/kabekeri/quests.js';

test('注文の id は重ならず、届けるほど先が開く', () => {
  assert.equal(new Set(QUESTS.map((q) => q.id)).size, QUESTS.length);
  assert.deepEqual([0, 1, 2].map((i) => isOpen(i, 0)), [true, true, false]);
  assert.ok(isOpen(QUESTS.length - 1, QUESTS.length - 2));
});

for (const quest of QUESTS) {
  test(`${quest.name}: 身代わりなしで、目標タイムの8割以内に届けられる`, () => {
    const player = deliver(quest);
    assert.ok(player, '届けられない');
    const time = player.time * STEP;
    assert.ok(time <= quest.par * 0.8, `最速でも ${time.toFixed(1)}秒（目標 ${quest.par}秒）`);
    assert.deepEqual(starsOf(quest, player, time).slice(0, 2), [true, true]);
  });
}

// 1/20秒ごとに「押す・押し続ける・離す」を枝分かれさせ、高い所にいるものから残して探す
function deliver(quest) {
  const course = new Course(quest.seed, quest.course);
  const rules = { rush: quest.rush, goal: (quest.floor - 1) * FLOOR_ROWS };
  let beam = [Object.assign(new Player(course, rules), { held: false })];
  for (let turn = 0; turn < 2000 && beam.length; turn++) {
    const seen = new Map();
    for (const p of beam) {
      for (const [press, held] of p.held ? [[false, true], [false, false], [true, true]] : [[false, false], [true, true]]) {
        const q = Object.assign(new Player(course, rules), p, { held });
        for (let i = 0; i < 6 && q.alive; i++) q.step(press && i === 0, held);
        if (q.arrived) return q;
        if (q.alive && !q.hits) seen.set(`${q.x.toFixed(0)}/${(q.y * 2).toFixed(0)}/${(q.vy / 4).toFixed(0)}/${q.vx}/${q.mode}`, q);
      }
    }
    beam = [...seen.values()].sort((a, b) => b.y - a.y).slice(0, 80);
  }
  return null;
}
