import test from 'node:test';
import assert from 'node:assert/strict';
import { CHUNKS, COLS, Course } from '../public/kabekeri/course.js';
import { HALF, MAX_TRAYS, PORTION, Player, SPICE_MODE, TALL } from '../public/kabekeri/core.js';

const EMPTY = { chunks: [{ from: 1, rows: ['.....'] }] };
const onlyRow = (...rows) => ({ chunks: [{ from: 1, rows: [...rows, ...Array(12).fill('.....')] }] });

/** 右の壁に着くまで飛ぶ。hold は押し続ける刻み。 */
function cross(player, hold) {
  const from = player.y;
  player.step(true, true);
  for (let i = 1; player.mode === 'air' && i < 400; i++) player.step(false, i < hold);
  return player.y - from;
}

test('長く押すほど高く飛び、軽いタップでも少しは登る', () => {
  const [tap, mid, full] = [6, 20, 99].map((hold) => {
    const p = new Player(new Course(1, EMPTY));
    cross(p, 99);
    for (let i = 0; i < 15; i++) p.step(false, false);
    return cross(p, hold);
  });
  assert.ok(tap > 0.3 && tap < mid && mid < full && full < 5, [tap, mid, full].join());
});

test('壁では、少しとどまってからゆっくりずり落ち、タップで反対の壁へ飛ぶ', () => {
  const p = new Player(new Course(1, EMPTY));
  cross(p, 99);
  assert.deepEqual([p.mode, p.side, p.x], ['wall', 1, COLS - HALF]);
  const { y } = p;
  for (let i = 0; i < 29; i++) p.step(false, false);
  assert.ok(p.y >= y, '着いてすぐは落ちない');
  for (let i = 0; i < 70; i++) p.step(false, false);
  assert.ok(y - p.y > 0.3 && y - p.y < 1.5);
  p.step(true, true);
  assert.equal(p.combo, 0, '遅い蹴りはジャストにならない');
  while (p.mode === 'air') p.step(false, true);
  assert.equal(p.side, -1);
  p.step(true, true);
  assert.equal(p.combo, 1);
});

test('壁に着く少し前のタップも、着いた瞬間に蹴る', () => {
  const p = new Player(new Course(1, EMPTY));
  p.step(true, true);
  while (p.x < COLS - HALF - 1) p.step(false, true);
  p.step(true, true);
  for (let i = 0; i < 30 && !p.kicks; i++) p.step(false, true);
  assert.deepEqual([p.kicks, p.combo], [1, 1]);
});

test('ペンキの壁は、ふつうの壁よりずっと速くすべる', () => {
  const drop = (cell) => {
    const p = new Player(new Course(1, onlyRow(`....${cell}`)));
    p.course.rows = Array(40).fill(`....${cell}`);
    Object.assign(p, { x: COLS - HALF, y: 30, mode: 'wall', side: 1 });
    for (let i = 0; i < 60; i++) p.step(false, false);
    return 30 - p.y;
  };
  assert.ok(drop('p') > drop('.') * 3);
});

test('せいろが10枚あれば身代わりになり、なければおしまい', () => {
  for (const trays of [0, PORTION]) {
    const p = new Player(new Course(1, EMPTY));
    p.course.rows = Array(40).fill('....x');
    Object.assign(p, { y: 5, trays });
    cross(p, 99);
    assert.deepEqual([p.alive, p.trays], [trays > 0, 0]);
    if (!trays) assert.equal(p.cause, 'spike');
  }
});

test('カラスは上から踏むと跳ね、横から当たるとやられる', () => {
  const meet = (dy, vy) => {
    const p = new Player(new Course(1, EMPTY));
    p.course.rows = Array(40).fill('.....');
    p.course.rows[8] = '..b..';
    Object.assign(p, { y: 8.5 + dy, vy, mode: 'air' });
    for (let i = 0; i < 400 && p.alive && !p.trays; i++) {
      Object.assign(p, { y: 8.5 + dy, vy, mode: 'air', vx: 0, x: COLS / 2 });
      p.step(false, false);
    }
    return p;
  };
  const stomp = meet(0.2, -5);
  assert.ok(stomp.alive && stomp.vy > 0 && stomp.trays === 3);
  assert.equal(meet(-0.6, 0).cause, 'crow');
});

