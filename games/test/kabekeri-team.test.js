import test from 'node:test';
import assert from 'node:assert/strict';
import { COLS, Course } from '../public/kabekeri/course.js';
import { Player } from '../public/kabekeri/core.js';
import { TEAM_SIZE, Team } from '../public/kabekeri/team.js';

/** 先を見ずに蹴るだけの人。1人ぶん遊ぶ。 */
function play(player, random, record = () => {}) {
  let wait = 0, hold = 0;
  while (player.alive && player.t < 120 * 60) {
    let press = false;
    if (player.mode === 'air') wait = 0;
    else {
      wait ||= 1 + Math.round((0.1 + random() * 0.12) * 120);
      if (--wait === 0) { press = true; hold = 5 + random() * 45; }
    }
    record(player.step(press, press || --hold > 0));
  }
}
function dice(seed) { let a = seed; return () => (a = (a * 16807) % 2147483647) / 2147483647; }

test('分身は、倒れた人とまったく同じ動きをし、倒れた原因は次から消える', () => {
  let checked = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const team = new Team(seed);
    play(team.player, dice(seed), (e) => team.record(e));
    const { x, y, killer, cause, time } = team.player;
    if (!cause) continue;          // 時間内に倒れなかった
    team.finish();
    const [mate] = team.mates;
    assert.deepEqual(mate.end, { x, y });
    assert.equal(mate.track.length, time + 1);
    assert.equal(mate.track.at(-1).y, y);
    const next = team.next();
    if (cause === 'tsuyu') assert.ok(next.rush < 1);
    else { assert.ok(next.taken.has(killer), cause); checked++; }
  }
  assert.ok(checked > 10);
});

test('座布団にさわると、無傷で上まで投げてもらい、せいろを受け取る。1回だけ', () => {
  const course = new Course(7, { level: 80 });
  const mate = { track: [], stomps: [], end: { x: 1, y: 20 }, trays: 4, killer: null, cause: 'spike' };
  const p = Object.assign(new Player(course, { mates: [mate] }), { mode: 'air', x: 1, y: 20.5, started: true, tsuyu: 12 });
  assert.ok(p.step(false, false).lift);
  assert.ok(p.trays >= 4);
  while (p.powers.R) assert.ok(!p.step(false, false).lift);
  assert.ok(p.alive && p.hits === 0 && p.y > 30);
  Object.assign(p, { x: 1, y: 20.5, mode: 'air', tsuyu: 10 });
  assert.ok(!p.step(false, false).lift);
});

test('動いている分身の頭を踏むと、高く跳ねる', () => {
  const course = new Course(1, { chunks: [{ from: 1, rows: ['.'.repeat(COLS)] }] });
  const track = Array(200).fill({ x: 2.5, y: 30 });
  const p = Object.assign(new Player(course, { mates: [{ track, stomps: [], end: { x: 0, y: 99 }, trays: 0, killer: null }] }), { mode: 'air', x: 2.5, y: 31.2, vy: -3, started: true, tsuyu: 20 });
  assert.ok(p.step(false, false).head);
  assert.ok(p.vy > 15);
});

test('5人がかりなら、ひとりで5回挑むより高く登れる', () => {
  let [together, alone] = [0, 0];
  for (let seed = 1; seed <= 60; seed++) {
    const team = new Team(seed), random = dice(seed);
    do {
      team.next();
      play(team.player, random, (e) => team.record(e));
    } while (team.finish());
    assert.equal(team.mates.length, TEAM_SIZE);
    together += team.best;
    const course = new Course(seed), same = dice(seed);
    let best = 0;
    for (let i = 0; i < TEAM_SIZE; i++) {
      const p = new Player(course);
      play(p, same);
      best = Math.max(best, p.best);
    }
    alone += best;
  }
  assert.ok(together > alone * 1.25, `5人 ${(together / 240).toFixed(1)}階 / ひとり ${(alone / 240).toFixed(1)}階`);
  console.log(`平均: 5人 ${(together / 240).toFixed(1)}階 / ひとり ${(alone / 240).toFixed(1)}階`);
});
