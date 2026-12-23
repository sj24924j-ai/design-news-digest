// 客の見た目と動き。一般客・盗む客・Gメンはすべて同じ作りで、見た目からは区別できない。
import {
  BoxGeometry, BufferAttribute, CanvasTexture, CapsuleGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry,
  Group, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, SRGBColorSpace, SphereGeometry, Sprite, SpriteMaterial,
  TorusGeometry, mergeGeometries,
} from './vendor/three.js';
import { ITEMS, random } from './core.js';

export const paint = new MeshLambertMaterial({ vertexColors: true });

/** 色つきの部品を1つにまとめる。parts は [形, 色, 位置, 回転, 拡大]。 */
export function build(parts) {
  return mergeGeometries(parts.map(([shape, color, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]]) => {
    const g = shape.toNonIndexed();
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

const ball = (r, w = 14, h = 10) => new SphereGeometry(r, w, h);
const cube = (x, y, z) => new BoxGeometry(x, y, z);
const rod = (a, b, l, n = 10) => new CylinderGeometry(a, b, l, n);

const SHAPES = {
  gum: () => [[cube(0.16, 0.05, 0.08), '#2f9e6e'], [cube(0.16, 0.05, 0.08), '#e9f5ee', [0.02, 0.05, 0], [0, 0.3, 0]], [cube(0.16, 0.05, 0.08), '#2f9e6e', [0, 0.1, 0], [0, -0.2, 0]]],
  bread: () => [[new CapsuleGeometry(0.055, 0.6, 4, 10), '#c98a45', [0, 0.35, 0]], ...[0.15, 0.28, 0.41, 0.54].map((y) => [cube(0.075, 0.02, 0.02), '#f0cf95', [0, y, 0.05], [0, 0, 0.5]])],
  melon: () => [[ball(0.2), '#2e8b3d', [0, 0.2, 0]], ...[0, 1, 2, 3].map((i) => [new TorusGeometry(0.193, 0.016, 5, 20), '#14491f', [0, 0.2, 0], [0, (i * Math.PI) / 4, 0]])],
  clock: () => [
    [rod(0.13, 0.13, 0.08, 20), '#d8352a', [0, 0.17, 0], [Math.PI / 2, 0, 0]], [rod(0.105, 0.105, 0.085, 20), '#fffbe9', [0, 0.17, 0.003], [Math.PI / 2, 0, 0]],
    [cube(0.012, 0.08, 0.01), '#222', [0, 0.2, 0.05]], [cube(0.055, 0.012, 0.01), '#222', [0.025, 0.17, 0.05]],
    [ball(0.05, 10, 6), '#e9b93a', [-0.08, 0.31, 0]], [ball(0.05, 10, 6), '#e9b93a', [0.08, 0.31, 0]],
    [cube(0.03, 0.06, 0.03), '#d8352a', [-0.08, 0.03, 0]], [cube(0.03, 0.06, 0.03), '#d8352a', [0.08, 0.03, 0]],
  ],
  doll: () => [
    [ball(0.12), '#f3b9c9', [0, 0.32, 0]], [ball(0.05), '#f3b9c9', [-0.1, 0.42, 0]], [ball(0.05), '#f3b9c9', [0.1, 0.42, 0]],
    [new ConeGeometry(0.13, 0.24, 12), '#7a4fb0', [0, 0.13, 0]], [ball(0.022, 8, 6), '#15101c', [-0.045, 0.34, 0.105]], [ball(0.022, 8, 6), '#15101c', [0.045, 0.34, 0.105]],
    [cube(0.08, 0.025, 0.02), '#a3182f', [0, 0.27, 0.11]],
  ],
  crab: () => [
    [ball(0.16), '#e2452c', [0, 0.12, 0], [0, 0, 0], [1.15, 0.55, 0.85]],
    ...[-1, 1].flatMap((s) => [
      ...[-0.07, 0, 0.07].map((z) => [cube(0.16, 0.022, 0.022), '#c9351f', [s * 0.22, 0.08, z], [0, 0, s * -0.5]]),
      [ball(0.065, 8, 6), '#ef5a3c', [s * 0.2, 0.18, 0.15], [0, 0, 0], [0.8, 0.7, 1.2]], [rod(0.008, 0.008, 0.07, 6), '#c9351f', [s * 0.05, 0.22, 0.08]], [ball(0.02, 8, 6), '#111', [s * 0.05, 0.26, 0.08]],
    ]),
  ],
  tuna: () => [
    [ball(0.24, 18, 12), '#3d5470', [0, 0.24, 0], [0, 0, 0], [2.3, 0.95, 0.8]], [ball(0.22, 18, 12), '#cdd6dd', [-0.03, 0.18, 0], [0, 0, 0], [2.2, 0.75, 0.82]],
    [new ConeGeometry(0.1, 0.32, 8), '#e8c53a', [0.62, 0.36, 0], [0, 0, -0.9], [1, 1, 0.35]], [new ConeGeometry(0.1, 0.32, 8), '#3d5470', [0.62, 0.12, 0], [0, 0, -2.2], [1, 1, 0.35]],
    [new ConeGeometry(0.09, 0.22, 8), '#2c3d54', [0.05, 0.5, 0], [0, 0, -0.5], [1, 1, 0.35]], [ball(0.026, 8, 6), '#fff', [-0.42, 0.28, 0.13]], [ball(0.015, 8, 6), '#111', [-0.43, 0.28, 0.152]],
  ],
};
const cache = new Map();
export function itemGeometry(id) {
  if (!cache.has(id)) cache.set(id, build(SHAPES[id]()));
  return cache.get(id);
}

// ---- 見た目 ----

const COATS = ['#c9463d', '#2f5f8a', '#4c7a4a', '#d9a03f', '#6d5a86', '#39424e', '#b9a68c', '#8c3f55', '#e0dccf', '#2f8287', '#cf7440', '#7b8794'];
const PANTS = ['#2b3340', '#54483c', '#3e5273', '#6f6a60', '#222327', '#7d6a4d'];
const HAIR = ['#1d1916', '#2b211b', '#4b3222', '#6d4a2c', '#9a9893', '#d8d4cc'];
const SKIN = ['#f0c9a5', '#e5b48c', '#d49c74', '#f4d6ba', '#b97f59'];

function makeLook(seed) {
  const rng = random(seed);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  return {
    height: 0.9 + rng() * 0.16, width: 0.9 + rng() * 0.24, coat: pick(COATS), pants: pick(PANTS), hair: pick(HAIR), skin: pick(SKIN),
    style: Math.floor(rng() * 5), hat: rng() < 0.28 ? pick(['cap', 'knit', 'bucket']) : '', accent: pick(COATS), glasses: rng() < 0.28, mask: rng() < 0.22,
    bag: rng() < 0.4 ? pick(['pack', 'tote']) : '', skirt: rng() < 0.25, leek: rng() < 0.35, loaf: rng() < 0.22, belly: rng() < 0.15 ? 1 : rng() * 0.4,
  };
}

function headParts(k) {
  const p = [
    [ball(0.165, 18, 14), k.skin, [0, 0.17, 0], [0, 0, 0], [0.95, 1.08, 0.95]],
    [ball(0.021, 8, 8), '#1a1614', [-0.06, 0.185, 0.146]], [ball(0.021, 8, 8), '#1a1614', [0.06, 0.185, 0.146]],
    [cube(0.05, 0.012, 0.02), k.hair, [-0.06, 0.228, 0.143]], [cube(0.05, 0.012, 0.02), k.hair, [0.06, 0.228, 0.143]],
    [ball(0.024, 8, 6), k.skin, [0, 0.145, 0.16]], [ball(0.033, 8, 6), k.skin, [-0.157, 0.16, 0]], [ball(0.033, 8, 6), k.skin, [0.157, 0.16, 0]],
    [rod(0.06, 0.07, 0.1), k.skin, [0, -0.01, 0]],
  ];
  if (k.mask) p.push([ball(0.1, 12, 8), '#f4f6f7', [0, 0.1, 0.09], [0, 0, 0], [1, 0.75, 0.85]]);
  else p.push([cube(0.055, 0.012, 0.02), '#8d4038', [0, 0.092, 0.143]]);
  if (k.glasses) p.push(...[-0.06, 0.06].map((x) => [new TorusGeometry(0.042, 0.007, 5, 14), '#26221f', [x, 0.185, 0.165]]), [cube(0.04, 0.008, 0.008), '#26221f', [0, 0.19, 0.17]]);
  const cap = (s, y, z, scale) => [new SphereGeometry(0.178 * s, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), k.hair, [0, y, z], [-0.28, 0, 0], scale ?? [1, 1.05, 1.05]];
  p.push(cap(1, 0.18, -0.015));
  if (k.style === 1) p.push([ball(0.075, 10, 8), k.hair, [0, 0.36, -0.06]]);
  if (k.style === 2) p.push([new CapsuleGeometry(0.13, 0.16, 4, 12), k.hair, [0, 0.08, -0.085], [0, 0, 0], [1.25, 1, 0.6]]);
  if (k.style === 3) p.push([new CapsuleGeometry(0.05, 0.2, 4, 8), k.hair, [0, 0.12, -0.2], [0.25, 0, 0]]);
  if (k.style === 4) p.push(...[-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => [ball(0.075, 8, 6), k.hair, [a * 0.09, 0.3 - Math.abs(a) * 0.03, b * 0.08 - 0.04]])));
  if (k.hat === 'cap') p.push([new SphereGeometry(0.19, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), k.accent, [0, 0.215, 0]], [cube(0.24, 0.018, 0.16), k.accent, [0, 0.222, 0.2]]);
  if (k.hat === 'knit') p.push([new SphereGeometry(0.193, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), k.accent, [0, 0.22, -0.01], [0, 0, 0], [1, 1.15, 1]], [rod(0.196, 0.196, 0.06, 18), k.accent, [0, 0.235, -0.005]], [ball(0.05, 8, 6), '#f3efe4', [0, 0.46, -0.01]]);
  if (k.hat === 'bucket') p.push([rod(0.15, 0.19, 0.15, 18), k.accent, [0, 0.31, -0.005]], [rod(0.19, 0.26, 0.06, 18), k.accent, [0, 0.235, -0.005]]);
  return p;
}

function bodyParts(k) {
  const p = [
    [new CapsuleGeometry(0.19, 0.3, 5, 14), k.coat, [0, 0.31, 0], [0, 0, 0], [1.08, 1, 0.78]],
    [rod(0.2, 0.235, 0.24, 14), k.coat, [0, 0.06, 0], [0, 0, 0], [1, 1, 0.78]],
    [cube(0.022, 0.42, 0.02), '#ffffff', [0, 0.24, 0.155], [-0.06, 0, 0]], [new TorusGeometry(0.095, 0.03, 6, 14), k.accent, [0, 0.545, 0], [Math.PI / 2, 0, 0]],
  ];
  if (k.belly > 0.25) p.push([ball(0.2), k.coat, [0, 0.2, 0.06 * k.belly], [0, 0, 0], [1, 0.95, 0.75 + k.belly * 0.3]]);
  if (k.skirt) p.push([rod(0.2, 0.31, 0.36, 14), k.pants, [0, -0.18, 0], [0, 0, 0], [1, 1, 0.8]]);
  if (k.bag === 'pack') p.push([cube(0.3, 0.36, 0.15), k.accent, [0, 0.32, -0.22]], [cube(0.22, 0.14, 0.05), '#2a2a2a', [0, 0.25, -0.31]]);
  if (k.bag === 'tote') p.push([cube(0.09, 0.26, 0.3), k.accent, [-0.29, 0.02, -0.03]], [cube(0.02, 0.44, 0.03), '#3b3430', [-0.25, 0.3, 0]]);
  return p;
}

const armParts = (k) => [[new CapsuleGeometry(0.058, 0.36, 4, 8), k.coat, [0, -0.2, 0]], [ball(0.058, 10, 8), k.skin, [0, -0.46, 0]]];
const legParts = (k) => [[new CapsuleGeometry(0.075, 0.56, 4, 8), k.skirt ? k.skin : k.pants, [0, -0.36, 0]], [cube(0.13, 0.09, 0.25), '#2a2523', [0, -0.72, 0.04]]];
function basketParts(k) {
  const p = [
    [cube(0.36, 0.17, 0.02), '#2c8f57', [0, 0, 0.12]], [cube(0.36, 0.17, 0.02), '#2c8f57', [0, 0, -0.12]], [cube(0.02, 0.17, 0.24), '#2c8f57', [0.18, 0, 0]], [cube(0.02, 0.17, 0.24), '#2c8f57', [-0.18, 0, 0]],
    [cube(0.36, 0.02, 0.24), '#1f6b41', [0, -0.08, 0]], [new TorusGeometry(0.17, 0.011, 5, 14, Math.PI), '#dfe5e1', [0, 0.08, 0]],
    [cube(0.1, 0.12, 0.1), k.accent, [-0.09, 0, 0.02]], [cube(0.12, 0.1, 0.12), '#f1ead6', [0.07, 0, 0.03]],
  ];
  if (k.leek) p.push([rod(0.018, 0.022, 0.5, 6), '#eef3e2', [0.1, 0.18, -0.05], [0, 0, -0.35]], [rod(0.03, 0.018, 0.22, 6), '#4c9a4a', [0.24, 0.48, -0.05], [0, 0, -0.35]]);
  if (k.loaf) p.push([new CapsuleGeometry(0.045, 0.4, 4, 8), '#c98a45', [-0.09, 0.17, -0.05], [0, 0, 0.35]]);
  return p;
}

// ---- 吹き出し ----

const LINES = {
  ring: ['ジリリリリリ!!'], doll: ['ヌスマレタヨ！', 'タスケテー！', 'コノヒト、ドロボウ！', 'オカネ、ハラッテナイ！'], crab: ['カサカサカサ!!', 'ワシャワシャ!!'],
  bow: ['申し訳ございません!!'], angry: ['は？ 何ですか？', '店長を呼びなさい！', '買う前ですけど!?'], caught: ['す、すみません…', '出来心で…'],
  sneeze: ['ハックション！'], phone: ['プルルル…'], stretch: ['ふわぁ…'], shout: ['お客様、ちょっと！'],
};
const LOUD = new Set(['ring', 'doll', 'crab', 'bow', 'shout']);
const bubbles = new Map();
function bubble(text, loud) {
  if (bubbles.has(text)) return bubbles.get(text);
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const font = `${loud ? 60 : 44}px "Dela Gothic One", "Hiragino Sans", sans-serif`;
  g.font = font;
  c.width = Math.ceil(g.measureText(text).width) + 70; c.height = 130;
  g.font = font;
  g.fillStyle = loud ? '#ffe100' : '#fff'; g.strokeStyle = '#1b1b1b'; g.lineWidth = 7;
  g.beginPath(); g.roundRect(6, 6, c.width - 12, 92, loud ? 10 : 46); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(c.width / 2 - 16, 95); g.lineTo(c.width / 2 - 4, 124); g.lineTo(c.width / 2 + 16, 95); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(c.width / 2 - 16, 98); g.lineTo(c.width / 2 - 4, 124); g.lineTo(c.width / 2 + 16, 98); g.stroke();
  g.fillStyle = loud ? '#d3121a' : '#1b1b1b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, 55);
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace;
  const made = { material: new SpriteMaterial({ map, depthTest: false }), ratio: c.width / c.height };
  bubbles.set(text, made);
  return made;
}

// ---- 動く人 ----

const blobShape = new CircleGeometry(0.34, 20);
const blobPaint = new MeshBasicMaterial({ color: '#20302a', transparent: true, opacity: 0.26, depthWrite: false });
const damp = (a, b, k) => a + (b - a) * k;

export class Person {
  constructor(look) {
    this.root = new Group();
    this.look = look;
    const k = makeLook(look);
    this.kind = k;
    const mesh = (parts, parent, x, y, z = 0) => {
      const m = new Mesh(build(parts), paint);
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    };
    const blob = new Mesh(blobShape, blobPaint);
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012;
    this.root.add(blob);
    this.figure = new Group();
    this.figure.scale.set(k.width, k.height, k.width);
    this.root.add(this.figure);
    this.legs = [mesh(legParts(k), this.figure, -0.1, 0.78), mesh(legParts(k), this.figure, 0.1, 0.78)];
    this.trunk = new Group(); this.trunk.position.y = 0.78; this.figure.add(this.trunk);
    this.body = mesh(bodyParts(k), this.trunk, 0, 0);
    this.head = mesh(headParts(k), this.trunk, 0, 0.6);
    this.arms = [mesh(armParts(k), this.trunk, -0.245, 0.47), mesh(armParts(k), this.trunk, 0.245, 0.47)];
    this.basket = mesh(basketParts(k), this.trunk, 0.33, 0.02, 0.24);
    this.hidden = new Group(); this.trunk.add(this.hidden);
    this.sprite = new Sprite(); this.sprite.visible = false; this.sprite.renderOrder = 10; this.root.add(this.sprite);
    this.coat = '';
    this.phase = look % 7;
    this.h = null;
  }

  /** 服の中の商品を外から見える形にする。 */
  hide(list) {
    const key = list.join();
    if (key === this.coat) return;
    this.coat = key;
    this.hidden.clear();
    const add = (id, x, y, z, rx, ry, rz, s = 1) => {
      const m = new Mesh(itemGeometry(id), paint);
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.setScalar(s);
      this.hidden.add(m);
    };
    const count = {};
    for (const i of list) {
      const { id } = ITEMS[i], n = (count[id] = (count[id] ?? 0) + 1) - 1;
      if (id === 'bread') add('bread', -0.12 + n * 0.12, 0.3, -0.11, -0.12, 0, 0.16 - n * 0.16);
      if (id === 'tuna') add('tuna', 0.05 + n * 0.16, 0.28, -0.13, 0, 0, 1.15, 0.8);
      if (id === 'melon') {
        const m = new Mesh(build([[ball(0.2 + n * 0.03), this.kind.coat, [0, 0, 0]]]), paint);
        m.position.set(0, 0.2, 0.13); m.scale.set(1.15, 1, 1.05);
        this.hidden.add(m);
      }
      if (id === 'crab') add('crab', 0.1 - n * 0.2, 0.47, 0.13, 0.9, 0, 0, 0.42);
    }
  }

  /** p は { x, z, h, m, act, since, coat }、t は試合の時刻、far はカメラまでの距離。 */
  pose(p, t, dt, far) {
    const { root } = this;
    const moved = this.h === null ? 0 : Math.hypot(p.x - root.position.x, p.z - root.position.z);
    root.position.set(p.x, 0, p.z);
    if (this.h === null || moved > 1.5) this.h = p.h;
    this.h += Math.atan2(Math.sin(p.h - this.h), Math.cos(p.h - this.h)) * Math.min(1, dt * 9);
    root.rotation.y = this.h;
    if (moved < 1.5) this.phase += moved * 4.1;
    this.hide(p.coat ?? []);

    const s = Math.max(0, t - p.since), swing = p.m ? Math.sin(this.phase) * (p.m === 2 ? 0.95 : 0.5) : 0, soft = Math.min(1, dt * 14);
    // 目標の姿勢: 足2本、右腕(x,z)、左腕(x,z)、胴(x,z)、頭(x,y)、上下
    let legs = [swing, -swing], right = [-swing * 0.9, 0.06], left = [-0.75, 0.1], trunk = [p.m === 2 ? 0.2 : 0.02, 0], head = [0.04, 0], lift = Math.abs(swing) * 0.035;
    const wave = (f, a) => Math.sin(s * f) * a;
    switch (p.act) {
      case 'grab': { const k = Math.sin(Math.min(1, s / 1.3) * Math.PI * 2); right = k > 0 ? [-1.5 * k, 0] : [0.8 * k, 0.55 * -k]; trunk = [0.12 * Math.max(0, k), 0]; head = [0.18, 0]; break; }
      case 'steal': { const k = Math.min(1, s / 1.3); right = k < 0.45 ? [-1.5 * (k / 0.45), 0] : [-1.15, -0.85]; trunk = [0.22, 0]; head = [0.1, wave(11, 0.7)]; break; }
      case 'belly': right = [-0.95, -0.75]; left = [-0.95, 0.75]; trunk = [0.38 + wave(30, 0.015), 0]; head = [0.2, 0]; break;
      case 'look': head = [0.05, wave(4.5, 0.8)]; break;
      case 'stretch': right = [-2.9, 0.15]; trunk = [-0.14, 0]; head = [-0.35, 0]; break;
      case 'sneeze': { const k = s < 0.7 ? -s * 0.4 : 0.6 * Math.max(0, 1.4 - s); trunk = [k, 0]; head = [k, 0]; right = [-1.9, -0.5]; break; }
      case 'phone': right = [-2.35, -0.25]; head = [0.1, -0.25 + wave(2, 0.15)]; break;
      case 'ring': right = [-0.95 + wave(40, 0.2), -0.75]; left = [-0.95 - wave(40, 0.2), 0.75]; trunk = [0.25, wave(46, 0.06)]; head = [0, wave(14, 0.6)]; break;
      case 'doll': right = [-1.0, -0.8]; left = [-1.0, 0.8]; trunk = [0.3 + wave(17, 0.05), 0]; head = [-0.1, wave(9, 0.9)]; break;
      case 'crab': right = [-2.2, 0.9 + wave(20, 0.25)]; left = [-2.2, -0.9 - wave(20, 0.25)]; legs = [wave(22, 0.12), -wave(22, 0.12)]; trunk = [0, wave(16, 0.22)]; head = [0, wave(16, 0.2)]; lift = Math.abs(wave(16, 0.09)); break;
      case 'bow': trunk = [0.62 + Math.sin(s * 3.6) * 0.62, 0]; right = [-0.1, 0]; left = [-0.1, 0]; legs = [0, 0]; break;
      case 'angry': right = [-2.3 + wave(16, 0.3), 0.1]; trunk = [-0.06, 0]; head = [-0.05, wave(12, 0.12)]; break;
      case 'caught': right = [-2.8, 0.35]; left = [-2.8, -0.35]; trunk = [0.1, wave(30, 0.02)]; head = [0.35, 0]; break;
      case 'shout': right = [-1.55, 0]; trunk = [0.1, 0]; break;
    }
    this.legs[0].rotation.x = damp(this.legs[0].rotation.x, legs[0], soft);
    this.legs[1].rotation.x = damp(this.legs[1].rotation.x, legs[1], soft);
    // 顔は +z 向きなので、本人の右手は -x 側
    const [r, l] = this.arms;
    r.rotation.x = damp(r.rotation.x, right[0], soft); r.rotation.z = damp(r.rotation.z, -right[1], soft);
    l.rotation.x = damp(l.rotation.x, left[0], soft); l.rotation.z = damp(l.rotation.z, left[1] * (left[1] > 0.1 ? -1 : 1), soft);
    this.trunk.rotation.x = damp(this.trunk.rotation.x, trunk[0], soft); this.trunk.rotation.z = damp(this.trunk.rotation.z, trunk[1], soft);
    this.head.rotation.x = damp(this.head.rotation.x, head[0], soft); this.head.rotation.y = damp(this.head.rotation.y, head[1], soft);
    this.figure.position.y = lift;
    this.basket.visible = !['caught', 'crab', 'bow'].includes(p.act);

    const lines = LINES[p.act];
    this.sprite.visible = !!lines && far < 26;
    if (lines) {
      const { material, ratio } = bubble(lines[(Math.floor(p.since * 10) + this.look) % lines.length], LOUD.has(p.act));
      const size = Math.max(0.3, Math.min(1.1, far * 0.075)) * (LOUD.has(p.act) ? 1 : 0.7) * Math.min(1, 0.4 + s * 6);
      this.sprite.material = material;
      this.sprite.scale.set(size * ratio, size, 1);
      this.sprite.position.y = 1.72 * this.kind.height + 0.12 + size / 2;
    }
  }

  dispose() {
    this.root.removeFromParent();
    this.root.traverse((o) => { if (o.isMesh && o.geometry !== blobShape && ![...cache.values()].includes(o.geometry)) o.geometry.dispose(); });
  }
}
