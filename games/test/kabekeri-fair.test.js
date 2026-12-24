import test from 'node:test';
import assert from 'node:assert/strict';
import { CHUNKS, COLS, Course } from '../public/kabekeri/course.js';
import { HALF, Player } from '../public/kabekeri/core.js';

// カラスは時刻で動くので、避けられるかはここでは見ない
CHUNKS.forEach((chunk, i) => {
  if (chunk.rows.some((r) => r.includes('b'))) return;
  test(`形 ${i}: 壁のどこに着いても、ふつうのタイミングの蹴りで無傷で抜けられる`, () => {
    const course = new Course(3, { chunks: [chunk] });
    const memo = new Map();
    for (const side of [-1, 1]) {
      const col = side < 0 ? 0 : COLS - 1;
      for (let y = 10; y < 110; y += 0.5) {
        if ([0.02, 0.57, 1.1].some((d) => course.cell(col, Math.floor(y + d)) !== '.')) continue;
        const p = Object.assign(new Player(course), { y, mode: 'wall', side, x: side < 0 ? HALF : COLS - HALF });
        assert.ok(escapes(course, p, y + 5, 6, memo), `${side < 0 ? '左' : '右'}の壁 高さ ${y}\n${[...chunk.rows].reverse().join('\n')}`);
      }
    }
  });
});

/** ジャストに頼らず、押し方が前後に0.04秒ぶれても通れる道だけで、goal まで登れるか。 */
function escapes(course, p, goal, depth, memo) {
  if (p.y >= goal) return true;
  if (!depth) return false;
  const key = [p.x.toFixed(1), (p.y * 4).toFixed(0), p.mode, p.side, depth, goal].join('/');
  if (memo.has(key)) return memo.get(key);
  memo.set(key, false);
  for (const wait of [14, 50, 70, 90, 110, 140]) {
    for (const hold of [60, 28, 18, 10]) {
      const next = kick(course, p, wait, hold);
      if (!next || !kick(course, p, wait + 5, hold + 5) || !kick(course, p, wait - 5, hold - 5)) continue;
      if (escapes(course, next, goal, depth - 1, memo)) {
        memo.set(key, true);
        return true;
      }
    }
  }
  return false;
}

/** wait だけ待って蹴り、次の壁か足場に着いたところ。途中でやられたら null。 */
function kick(course, p, wait, hold) {
  const q = Object.assign(new Player(course), p, { tsuyu: -1e9, started: false, buffer: 0 });
  for (let i = 0; i < wait; i++) {
    q.step(false, false);
    if (!q.alive || q.mode === 'air') return null;
  }
  q.step(true, true);
  for (let i = 1; i < 400 && q.alive && q.mode === 'air'; i++) q.step(false, i < hold);
  for (let i = 0; i < 12 && q.alive && q.mode !== 'air'; i++) q.step(false, false);
  return q.alive && q.mode !== 'air' ? q : null;
}
