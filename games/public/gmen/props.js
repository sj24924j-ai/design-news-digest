// 商品・小物の形。棚の商品は絵柄1枚（assets/labels.webp）を共有し、まとめて描く。
import {
  BoxGeometry, BufferAttribute, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, Group, InstancedBufferAttribute, InstancedMesh,
  LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Object3D, SphereGeometry, TorusGeometry, Vector2, mergeGeometries,
} from './vendor/three.js';
import { GOODS, stock } from './stock.js';

/** 色つきの部品を1つにまとめる。parts は [形, 色, 位置, 回転, 拡大]。 */
export function build(parts) {
  return mergeGeometries(parts.map(([shape, color, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]]) => {
    const g = shape.index ? shape.toNonIndexed() : shape.clone();
    const m = new Matrix4().makeScale(sx, sy, sz);
    m.premultiply(new Matrix4().makeRotationX(rx)).premultiply(new Matrix4().makeRotationY(ry)).premultiply(new Matrix4().makeRotationZ(rz));
    g.applyMatrix4(m.premultiply(new Matrix4().makeTranslation(x, y, z)));
    const c = new Color(color), n = g.attributes.position.count, colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new BufferAttribute(colors, 3));
    g.deleteAttribute('uv');
    return g;
  }));
}

// ---- 棚の商品 ----

/** 面ごとに絵柄を貼る箱。正面・背面は全体、側面は端の色だけを使う。 */
function carton(w, h, d) {
  const g = new BoxGeometry(w, h, d), uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) for (let i = f * 4; i < f * 4 + 4; i++) {
    if (f < 2) uv.setXY(i, 0.03 + uv.getX(i) * 0.05, uv.getY(i));
    if (f === 2 || f === 3) uv.setXY(i, uv.getX(i), 0.94 + uv.getY(i) * 0.05);
  }
  return g;
}
const lathe = (points, n = 14) => {
  const g = new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), n), uv = g.attributes.uv, p = g.attributes.position;
  const top = Math.max(...points.map((q) => q[1]));
  for (let i = 0; i < uv.count; i++) uv.setY(i, Math.min(0.995, Math.max(0.005, p.getY(i) / top)));
  return g;
};

function shapeOf(kind) {
  const [w, h, d] = GOODS[kind].size;
  if (kind === 'bag') {
    // 空気でふくらんだ袋。上下の端はつぶれている
    const g = new BoxGeometry(w, h, d, 5, 6, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) / w) * 2, v = (p.getY(i) / h) * 2, puff = Math.max(0.05, (1 - v ** 4) * (1 - 0.55 * u ** 4));
      p.setXYZ(i, p.getX(i) * (1 - 0.07 * (1 - v * v)) + Math.sin(v * 9 + u * 3) * 0.0016, p.getY(i), p.getZ(i) * puff + Math.sin(u * 11 + v * 7) * 0.0022);
    }
    g.computeVertexNormals();
    return g.translate(0, h / 2, 0);
  }
  if (kind === 'cup') return lathe([[0, 0], [w * 0.36, 0], [w * 0.46, h * 0.93], [w * 0.5, h * 0.93], [w * 0.5, h], [0, h]], 16);
  if (kind === 'can') return lathe([[0, 0], [w * 0.44, 0], [w * 0.5, h * 0.05], [w * 0.5, h * 0.94], [w * 0.44, h], [w * 0.42, h * 0.98], [0, h * 0.98]], 12);
  if (kind === 'bottle') return lathe([[0, 0], [w * 0.45, 0], [w * 0.5, h * 0.03], [w * 0.5, h * 0.3], [w * 0.47, h * 0.33], [w * 0.47, h * 0.66], [w * 0.5, h * 0.69], [w * 0.36, h * 0.82], [w * 0.17, h * 0.91], [w * 0.19, h * 0.915], [w * 0.19, h], [0, h]], 10);
  if (kind === 'fruit') {
    const g = new SphereGeometry(w / 2, 9, 7), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / w, r = Math.hypot(p.getX(i), p.getZ(i)) / w; p.setY(i, p.getY(i) - Math.sign(y) * Math.max(0, 0.16 - r) * w * 0.55); }
    g.computeVertexNormals();
    return g;
  }
  if (kind === 'tray') {
    const g = carton(w, h, d), uv = g.attributes.uv, src = new BoxGeometry(1, 1, 1).attributes.uv;
    for (let i = 0; i < 24; i++) if (i >= 8 && i < 12) uv.setXY(i, src.getX(i), src.getY(i)); else uv.setXY(i, 0.02, 0.5);
    return g.translate(0, h / 2, 0);
  }
  if (kind === 'carton') return mergeGeometries([carton(w, h * 0.8, d).translate(0, h * 0.4, 0).toNonIndexed(), roof(w, h, d)]);
  if (kind === 'jug') return mergeGeometries([bulge(carton(w, h * 0.78, d)).translate(0, h * 0.39, 0).toNonIndexed(), flat(new CylinderGeometry(w * 0.16, w * 0.3, h * 0.12, 10), 0.97).translate(0, h * 0.83, 0), flat(new CylinderGeometry(w * 0.17, w * 0.17, h * 0.12, 10), 0.5, 0.03).translate(0, h * 0.94, 0)]);
  return carton(w, h, d).translate(0, h / 2, 0);
}
const flat = (g, v, u = 0.03) => { const q = g.toNonIndexed(), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v); return q; };
const bulge = (g) => g;
/** 牛乳パックの屋根。 */
function roof(w, h, d) {
  const g = flat(new CylinderGeometry(0.0001, w * 0.7071, h * 0.16, 4, 1, true), 0.97, 0.06).rotateY(Math.PI / 4).translate(0, h * 0.88, 0);
  const fin = flat(new BoxGeometry(w, h * 0.09, 0.006), 0.97, 0.06).translate(0, h * 0.955, 0);
  return mergeGeometries([g, fin]);
}

