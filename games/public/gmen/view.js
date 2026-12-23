// 店と人の描画（three.js）。ルールは持たず、渡された人と時刻をそのまま描く。
import {
  ACESFilmicToneMapping, CircleGeometry, Color, Frustum, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, RingGeometry, Scene, Sphere, Vector3, WebGLRenderer,
} from './vendor/three.js';
import { BOXES, ITEMS, ROOM, SPOTS, canSee, inStock } from './core.js';
import { Person } from './people.js';
import { JOBS, loadPeople } from './body.js';
import { STORE_JOBS, buildSpots, buildStore, loadStore } from './store.js';

const page = document.body.dataset;
/** スマホやタブレットでは、画像と影を軽くする。 */
const small = matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory ?? 8) < 4;

/** 店と人の素材をすべて読み込む。step には進み具合（0〜1）が渡る。 */
export async function loadAssets(step) {
  let done = 0;
  const tick = () => step(++done / (JOBS + STORE_JOBS));
  await Promise.all([loadPeople(small, tick), loadStore(small, tick)]);
}

/** 監視カメラの位置と向き。 */
export const CAMERAS = [
  { name: 'レジ前', at: [-7.5, 3.02, 9.3], to: [0.5, 0.6, 2] },
  { name: '鮮魚', at: [13.2, 3.02, -4.6], to: [3, 0.6, -8.6] },
  { name: '青果', at: [-9.3, 3.02, 5.6], to: [-12, 0.7, -2] },
  { name: '雑貨', at: [9.7, 3.02, 7.4], to: [12.4, 0.7, -1] },
  { name: '中央', at: [-6.3, 3.06, -2.2], to: [2, 0.6, 0.6] },
  { name: '入口', at: [-6.2, 3.02, 5.4], to: [-11.4, 0.7, 9.6] },
  { name: '裏口', at: [6.8, 3.02, -7], to: [13.6, 0.7, -8.4] },
];

/** その場所が一番よく見える監視カメラ。棚の陰になるものは避ける。 */
export function cameraFor(p) {
  const far = CAMERAS.map(({ at }) => Math.hypot(at[0] - p.x, at[2] - p.z) + (canSee({ x: at[0], z: at[2] }, p) ? 0 : 9));
  return far.indexOf(Math.min(...far));
}

const view = new Frustum(), sight = new Matrix4(), round = new Sphere(), middle = new Vector3();

export class View {
  constructor(el) {
    this.renderer = new WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
    this.scene = new Scene();
    this.scene.background = new Color('#cfd2cc');
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.camera = new PerspectiveCamera(60, 1, 0.05, 60);
    this.quality = 1; this.before = 0; this.settled = false; this.slow = 0; this.count = 0;
    this.people = new Map();
    this.puddles = [];
    buildStore(this.scene, this.renderer, small);
    this.spots = buildSpots(this.scene);
    this.clerks = this.scene.userData.clerks;
    this.ring = new Mesh(new RingGeometry(0.42, 0.52, 32), new MeshBasicMaterial({ color: '#e5131d', transparent: true, opacity: 0.9, depthTest: false }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.03; this.ring.visible = false;
    this.scene.add(this.ring);
    this.resize();
  }

  resize(low = this.low) {
    this.low = low;
    const w = innerWidth, h = innerHeight;
    // 監視カメラの映像は、わざと粗くする
    this.renderer.setPixelRatio(low ? Math.min(1, 460 / Math.max(w, h)) : Math.min(devicePixelRatio, small ? 1.4 : 1.75) * this.quality);
    this.renderer.setSize(w, h, false);
    // 結果の画面では、表に隠れない側（縦長なら上、横長なら左）を画面の中心にする
    const beside = page.screen === 'result', [fw, fh] = !beside ? [w, h] : w > h ? [w - Math.min(440, w * 0.48), h] : [w, h * 0.5];
    this.camera.aspect = fw / fh;
    this.camera.setViewOffset(fw, fh, 0, 0, w, h);
  }

  /** 動きが重い端末では、画面の細かさを少しずつ下げる。 */
  pace(dt) {
    if (this.low || !dt) return;
    this.slow += dt; this.count++;
    if (this.count < 90) return;
    const mean = this.slow / this.count;
    this.slow = this.count = 0;
    if (this.settled) return;
    const helped = !this.before || mean < this.before * 0.93;
    this.before = 0;
    if (!helped) {
      // 下げても速くならない（省電力で30fpsに抑えられているなど）なら、元に戻して終わり
      this.quality = Math.min(1, this.quality + 0.17); this.settled = true;
    } else if (mean > 1 / 42 && this.quality > 0.5) {
      this.quality = Math.max(0.49, this.quality - 0.17); this.before = mean;
    } else return;
    this.resize();
  }

  /** 冷凍マグロから垂れた水。 */
  drip(x, z, t) {
    const m = new Mesh(new CircleGeometry(0.11 + Math.random() * 0.1, 12), new MeshBasicMaterial({ color: '#7f8d92', transparent: true, opacity: 0.26, depthWrite: false }));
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
    this.pace(dt);
    this.look(cam, t);
    this.scene.userData.high.visible = !cam.focus;
    this.camera.updateMatrixWorld();
    const frame = view.setFromProjectionMatrix(sight.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    const shown = (p) => frame.intersectsSphere(round.set(middle.set(p.x, 1, p.z), 1.25));
    for (const { clerk, at } of this.clerks) {
      clerk.root.visible = shown(at);
      clerk.pose(at, t, dt, 99, clerk.root.visible);
      clerk.basket.visible = false;
    }
    const seen = new Set();
    for (const p of people) {
      if (p.out) continue;
      seen.add(p.key);
      let body = this.people.get(p.key);
      if (body && body.look !== p.look) { body.dispose(); body = null; }
      if (!body) { body = new Person(p.look); this.people.set(p.key, body); this.scene.add(body.root); }
      const far = Math.hypot(p.x - this.camera.position.x, p.z - this.camera.position.z);
      const near = shown(p);
      body.pose(p, t, dt, far, near);
      // 自分の後ろから見る画面では、カメラのすぐ前に立った人を消す
      body.root.visible = near && p.key !== hide && !(cam.kind === 'back' && far < 1.1 && !p.me);
      if (p.coat?.some((i) => ITEMS[i].id === 'tuna') && Math.random() < dt * 2.2) this.drip(p.x, p.z, t);
    }
    for (const [key, body] of this.people) if (!seen.has(key)) { body.dispose(); this.people.delete(key); }
    this.puddles = this.puddles.filter(({ m, t: at }) => {
      const left = 1 - (t - at) / 12;
      if (left > 0 && left <= 1.01) { m.material.opacity = 0.26 * left; return true; }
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
      camera.position.set(x, 2.02 + (2.9 - this.back) * 0.16 - cam.pitch * 1.6, z);
    }
    const y = Math.sin(cam.pitch), f = Math.cos(cam.pitch);
    const drop = cam.kind === 'back' ? -0.24 - (2.9 - this.back) * 0.12 : 0;
    camera.lookAt(new Vector3(camera.position.x + fx * f, camera.position.y + y + drop, camera.position.z + fz * f));
  }

}
