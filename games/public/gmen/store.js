// 店内。形と照明は前もって計算した assets/store/ を読み込み、看板や反射をここで足す。
import {
  BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, HemisphereLight, DirectionalLight, InstancedMesh, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, PMREMGenerator, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Scene, Sprite, SpriteMaterial, Vector4,
} from './vendor/three.js';
import { BOXES, ITEMS, ROOM, SHELF_X, SPOTS, TILLS, random, yen } from './core.js';
import { loadTexture } from './body.js';
import { build, itemMesh, setFish, shelfGoods } from './props.js';
import { Person } from './people.js';

const HERE = new URL('./assets/', import.meta.url);
const HEAVY = '"Dela Gothic One", "Hiragino Sans", "Noto Sans JP", sans-serif';
const H = ROOM.height;
/** 焼き込んだ明るさの最大値（tools/gmen/tone.py と同じ）。 */
const LIGHT = { floor: 1.25, room: 2 };
const TEXTURES = { floor: 'store/floor', floorRough: 'store/floor-r', ceil: 'store/ceil', wall: 'store/wall', wood: 'store/wood', price: 'store/price', tiles: 'store/tiles', lightFloor: 'store/light-floor', lightRoom: 'store/light-room', labels: 'labels', fish: 'store/fish' };
export const STORE_JOBS = Object.keys(TEXTURES).length + 2;
const kit = {};

async function binary(name) {
  const res = await fetch(new URL(`store/${name}.bin`, HERE));
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  const raw = await res.arrayBuffer(), length = new DataView(raw).getUint32(0, true);
  return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, length))), data: raw, from: 4 + length };
}

export async function loadStore(small, step) {
  const jobs = [
    ...Object.entries(TEXTURES).map(async ([key, name]) => {
      const t = kit[key] = await loadTexture(new URL(`${name}.webp`, HERE), { small: small && key === 'labels', color: key !== 'floorRough' });
      if (!key.startsWith('light') && key !== 'labels' && key !== 'fish') t.wrapS = t.wrapT = RepeatWrapping;
      if (key.startsWith('light')) { t.channel = 1; t.generateMipmaps = false; t.minFilter = 1006; }
      t.anisotropy = small ? 4 : 8;
    }),
    binary('room').then((r) => { kit.room = r; }),
    binary('fish').then((r) => { kit.fishShape = r; }),
  ];
  for (const job of jobs) job.then(step, () => {});
  await Promise.all(jobs);
  const { head, data, from } = kit.fishShape, g = new BufferGeometry(), take = (T, k, n) => new T(data.slice(from + head.at[k], from + head.at[k] + n * T.BYTES_PER_ELEMENT));
  g.setAttribute('position', new BufferAttribute(take(Float32Array, 'p', head.n * 3), 3));
  g.setAttribute('uv', new BufferAttribute(take(Float32Array, 'u', head.n * 2), 2));
  g.setAttribute('normal', new BufferAttribute(take(Int8Array, 'n', head.n * 3), 3, true));
  g.setIndex(new BufferAttribute(take(Uint16Array, 'x', head.i), 1));
  // 凍って白っぽい、青みのある魚
  setFish({ geometry: g.scale(1.15, 1, 1), material: new MeshStandardMaterial({ map: kit.fish, color: '#c3d6ea', emissive: '#0c1218', roughness: 0.3, envMapIntensity: 1.2 }) });
}

export function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
  return map;
}
function fit(g, text, x, y, width, size) {
  g.font = `${size}px ${HEAVY}`;
  const w = g.measureText(text).width;
  if (w > width) g.font = `${(size * width) / w}px ${HEAVY}`;
  g.fillText(text, x, y);
}

