// 客の見た目と動き。一般客・盗む客・Gメンはすべて同じ作りで、見た目からは区別できない。
import {
  CanvasTexture, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, BoxGeometry, PlaneGeometry, SRGBColorSpace, Sprite, SpriteMaterial, Vector3,
} from './vendor/three.js';
import { ITEMS, random } from './core.js';
import { Body, CAST } from './body.js';
import { basket, itemMesh } from './props.js';

/** 服と肌の色が近く、服だけを染められない人。元の色のまま使う。 */
const UNDYED = new Set(['male06', 'female14']);

function makeLook(seed) {
  const rng = random(seed);
  const code = CAST[Math.floor(rng() * CAST.length)], plain = rng() < 0.3;
  return {
    code, basket: Math.floor(rng() * 4), height: 0.96 + rng() * 0.07, idle: 1 + Math.floor(rng() * 3), stroll: rng() * 9,
    dye: plain || UNDYED.has(code) ? {} : { hue: rng(), sat: 0.35 + rng() * 0.75, light: 0.75 + rng() * 0.5 },
  };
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
  const made = { material: new SpriteMaterial({ map, depthTest: false, toneMapped: false }), ratio: c.width / c.height };
  bubbles.set(text, made);
  return made;
}

// ---- 足元の影 ----

const shade = new PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2);
let shadePaint = null;
function shadow() {
  if (!shadePaint) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    // 天井の灯りが並ぶ店なので、輪郭のない影が足元に重なる
    for (const [r, a] of [[64, 0.42], [30, 0.62]]) {
      const q = g.createRadialGradient(64, 64, 0, 64, 64, r);
      q.addColorStop(0, `rgba(12,10,6,${a})`); q.addColorStop(0.45, `rgba(12,10,6,${a * 0.6})`); q.addColorStop(1, 'rgba(12,10,6,0)');
      g.fillStyle = q; g.fillRect(0, 0, 128, 128);
    }
    shadePaint = new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  }
  return new Mesh(shade, shadePaint);
}

// ---- 動く人 ----