test('ロープは下からすり抜け、上から乗ると跳ねる', () => {
  const p = new Player(new Course(1, EMPTY));
  p.course.rows = Array(40).fill('.....');
  p.course.rows[8] = '.===.';
  Object.assign(p, { y: 7, vy: 22, mode: 'air' });
  while (p.vy > 0) assert.ok(!p.step(false, false).line);
  let bounced = false;
  for (let i = 0; i < 200 && !bounced; i++) bounced = !!p.step(false, false).line;
  assert.ok(bounced && p.vy > 10);
});

test('じっとしていると、つゆに追いつかれる', () => {
  const p = new Player(new Course(1, EMPTY));
  cross(p, 99);
  for (let i = 0; i < 120 * 20 && p.alive; i++) p.step(false, false);
  assert.equal(p.cause, 'tsuyu');
});

test('同じ seed と同じ入力なら結果も同じ', () => {
  const play = () => {
    const p = new Player(new Course(42));
    for (let i = 0; i < 6000 && p.alive; i++) p.step(i % 58 === 0, i % 58 < 40);
    return [p.t, p.x, p.y, p.best, p.trays];
  };
  assert.deepEqual(play(), play());
});

test('でたらめに押しても、ビルにめり込まない', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const p = new Player(new Course(seed));
    let held = false;
    let a = seed;
    for (let i = 0; i < 6000; i++) {
      a = (a * 48271) % 2147483647;
      const press = !held && a % 40 === 0;
      if (press) held = true;
      else if (a % 25 === 0) held = false;
      Object.assign(p, { trays: MAX_TRAYS });     // 最後まで動き続けるように
      p.step(press, held);
      for (const x of [p.x - HALF + 0.03, p.x + HALF - 0.03]) {
        for (const y of [p.y + 0.03, p.y + TALL / 2, p.y + TALL - 0.03]) {
          assert.ok(!p.course.solid(Math.floor(x), Math.floor(y)), `seed ${seed} 刻み ${i}: ${p.x},${p.y}`);
        }
      }
    }
  }
});

test('トゲは縦に2マスまで', () => {
  const course = new Course(7);
  course.row(2000);
  for (let x = 0; x < COLS; x++) {
    assert.ok(!course.rows.map((r) => (r[x] === 'x' ? 'x' : '.')).join('').includes('xxx'), `${x}列目`);
  }
});

test('手を止めずに蹴り続ければ、何階まで行ってもつゆに飲まれない', () => {
  for (const rush of [1, SPICE_MODE.rush]) {
    const p = new Player(new Course(1, EMPTY), { rush });
    let rest = 1;
    while (p.floor < 400 && p.alive) {
      if (p.mode !== 'air') rest--;
      const press = p.mode !== 'air' && rest === 0;
      p.step(press, true);
      if (press) rest = 24;        // 壁に着いてから蹴るまで0.2秒
    }
    assert.ok(p.alive, `rush ${rush}: ${p.floor}階で飲まれた`);
  }
});

test('高い階で手を止めると、4秒もたずにつゆに飲まれる', () => {
  const p = Object.assign(new Player(new Course(1, EMPTY)), { y: 1200, mode: 'wall', side: 1, x: COLS - HALF, started: true, tsuyu: 1188 });
  for (let i = 0; i < 480 && p.alive; i++) p.step(false, false);
  assert.equal(p.cause, 'tsuyu');
});

test('せいろは、ちょうど10枚で身代わりになる', () => {
  const p = new Player(new Course(1, EMPTY));
  for (let i = 1; i <= 30; i++) {
    const event = {};
    p.addTrays(1, event);
    assert.equal(!!event.spare, i % 10 === 0, `${i}枚目`);
  }
  p.trays = 10;
  p.hurt('spike', {});
  assert.ok(p.alive);
  assert.equal(p.trays, 0);
  p.trays = 9;
  p.safe = 0;
  p.hurt('spike', {});
  assert.ok(!p.alive);
});