/** 床に映る蛍光灯と棚。天井の灯りは規則正しく並ぶので、式だけで映り込みを求める。 */
function mirror(material, lights, small) {
  const xs = [...new Set(lights.map((l) => l[0]))];
  const tall = BOXES.filter((b) => b.h > 0.7 && (!small || b.kind === 'shelf'));
  material.onBeforeCompile = (s) => {
    s.uniforms.rough = { value: kit.floorRough };
    s.uniforms.tall = { value: tall.map((b) => new Vector4(b.x0, b.x1, b.z0, b.z1)) };
    s.uniforms.high = { value: tall.map((b) => b.h) };
    s.vertexShader = `varying vec3 spot;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nspot = position;');
    s.fragmentShader = `varying vec3 spot; uniform sampler2D rough; uniform vec4 tall[${tall.length}]; uniform float high[${tall.length}];\n${s.fragmentShader}`.replace('#include <opaque_fragment>', `
      vec3 eye = normalize(spot - cameraPosition), bounce = vec3(eye.x, -eye.y, eye.z);
      float r = texture2D(rough, vMapUv).r;
      vec2 tip = (texture2D(rough, vMapUv * 3.7).rg - .5) * .02;
      bounce.xz += tip;
      float fresnel = .035 + .6 * pow(1. - max(0., bounce.y), 5.);
      float far = ${H.toFixed(2)} / max(.02, bounce.y);
      vec2 hit = spot.xz + bounce.xz * far;
      float soft = .05 + r * .055 * min(far, 14.);
      float lamp = 0.;
      float px = 99.;
      ${xs.map((x) => `px = min(px, abs(hit.x - (${x.toFixed(2)})));`).join(' ')}
      float pz = abs(mod(hit.y + 8.6 + 1.2, 2.4) - 1.2);
      lamp = smoothstep(.17 + soft, .17 - soft * .8, px) * smoothstep(.62 + soft, .62 - soft * .8, pz) * step(abs(hit.x), 14.) * step(abs(hit.y), 9.6) * min(1., .32 / (.17 + soft));
      vec3 seen = mix(vec3(.42, .41, .37), vec3(3.4, 3.35, 3.1), lamp);
      float wallAt = min((sign(bounce.x) * 14. - spot.x) / (abs(bounce.x) < 1e-4 ? 1e-4 : bounce.x), (sign(bounce.z) * 10. - spot.z) / (abs(bounce.z) < 1e-4 ? 1e-4 : bounce.z));
      seen = mix(seen, vec3(.36, .33, .27), step(wallAt, far));
      for (int i = 0; i < ${tall.length}; i++) {
        vec2 inv = 1. / (abs(bounce.xz) + 1e-4) * sign(bounce.xz + 1e-6);
        vec2 a = (vec2(tall[i].x, tall[i].z) - spot.xz) * inv, b = (vec2(tall[i].y, tall[i].w) - spot.xz) * inv;
        vec2 lo = min(a, b), hi = max(a, b);
        float near = max(max(lo.x, lo.y), 0.), leave = min(hi.x, hi.y), up = near * bounce.y;
        float blur = .04 + r * .1 * near;
        float hidden = step(near, leave) * smoothstep(high[i] + blur, high[i] - blur, up);
        seen = mix(seen, vec3(.17, .125, .085), hidden * .92);
      }
      outgoingLight += (seen - outgoingLight * .5) * fresnel * (1.25 - r);
      #include <opaque_fragment>`);
  };
}

/** 看板の板。周りの明るさになじむよう、少し暗くする。 */
const board = (w, h, map, tone = '#d9d6cc') => new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, color: tone, side: DoubleSide }));

const CATEGORY = [['お菓子', '1'], ['カップ麺', '2'], ['調味料', '3'], ['飲料', '4'], ['日用品', '5']];
const GREEN = '#0a5c3a';

