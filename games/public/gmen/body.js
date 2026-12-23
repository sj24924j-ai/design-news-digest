// 人物モデルの読み込みと骨の動き。モデルとモーションは Microsoft Rocketbox（MIT）を軽くしたもの。
import {
  Bone, BufferAttribute, BufferGeometry, DoubleSide, Matrix4, MeshStandardMaterial, NoColorSpace, Quaternion, SRGBColorSpace,
  Skeleton, SkinnedMesh, Texture, Vector3,
} from './vendor/three.js';

const HERE = new URL('./assets/people/', import.meta.url);
export const CAST = ['female01', 'female04', 'female05', 'female07', 'female08', 'female09', 'female14', 'female15',
  'male02', 'male03', 'male04', 'male05', 'male06', 'male07', 'male10', 'male12', 'male13', 'male17', 'male20'];
const models = new Map();
let clips = null;

async function binary(name) {
  const res = await fetch(new URL(`${name}.bin`, HERE));
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  const raw = await res.arrayBuffer();
  const length = new DataView(raw).getUint32(0, true);
  return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, length))), data: raw, from: 4 + length };
}

/** 画像を読み込む。small なら縦横半分にして、スマホのメモリを節約する。 */
export async function loadTexture(url, { small = false, color = true } = {}) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  let image = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none' });
  if (small) {
    const c = document.createElement('canvas');
    c.width = image.width / 2; c.height = image.height / 2;
    c.getContext('2d').drawImage(image, 0, 0, c.width, c.height);
    image = c;
  }
  const t = new Texture(image);
  t.flipY = false; t.anisotropy = 4; t.needsUpdate = true;
  t.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  return t;
}

async function loadModel(code, small) {
  const [{ head, data, from }, map, normalMap] = await Promise.all([
    binary(code), loadTexture(new URL(`${code}.webp`, HERE), { small }), small ? null : loadTexture(new URL(`${code}-n.webp`, HERE), { color: false }),
  ]);
  const hair = head.parts.hair && await loadTexture(new URL(`${code}-h.webp`, HERE), { small });
  const parts = Object.entries(head.parts).map(([kind, { n, i, at }]) => {
    const g = new BufferGeometry(), take = (T, k, size, count = n) => new T(data.slice(from + at[k], from + at[k] + count * size * T.BYTES_PER_ELEMENT));
    const p = Float32Array.from(take(Int16Array, 'p', 3), (v) => v / 10000);
    g.setAttribute('position', new BufferAttribute(p, 3));
    g.setAttribute('normal', new BufferAttribute(take(Int8Array, 'n', 3), 3, true));
    g.setAttribute('uv', new BufferAttribute(take(Uint16Array, 'u', 2), 2, true));
    g.setAttribute('skinIndex', new BufferAttribute(take(Uint8Array, 'j', 4), 4));
    g.setAttribute('skinWeight', new BufferAttribute(take(Uint8Array, 'w', 4), 4, true));
    g.setIndex(new BufferAttribute(take(Uint16Array, 'x', 1, i), 1));
    if (kind === 'solid') g.morphAttributes.position = [belly(p, g.attributes.skinIndex.array, g.attributes.skinWeight.array, head.bones[0][2][1])];
    g.morphTargetsRelative = true;
    return { kind, geometry: g };
  });
  return { code, sex: code[0] === 'f' ? 'f' : 'm', bones: head.bones, hip: head.bones[0][2][1], parts, map, normalMap, hair };
}

/** スイカを隠したときにふくらむ腹。胴の前側だけを押し出す。 */
function belly(p, joints, weights, hip) {
  const out = new Float32Array(p.length);
  for (let i = 0; i < p.length / 3; i++) {
    let torso = 0;
    for (let k = 0; k < 4; k++) if (joints[i * 4 + k] < 4) torso += weights[i * 4 + k] / 255;
    const x = p[i * 3], y = p[i * 3 + 1] - (hip + 0.2), z = p[i * 3 + 2];
    if (z < 0) continue;
    const r = Math.sqrt((x / 0.17) ** 2 + (y / 0.18) ** 2), push = torso * Math.max(0, 1 - r * r * 0.72);
    out[i * 3] = x * push * 0.35; out[i * 3 + 1] = y * push * 0.2; out[i * 3 + 2] = push * 0.17;
  }
  return new BufferAttribute(out, 3);
}