const ROUGH = { box: 0.42, bag: 0.24, cup: 0.4, can: 0.22, bottle: 0.13, carton: 0.38, jug: 0.28, pack: 0.24, tray: 0.2, fruit: 0.42 };
/** 棚の奥に、もう1列並べる。 */
const behind = (s) => ({ ...s, x: s.x - Math.sign(Math.sin(s.turn)) * (GOODS[s.kind].size[2] * s.scale + 0.012), light: s.light * 0.62, turn: s.turn + 0.03 });
export function shelfGoods(map, small) {
  const front = stock(), all = small ? front : [...front, ...front.filter((s) => s.kind !== 'tray' && s.kind !== 'fruit').map(behind)], group = new Group(), at = new Object3D(), tint = new Color();
  for (const kind of Object.keys(GOODS)) {
    const shape = shapeOf(kind);
    const material = new MeshStandardMaterial({ map, roughness: ROUGH[kind], envMapIntensity: kind === 'bottle' || kind === 'bag' ? 1.1 : 0.75 });
    material.onBeforeCompile = (s) => {
      s.vertexShader = `attribute vec2 cell; varying float deep;\n${s.vertexShader}`.replace('#include <uv_vertex>', `#include <uv_vertex>
        // 絵柄は上から下へ並ぶので上下を返す。隣の絵がにじまないよう、少し内側だけを使う
        vMapUv = (cell + vec2(uv.x, 1. - uv.y) * .97 + .015) / 8.;
        deep = clamp(position.y / ${GOODS[kind].size[1].toFixed(3)}, 0., 1.);`);
      s.fragmentShader = `varying float deep;\n${s.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= ${kind === 'fruit' || kind === 'tray' ? '1.' : 'mix(1., .62, smoothstep(.55, 1., deep)) * mix(.72, 1., smoothstep(0., .22, deep))'};`);
    };
    material.customProgramCacheKey = () => `goods-${kind}`;
    // 売り場ごとに分けて、画面に入らない売り場は描かない
    const zones = new Map();
    for (const s of all) if (s.kind === kind) { const zone = `${Math.round(s.x / 4.17)},${s.z > 0}`; if (!zones.has(zone)) zones.set(zone, []); zones.get(zone).push(s); }
    for (const list of zones.values()) group.add(shelf(shape.clone(), material, list, at, tint));
  }
  return group;
}

function shelf(g, material, list, at, tint) {
  const cell = new Float32Array(list.length * 2), mesh = new InstancedMesh(g, material, list.length);
  list.forEach((s, i) => {
    at.position.set(s.x, s.y, s.z);
    at.rotation.set(s.tilt ?? 0, s.turn, 0, 'YXZ');
    at.scale.setScalar(s.scale);
    at.updateMatrix();
    mesh.setMatrixAt(i, at.matrix);
    mesh.setColorAt(i, tint.setScalar(s.light * (0.94 + ((i * 37) % 13) / 100)));
    cell.set([s.label % 8, s.label >> 3], i * 2);
  });
  g.setAttribute('cell', new InstancedBufferAttribute(cell, 2));
  mesh.computeBoundingSphere();
  return mesh;
}

// ---- 盗める商品 ----

