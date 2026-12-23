// 棚に並ぶ商品の配置。画面と、照明を焼き込む作業（tools/）の両方で同じものを使う。
import { BOXES, SPOTS, random } from './core.js';

/** 形ごとの大きさ（幅・高さ・奥行き）と、絵柄の番号（assets/labels.webp を 8×8 に区切ったマス）。 */
export const GOODS = {
  box: { size: [0.15, 0.21, 0.055], labels: [0, 1, 2, 3, 4, 5, 6, 7] },
  bag: { size: [0.19, 0.25, 0.09], labels: [8, 9, 10, 11, 12, 13, 14, 15] },
  cup: { size: [0.115, 0.125, 0.115], labels: [16, 17, 18, 19, 20, 21] },
  can: { size: [0.075, 0.115, 0.075], labels: [24, 25, 26, 27, 28, 29] },
  bottle: { size: [0.075, 0.245, 0.075], labels: [32, 33, 34, 35, 36, 37] },
  carton: { size: [0.085, 0.225, 0.085], labels: [40, 41, 42, 43] },
  jug: { size: [0.125, 0.27, 0.075], labels: [44, 45, 46, 47] },
  pack: { size: [0.26, 0.2, 0.13], labels: [22, 23, 30, 31] },
  tray: { size: [0.25, 0.035, 0.17], labels: [48, 49, 50, 51, 52, 53] },
  fruit: { size: [0.085, 0.082, 0.085], labels: [56, 57, 58, 59, 60, 61] },
};
/** 棚1〜5と右の壁の棚に置く形。 */
const PLAN = [['bag', 'box', 'bag', 'box'], ['cup', 'cup', 'cup', 'pack'], ['can', 'jug', 'box', 'can', 'bottle'], ['bottle', 'can', 'carton', 'bottle'], ['jug', 'pack', 'jug', 'pack', 'box'], ['box', 'pack', 'box', 'bag']];
export const DECKS = [0.17, 0.57, 0.96, 1.35];
export const WALL_DECKS = [0.17, 0.6, 1.03, 1.47];

/** 全商品。{ kind, label, x, y, z, turn, scale, light } の一覧。light は棚板の影での暗さ。 */
export function stock() {
  const rng = random(77), out = [];
  const pick = (list) => list[Math.floor(rng() * list.length)];
  /** z 方向に伸びる棚板1枚。face: 商品が向く x の向き（-1 / 1）、edge: 棚板の前の端 */
  const deck = (kinds, z0, z1, edge, face, y, room, light, gaps = []) => {
    let z = z0 + 0.03;
    while (z < z1 - 0.1) {
      const kind = pick(kinds), g = GOODS[kind], label = pick(g.labels);
      const scale = Math.min(room / g.size[1], 0.92 + rng() * 0.22), w = g.size[0] * scale;
      const n = 2 + Math.floor(rng() * 5), pulled = rng() < 0.18 ? 1 + Math.floor(rng() * 2) : 0;
      if (z + w > z1 - 0.02) break;
      for (let i = 0; i < n && z + w < z1 - 0.02; i++, z += w + 0.006) {
        const at = z + w / 2;
        if (gaps.some(([a, b]) => at > a && at < b)) continue;
        const back = i < pulled ? 0.16 : 0;                            // 手前が売れて奥に残っている列
        out.push({ kind, label, x: edge - face * (g.size[2] * scale * 0.5 + 0.02 + rng() * 0.012 + back), y, z: at, turn: (face > 0 ? Math.PI / 2 : -Math.PI / 2) + (rng() - 0.5) * 0.09, scale, light: light * (back ? 0.6 : 1) });
      }
      z += 0.012;
    }
  };
  const shelves = BOXES.filter((b) => b.kind === 'shelf');
  shelves.forEach((b, i) => {
    DECKS.forEach((y, k) => {
      const light = [0.5, 0.62, 0.78, 1][k], room = k === 3 ? 0.36 : 0.345;
      deck(PLAN[i >> 1], b.z0 + 0.05, b.z1 - 0.05, b.x0 + 0.02, -1, y + 0.02, room, light);
      deck(PLAN[i >> 1], b.z0 + 0.05, b.z1 - 0.05, b.x1 - 0.02, 1, y + 0.02, room, light);
    });
  });
  const wall = BOXES.find((b) => b.kind === 'wall-shelf');
  const holes = SPOTS.filter((s) => s.x > 13).map((s) => [s.z - 0.42, s.z + 0.42]);
  WALL_DECKS.forEach((y, k) => deck(PLAN[5], wall.z0 + 0.05, wall.z1 - 0.05, wall.x0 + 0.02, -1, y + 0.02, 0.38, [0.5, 0.65, 0.8, 1][k], k === 2 || k === 3 ? holes : []));

  const cooler = BOXES.find((b) => b.kind === 'cooler');
  for (let x = cooler.x0 + 0.25; x < cooler.x1 - 0.2; x += 0.285) {
    if (SPOTS.some((s) => s.z < -9 && Math.abs(s.x - x) < 0.95)) continue;
    const label = 48 + (Math.floor((x + 20) / 1.7) % 6);
    for (const [z, y] of [[-9.29, 0.875], [-9.5, 0.915], [-9.71, 0.955]]) {
      if (rng() < 0.07) continue;
      out.push({ kind: 'tray', label, x: x + (rng() - 0.5) * 0.015, y, z, turn: (rng() - 0.5) * 0.08, tilt: 0.18, scale: 0.98 + rng() * 0.05, light: 1.15 });
    }
  }
  const crate = BOXES.find((b) => b.kind === 'produce');
  let n = 0;
  for (let z = crate.z0 + 0.42; z < crate.z1 - 0.3; z += 0.75, n++) {
    if (SPOTS.some((s) => s.x < -13 && Math.abs(s.z - z) < 0.62)) continue;
    const label = 56 + ((n * 5) % 6), big = label === 61 ? 1.75 : 0.95 + rng() * 0.12, step = 0.088 * big;
    for (let i = 0; i * step < 0.72; i++) for (let j = 0; j * step < 0.6; j++) {
      for (let layer = 0; layer < 2; layer++) {
        if (layer && (rng() < 0.45 || i * step > 0.6 || j * step > 0.5)) continue;
        const shift = layer * step * 0.5;
        out.push({ kind: 'fruit', label, x: -13.19 - i * step - shift, y: 0.7 + i * step * 0.3 + layer * step * 0.72, z: z - 0.29 + j * step + shift, turn: rng() * 6.28, tilt: rng() * 0.8 - 0.4, scale: big * (0.93 + rng() * 0.14), light: 1 });
      }
    }
  }
  return out;
}