export async function loadPeople(small, step) {
  const jobs = [
    binary('clips').then(({ head, data, from }) => {
      clips = Object.fromEntries(Object.entries(head).map(([name, c]) => [name, {
        ...c, length: (c.n - 1) * c.dt, turn: new Int16Array(data.slice(from + c.at, from + c.at + c.n * 160)), hip: new Int16Array(data.slice(from + c.at + c.n * 160, from + c.at + c.n * 166)),
      }]));
    }),
    ...[...CAST, 'clerk'].map((code) => loadModel(code, small).then((m) => models.set(code, m))),
  ];
  for (const job of jobs) job.then(step, () => {});
  await Promise.all(jobs);
}
export const JOBS = CAST.length + 2;

/** 服の色だけを変える材質。肌に近い色はそのまま残す。 */
function cloth(model, { hue = 0, sat = 1, light = 1 }) {
  const apron = model.code === 'clerk';
  const m = new MeshStandardMaterial({ map: model.map, normalMap: model.normalMap, roughness: 0.82, envMapIntensity: 0.55 });
  m.onBeforeCompile = (s) => {
    s.uniforms.dye = { value: new Vector3(hue, sat, light) };
    s.vertexShader = `varying vec3 rest;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nrest = position;');
    s.fragmentShader = `uniform vec3 dye; varying vec3 rest;
      vec3 toHsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-6)),d/(q.x+1e-6),q.x);}
      vec3 toRgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
      ${s.fragmentShader}`.replace('#include <map_fragment>', `#include <map_fragment>
      if (vMapUv.y < .624) {
        vec3 h = toHsv(diffuseColor.rgb);
        float skin = smoothstep(.13,.1,h.x) * smoothstep(.22,.34,h.y) * smoothstep(.98,.9,h.y) * smoothstep(.16,.3,h.z);
        vec3 dyed = toRgb(vec3(h.x + dye.x, clamp(h.y * dye.y, 0., 1.), min(1., h.z * dye.z)));
        diffuseColor.rgb = mix(dyed, diffuseColor.rgb, skin);
        ${apron ? `float bib = step(abs(rest.x), rest.y > 1.06 ? .115 : .2) * step(.62, rest.y) * step(rest.y, 1.36) * step(.02, rest.z);
        bib = max(bib, step(abs(rest.y - 1.05), .02) * step(abs(rest.x), .2));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .1, .05) * (.7 + .5 * dyed.g), bib);` : ''}
      }`);
  };
  m.customProgramCacheKey = () => (apron ? 'clerk' : 'cloth');
  return m;
}

const v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3(), v4 = new Vector3(), v5 = new Vector3(), v6 = new Vector3(), q1 = new Quaternion(), q2 = new Quaternion(), q3 = new Quaternion(), UP = new Vector3(0, 1, 0);

export class Body {
  constructor(code, dye) {
    const model = models.get(code);
    this.model = model;
    this.size = model.hip / 0.92;                       // 手の位置などを体格に合わせる倍率
    this.bones = model.bones.map(([name, , pos, quat]) => { const b = new Bone(); b.name = name; b.position.fromArray(pos); b.quaternion.fromArray(quat); return b; });
    model.bones.forEach(([, parent], i) => { if (parent >= 0) this.bones[parent].add(this.bones[i]); });
    this.bone = Object.fromEntries(this.bones.map((b) => [b.name, b]));
    this.root = this.bones[0];
    this.root.updateMatrixWorld(true);
    const skeleton = new Skeleton(this.bones);
    this.materials = [];
    this.meshes = model.parts.map(({ kind, geometry }) => {
      const material = kind === 'solid' ? cloth(model, dye) : new MeshStandardMaterial({ map: model.hair, alphaTest: 0.42, side: DoubleSide, roughness: 0.7, envMapIntensity: 0.4 });
      this.materials.push(material);
      const mesh = new SkinnedMesh(geometry, material);
      mesh.frustumCulled = false;                       // 画面外の判定は人ごとにまとめて行う
      mesh.bind(skeleton, new Matrix4());
      return mesh;
    });
    this.skin = this.meshes[0];
    this.pose = this.bones.map((b) => b.quaternion.clone());
    this.from = this.bones.map(() => new Quaternion());
    this.mix = 1;
    this.arm = { L: 0, R: 0 };
  }

  /** モーションの time 秒目の姿勢にする。別のモーションに替わるときは 0.25 秒でつなぐ。 */
  play(name, time, dt) {
    const clip = clips[`${this.model.sex}_${name}`];
    if (name !== this.clip) {
      this.clip = name;
      this.pose.forEach((q, i) => this.from[i].copy(q));
      this.mix = this.fresh ? 0 : 1;
      this.fresh = true;
    }
    this.mix = Math.min(1, this.mix + dt * 4);
    const f = ((((time % clip.length) + clip.length) % clip.length) / clip.dt), a = Math.floor(f), b = Math.min(clip.n - 1, a + 1), k = f - a;
    const ease = this.mix * this.mix * (3 - 2 * this.mix);
    for (let i = 0; i < 20; i++) {
      const o = (a * 20 + i) * 4, n = (b * 20 + i) * 4;
      q1.set(clip.turn[o], clip.turn[o + 1], clip.turn[o + 2], clip.turn[o + 3]).normalize();
      q2.set(clip.turn[n], clip.turn[n + 1], clip.turn[n + 2], clip.turn[n + 3]).normalize();
      q1.slerp(q2, k);
      this.pose[i].copy(this.from[i]).slerp(q1, ease);
      this.bones[i].quaternion.copy(this.pose[i]);
    }
    const y = (clip.hip[a * 3 + 1] + (clip.hip[b * 3 + 1] - clip.hip[a * 3 + 1]) * k) / 10000, rest = this.model.sex === 'f' ? 0.919 : 0.896;
    const drop = (y - rest) * this.size;
    this.sink = this.sink === undefined ? drop : this.sink + (drop - this.sink) * Math.min(1, dt * 14);
    this.root.position.set(0, this.model.hip + this.sink, 0);
  }

  static speed(sex, name) { return clips[`${sex}_${name}`]; }

  /** 骨を、体全体から見た向き（axis）で回す。 */
  turn(name, axis, angle) {
    const b = this.bone[name];
    b.parent.getWorldQuaternion(q1);
    this.root.parent.getWorldQuaternion(q2);
    v1.copy(axis).applyQuaternion(q2).applyQuaternion(q3.copy(q1).invert());
    b.quaternion.premultiply(q3.setFromAxisAngle(v1, angle));
    b.updateMatrixWorld(true);
    // 太ももは腰骨ではなく背骨の子なので、上体だけを曲げるには太ももを戻す
    if (name === 'Spine' && this.bone['L Thigh'].parent === b) for (const leg of ['L Thigh', 'R Thigh']) this.turn(leg, axis, -angle);
  }

  /** 手を to（体から見た位置、メートル）へ伸ばす。weight は 0〜1 で、なめらかに変わる。 */
  reach(side, to, weight, dt, out = 0.55) {
    const w = (this.arm[side] += (weight - this.arm[side]) * Math.min(1, dt * 9));
    const last = ((this.hands ??= {})[side] ??= new Vector3());
    if (to) { if (w < 0.05) last.copy(to); else last.lerp(to, Math.min(1, dt * 13)); }
    if (w < 0.01) return;
    const upper = this.bone[`${side} UpperArm`], fore = this.bone[`${side} Forearm`], hand = this.bone[`${side} Hand`], base = this.root.parent;
    const S = upper.getWorldPosition(v1), E = fore.getWorldPosition(v2), H = hand.getWorldPosition(v3);
    const a = S.distanceTo(E), b = E.distanceTo(H);
    const T = v4.copy(last).multiplyScalar(this.size).applyMatrix4(base.matrixWorld).sub(S);
    const d = Math.min(a + b - 0.01, Math.max(0.12, T.length()));
    T.normalize();
    // ひじは外側・下・少し後ろへ逃がす
    const pole = v5.set((side === 'L' ? 1 : -1) * out, -1, -0.35).transformDirection(base.matrixWorld);
    pole.addScaledVector(T, -pole.dot(T)).normalize();
    const cos = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), sin = Math.sqrt(1 - cos * cos);
    const elbow = pole.multiplyScalar(a * sin).addScaledVector(T, a * cos);          // 肩から見たひじ
    const goal = T.multiplyScalar(d);
    this.aim(upper, v2.sub(S), elbow, w);
    fore.getWorldPosition(E); hand.getWorldPosition(H);
    this.aim(fore, H.sub(E), v6.copy(S).add(goal).sub(E), w);
  }

  aim(bone, now, want, w) {
    const turn = q1.setFromUnitVectors(now.normalize(), want.normalize());
    bone.parent.getWorldQuaternion(q2);
    q3.copy(q2).invert().multiply(turn).multiply(q2).multiply(bone.quaternion);
    bone.quaternion.slerp(q3, w);
    bone.updateMatrixWorld(true);
  }

  dispose() {
    for (const m of this.materials) m.dispose();
    this.skin.skeleton.dispose();
  }
}
export { UP };
