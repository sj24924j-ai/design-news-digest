// 25階ごとに変わる景色。sky は [上, 下]、walls は左右のビル。paint は1マスごとの模様を描く。
export const ZONE_FLOORS = 25;

const rect = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
const bricks = (c, x, y, line) => {
  rect(c, line, x, y + 0.47, 1, 0.05);
  rect(c, line, x, y + 0.97, 1, 0.05);
  rect(c, line, x + 0.22, y, 0.05, 0.5);
  rect(c, line, x + 0.72, y + 0.5, 0.05, 0.5);
};

// paint(c, x, y, r)：(x, y) から1マスぶん。r はマスごとに決まる 0〜1 の乱数。y は下向き
export const ZONES = [
  {
    name: '商店街', sky: ['#f7934c', '#ffd98c'], far: '#e67f4b', stars: 0,
    walls: [
      { base: '#f3dcae', edge: '#fff3d3', dark: '#d9b983', label: '#a87b45', paint(c, x, y, r) { if (r < 0.1) rect(c, '#e3c892', x + 0.1, y + 0.3, 0.7, 0.08); if (r > 0.92) rect(c, '#e3c892', x + 0.4, y + 0.55, 0.5, 0.07); }, window: ['#8a5a34', '#ffe9a6'] },
      { base: '#c2543a', edge: '#ea8460', dark: '#943a28', label: '#f7c09b', paint(c, x, y) { bricks(c, x, y, '#a9442d'); }, window: ['#f3dcae', '#5b3a4d'] },
    ],
  },
  {
    name: '団地', sky: ['#473a86', '#ee7f80'], far: '#7a4c8f', stars: 0.3,
    walls: [
      { base: '#b9c4c6', edge: '#e6eeec', dark: '#8b999f', label: '#66757d', paint(c, x, y, r) { rect(c, '#a7b4b7', x, y + 0.96, 1, 0.04); if (r < 0.15) rect(c, '#a7b4b7', x + 0.45, y, 0.08, 1); }, window: ['#eef3f0', '#ffd667'] },
      { base: '#8fb0a4', edge: '#c8e0d2', dark: '#64867b', label: '#466359', paint(c, x, y) { rect(c, '#7f9f94', x, y + 0.96, 1, 0.04); }, window: ['#eef3f0', '#3d4a6b'] },
    ],
  },
  {
    name: 'オフィス街', sky: ['#0f1740', '#2f5596'], far: '#1b2a63', stars: 0.8,
    walls: [
      { base: '#21808a', edge: '#7fdcd6', dark: '#155660', label: '#a9efe6', paint(c, x, y, r) { rect(c, r < 0.35 ? '#ffd766' : r < 0.6 ? '#2b98a1' : '#1b6b75', x + 0.07, y + 0.1, 0.86, 0.7); }, window: null },
      { base: '#5a5f8f', edge: '#a4a9dc', dark: '#3c4070', label: '#c3c7f0', paint(c, x, y, r) { rect(c, r < 0.25 ? '#ffe39a' : '#474c7b', x, y + 0.25, 1, 0.45); rect(c, '#5a5f8f', x + 0.46, y + 0.25, 0.08, 0.45); }, window: null },
    ],
  },
  {
    name: '工事現場', sky: ['#7cc7d8', '#ffe3bd'], far: '#a9d6d6', stars: 0,
    walls: [
      { base: '#e8622c', edge: '#ffa36b', dark: '#b34419', label: '#ffe0c4', paint(c, x, y) { rect(c, '#b34419', x, y, 1, 0.09); c.strokeStyle = '#c9501f'; c.lineWidth = 0.13; c.beginPath(); c.moveTo(x + 0.06, y + 0.95); c.lineTo(x + 0.94, y + 0.13); c.stroke(); }, window: null },
      { base: '#f1f3ee', edge: '#ffffff', dark: '#b8c4c2', label: '#7d9190', paint(c, x, y) { rect(c, '#d9e0db', x, y + 0.94, 1, 0.06); rect(c, '#d9e0db', x + 0.95, y, 0.05, 1); rect(c, '#9fb0ae', x + 0.06, y + 0.06, 0.09, 0.09); }, window: null },
    ],
  },
  {
    name: '天守閣', sky: ['#2f8fd0', '#bfe9f2'], far: '#ffffff', stars: 0,
    walls: [
      { base: '#fbf6e6', edge: '#ffffff', dark: '#cfc6ac', label: '#8f8468', paint(c, x, y, r) { if (r < 0.12) rect(c, '#ece4cb', x + 0.15, y + 0.4, 0.7, 0.08); }, window: ['#3b3444', '#201c2c'] },
      { base: '#8b8794', edge: '#bdb9c6', dark: '#625e6c', label: '#dedae6', paint(c, x, y, r) { rect(c, '#726e7c', x, y + 0.93, 1, 0.07); rect(c, '#726e7c', x + (r < 0.5 ? 0.3 : 0.65), y, 0.07, 1); if (r > 0.7) rect(c, '#9a96a3', x + 0.08, y + 0.12, 0.2, 0.1); }, window: null },
    ],
  },
  {
    name: '宇宙', sky: ['#05040f', '#23134a'], far: '#3a2370', stars: 1,
    walls: [
      { base: '#cfd3e6', edge: '#ffffff', dark: '#8f95b5', label: '#6c7299', paint(c, x, y, r) { rect(c, '#b4b9d2', x, y + 0.95, 1, 0.05); rect(c, '#b4b9d2', x + 0.95, y, 0.05, 1); if (r < 0.12) rect(c, '#ff5d5d', x + 0.35, y + 0.35, 0.25, 0.25); }, window: ['#8f95b5', '#6ff0ff'] },
      { base: '#4a3f8c', edge: '#a598ff', dark: '#2f2763', label: '#c0b7ff', paint(c, x, y, r) { rect(c, '#3f357b', x, y + 0.93, 1, 0.07); if (r < 0.2) rect(c, '#6ff0c0', x + 0.2, y + 0.42, 0.6, 0.1); }, window: null },
    ],
  },
];
export const zoneAt = (floor) => Math.floor((floor - 1) / ZONE_FLOORS);