const ball = (r, w = 20, h = 14) => new SphereGeometry(r, w, h);
const cube = (x, y, z) => new BoxGeometry(x, y, z);
const rod = (a, b, l, n = 14) => new CylinderGeometry(a, b, l, n);
/** 表面に細かな凹凸と色むらをつける。 */
function rough(g, depth, colors, scale = 30, seed = 1) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3), [a, b] = colors.map((k) => new Color(k)), mix = new Color();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const n = (Math.sin(x * scale + seed) * Math.sin(y * scale * 1.3 + seed * 2) * Math.sin(z * scale * 0.9 + seed) + Math.sin(x * scale * 2.7 + y * scale * 1.9) * 0.5 + Math.sin(z * scale * 3.1 - y * scale * 2.2) * 0.4) / 1.9;
    const l = Math.hypot(x, y, z) || 1;
    p.setXYZ(i, x + (x / l) * n * depth, y + (y / l) * n * depth, z + (z / l) * n * depth);
    mix.copy(a).lerp(b, Math.min(1, Math.max(0, n * 0.5 + 0.5)));
    c.set([mix.r, mix.g, mix.b], i * 3);
  }
  g.setAttribute('color', new BufferAttribute(c, 3));
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}

function melon() {
  const g = ball(0.155, 48, 32), p = g.attributes.position, c = new Float32Array(p.count * 3), dark = new Color('#0c2410'), light = new Color('#5f8f3c'), mix = new Color();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], a = Math.atan2(z, x), v = y / 0.155;
    const s = Math.sin(a * 11 + Math.sin(v * 13 + a * 3) * 0.55 + Math.sin(v * 31 + a * 7) * 0.35);
    mix.copy(light).lerp(dark, Math.min(1, Math.max(0, s * 2.2 + 0.35)) * (1 - Math.max(0, Math.abs(v) - 0.9) * 6));
    c.set([mix.r, mix.g, mix.b], i * 3);
    p.setY(i, y * 0.95);
  }
  g.setAttribute('color', new BufferAttribute(c, 3)); g.deleteAttribute('uv');
  return mergeGeometries([g.toNonIndexed().translate(0, 0.147, 0), build([[rod(0.006, 0.009, 0.04, 8), '#6b5a2c', [0.004, 0.305, 0], [0.3, 0, 0.2]]])]);
}

function crab() {
  const shell = rough(ball(0.1, 36, 22), 0.0035, ['#8f1d10', '#d8502a'], 90).applyMatrix4(new Matrix4().makeScale(1.15, 0.46, 0.86)).translate(0, 0.075, 0);
  const parts = [[ball(0.092, 20, 10), '#d9a184', [0, 0.062, 0], [0, 0, 0], [1.1, 0.42, 0.82]]];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const z = -0.05 + k * 0.032, spread = (k - 1.4) * 0.32;
      parts.push([new CapsuleGeometry(0.0095, 0.085, 3, 8), '#b03518', [s * 0.145, 0.085, z + spread * 0.05], [0, -s * spread, s * -1.25]], [new CapsuleGeometry(0.0065, 0.08, 3, 8), '#c9512c', [s * 0.21, 0.052, z + spread * 0.13], [0, -s * spread, s * -0.55 + s * 1.2]]);
    }
    parts.push([new CapsuleGeometry(0.014, 0.06, 4, 10), '#a92c14', [s * 0.115, 0.075, 0.08], [0.9, s * 0.7, 0]], [ball(0.033, 16, 12), '#b8351a', [s * 0.105, 0.078, 0.145], [0, -s * 0.5, 0], [0.75, 0.62, 1.25]],
      [new ConeGeometry(0.013, 0.062, 8), '#3a1a14', [s * 0.112, 0.085, 0.19], [Math.PI / 2, -s * 0.45, 0]], [new ConeGeometry(0.011, 0.055, 8), '#3a1a14', [s * 0.086, 0.068, 0.185], [Math.PI / 2, s * 0.15, 0]],
      [rod(0.004, 0.005, 0.03, 8), '#8f2a14', [s * 0.028, 0.115, 0.075], [0.4, 0, 0]], [ball(0.0085, 10, 8), '#090606', [s * 0.028, 0.131, 0.081]]);
  }
  return mergeGeometries([shell, build(parts)]);
}

