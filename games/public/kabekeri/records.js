// この端末に残す記録と設定。保存できない環境ではメモリ上だけで動く。
const KEY = 'kabekeri/v1';
const data = { best: 0, sound: true };

try {
  Object.assign(data, JSON.parse(localStorage.getItem(KEY)));
} catch { /* 初回または保存不可 */ }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* 保存不可 */ }
}

/** これまでの最高到達点（マス）。 */
export const best = () => data.best;
/** 記録を伝え、自己ベスト更新なら true を返す。 */
export function add(height) {
  if (height <= data.best) return false;
  data.best = height;
  save();
  return true;
}
export const soundOn = () => data.sound;
export function setSound(value) { data.sound = value; save(); }
