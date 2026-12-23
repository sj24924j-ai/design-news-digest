// 店と人の描画（three.js）。ルールは持たず、渡された人と時刻をそのまま描く。
import {
  AmbientLight, BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group,
  HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, NearestFilter, Object3D, PerspectiveCamera,
  PlaneGeometry, RepeatWrapping, RingGeometry, SRGBColorSpace, Scene, SphereGeometry, Sprite, SpriteMaterial, Vector3, WebGLRenderer,
} from './vendor/three.js';
import { BOXES, DOORS, ITEMS, ROOM, SHELF_X, SPOTS, TILLS, canSee, inStock, random, yen } from './core.js';
import { Person, build, itemGeometry, paint } from './people.js';

const page = document.body.dataset;
const GREEN = '#0b7a4b';
const HEAVY = '"Dela Gothic One", "Hiragino Sans", "Noto Sans JP", sans-serif';

function canvas(w, h, draw) {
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
const board = (w, h, map) => new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, side: DoubleSide }));

const CATEGORY = [['お菓子', '1'], ['カップ麺', '2'], ['調味料', '3'], ['飲料', '4'], ['日用品', '5']];
/** 監視カメラの位置と向き。 */
export const CAMERAS = [
  { name: 'レジ前', at: [-7.5, 3.5, 9.3], to: [0.5, 0.6, 2] },
  { name: '鮮魚', at: [13.2, 3.5, -4.6], to: [3, 0.6, -8.6] },
  { name: '青果', at: [-9.3, 3.5, 5.6], to: [-12, 0.7, -2] },
  { name: '雑貨', at: [9.7, 3.5, 7.4], to: [12.4, 0.7, -1] },
  { name: '中央', at: [-6.3, 3.6, -2.2], to: [2, 0.6, 0.6] },
  { name: '入口', at: [-6.2, 3.5, 5.4], to: [-11.4, 0.7, 9.6] },
  { name: '裏口', at: [6.8, 3.5, -7], to: [13.6, 0.7, -8.4] },
];

/** その場所が一番よく見える監視カメラ。棚の陰になるものは避ける。 */
export function cameraFor(p) {
  const far = CAMERAS.map(({ at }) => Math.hypot(at[0] - p.x, at[2] - p.z) + (canSee({ x: at[0], z: at[2] }, p) ? 0 : 9));
  return far.indexOf(Math.min(...far));
}