export function buildStore(scene, renderer, small) {
  const { head, data, from } = kit.room;
  for (const [part, { n, at }] of Object.entries(head.parts)) {
    if (!n) continue;
    const g = new BufferGeometry(), take = (T, k, size) => new T(data.slice(from + at[k], from + at[k] + n * size * T.BYTES_PER_ELEMENT));
    const uv = take(Float32Array, 'u', 2), lm = take(Uint16Array, 'l', 2);
    for (let i = 1; i < uv.length; i += 2) { uv[i] = 1 - uv[i]; lm[i] = 65535 - lm[i]; }
    g.setAttribute('position', new BufferAttribute(take(Float32Array, 'p', 3), 3));
    g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setAttribute('uv1', new BufferAttribute(lm, 2, true));
    const index = new Uint32Array(n * 1.5);
    for (let q = 0; q < n / 4; q++) index.set([0, 1, 2, 0, 2, 3].map((k) => q * 4 + k), q * 6);
    g.setIndex(new BufferAttribute(index, 1));
    const m = new MeshBasicMaterial(part === 'paint' ? {} : { map: kit[part] });
    m.lightMap = part === 'floor' ? kit.lightFloor : kit.lightRoom;
    m.lightMapIntensity = Math.PI * (part === 'floor' ? LIGHT.floor : LIGHT.room);
    if (part === 'paint') {
      const c = take(Uint8Array, 'c', 3), colors = new Float32Array(n * 3), mix = new Color();
      for (let i = 0; i < n; i++) { mix.setRGB(c[i * 3] / 255, c[i * 3 + 1] / 255, c[i * 3 + 2] / 255, SRGBColorSpace); colors.set([mix.r, mix.g, mix.b], i * 3); }
      g.setAttribute('color', new BufferAttribute(colors, 3));
      m.vertexColors = true;
    }
    if (part === 'floor') mirror(m, head.lights, small);
    const mesh = new Mesh(g, m);
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  buildLights(scene, renderer, head.lights);
  scene.add(shelfGoods(kit.labels, small));
  buildSigns(scene);
  buildOutside(scene);
  buildClerks(scene);
  buildIce(scene, small);
}

function buildLights(scene, renderer, lights) {
  const at = new Object3D(), panel = (list, w, d, y, color) => {
    const m = new InstancedMesh(new PlaneGeometry(w, d).rotateX(Math.PI / 2), new MeshBasicMaterial({ color }), list.length);
    list.forEach(([x, z], i) => { at.position.set(x, y, z); at.updateMatrix(); m.setMatrixAt(i, at.matrix); });
    return m;
  };
  scene.add(panel(lights, 0.32, 1.24, H - 0.012, new Color(4.2, 4.1, 3.75)));
  const cooler = BOXES.find((b) => b.kind === 'cooler'), tubes = [];
  for (let x = cooler.x0 + 0.85; x < cooler.x1 - 0.5; x += 1.4) tubes.push([x, -9.72]);
  scene.add(panel(tubes, 1.1, 0.09, 1.742, new Color(4, 4.2, 4.4)));
  // 人と商品に当たる光。店の中の明るさに合わせた、上からの柔らかい光
  scene.add(new HemisphereLight('#fffaf0', '#8d7f69', 1.75));
  const key = new DirectionalLight('#fff7ea', 0.85);
  key.position.set(1.5, 9, 2.5);
  scene.add(key);
  // 商品の缶や袋に映る、天井の灯り
  const world = new Scene(), pmrem = new PMREMGenerator(renderer);
  world.add(new Mesh(new BoxGeometry(12, 5, 12), new MeshBasicMaterial({ color: '#6b665b', side: BackSide })));
  for (const x of [-4, 0, 4]) for (const z of [-4, -1.3, 1.3, 4]) { const m = new Mesh(new BoxGeometry(0.5, 0.05, 1.7), new MeshBasicMaterial({ color: new Color(13, 12.6, 11.6) })); m.position.set(x, 2.4, z); world.add(m); }
  const low = new Mesh(new BoxGeometry(11.9, 0.1, 11.9), new MeshBasicMaterial({ color: '#8c8576' })); low.position.y = -2.4; world.add(low);
  scene.environment = pmrem.fromScene(world, 0.02).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();
}

function buildSigns(scene) {
  const worn = (g, w, h, seed) => {              // 日焼けとほこり
    const rng = random(seed), q = g.createLinearGradient(0, 0, w * 0.3, h);
    q.addColorStop(0, 'rgba(255,250,225,.13)'); q.addColorStop(0.6, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(20,14,4,.22)');
    g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${rng() < 0.5 ? '255,250,235' : '30,22,10'},${rng() * 0.07})`; g.fillRect(rng() * w, rng() * h, 1 + rng() * w * 0.05, 1 + rng() * 2); }
  };
  const sign = (text, sub, bg, w = 512, h = 160) => canvas(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f6f2e6'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fit(g, text, w / 2, sub ? h * 0.42 : h / 2, w * 0.86, h * 0.5);
    if (sub) { g.font = `600 ${h * 0.13}px sans-serif`; g.fillText(sub, w / 2, h * 0.83); }
    worn(g, w, h, text.length * 31);
  });
  const back = new MeshBasicMaterial({ color: '#6f6d66' });
  const high = scene.userData.high = new Group();       // 天井から下がる看板。犯行の再生では消す
  scene.add(high);
  const hang = (map, w, h, x, y, z, ry = 0, wires = false) => {
    const m = board(w, h, map);
    m.position.set(x, y, z); m.rotation.y = ry; (wires ? high : scene).add(m);
    if (!wires) return;
    for (const s of [-1, 1]) { const wire = new Mesh(new CylinderGeometry(0.003, 0.003, H - y - h / 2, 5), back); wire.position.set(x + s * w * 0.42, (H + y + h / 2) / 2, z); high.add(wire); }
  };
  const plate = (map, w, h, x, y, z, ry) => {
    const m = new Mesh(new BoxGeometry(w, h, 0.06), [back, back, back, back, new MeshBasicMaterial({ map, color: '#e2dfd4' }), back]);
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
  };
  plate(sign('鮮魚・精肉', 'FRESH FISH & MEAT', '#174a80', 1024, 150), 6, 0.86, 2, 2.42, -9.95, 0);
  plate(sign('青果', 'FRUITS & VEGETABLES', '#2f6b26'), 2.8, 0.86, -13.95, 2.3, 0, Math.PI / 2);
  plate(sign('おもちゃ・雑貨', '', '#7e2b5a', 768, 130), 4.2, 0.62, 13.95, 2.72, 1, -Math.PI / 2);
  plate(sign('お客様出入口', '', GREEN, 768, 150), 2.3, 0.42, -11.1, 2.72, 9.95, Math.PI);
  plate(sign('お客様出入口', '', GREEN, 768, 150), 2.3, 0.42, 13.95, 2.72, -7.95, -Math.PI / 2);
  plate(sign('従業員専用', '', '#8d211b', 512, 120), 1.1, 0.26, -11.1, 2.3, -9.95, 0);
  SHELF_X.forEach((x, i) => {
    const [name, n] = CATEGORY[i];
    const map = canvas(512, 180, (g) => {
      g.fillStyle = GREEN; g.fillRect(0, 0, 512, 180); g.fillStyle = '#e0b81c'; g.fillRect(0, 0, 140, 180);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#12301f'; g.font = `118px ${HEAVY}`; g.fillText(n, 70, 92);
      g.fillStyle = '#f6f2e6'; fit(g, name, 326, 92, 320, 78);
      worn(g, 512, 180, i + 3);
    });
    for (const z of [5, -7]) hang(map, 1.25, 0.44, x, 2.5, z, 0, true);
  });
  TILLS.forEach((x, i) => {
    const map = canvas(128, 128, (g) => { g.fillStyle = '#a01219'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f6f2e6'; g.font = `88px ${HEAVY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, 64, 68); worn(g, 128, 128, i); });
    hang(map, 0.34, 0.34, x - 0.66, 2.34, 7.955, 0, true);
  });
  // 壁の貼り紙
  const notice = (title, body, bg, ink, w = 300, h = 420) => canvas(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    title.forEach((line, i) => fit(g, line, w / 2, h * (0.2 + i * 0.19), w * 0.86, h * 0.15));
    g.font = `600 ${h * 0.045}px sans-serif`; body.forEach((line, i) => g.fillText(line, w / 2, h * (0.72 + i * 0.075)));
    worn(g, w, h, title[0].length * 7);
  });
  // 棚の横の特売ポスター（ワゴンのない所だけ）
  const ads = [notice(['本日の', '特売'], ['レジにて', 'さらに5%引き'], '#d8b51d', '#a5141b'), notice(['新商品', 'カレー'], ['中辛・6皿分', '税込 298円'], '#b3261c', '#f8ecc0'), notice(['お買得'], ['まとめ買いなら', '断然おトク'], '#e9e6dc', '#0a5c3a')];
  BOXES.filter((b) => b.kind === 'shelf').forEach((b, i) => {
    for (const [z, ry] of [[b.z1 + 0.006, 0], [b.z0 - 0.006, Math.PI]]) {
      if (!SPOTS.some((s) => s.wagon && Math.abs(s.x - (b.x0 + b.x1) / 2) < 0.5 && Math.abs(s.z - z) < 0.6)) hang(ads[(i + (ry ? 1 : 0)) % 3], 0.72, 1, (b.x0 + b.x1) / 2, 1.08, z, ry);
    }
  });
  hang(notice(['万引きは', '犯罪です'], ['発見しだい、警察に', '通報いたします'], '#d8b51d', '#1a1408'), 0.6, 0.84, -9.2, 1.62, 9.975, Math.PI);
  hang(notice(['防犯カメラ', '作動中'], ['スマイルマート', '店長'], '#e9e6dc', '#9c141b'), 0.5, 0.7, -8.4, 1.6, 9.975, Math.PI);
  hang(notice(['ポイント', '5倍デー'], ['毎週 火曜日', 'カードをお出しください'], '#b3261c', '#f8ecc0'), 0.6, 0.84, -4.4, 1.62, 9.975, Math.PI);
  hang(notice(['私服警備員', '巡回中'], ['見た目は、ふつうの', 'お客様です'], '#e9e6dc', '#12301f'), 0.5, 0.7, 13.975, 1.6, -6.2, -Math.PI / 2);
}

