import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { BOXES, SPOTS } from '../public/gmen/core.js';
import { GOODS, stock } from '../public/gmen/stock.js';

const ASSETS = new URL('../public/gmen/assets/', import.meta.url);
const head = (name) => { const b = readFileSync(new URL(name, ASSETS)); const n = b.readUInt32LE(0); return { json: JSON.parse(b.subarray(4, 4 + n)), size: b.length - 4 - n }; };

test('棚の商品は毎回同じ並びで、棚の中に収まる', () => {
  const list = stock();
  assert.deepEqual(list, stock());
  for (const s of list) {
    assert.ok(GOODS[s.kind].labels.includes(s.label));
    assert.ok(BOXES.some((b) => s.x > b.x0 - 0.05 && s.x < b.x1 + 0.05 && s.z > b.z0 - 0.05 && s.z < b.z1 + 0.05), JSON.stringify(s));
  }
});

test('盗める商品の場所には、棚の商品を置かない', () => {
  const list = stock();
  for (const spot of SPOTS.filter((s) => !s.wagon)) {
    assert.ok(!list.some((s) => Math.hypot(s.x - spot.x, s.z - spot.z) < 0.3 && Math.abs(s.y - spot.y) < 0.25), `${spot.x},${spot.z}`);
  }
});

test('人物の素材がそろっていて、骨と動きの数が合う', () => {
  const cast = [...readFileSync(new URL('../public/gmen/body.js', import.meta.url), 'utf8').match(/CAST = \[([^\]]+)\]/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
  assert.ok(cast.length >= 12);
  for (const code of [...cast, 'clerk']) {
    const { json, size } = head(`people/${code}.bin`);
    assert.equal(json.bones.length, 20);
    for (const { i, at } of Object.values(json.parts)) assert.ok(at.x + i * 2 <= size);
    for (const file of [`${code}.webp`, `${code}-n.webp`, ...(json.parts.hair ? [`${code}-h.webp`] : [])]) assert.ok(existsSync(new URL(`people/${file}`, ASSETS)), file);
  }
  const { json, size } = head('people/clips.bin');
  for (const sex of 'mf') for (const name of ['walk', 'run', 'idle1', 'idle2', 'idle3', 'look', 'stretch', 'sneeze', 'nervous', 'angry', 'silly', 'phone']) {
    const c = json[`${sex}_${name}`];
    assert.ok(c && c.at + c.n * 166 <= size, `${sex}_${name}`);
  }
});

test('素材は合わせて9MB以内', () => {
  const total = ['people/', 'store/', ''].flatMap((d) => readdirSync(new URL(d, ASSETS)).map((f) => statSync(new URL(d + f, ASSETS)))).reduce((sum, s) => sum + (s.isFile() ? s.size : 0), 0);
  assert.ok(total < 9e6, `${(total / 1e6).toFixed(1)}MB`);
});