test('狭くなっている所と、その上下2マスには、トゲも換気扇もない', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const course = new Course(seed);
    course.row(2000);
    course.rows.forEach((row, y) => {
      if (!/[xv]/.test(row)) return;
      for (let d = -2; d <= 2; d++) assert.ok(!/[#S]/.test(course.rows[y + d] ?? ''), `seed ${seed} 高さ ${y}: ${row}`);
    });
  }
});

test('薬味があってもなくても、路地の形は同じ', () => {
  const [plain, spiced] = [0, 18].map((items) => {
    const course = new Course(9, { items });
    course.row(1500);
    return course.rows.slice(0, 1500);
  });
  assert.ok(spiced.some((r) => /[RENM]/.test(r)));
  assert.deepEqual(spiced.map((r) => r.replace(/[RENM]/, '.')), plain);
});

test('ねぎが効いている間だけ、空中で折り返せる', () => {
  for (const power of [0, 500]) {
    const p = new Player(new Course(1, EMPTY));
    p.step(true, true);
    for (let i = 0; i < 8; i++) p.step(false, false);
    p.powers = { ...p.powers, N: power };
    const way = Math.sign(p.vx);
    const { kick } = p.step(true, true);
    assert.equal(!!kick?.inAir, power > 0);
    assert.equal(Math.sign(p.vx), power ? -way : way);
  }
});

test('えび天はトゲを壊し、切れると元に戻る', () => {
  const course = new Course(1, onlyRow('x...x'));
  const p = Object.assign(new Player(course), { mode: 'wall', side: -1, x: HALF, y: 10, started: false });
  p.powers = { ...p.powers, E: 30 };
  const event = p.step(false, false);
  assert.ok(event.smash && p.alive);
  assert.equal(p.trays, 1);
  p.trays = 0;
  p.powers = { ...p.powers, E: 0 };
  p.taken = new Set();
  p.step(false, false);
  assert.ok(!p.alive);
});

test('七味ロケットは、何があっても無傷で上がり、すき間で終わる', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const p = Object.assign(new Player(new Course(seed, { level: 80 })), { mode: 'air', x: 1, y: 12 + seed, started: true });
    p.powers = { ...p.powers, R: 130 };
    while (p.powers.R) p.step(false, false);
    assert.ok(p.alive && p.hits === 0 && p.y > 30);
    assert.ok(!p.inside());
  }
});

test('どの形も、身代わりなしで通り抜けられる', () => {
  CHUNKS.forEach((chunk, i) => {
    assert.ok(chunk.rows.every((r) => r.length === COLS), `形 ${i} の幅`);
    const best = climb(new Course(3, { chunks: [chunk] }), 70);
    assert.ok(best >= 70, `形 ${i} は ${best.toFixed(1)} で行き止まり\n${[...chunk.rows].reverse().join('\n')}`);
  });
});

test('どの路地も、60階まで登れる道がある', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const best = climb(new Course(seed), 240);
    assert.ok(best >= 240, `seed ${seed} は ${best.toFixed(1)} で行き止まり`);
  }
});

// 1/20秒ごとに「押す・押し続ける・離す」を枝分かれさせ、有望なものだけ残して探す
function climb(course, goal) {
  let beam = [Object.assign(new Player(course), { held: false })];
  let best = 0;
  for (let turn = 0; turn < 4000 && best < goal && beam.length; turn++) {
    const seen = new Map();
    for (const p of beam) {
      for (const [press, held] of p.held ? [[false, true], [false, false], [true, true]] : [[false, false], [true, true]]) {
        const q = Object.assign(new Player(course), p, { held });
        for (let i = 0; i < 6 && q.alive; i++) q.step(press && i === 0, held);
        q.trays = 0;
        if (q.alive) seen.set(`${q.x.toFixed(0)}/${(q.y * 2).toFixed(0)}/${(q.vy / 4).toFixed(0)}/${q.vx}/${q.mode}`, q);
      }
    }
    beam = [...seen.values()].sort((a, b) => b.y - a.y).slice(0, 120);
    best = Math.max(best, ...beam.map((q) => q.best));
  }
  return best;
}