const handset = new BoxGeometry(0.15, 0.012, 0.072), handsetPaint = new MeshStandardMaterial({ color: '#101214', roughness: 0.25 });
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), P = new Vector3(), Q = new Vector3(), M = new Matrix4();
const ease = (k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** 手の目標（体から見た位置。顔は +z 向きなので、本人の右手は -x 側）。 */
const HAND = {
  hold: new Vector3(0.33, 0.86, 0.05), shelf: new Vector3(-0.1, 1.2, 0.56), cart: new Vector3(0.22, 0.86, 0.27), pocket: new Vector3(0.03, 1.13, 0.17),
  bellyR: new Vector3(-0.05, 1.02, 0.2), bellyL: new Vector3(0.05, 0.99, 0.23), upR: new Vector3(-0.3, 1.72, 0.12), upL: new Vector3(0.3, 1.72, 0.12), point: new Vector3(-0.12, 1.4, 0.62),
  chestR: new Vector3(-0.07, 1.24, 0.22), chestL: new Vector3(0.07, 1.2, 0.23),
};
const CLIP = { look: 'look', stretch: 'stretch', sneeze: 'sneeze', phone: 'phone', angry: 'angry', ring: 'nervous', crab: 'silly' };

export class Person {
  constructor(look, code) {
    this.root = new Group();
    this.look = look;
    const k = this.kind = makeLook(look);
    this.root.add(shadow());
    this.figure = new Group();
    this.figure.scale.setScalar(k.height);
    this.root.add(this.figure);
    this.body = new Body(code ?? k.code, code ? {} : k.dye);
    this.figure.add(this.body.root, ...this.body.meshes);
    this.size = this.body.size;
    this.top = 1.86 * this.size * k.height;
    this.basket = basket(k.basket);
    this.figure.add(this.basket);
    this.hidden = new Group(); this.hidden.matrixAutoUpdate = false; this.figure.add(this.hidden);
    this.handset = new Mesh(handset, handsetPaint); this.handset.position.set(0.1, 0.035, 0); this.handset.visible = false;
    this.body.bone['R Hand'].add(this.handset);
    this.sprite = new Sprite(); this.sprite.visible = false; this.sprite.renderOrder = 10; this.root.add(this.sprite);
    this.coat = ''; this.gut = 0; this.melons = 0;
    this.phase = k.stroll; this.lean = 0; this.yaw = 0; this.hook = 0; this.roll = 0;
    this.h = null;
  }

  /** 服の中の商品を外から見える形にする。 */
  hide(list) {
    const key = list.join();
    if (key === this.coat) return;
    this.coat = key;
    this.hidden.clear();
    this.melons = 0;
    const s = this.size;
    const add = (id, x, y, z, rx, ry, rz, scale = 1) => {
      const m = itemMesh(id);
      m.position.set(x * s, y * s, z * s); m.rotation.set(rx, ry, rz); m.scale.setScalar(scale);
      this.hidden.add(m);
    };
    const count = {};
    for (const i of list) {
      const { id } = ITEMS[i], n = (count[id] = (count[id] ?? 0) + 1) - 1;
      if (id === 'bread') add('bread', -0.09 + n * 0.09, 1.3, -0.115, -0.16, 0, 0.2 - n * 0.2);
      if (id === 'tuna') add('tuna', n * 0.12, 1.36, -0.2 - n * 0.03, Math.PI / 2 - 0.12, 0.25 - n * 0.5, 0, 0.95);
      if (id === 'melon') this.melons++;
      if (id === 'crab') add('crab', 0.09 - n * 0.18, 1.3, 0.125, 1.15, 0, 0, 0.42);
    }
  }

  /** p は { x, z, h, m, act, since, coat }、t は試合の時刻、far はカメラまでの距離、shown が偽なら姿勢の計算を省く。 */
  pose(p, t, dt, far, shown = true) {
    const { root, body, figure } = this, { act } = p;
    const moved = this.h === null ? 0 : Math.hypot(p.x - root.position.x, p.z - root.position.z);
    root.position.set(p.x, 0, p.z);
    if (this.h === null || moved > 1.5) this.h = p.h;
    this.h += Math.atan2(Math.sin(p.h - this.h), Math.cos(p.h - this.h)) * Math.min(1, dt * 9);
    root.rotation.y = this.h;
    if (moved < 1.5) this.phase += moved / this.size;
    this.hide(p.coat ?? []);
    if (!shown) { this.sprite.visible = false; return; }

    const s = Math.max(0, t - p.since), wave = (f, a) => Math.sin(s * f) * a, soft = Math.min(1, dt * 10);
    let clip = CLIP[act], time = s;
    if (act === 'stretch') time = s + 0.6;
    if (act === 'sneeze') time = s + 0.35;
    if (act === 'phone') time = s + 1.6;
    if (!clip) {
      clip = p.m === 2 ? 'run' : p.m ? 'walk' : `idle${this.kind.idle}`;
      time = p.m ? this.phase / Body.speed(body.model.sex, clip).speed : t + this.look;
    }
    // 腕・腰・首は、動きの上に重ねて動かす
    let right = null, rw = 0, left = HAND.hold, lw = 1, lean = p.m === 2 ? 0.1 : 0, yaw = 0, hook = 0, roll = 0;
    switch (act) {
      case 'grab': {
        const a = ease(s / 0.5), b = ease((s - 0.62) / 0.5);
        right = P.copy(HAND.shelf).lerp(HAND.cart, b); rw = a * (1 - ease((s - 1.15) / 0.3)); lean = 0.1 * a + 0.12 * b * rw; break;
      }
      case 'steal': {
        const a = ease(s / 0.45), b = ease((s - 0.5) / 0.4);
        right = P.copy(HAND.shelf).lerp(HAND.pocket, b); rw = a; lean = 0.1 + 0.12 * b; yaw = wave(9, 0.55) * b; break;
      }
      case 'belly': right = HAND.bellyR; left = HAND.bellyL; rw = 1; hook = 1; lean = 0.42 + wave(26, 0.012); break;
      case 'ring': right = P.copy(HAND.bellyR); right.y += wave(38, 0.03); left = HAND.bellyL; rw = 1; hook = 1; lean = 0.24; roll = wave(44, 0.05); yaw = wave(12, 0.6); break;
      case 'doll': right = HAND.chestR; left = HAND.chestL; rw = 1; hook = 1; lean = 0.3 + wave(16, 0.05); yaw = wave(8, 0.8); break;
      case 'crab': right = P.copy(HAND.upR); right.x -= wave(19, 0.2); right.y -= 0.12 + wave(23, 0.16); left = Q.copy(HAND.upL); left.x -= wave(19, 0.2); left.y -= 0.12 - wave(23, 0.16); rw = 0.9; lw = 0.9; roll = wave(15, 0.2); yaw = wave(15, 0.3); break;
      case 'bow': lw = 0; lean = 0.62 + Math.sin(s * 3.6 - 0.9) * 0.6; break;
      case 'caught': right = HAND.upR; left = HAND.upL; rw = 1; lean = 0.1; roll = wave(28, 0.012); break;
      case 'shout': right = HAND.point; rw = 1; lean = 0.1; break;
    }
    body.play(clip, time, dt);
    figure.updateWorldMatrix(true, true);
    this.lean += (lean - this.lean) * soft; this.roll += (roll - this.roll) * Math.min(1, dt * 22); this.yaw += (yaw - this.yaw) * soft; this.hook += (hook - this.hook) * soft;
    if (Math.abs(this.lean) > 0.005) for (const [bone, share] of [['Spine', 0.55], ['Spine1', 0.3], ['Spine2', 0.15]]) body.turn(bone, X, this.lean * share);
    if (Math.abs(this.roll) > 0.004) body.turn('Spine', Z, this.roll);
    if (act === 'caught') body.turn('Head', X, 0.3);
    if (Math.abs(this.yaw) > 0.01) { body.turn('Neck', Y, this.yaw * 0.4); body.turn('Head', Y, this.yaw * 0.6); }
    const carry = !['caught', 'crab', 'bow'].includes(act);
    if (left === HAND.hold && p.m) { left = Q.copy(left); left.z += Math.sin((time / Body.speed(body.model.sex, clip).length) * Math.PI * 2) * 0.05 * p.m; }
    body.reach('R', right, rw, dt, act === 'caught' || act === 'crab' ? 1.2 : 0.55);
    body.reach('L', left, lw, dt, left === HAND.hold ? 0.3 : act === 'caught' || act === 'crab' ? 1.2 : 0.55);

    M.copy(figure.matrixWorld).invert();
    this.basket.visible = carry;
    if (carry) {
      // 普段は手に提げ、両手を使うときは腕に掛ける
      const hand = body.bone['L Hand'].getWorldPosition(P).applyMatrix4(M), fore = body.bone['L Forearm'].getWorldPosition(Q).applyMatrix4(M);
      const fall = hand.y - fore.y < -0.05 ? 0.075 : 0.02;
      hand.y -= fall; fore.lerp(hand, 0.35); hand.lerp(fore, this.hook);
      this.basket.position.set(Math.max(hand.x, 0.3), hand.y - 0.15, hand.z);
      this.basket.rotation.set(0, Math.PI / 2 + 0.1, 0);
    }
    if (this.coat) {
      const { skeleton } = body.skin, i = body.bones.indexOf(body.bone.Spine2);
      this.hidden.matrix.copy(M).multiply(body.bones[i].matrixWorld).multiply(skeleton.boneInverses[i]);
      this.hidden.matrixWorldNeedsUpdate = true;
    }
    this.gut += ((this.melons ? 0.85 + this.melons * 0.25 : 0) - this.gut) * Math.min(1, dt * 5);
    if (body.skin.morphTargetInfluences) body.skin.morphTargetInfluences[0] = this.gut;
    this.handset.visible = act === 'phone';

    const lines = LINES[act];
    this.sprite.visible = !!lines && far < 26;
    if (lines) {
      const { material, ratio } = bubble(lines[(Math.floor(p.since * 10) + this.look) % lines.length], LOUD.has(act));
      const size = Math.max(0.24, Math.min(0.95, far * 0.062)) * (LOUD.has(act) ? 1 : 0.7) * Math.min(1, 0.4 + s * 6);
      this.sprite.material = material;
      this.sprite.scale.set(size * ratio, size, 1);
      this.sprite.position.y = this.top + 0.08 + size / 2;
    }
  }

  dispose() {
    this.root.removeFromParent();
    this.body.dispose();
  }
}
