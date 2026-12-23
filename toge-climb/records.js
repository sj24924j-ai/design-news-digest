// この端末に残す記録と設定。保存できない環境ではメモリ上だけで動く。
const KEY = 'toge-climb/v1';
const data = { top: [], sound: true };

try {
  Object.assign(data, JSON.parse(localStorage.getItem(KEY)));
} catch { /* 初回または保存不可 */ }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* 保存不可 */ }
}

export const top = () => data.top;
export const best = () => data.top[0]?.height ?? 0;

/** 記録を追加し、自己ベスト更新なら true を返す。 */
export function add(height) {
  const isBest = height > best();
  data.top.push({ height, at: Date.now() });
  data.top.sort((a, b) => b.height - a.height);
  data.top.length = Math.min(data.top.length, 10);
  save();
  return isBest;
}

export const soundOn = () => data.sound;
export function setSound(value) { data.sound = value; save(); }