function bread() {
  const g = new CapsuleGeometry(0.035, 0.52, 10, 22, 26);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.1 * Math.sin(y * 62 + p.getX(i) * 30); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  const loaf = rough(g, 0.0022, ['#7d441a', '#d79a4e'], 70, 3).translate(0, 0.3, 0);
  return mergeGeometries([loaf, build([-0.2, -0.1, 0, 0.1, 0.2].map((y) => [new CapsuleGeometry(0.0085, 0.045, 3, 8), '#ecd3a0', [0, 0.3 + y, 0.031], [0, 0, 0.62], [1, 1, 0.5]]))]);
}

const clock = () => build([
  [rod(0.062, 0.062, 0.045, 36), '#a3161b', [0, 0.085, 0], [Math.PI / 2, 0, 0]], [new TorusGeometry(0.06, 0.006, 10, 40), '#d9dcdd', [0, 0.085, 0.023]], [rod(0.055, 0.055, 0.047, 36), '#f4f0e2', [0, 0.085, 0.0008], [Math.PI / 2, 0, 0]],
  ...Array.from({ length: 12 }, (_, i) => [cube(0.003, i % 3 ? 0.006 : 0.011, 0.002), '#1a1a1a', [Math.sin(i * 0.5236) * 0.046, 0.085 + Math.cos(i * 0.5236) * 0.046, 0.0248], [0, 0, -i * 0.5236]]),
  [cube(0.0045, 0.034, 0.002), '#111', [-0.008, 0.098, 0.0255], [0, 0, 0.55]], [cube(0.003, 0.043, 0.002), '#111', [0.014, 0.1, 0.026], [0, 0, -0.75]], [ball(0.004, 8, 8), '#a3161b', [0, 0.085, 0.026]],
  ...[-1, 1].flatMap((s) => [[new SphereGeometry(0.025, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#c9ced0', [s * 0.036, 0.15, 0], [0, 0, -s * 0.45]], [rod(0.003, 0.003, 0.02, 8), '#8d9395', [s * 0.032, 0.146, 0], [0, 0, -s * 0.45]], [ball(0.0075, 10, 8), '#8d9395', [s * 0.036, 0.018, 0]], [rod(0.004, 0.004, 0.03, 8), '#8d9395', [s * 0.04, 0.026, 0], [0, 0, s * 0.4]]]),
  [cube(0.006, 0.026, 0.006), '#8d9395', [0, 0.163, 0]], [ball(0.007, 10, 8), '#8d9395', [0, 0.177, 0]],
]);

/** 目だけが妙に生々しい、しゃべる人形。 */
const doll = () => build([
  [ball(0.062, 28, 20), '#e9c3a6', [0, 0.255, 0], [0, 0, 0], [0.94, 1.02, 0.92]], [ball(0.066, 28, 18), '#3a2013', [0, 0.268, -0.011], [0, 0, 0], [1, 1.02, 0.93]], [new TorusGeometry(0.05, 0.014, 10, 24, Math.PI), '#3a2013', [0, 0.268, 0.028]],
  ...[-1, 1].flatMap((s) => [
    [ball(0.0135, 14, 12), '#f6f4ee', [s * 0.021, 0.258, 0.0485]], [ball(0.0075, 12, 10), '#2a5b8c', [s * 0.0205, 0.257, 0.0573]], [ball(0.004, 8, 8), '#050505', [s * 0.0205, 0.257, 0.0625]],
    [ball(0.012, 12, 10), '#e49a8b', [s * 0.036, 0.236, 0.041], [0, 0, 0], [1, 0.7, 0.35]], [new CapsuleGeometry(0.016, 0.1, 4, 12), '#3a2013', [s * 0.063, 0.21, -0.008], [0, 0, s * 0.18]], [ball(0.012, 10, 8), '#a3161b', [s * 0.058, 0.262, 0]],
    [new CapsuleGeometry(0.0125, 0.075, 4, 10), '#e9c3a6', [s * 0.062, 0.145, 0.012], [0, 0, s * 0.62]], [new CapsuleGeometry(0.014, 0.05, 4, 10), '#f2f0ea', [s * 0.025, 0.035, 0]], [ball(0.018, 12, 8), '#1c1412', [s * 0.025, 0.01, 0.008], [0, 0, 0], [0.8, 0.55, 1.3]],
  ]),
  [cube(0.024, 0.004, 0.004), '#a82a32', [0, 0.226, 0.0555]], [cube(0.0025, 0.014, 0.004), '#8a5b45', [-0.012, 0.219, 0.054]], [cube(0.0025, 0.014, 0.004), '#8a5b45', [0.012, 0.219, 0.054]],
  [rod(0.03, 0.082, 0.13, 26), '#7c1a2b', [0, 0.115, 0]], [new TorusGeometry(0.079, 0.0045, 8, 32), '#efe9da', [0, 0.053, 0], [Math.PI / 2, 0, 0]], [new TorusGeometry(0.03, 0.008, 8, 24), '#efe9da', [0, 0.185, 0], [Math.PI / 2, 0, 0]], [ball(0.031, 16, 10), '#7c1a2b', [0, 0.17, 0], [0, 0, 0], [1.1, 0.8, 0.8]],
]);

const gum = () => build([0, 1, 2, 3, 4].flatMap((i) => [[cube(0.078, 0.014, 0.026), i % 2 ? '#1c7d57' : '#1f8f63', [(i % 2) * 0.012, 0.008 + i * 0.0145, (i % 3) * 0.004], [0, i * 0.13, 0]], [cube(0.03, 0.0146, 0.0263), '#e8efe9', [(i % 2) * 0.012, 0.008 + i * 0.0145, (i % 3) * 0.004], [0, i * 0.13, 0]]]));

const MAKE = { gum, bread, melon, clock, doll, crab };
const SHINE = { gum: 0.35, bread: 0.8, melon: 0.34, clock: 0.25, doll: 0.42, crab: 0.32 };
const cache = new Map();
let fish = null;
export const setFish = (made) => { fish = made; };

/** 盗める商品1つ分の { geometry, material }。 */
export function item(id) {
  if (id === 'tuna') return fish;
  if (!cache.has(id)) cache.set(id, { geometry: MAKE[id](), material: new MeshStandardMaterial({ vertexColors: true, roughness: SHINE[id], envMapIntensity: 0.9 }) });
  return cache.get(id);
}
export const itemMesh = (id) => { const { geometry, material } = item(id); return new Mesh(geometry, material); };

// ---- 買い物かご ----

const baskets = [];
const plastic = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, envMapIntensity: 0.7 });
export function basket(n) {
  if (!baskets.length) {
    for (let v = 0; v < 4; v++) {
      const green = '#16633d', p = [[cube(0.4, 0.008, 0.26), green, [0, -0.2, 0]]];
      for (const [w, h, d, x, y, z] of [[0.45, 0.022, 0.012, 0, 0, 0.15], [0.45, 0.022, 0.012, 0, 0, -0.15], [0.012, 0.022, 0.3, 0.22, 0, 0], [0.012, 0.022, 0.3, -0.22, 0, 0]]) p.push([cube(w, h, d), green, [x, y, z]]);
      for (let i = 0; i < 12; i++) for (const s of [-1, 1]) p.push([cube(0.014, 0.2, 0.005), green, [-0.2 + i * 0.0364, -0.1, s * 0.141], [s * 0.09, 0, 0]]);
      for (let i = 0; i < 8; i++) for (const s of [-1, 1]) p.push([cube(0.005, 0.2, 0.014), green, [s * 0.212, -0.1, -0.12 + i * 0.0343], [0, 0, s * -0.09]]);
      for (const y of [-0.07, -0.135]) for (const s of [-1, 1]) p.push([cube(0.43, 0.007, 0.007), green, [0, y, s * 0.142]], [cube(0.007, 0.007, 0.28), green, [s * 0.212, y, 0]]);
      p.push([new TorusGeometry(0.15, 0.0065, 8, 22, Math.PI), '#c7ccce', [0, 0, 0], [0, 0, 0], [1.4, 1, 1]], [rod(0.011, 0.011, 0.1, 10), '#22282a', [0, 0.15, 0], [0, 0, Math.PI / 2]]);
      // かごの中の品物
      if (v !== 0) p.push([cube(0.15, 0.2, 0.05), '#b3202c', [-0.09, -0.09, 0.05], [0.1, 0.5, 0.12]], [cube(0.12, 0.1, 0.09), '#e8e4d6', [0.08, -0.14, -0.04], [0, 0.3, 0]], [rod(0.036, 0.036, 0.22, 14), '#5f8f2f', [0.13, -0.09, 0.06], [0.2, 0, -0.12]]);
      if (v === 2) p.push([rod(0.011, 0.014, 0.36, 8), '#eef0df', [-0.05, 0.02, -0.07], [0, 0, 0.45]], [new ConeGeometry(0.035, 0.24, 8), '#3d7a35', [-0.19, 0.29, -0.07], [0, 0, 0.45]]);
      if (v === 3) p.push([new CapsuleGeometry(0.03, 0.36, 5, 12), '#bd7a36', [-0.06, 0.03, -0.07], [0, 0, 0.42]]);
      baskets.push(build(p));
    }
  }
  return new Mesh(baskets[n % 4], plastic);
}
