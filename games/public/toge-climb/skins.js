// ボールの着せ替え。自己ベストの高さで増えていく。
// draw(ctx, r, time) は、原点を中心とする半径 r の円の中に描く（はみ出しは切り取られる）。
const fill = (color) => (ctx, r) => { ctx.fillStyle = color; ctx.fillRect(-r, -r, 2 * r, 2 * r); };

export const SKINS = [
  { id: 'pink', name: 'ピンク', height: 0, color: '#ff00ff', draw: fill('#ff00ff') },
  { id: 'lemon', name: 'レモン', height: 5, color: '#ffe600', draw: fill('#ffe600') },
  {
    id: 'half', name: 'ツートン', height: 10, color: '#ff5a36',
    draw(ctx, r) { fill('#ffffff')(ctx, r); ctx.fillStyle = '#ff5a36'; ctx.fillRect(-r, -r, 2 * r, r); },
  },
  {
    id: 'stripe', name: 'しましま', height: 20, color: '#3d7bff',
    draw(ctx, r) {
      fill('#ffffff')(ctx, r);
      ctx.fillStyle = '#3d7bff';
      for (const x of [-0.95, -0.25, 0.45]) ctx.fillRect(x * r, -r, 0.4 * r, 2 * r);
    },
  },
  {
    id: 'ring', name: 'まと', height: 30, color: '#ff2d55',
    draw(ctx, r) {
      fill('#ff2d55')(ctx, r);
      for (const [size, color] of [[0.68, '#ffffff'], [0.36, '#ff2d55']]) disc(ctx, 0, 0, size * r, color);
    },
  },
  {
    id: 'dots', name: 'みずたま', height: 50, color: '#ffffff',
    draw(ctx, r) {
      fill('#ffffff')(ctx, r);
      for (const [x, y] of [[0, 0], [0, -0.85], [0.8, -0.25], [0.5, 0.7], [-0.5, 0.7], [-0.8, -0.25]]) disc(ctx, x * r, y * r, 0.26 * r, '#222222');
    },
  },
  {
    id: 'smile', name: 'スマイル', height: 75, color: '#ffc400',
    draw(ctx, r) {
      fill('#ffc400')(ctx, r);
      disc(ctx, -0.35 * r, -0.2 * r, 0.14 * r, '#222222');
      disc(ctx, 0.35 * r, -0.2 * r, 0.14 * r, '#222222');
      ctx.strokeStyle = '#222222';
      ctx.lineWidth = 0.14 * r;
      ctx.beginPath();
      ctx.arc(0, 0.05 * r, 0.5 * r, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    },
  },
  {
    id: 'planet', name: 'わくせい', height: 100, color: '#8a5cff',
    draw(ctx, r) {
      fill('#8a5cff')(ctx, r);
      ctx.save();
      ctx.rotate(-0.4);
      ctx.fillStyle = '#c9b3ff';
      ctx.fillRect(-r, -0.45 * r, 2 * r, 0.22 * r);
      ctx.fillStyle = '#5a2fd6';
      ctx.fillRect(-r, 0.15 * r, 2 * r, 0.35 * r);
      ctx.restore();
    },
  },
  {
    id: 'rainbow', name: 'にじいろ', height: 150, color: '#ff4fa3',
    draw(ctx, r, time) {
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = `hsl(${i * 30} 100% 60%)`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r * 1.1, time * 2 + (i * Math.PI) / 6, time * 2 + ((i + 1.1) * Math.PI) / 6);
        ctx.fill();
      }
    },
  },
  {
    id: 'gold', name: 'ゴールド', height: 200, color: '#ffcf33',
    draw(ctx, r, time) {
      const shine = ((time * 0.6) % 2) * 2 * r - 2 * r;
      const paint = ctx.createLinearGradient(shine - r, -r, shine + r, r);
      for (const [at, color] of [[0, '#d99a00'], [0.45, '#ffcf33'], [0.5, '#fffbe0'], [0.55, '#ffcf33'], [1, '#d99a00']]) paint.addColorStop(at, color);
      ctx.fillStyle = paint;
      ctx.fillRect(-r, -r, 2 * r, 2 * r);
    },
  },
];

function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** 知らない id（ほかの人から届いた値など）は最初のものにする。 */
export const skinOf = (id) => SKINS.find((s) => s.id === id) ?? SKINS[0];

export function paintBall(ctx, x, y, r, skin, time = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  skin.draw(ctx, r, time);
  ctx.restore();
}
