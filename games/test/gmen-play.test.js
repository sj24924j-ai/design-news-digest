import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../public/gmen/core.js';
import { World } from '../public/gmen/actor.js';
import { GmenBot, ThiefBot } from '../public/gmen/bots.js';
import { pack, unpack } from '../public/gmen/match.js';

const IDLE = { dx: 0, dz: 0 };
const make = () => new World(5, [{ name: 'G', gmen: true }, { name: 'T', gmen: false }]);
const stealAt = (a, spot, t) => {
  Object.assign(a, { x: G.SPOTS[spot].stand.x, z: G.SPOTS[spot].stand.z, h: G.SPOTS[spot].stand.h });
  for (let i = 0; i <= 30; i++) a.step(t + i * 0.05, 0.05, { ...IDLE, action: true });
  return t + 1.6;
};
const GUM = G.SPOTS.findIndex((s) => G.ITEMS[s.item].id === 'bread');

test('盗んで出口を出ると稼ぎになり、別人になって戻る', () => {
  const [, a] = make().players;
  let t = stealAt(a, GUM, 1);
  assert.equal(a.coat.length, 1);
  assert.deepEqual(a.takes.map(([s]) => s), [GUM]);
  Object.assign(a, { x: -11.1, z: 9.5 });
  const { look } = a;
  for (let i = 0; i < 20 && !a.out; i++) a.step(t += 0.05, 0.05, { dx: 0, dz: 1 });
  assert.equal(a.bank, 1500);
  assert.ok(a.out && !a.coat.length);
  a.step(t + G.REENTRY + 0.1, 0.05, IDLE);
  assert.ok(!a.out && a.look !== look);
});

test('途中で手を離すと盗めない', () => {
  const [, a] = make().players;
  const s = G.SPOTS[GUM].stand;
  Object.assign(a, { x: s.x, z: s.z, h: s.h });
  a.step(1, 0.05, { ...IDLE, action: true });
  a.step(1.5, 0.05, IDLE);
  for (let t = 1.6; t < 5; t += 0.1) a.step(t, 0.05, IDLE);
  assert.equal(a.coat.length, 0);
});

const confront = (guilty) => {
  const w = make(), [g, a] = w.players;
  w.crowd = [];
  let t = 1;
  if (guilty) t = stealAt(a, GUM, 1);
  Object.assign(a, { x: 0, z: 5.85 });
  Object.assign(g, { x: 1.5, z: 5.85, h: -Math.PI / 2 });
  g.step(t, 0.05, { ...IDLE, face: -Math.PI / 2, call: true });
  a.step(t + 0.05, 0.05, IDLE);
  a.step(t + 0.1, 0.05, IDLE);
  return { w, g, a, t };
};

test('盗品を持っている客に声をかけると没収', () => {
  const { w, g, a, t } = confront(true);
  assert.equal(g.act, 'shout');
  assert.equal(a.act, 'caught');
  assert.deepEqual(G.scores(w.players), [1500, 0]);
  for (let k = 0; k < 20; k++) g.step(t + 1.65 + k * 0.05, 0.05, { ...IDLE, face: -Math.PI / 2, call: true });
  assert.equal(g.calls.length, 1, '確保中の客に重ねて声をかけられない');
  a.step(t + 4, 0.05, IDLE);
  assert.ok(a.out);
});

test('何も盗んでいない客に声をかけると、Gメンが謝って慰謝料を払う', () => {
  const { w, g, a, t } = confront(false);
  assert.equal(g.act, 'bow');
  assert.equal(a.act, 'angry');
  assert.deepEqual(G.scores(w.players), [-3000, 3000]);
  const { x } = g;
  g.step(t + 1, 0.05, { dx: 1, dz: 0 });
  assert.equal(g.x, x, '謝っている間は動けない');
});

test('送受信しても状態が変わらず、4KBに収まり、壊れた値は捨てる', () => {
  const { a, g } = confront(true);
  a.takes = Array.from({ length: 60 }, (_, i) => [i % 14, 100.25 + i]);
  g.calls = Array.from({ length: 60 }, (_, i) => ({ who: 'n12', t: 100.25 + i, ok: false }));
  assert.ok(JSON.stringify(pack(a, 3)).length + JSON.stringify(pack(g, 3)).length < 3000);
  const [, b] = make().players;
  const wire = JSON.parse(JSON.stringify(pack(a, 3)));
  assert.ok(unpack(b, wire, 3));
  assert.deepEqual([b.act, b.look, b.coat, b.seized[0][1]], [a.act, a.look, a.coat, 1500]);
  for (const bad of [null, {}, { ...wire, x: 'a' }, { ...wire, c: [99] }, { ...wire, k: [[0]] }, { ...wire, g: [['<b>', 1, 1]] }, { ...wire, n: 2 }]) assert.equal(unpack(b, bad, 3), false);
});

test('練習の相手どうしで最後まで進み、どちらも得点できる', () => {
  const sum = { stolen: 0, bank: 0, seized: 0, wrong: 0 };
  for (let seed = 1; seed <= 12; seed++) {
    const w = new World(seed, [{ name: 'G', gmen: true }, ...[1, 2, 3].map((n) => ({ name: `T${n}`, gmen: false }))]);
    const bots = w.players.map((p) => (p.gmen ? new GmenBot(p) : new ThiefBot(p)));
    for (let t = 0; t < G.DURATION; t += 0.05) w.players.forEach((p, i) => p.step(t, 0.05, bots[i].think(t, 0.05)));
    for (const p of w.players) {
      sum.stolen += p.takes.length; sum.bank += p.bank; sum.wrong += p.calls.filter((c) => !c.ok).length;
      sum.seized += p.seized.reduce((s, r) => s + r[1], 0);
    }
  }
  console.log('12試合の平均', Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, Math.round((v / 12) * 10) / 10])));
  assert.ok(sum.stolen > 60 && sum.bank > 0 && sum.seized > 0 && sum.wrong > 0);
});