/** ガラス戸の外。明るい曇り空の駐車場を、ぼかして見せる。 */
function buildOutside(scene) {
  const view = canvas(1024, 512, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 512), rng = random(9);
    sky.addColorStop(0, '#dfe6ea'); sky.addColorStop(0.52, '#f2f1ea'); sky.addColorStop(0.53, '#8d8c86'); sky.addColorStop(1, '#6d6c67');
    g.filter = 'blur(5px)'; g.fillStyle = sky; g.fillRect(-20, -20, 1064, 552);
    for (let x = 0; x < 1024;) { const w = 60 + rng() * 120, h = 60 + rng() * 120; g.fillStyle = `hsl(${30 + rng() * 40} 10% ${52 + rng() * 22}%)`; g.fillRect(x, 270 - h, w, h); g.fillStyle = 'rgba(60,70,80,.35)'; for (let k = 0; k < 9; k++) g.fillRect(x + 8 + (k % 3) * w * 0.3, 280 - h + Math.floor(k / 3) * 26, w * 0.17, 13); x += w + rng() * 30; }
    for (let i = 0; i < 6; i++) { const x = 40 + i * 170 + rng() * 40, c = ['#e4e4e0', '#30363c', '#8f1c1c', '#b9bcbe', '#23415f', '#e4e4e0'][i]; g.fillStyle = 'rgba(20,20,20,.5)'; g.beginPath(); g.ellipse(x + 62, 338, 76, 10, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(x, 292, 126, 40, 12); g.roundRect(x + 22, 264, 78, 40, 14); g.fill(); g.fillStyle = '#26303a'; g.fillRect(x + 32, 270, 58, 18); g.fillStyle = '#151515'; g.beginPath(); g.arc(x + 26, 332, 12, 0, 7); g.arc(x + 100, 332, 12, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 6; for (let i = -2; i < 8; i++) { g.beginPath(); g.moveTo(i * 170, 360); g.lineTo(i * 210 - 120, 512); g.stroke(); }
  });
  const bright = new MeshBasicMaterial({ map: view, color: new Color(1.5, 1.5, 1.45), side: DoubleSide });
  const a = new Mesh(new PlaneGeometry(7, 3.5), bright); a.position.set(-11.1, 1.35, 13.4); a.rotation.y = Math.PI;
  const b = new Mesh(new PlaneGeometry(7, 3.5), bright); b.position.set(17.4, 1.35, -7.95); b.rotation.y = -Math.PI / 2;
  const ground = new MeshBasicMaterial({ color: '#8f8d85' });
  const c = new Mesh(new PlaneGeometry(7, 3.4).rotateX(-Math.PI / 2), ground); c.position.set(-11.1, -0.01, 11.7);
  const d = new Mesh(new PlaneGeometry(3.4, 7).rotateX(-Math.PI / 2), ground); d.position.set(15.7, -0.01, -7.95);
  scene.add(a, b, c, d);
  // 開いた自動ドアのガラス
  const glass = new MeshBasicMaterial({ color: '#cfe3e2', transparent: true, opacity: 0.16, side: DoubleSide, depthWrite: false });
  for (const [x, z, ry] of [[-12.95, 10.12, 0], [-9.25, 10.12, 0], [14.12, -9.7, Math.PI / 2], [14.12, -6.2, Math.PI / 2]]) { const m = new Mesh(new PlaneGeometry(1.1, 2.28), glass); m.position.set(x, 1.15, z); m.rotation.y = ry; scene.add(m); }
}

function buildClerks(scene) {
  TILLS.forEach((x, i) => {
    const clerk = new Person(901 + i * 13, 'clerk');
    clerk.basket.visible = false;
    clerk.root.position.set(x + 0.3, 0, 7.35);
    clerk.still = true;
    scene.add(clerk.root);
    (scene.userData.clerks ??= []).push({ clerk, at: { x: x + 0.32, z: 7.35, h: -Math.PI / 2, m: 0, act: '', since: 0 } });
  });
}

/** 鮮魚台の砕いた氷。 */
function buildIce(scene, small) {
  const rng = random(51), n = small ? 1300 : 3200, at = new Object3D();
  const m = new InstancedMesh(new BoxGeometry(0.036, 0.026, 0.032), new MeshStandardMaterial({ color: '#dcecf3', roughness: 0.12, envMapIntensity: 1.5, transparent: true, opacity: 0.86 }), n);
  const beds = SPOTS.filter((s) => s.z < -9);
  for (let i = 0; i < n; i++) {
    const s = beds[i % beds.length], z = -9.86 + rng() * 0.66;
    at.position.set(s.x + (rng() - 0.5) * 1.8 * (0.86 + rng() * 0.14), 0.8 + ((-9.17 - z) / 0.68) * 0.16 + rng() * 0.045, z);
    at.rotation.set(rng() * 6, rng() * 6, rng() * 6); at.scale.setScalar(0.5 + rng() * 0.9); at.updateMatrix();
    m.setMatrixAt(i, at.matrix);
  }
  scene.add(m);
}

const GROW = { gum: 1.9, clock: 1.5, doll: 1.4, crab: 1.15, melon: 1.1 };
const standPaint = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMapIntensity: 0.6 });
/** 盗める商品と、値段のPOP。 */
export function buildSpots(scene) {
  return SPOTS.map((s, i) => {
    const item = ITEMS[s.item], group = new Group();
    const mesh = itemMesh(item.id), wall = s.x > 13;
    mesh.scale.setScalar((GROW[item.id] ?? 1) * (wall && item.id === 'doll' ? 0.82 : 1));          // 小さな商品は、遠くからも分かるよう少し大きくする
    group.position.set(s.x - (s.x > 13 ? 0.14 : 0), s.y, s.z);
    group.rotation.y = s.stand.h + Math.PI;
    if (item.id === 'tuna') { mesh.rotation.set(0.25, Math.PI / 2, -0.25); mesh.position.y = 0.1; }
    if (item.id === 'bread') { mesh.rotation.x = -0.18; mesh.position.y = -0.05; }
    group.add(mesh);
    scene.add(group);
    if (s.wagon) {                                      // 商品を載せる台と、値札の柱
      const stand = new Mesh(build([[new BoxGeometry(0.4, 0.05, 0.28), '#dedbd0', [0, -0.012, 0]], [new CylinderGeometry(0.006, 0.006, 0.62, 6), '#8d8f8c', [0, 0.28, -0.12]]]), standPaint);
      stand.position.copy(group.position); stand.rotation.y = group.rotation.y;
      scene.add(stand);
      group.position.y += 0.02;
    }
    const map = canvas(300, 210, (g) => {
      g.translate(150, 105); g.rotate(-0.025);
      g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
      g.fillStyle = '#f2cf1d'; g.fillRect(-134, -88, 268, 176); g.shadowColor = 'transparent';
      g.fillStyle = '#b3141b'; g.fillRect(-134, -88, 268, 66);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#fff8e2'; fit(g, item.name, 0, -53, 244, 44); g.fillStyle = '#b3141b'; fit(g, yen(item.price), 0, 34, 240, 84);
    });
    const card = new Sprite(new SpriteMaterial({ map, color: '#efece2' }));
    card.scale.set(0.42, 0.294, 1);
    card.position.set(s.x - (wall ? 0.5 : 0), s.y + (item.id === 'bread' ? 0.82 : 0.56), s.z);
    scene.add(card);
    return { mesh: group, card, i };
  });
}
