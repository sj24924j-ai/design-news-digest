// この端末に残す記録と設定。保存できない環境ではメモリ上だけで動く。
const KEY = 'kabekeri/v1';
// best は「ひたすら」、bestSpice は「薬味」、bestTeam は「ひとり大勢」の最高到達点（マス）。
// quests は { 注文のid: { time 秒, stars [..] } }、songs は { 曲のid: { score 点, stars [..] } }
const data = { best: 0, bestSpice: 0, bestTeam: 0, quests: {}, songs: {}, mode: 'climb', sound: true };

try {
  Object.assign(data, JSON.parse(localStorage.getItem(KEY)));
} catch { /* 初回または保存不可 */ }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* 保存不可 */ }
}

const FIELDS = { climb: 'best', spice: 'bestSpice', team: 'bestTeam' };
const field = (mode) => FIELDS[mode];
export const best = (mode) => data[field(mode)];
/** 高さの記録を伝え、自己ベスト更新なら true を返す。 */
export function add(mode, height) {
  if (height <= best(mode)) return false;
  data[field(mode)] = height;
  save();
  return true;
}

export const quest = (id) => data.quests[id] ?? null;
export const delivered = () => Object.keys(data.quests).length;
/** 届けた記録。星は、別々の回に取ったものも合わせて残す。最速なら true を返す。 */
export function deliver(id, time, stars) {
  const old = quest(id);
  data.quests[id] = { time: Math.min(time, old?.time ?? Infinity), stars: stars.map((s, i) => s || !!old?.stars[i]) };
  save();
  return !old || time < old.time;
}

export const song = (id) => data.songs[id] ?? null;
/** 演奏の記録。最高点なら true を返す。 */
export function perform(id, score, stars) {
  const old = song(id);
  data.songs[id] = { score: Math.max(score, old?.score ?? 0), stars: stars.map((s, i) => s || !!old?.stars[i]) };
  save();
  return !old || score > old.score;
}

export const mode = () => (data.mode in FIELDS ? data.mode : 'climb');
export function setMode(value) { data.mode = value; save(); }
export const soundOn = () => data.sound;
export function setSound(value) { data.sound = value; save(); }
