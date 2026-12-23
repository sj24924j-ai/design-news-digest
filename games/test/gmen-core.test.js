import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../public/gmen/core.js';

const inBox = ({ x, z }, r) => G.BOXES.some((b) => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r);

test('一般客の動きは seed が同じなら同じ', () => {
  assert.deepEqual(G.makeCrowd(7), G.makeCrowd(7));
  assert.notDeepEqual(G.makeCrowd(7), G.makeCrowd(8));
});

test('一般客は棚を通り抜けず、瞬間移動もしない', () => {
  for (let seed = 1; seed <= 60; seed++) {
    for (const legs of G.makeCrowd(seed)) {
      let last = null;
      for (let t = 0; t <= G.DURATION; t += 0.1) {
        const p = G.shopperAt(legs, t);
        if (p.out) { last = null; continue; }
        assert.ok(!inBox(p, 0.02), `seed ${seed} t ${t.toFixed(1)}: ${p.x.toFixed(2)},${p.z.toFixed(2)}`);
        if (last) assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < G.RUN * 0.1 + 0.05);
        last = p;
      }
    }
  }
});

test('試合中は店内に十分な人数がいて、タイムセールでは多くが走る', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const crowd = G.makeCrowd(seed);
    for (let t = 0; t <= G.DURATION; t += 5) {
      assert.ok(crowd.filter((legs) => !G.shopperAt(legs, t).out).length >= 14, `seed ${seed} t ${t}`);
    }
    const ran = crowd.filter((legs) => legs.some((l) => l.m === 2)).length;
    assert.ok(ran >= 12, `seed ${seed}: ${ran}`);
  }
});

test('声をかけられた客は止まり、そのあと同じ予定を続ける', () => {
  const [legs] = G.makeCrowd(3);
  const held = G.shopperAt(legs, 21, [20]);
  assert.equal(held.act, 'angry');
  const plain = G.shopperAt(legs, 20);
  assert.ok(Math.hypot(held.x - plain.x, held.z - plain.z) < 1e-9);
  const later = G.shopperAt(legs, 40, [20]), same = G.shopperAt(legs, 40 - G.DETAIN);
  assert.ok(Math.hypot(later.x - same.x, later.z - same.z) < 1e-9);
});

test('どの商品にも手が届き、立つ場所は棚の外', () => {
  G.SPOTS.forEach((s, i) => {
    assert.ok(!inBox(s.stand, 0.25), `spot ${i}`);
    assert.equal(G.spotNear(s.stand.x, s.stand.z, s.stand.h, 0, []), i);
    assert.equal(G.spotNear(s.stand.x, s.stand.z, s.stand.h, 5, [[i, 1]]), -1);
    assert.equal(G.spotNear(s.stand.x, s.stand.z, s.stand.h, 1 + G.RESTOCK, [[i, 1]]), i);
  });
});

test('出入口と従業員口には歩いて着ける', () => {
  assert.equal(G.doorAt(...Object.values(G.resolve(-11.1, 10.5))), 0);
  assert.equal(G.doorAt(...Object.values(G.resolve(14.5, -7.95))), 1);
  assert.equal(G.doorAt(...Object.values(G.resolve(0, 12))), -1);
  assert.ok(G.inStaffRoom(...Object.values(G.resolve(-11.1, -11))));
});

test('棚ごしには声をかけられない', () => {
  assert.equal(G.canSee({ x: -2, z: 3 }, { x: 2, z: 3 }), false);
  assert.equal(G.canSee({ x: -2, z: 0 }, { x: 2, z: 0 }), true);
  const me = { x: -2, z: 0, h: Math.PI / 2 };
  assert.equal(G.target(me, [{ x: 0, z: 0 }]).x, 0);
  assert.equal(G.target(me, [{ x: 0, z: 0, out: true }, { x: 3, z: 0 }, { x: -3, z: 0 }]), null);
});

test('商品は予告のあとに暴れ、押さえていれば防げる', () => {
  const crab = G.ITEMS.findIndex((i) => i.id === 'crab');
  for (const holding of [false, true]) {
    const coat = new G.Coat(() => 0.5);
    coat.add(crab, 0);
    let warned = 0, burst = 0;
    for (let t = 0; t < 30; t += 0.05) {
      if (coat.warning(t)) warned++;
      if (coat.step(t, holding) === crab) burst++;
    }
    assert.ok(warned > 40);
    assert.equal(burst, holding ? 0 : 3);
  }
});

test('まとめて盗むほど割増になり、確保と誤認は点数に入る', () => {
  assert.equal(G.worth([]), 0);
  assert.equal(G.worth([1, 1]), 3600);
  assert.equal(G.worth([1, 1, 1]), 6750);
  const thief = { gmen: false, bank: 5000, wronged: 1, seized: [[0, 9000, 30]], calls: [] };
  const gmen = { gmen: true, bank: 0, wronged: 0, seized: [], calls: [{ ok: true }, { ok: false }] };
  assert.deepEqual(G.scores([gmen, thief]), [6000, 8000]);
});