export class View {
  constructor(el) {
    this.renderer = new WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
    this.scene = new Scene();
    this.scene.background = new Color('#dfe9e4');
    this.camera = new PerspectiveCamera(60, 1, 0.05, 60);
    this.people = new Map();
    this.puddles = [];
    this.scene.add(new HemisphereLight('#ffffff', '#b9c4b4', 2.1), new AmbientLight('#ffffff', 0.5));
    const sun = new DirectionalLight('#fff6e4', 1.3);
    sun.position.set(4, 9, 6);
    this.scene.add(sun);
    this.buildRoom();
    this.buildShelves();
    this.buildSpots();
    this.ring = new Mesh(new RingGeometry(0.42, 0.52, 32), new MeshBasicMaterial({ color: '#e5131d', transparent: true, opacity: 0.9, depthTest: false }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.03; this.ring.visible = false;
    this.scene.add(this.ring);
    this.resize();
  }

  resize(low = this.low) {
    this.low = low;
    const w = innerWidth, h = innerHeight;
    // 監視カメラの映像は、わざと粗くする
    this.renderer.setPixelRatio(low ? Math.min(1, 460 / Math.max(w, h)) : Math.min(devicePixelRatio, 1.75));
    this.renderer.setSize(w, h, false);
    // 結果の画面では、表に隠れない側（縦長なら上、横長なら左）を画面の中心にする
    const beside = page.screen === 'result', [fw, fh] = !beside ? [w, h] : w > h ? [w - Math.min(440, w * 0.48), h] : [w, h * 0.5];
    this.camera.aspect = fw / fh;
    this.camera.setViewOffset(fw, fh, 0, 0, w, h);
  }

  buildRoom() {
    const { scene } = this;
    const floor = canvas(256, 256, (g) => {
      const rng = random(4);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        g.fillStyle = `hsl(75 12% ${87 + ((i + j) % 2) * 3 + rng() * 1.5}%)`; g.fillRect(i * 64, j * 64, 64, 64);
        for (let n = 0; n < 26; n++) { g.fillStyle = `rgba(90,100,85,${rng() * 0.13})`; g.fillRect(i * 64 + rng() * 62, j * 64 + rng() * 62, 2, 2); }
        g.strokeStyle = 'rgba(100,110,95,.28)'; g.strokeRect(i * 64 + 0.5, j * 64 + 0.5, 64, 64);
      }
    });
    floor.wrapS = floor.wrapT = RepeatWrapping; floor.repeat.set(14, 12);
    const ground = new Mesh(new PlaneGeometry(36, 30), new MeshLambertMaterial({ map: floor }));
    ground.rotation.x = -Math.PI / 2;
    const roof = new Mesh(new PlaneGeometry(28, 20), new MeshBasicMaterial({ color: '#eef3f0' }));
    roof.rotation.x = Math.PI / 2; roof.position.y = ROOM.height;
    scene.add(ground, roof);

    // 壁（出入口の所だけ開ける）
    const walls = [], wall = '#f2f1e8';
    const add = (x0, x1, z0, z1, y0 = 0, y1 = ROOM.height, color = wall) => walls.push([new BoxGeometry(x1 - x0, y1 - y0, z1 - z0), color, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]]);
    add(-14, 14, -10.2, -10); add(-14.2, -14, -10, 10);
    add(-14, -12.4, 10, 10.2); add(-9.8, 14, 10, 10.2); add(-12.4, -9.8, 10, 10.2, 2.5);
    add(14, 14.2, -10, -9.15); add(14, 14.2, -6.75, 10); add(14, 14.2, -9.15, -6.75, 2.5);
    for (const [y0, y1, c] of [[2.62, 2.95, GREEN], [2.52, 2.6, '#f2a100']]) {
      add(-14, 14, -10, -9.97, y0, y1, c); add(-14, -13.97, -10, 10, y0, y1, c); add(-14, 14, 9.97, 10, y0, y1, c); add(13.97, 14, -10, 10, y0, y1, c);
    }
    // 外の景色の代わりの明るい板と、ガラス戸の枠
    add(-13, -9.2, 12.4, 12.5, 0, 3, '#bfe0ee'); add(16.4, 16.5, -10, -6, 0, 3, '#bfe0ee');
    for (const x of [-12.4, -9.88]) add(x, x + 0.08, 9.96, 10.24, 0, 2.5, '#7d8a86');
    for (const z of [-9.15, -6.83]) add(13.96, 14.24, z, z + 0.08, 0, 2.5, '#7d8a86');
    add(-12, -10.2, -9.99, -9.93, 0, 2.2, '#8fa39b'); add(-10.45, -10.37, -9.93, -9.87, 0.95, 1.1, '#4a5652');
    // 蛍光灯
    for (let x = -11; x <= 11; x += 4.4) for (const z of [-7, -2.3, 2.3, 7]) add(x - 0.12, x + 0.12, z - 1.5, z + 1.5, 3.93, 3.99, '#ffffff');
    scene.add(new Mesh(build(walls), paint));

    const sign = (text, sub, bg, w = 512, h = 160) => canvas(w, h, (g) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fit(g, text, w / 2, sub ? h * 0.42 : h / 2, w * 0.86, h * 0.5);
      if (sub) { g.font = `${h * 0.16}px ${HEAVY}`; g.fillText(sub, w / 2, h * 0.82); }
    });
    const hang = (map, w, h, x, y, z, ry = 0) => { const m = board(w, h, map); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); };
    hang(sign('鮮魚・精肉', 'FRESH FISH & MEAT', '#1f5fa8', 1024, 180), 6, 1.05, 2, 2.75, -9.93);
    hang(sign('青果', 'FRUITS & VEGETABLES', '#3d8f2f'), 3.3, 1.03, -13.93, 2.75, 0, Math.PI / 2);
    hang(sign('おもちゃ・雑貨', '', '#b03a7c', 768, 160), 4.6, 0.96, 13.93, 2.75, 1, -Math.PI / 2);
    hang(sign('お客様入口', '', GREEN), 2.4, 0.5, -11.1, 2.78, 9.93, Math.PI);
    hang(sign('お客様入口', '', GREEN), 2.4, 0.5, 13.93, 2.78, -7.95, -Math.PI / 2);
    hang(sign('従業員専用', '', '#c4372c'), 1.5, 0.4, -11.1, 1.75, -9.91);
    SHELF_X.forEach((x, i) => {
      const [name, n] = CATEGORY[i];
      const map = canvas(512, 200, (g) => {
        g.fillStyle = GREEN; g.fillRect(0, 0, 512, 200); g.fillStyle = '#ffe100'; g.fillRect(0, 0, 150, 200);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = '#143d2a'; g.font = `130px ${HEAVY}`; g.fillText(n, 75, 100);
        g.fillStyle = '#fff'; fit(g, name, 330, 100, 330, 84);
      });
      hang(map, 1.6, 0.62, x, 2.75, 5); hang(map, 1.6, 0.62, x, 2.75, -7);
    });

    // レジと店員
    const tills = [];
    TILLS.forEach((x, i) => {
      tills.push([new BoxGeometry(0.62, 0.86, 1.3), '#e6e2d4', [x - 0.38, 0.43, 7.35]], [new BoxGeometry(0.64, 0.05, 1.32), '#3a4340', [x - 0.38, 0.88, 7.35]],
        [new BoxGeometry(0.62, 0.2, 1.31), '#f2a100', [x - 0.385, 0.6, 7.35]], [new BoxGeometry(0.34, 0.26, 0.05), '#25302c', [x - 0.3, 1.1, 7.7], [-0.2, 0.5, 0]],
        [new CylinderGeometry(0.02, 0.02, 1.4), '#8a9691', [x - 0.62, 1.55, 7.9]]);
      const no = board(0.4, 0.4, canvas(128, 128, (g) => { g.fillStyle = '#d3121a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.font = `92px ${HEAVY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, 64, 68); }));
      no.position.set(x - 0.62, 2.35, 7.9);
      scene.add(no);
      const clerk = new Person(901 + i * 13);
      clerk.basket.visible = false;
      clerk.pose({ x: x + 0.3, z: 7.35, h: -Math.PI / 2, m: 0, act: '', since: 0 }, 0, 1, 99);
      const apron = new Mesh(build([[new BoxGeometry(0.36, 0.56, 0.05), GREEN, [0, 0.12, 0.2]], [new BoxGeometry(0.34, 0.07, 0.3), GREEN, [0, 0.86, 0.06]]]), paint);
      clerk.trunk.add(apron);
      scene.add(clerk.root);
    });
    scene.add(new Mesh(build(tills), paint));
  }

  buildShelves() {
    const { scene } = this, rng = random(20);
    const frames = [], goods = [];
    const frame = (x0, x1, y0, y1, z0, z1, color) => frames.push([new BoxGeometry(x1 - x0, y1 - y0, z1 - z0), color, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]]);
    const COLORS = ['#d8352a', '#f0b429', '#2d7fc1', '#3f9b4f', '#f4f1e6', '#e87a2e', '#7c4fa3', '#e66f94', '#26364a', '#8fc5d9', '#b0602f'];
    /** 棚1段に商品を並べる。along: 並ぶ向き。同じ商品を数個ずつ続ける。 */
    const row = (from, to, deep, y, max, along, wall) => {
      for (let p = from + 0.06; p < to - 0.1;) {
        const w = 0.13 + rng() * 0.17, h = Math.min(max, 0.16 + rng() * 0.22), color = COLORS[Math.floor(rng() * COLORS.length)], round = rng() < 0.3;
        if (p + w >= to - 0.04) break;
        for (let n = 2 + Math.floor(rng() * 4); n > 0 && p + w < to - 0.04; n--, p += w + 0.012) {
          if (rng() < 0.05) continue;
          goods.push({ x: along === 'z' ? deep : p + w / 2, z: along === 'z' ? p + w / 2 : deep, y: y + h / 2, w, h, d: 0.2, color, along, wall, round });
        }
      }
    };
    for (const b of BOXES) {
      const { x0, x1, z0, z1, h } = b;
      frame(x0 - 0.03, x1 + 0.03, 0, 0.13, z0 - 0.03, z1 + 0.03, '#5c6b66');
      if (b.kind === 'shelf') {
        const cx = (x0 + x1) / 2;
        frame(cx - 0.03, cx + 0.03, 0.1, h, z0, z1, '#d5d9d2'); frame(x0, x1, h, h + 0.04, z0, z1, '#f4f4ec');
        for (const z of [z0, z1 - 0.05]) frame(x0, x1, 0.1, h, z, z + 0.05, '#e9ebe3');
        for (const y of [0.13, 0.55, 0.95, 1.35]) {
          frame(x0, x1, y, y + 0.03, z0, z1, '#eceee7');
          for (const x of [x0 - 0.012, x1]) frame(x, x + 0.012, y - 0.03, y + 0.05, z0, z1, y === 0.95 ? '#ffe100' : '#ffffff');
          row(z0 + 0.05, z1 - 0.05, x0 + 0.16, y + 0.03, 0.34, 'z'); row(z0 + 0.05, z1 - 0.05, x1 - 0.16, y + 0.03, 0.34, 'z');
        }
      } else if (b.kind === 'wall-shelf') {
        frame(x1 - 0.05, x1, 0.1, h, z0, z1, '#e8d9e4');
        for (const y of [0.13, 0.55, 1.0, 1.45]) {
          frame(x0, x1, y, y + 0.03, z0, z1, '#f3eef1'); frame(x0 - 0.012, x0, y - 0.03, y + 0.05, z0, z1, '#e66f94');
          for (const [a, c] of y === 1.0 ? [[z0, -3.1], [-1.9, 1.9], [3.1, z1]] : [[z0, z1]]) row(a, c, x0 + 0.17, y + 0.03, 0.38, 'z');
        }
      } else if (b.kind === 'cooler') {
        frame(x0, x1, 0.1, 0.75, z0, z1, '#e8eef1'); frame(x0, x1, 0.78, 0.86, z1 - 0.05, z1, '#1f5fa8'); frame(x0, x1, 0.75, 0.88, z0, z1 - 0.05, '#f7fbfd');
        frame(x0, x1, 1.55, 1.68, z0, z0 + 0.25, '#e8eef1'); frame(x0, x1, 0.8, 1.6, z0, z0 + 0.04, '#cfe1ec');
        for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.42) {
          if (SPOTS.some((s) => s.z < -9 && Math.abs(s.x - x) < 0.85)) continue;
          for (const z of [z0 + 0.25, z0 + 0.58]) {
            frame(x - 0.16, x + 0.16, 0.88, 0.91, z - 0.12, z + 0.12, '#fbfbfb'); frame(x - 0.12, x + 0.12, 0.91, 0.95, z - 0.08, z + 0.08, ['#d9574c', '#f0a58c', '#b8323a', '#f2c9b8'][Math.floor(rng() * 4)]);
          }
        }
      } else if (b.kind === 'produce') {
        frame(x0, x1, 0.1, 0.62, z0, z1, '#9a6b3d'); frame(x1 - 0.06, x1, 0.62, 0.8, z0, z1, '#7f5530');
        for (let z = z0 + 0.45; z < z1; z += 0.85) {
          frame(x0, x1, 0.6, 0.78, z + 0.38, z + 0.42, '#7f5530');
          if (SPOTS.some((s) => s.x < -13 && Math.abs(s.z - z) < 0.6)) { frame(x0, x1, 0.6, 0.9, z - 0.38, z + 0.38, '#5f9c4a'); continue; }
          const color = ['#d8352a', '#ef8b1f', '#58a13c', '#f2cf3b', '#7d3f86', '#c9e08d'][Math.floor(rng() * 6)];
          for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) goods.push({ x: x0 + 0.16 + i * 0.19, z: z - 0.28 + j * 0.18, y: 0.72 + (3 - i) * 0.05, w: 0.17, h: 0.16, d: 0.17, color, along: 'z', round: true, fruit: true });
        }
      } else if (b.kind === 'wagon') {
        frame(x0, x1, 0.12, 0.78, z0, z1, '#d3121a'); frame(x0 - 0.02, x1 + 0.02, 0.76, 0.82, z0 - 0.02, z1 + 0.02, '#ffe100');
      }
    }
    scene.add(new Mesh(build(frames), paint));

    const label = canvas(64, 64, (g) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
      g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 0, 64, 6); g.fillRect(0, 58, 64, 6);
      g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(10, 18, 44, 9); g.fillRect(16, 31, 32, 5);
      g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.arc(32, 46, 8, 0, 7); g.fill();
    });
    const at = new Object3D(), tint = new Color();
    const SHAPES = { box: new BoxGeometry(1, 1, 1), can: new CylinderGeometry(0.42, 0.5, 1, 9), fruit: new SphereGeometry(0.55, 8, 6) };
    for (const [kind, shape] of Object.entries(SHAPES)) {
      const list = goods.filter((o) => (o.fruit ? 'fruit' : o.round ? 'can' : 'box') === kind);
      const mesh = new InstancedMesh(shape, new MeshLambertMaterial(kind === 'fruit' ? {} : { map: label }), list.length);
      list.forEach((o, i) => {
        at.position.set(o.x, o.y, o.z);
        at.rotation.set(0, o.fruit ? i : 0, 0);
        at.scale.set(...(o.along === 'z' ? [o.d, o.h, o.w] : [o.w, o.h, o.d]));
        at.updateMatrix();
        mesh.setMatrixAt(i, at.matrix);
        mesh.setColorAt(i, tint.set(o.color).offsetHSL(0, 0, (rng() - 0.5) * 0.04));
      });
      scene.add(mesh);
    }
  }

  buildSpots() {
    this.spots = SPOTS.map((s, i) => {
      const item = ITEMS[s.item];
      const mesh = new Mesh(itemGeometry(item.id), paint);
      mesh.position.set(s.x, s.y, s.z);
      mesh.rotation.y = s.stand.h + Math.PI;
      const map = canvas(256, 200, (g) => {
        g.translate(128, 100); g.fillStyle = '#d3121a'; g.beginPath();
        for (let k = 0; k < 36; k++) { const r = k % 2 ? 0.86 : 1; g.lineTo(Math.cos((k / 36) * 6.2832) * 126 * r, Math.sin((k / 36) * 6.2832) * 98 * r); }
        g.fill(); g.fillStyle = '#ffe100'; g.textAlign = 'center'; g.textBaseline = 'middle';
        fit(g, item.name, 0, -26, 190, 44); g.fillStyle = '#fff'; fit(g, yen(item.price), 0, 30, 190, 60);
      });
      const card = new Sprite(new SpriteMaterial({ map }));
      card.scale.set(0.62, 0.48, 1);
      card.position.set(s.x, s.y + (item.id === 'bread' ? 1 : 0.72), s.z);
      this.scene.add(mesh, card);
      return { mesh, card, i };
    });
  }

  /** 冷凍マグロから垂れた水。 */
  drip(x, z, t) {
    const m = new Mesh(new CircleGeometry(0.11 + Math.random() * 0.1, 12), new MeshBasicMaterial({ color: '#6fa9cf', transparent: true, opacity: 0.6, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x + (Math.random() - 0.5) * 0.2, 0.016, z + (Math.random() - 0.5) * 0.2);
    this.scene.add(m);
    this.puddles.push({ m, t });
  }

  clear() {
    for (const p of this.people.values()) p.dispose();
    this.people.clear();
    for (const { m } of this.puddles) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }
    this.puddles = [];
  }

  /**
   * people: [{ key, x, z, h, m, act, since, look, coat, out }]
   * cam: { kind: 'eye' | 'back', x, z, h, pitch } または { kind: 'cctv', n, sway }
   */
  draw({ people, takes, cam, t, dt, hide, mark }) {
    this.look(cam, t);
    const seen = new Set();
    for (const p of people) {
      if (p.out) continue;
      seen.add(p.key);
      let body = this.people.get(p.key);
      if (body && body.look !== p.look) { body.dispose(); body = null; }
      if (!body) { body = new Person(p.look); this.people.set(p.key, body); this.scene.add(body.root); }
      const far = Math.hypot(p.x - this.camera.position.x, p.z - this.camera.position.z);
      body.pose(p, t, dt, far);
      // 自分の後ろから見る画面では、カメラのすぐ前に立った人を消す
      body.root.visible = p.key !== hide && !(cam.kind === 'back' && far < 1.1 && !p.me);
      if (p.coat?.some((i) => ITEMS[i].id === 'tuna') && Math.random() < dt * 2.2) this.drip(p.x, p.z, t);
    }
    for (const [key, body] of this.people) if (!seen.has(key)) { body.dispose(); this.people.delete(key); }
    this.puddles = this.puddles.filter(({ m, t: at }) => {
      const left = 1 - (t - at) / 12;
      if (left > 0 && left <= 1.01) { m.material.opacity = 0.6 * left; return true; }
      m.removeFromParent(); m.geometry.dispose(); m.material.dispose();
      return false;
    });
    for (const s of this.spots) {
      s.mesh.visible = inStock(s.i, t, takes);
      if (ITEMS[SPOTS[s.i].item].act) s.mesh.rotation.z = Math.sin(t * 9 + s.i) * 0.05;
    }
    const target = mark && this.people.get(mark);
    this.ring.visible = !!target;
    if (target) this.ring.position.set(target.root.position.x, 0.03, target.root.position.z);
    this.renderer.render(this.scene, this.camera);
  }

  look(cam, t) {
    const { camera } = this;
    const tall = camera.aspect < 1;
    const setFov = (v) => { if (camera.fov !== v) { camera.fov = v; camera.updateProjectionMatrix(); } };
    if (cam.kind === 'cctv') {
      const c = CAMERAS[cam.n % CAMERAS.length], sway = Math.sin(t * 0.25) * (cam.sway ?? 0.6);
      camera.position.set(...c.at);
      if (cam.focus) {
        const d = Math.hypot(c.at[0] - cam.focus.x, c.at[1] - 1, c.at[2] - cam.focus.z);
        setFov(Math.max(18, Math.min(70, (2 * Math.atan(2.1 / d) * 180) / Math.PI)));
        camera.lookAt(cam.focus.x, 1.05, cam.focus.z);
      } else {
        setFov(tall ? 78 : 58);
        camera.lookAt(c.to[0] + sway, c.to[1], c.to[2] + sway);
      }
      return;
    }
    const fx = Math.sin(cam.h), fz = Math.cos(cam.h);
    if (cam.kind === 'eye') {
      setFov(tall ? 78 : 64);
      camera.position.set(cam.x, 1.52 + (cam.bob ?? 0), cam.z);
    } else {
      setFov(tall ? 72 : 58);
      const limit = (v, m) => Math.max(-m + 0.2, Math.min(m - 0.2, v));
      // 真後ろだと本人で前が隠れるので、少し右にずらす
      const spot = (d) => ({ x: limit(cam.x - fx * d - fz * 0.45 * Math.min(1, d / 2), ROOM.x), z: limit(cam.z - fz * d + fx * 0.45 * Math.min(1, d / 2), ROOM.z) });
      // 後ろに棚があれば、その手前まで近づいて少し高くする
      let back = 0.7;
      const blocked = ({ x, z }) => BOXES.some((b) => b.h > 1.5 && x > b.x0 - 0.15 && x < b.x1 + 0.15 && z > b.z0 - 0.15 && z < b.z1 + 0.15);
      while (back < 2.9 && !blocked(spot(back + 0.1))) back += 0.1;
      this.back = Math.min(back, (this.back ?? back) + 0.05);         // 寄るのは一瞬、離れるのはゆっくり
      const { x, z } = spot(this.back);
      camera.position.set(x, 2.15 + (2.9 - this.back) * 0.16 - cam.pitch * 1.6, z);
    }
    const y = Math.sin(cam.pitch), f = Math.cos(cam.pitch);
    const drop = cam.kind === 'back' ? -0.24 - (2.9 - this.back) * 0.12 : 0;
    camera.lookAt(new Vector3(camera.position.x + fx * f, camera.position.y + y + drop, camera.position.z + fz * f));
  }

}
