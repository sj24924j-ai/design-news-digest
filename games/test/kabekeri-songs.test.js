import test from 'node:test';
import assert from 'node:assert/strict';
import { COLS } from '../public/kabekeri/course.js';
import { HALF, TALL } from '../public/kabekeri/core.js';
import { SONGS, SongRun, chart, songStars } from '../public/kabekeri/songs.js';

/** off(i) 秒ずらして全部たたく。null ならたたかない。 */
function perform(song, off, look = () => {}) {
  const run = new SongRun(song);
  for (let time = run.time; run.alive && !run.arrived; time += 1 / 240) {
    const note = run.notes[run.next];
    const by = off(run.next);
    if (note && by !== null && time >= note.time + by) run.tap(time);
    run.advance(time);
    look(run, time);
  }
  return run;
}

for (const song of SONGS) {
  test(`${song.name}: 譜面が小節にそろい、音の間は長くても2拍`, () => {
    assert.equal(song.melody.length, song.bass.length * song.bar);
    assert.ok(Object.values(song.groove).every((g) => g.length === song.bar));
    assert.match(song.melody, /^[0-9][-0-9]*$/);
    const { notes, rows } = chart(song);
    assert.ok(notes.every((n) => n.gap >= 1 && n.gap <= 2 * song.beat));
    assert.ok(rows.every((r) => r.length === COLS));
  });

  test(`${song.name}: 拍ちょうどに壁に着き、ビルにめりこまずに最後まで登れる`, () => {
    const run = perform(song, () => 0, (r) => {
      for (const x of [r.x - HALF + 0.03, r.x + HALF - 0.03]) {
        for (const y of [r.y + 0.05, r.y + TALL - 0.05]) assert.ok(y < 0 || !r.course.solid(Math.floor(x), Math.floor(y)), `${r.time.toFixed(2)}秒 (${r.x.toFixed(2)}, ${r.y.toFixed(2)})`);
      }
    });
    assert.ok(run.arrived);
    assert.equal(run.score, 100);
    assert.deepEqual(songStars(run), [true, true, true]);
  });

  test(`${song.name}: 少しのずれや失敗では終わらず、たたかないとつゆに飲まれる`, () => {
    assert.ok(perform(song, (i) => (i % 2 ? 0.08 : -0.08)).arrived);
    assert.ok(perform(song, (i) => (i % 6 === 5 ? null : 0.03)).arrived);
    const idle = perform(song, () => null);
    assert.ok(!idle.alive && idle.time < 8);
  });
}

test('でたらめな連打では登りきれない', () => {
  for (const song of SONGS) {
    const run = new SongRun(song);
    for (let i = 0; run.alive && !run.arrived; i++) {
      const time = i / 240 - 1;
      if (i % 26 === 0) run.tap(time);
      run.advance(time);
    }
    assert.ok(!run.arrived, `${song.name} ${run.score}点`);
  }
});
