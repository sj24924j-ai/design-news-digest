// この端末に残す記録と設定。保存できない環境ではメモリ上だけで動く。
import { RULES, encodeTaps, decodeTaps, fromCode, toCode } from './replay.js';

const KEY = 'toge-climb/v1';
const data = { top: [], sound: true, name: '', last: null, friends: [], solo: null, skin: '', key: '', rankId: '' };

try {
  Object.assign(data, JSON.parse(localStorage.getItem(KEY)));
} catch { /* 初回または保存不可 */ }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* 保存不可 */ }
}

export const top = () => data.top;
export const best = () => data.top[0]?.height ?? 0;

/** 記録を追加し、自己ベスト更新なら true を返す。 */
export function add(height, { seed, battle, taps, traps, end }) {
  const isBest = height > best();
  const entry = { height, at: Date.now(), replay: { rules: RULES, seed, battle, taps: encodeTaps(taps), traps: encodeTaps(traps), end } };
  data.last = entry;
  if (!battle && height > (soloReplay()?.height ?? 0)) data.solo = entry;
  data.top.push(entry);
  data.top.sort((a, b) => b.height - a.height);
  data.top.length = Math.min(data.top.length, 10);
  save();
  return isBest;
}

// リプレイ機能より前の記録や、古いルールの記録は再生できないので除く
function playable(entry) {
  if (entry?.replay?.rules !== RULES) return null;
  const { seed, battle, taps, traps, end } = entry.replay;
  return { seed, battle, taps: decodeTaps(taps), traps: decodeTaps(traps), end, height: entry.height };
}

export const bestReplay = () => data.top.map(playable).find(Boolean) ?? null;
export const lastReplay = () => playable(data.last);
/** みんなのランキングに出せる、対戦用でないコースでの自己ベスト。 */
export const soloReplay = () => playable(data.solo);

/** 友達のゴースト。古いルールのものは fromCode が null を返すので一覧に出ない。 */
export const friends = () => data.friends.map(fromCode).filter(Boolean);
export function addFriend(replay) {
  const code = toCode(replay);
  data.friends = [code, ...data.friends.filter((c) => c !== code)].slice(0, 20);
  save();
}
export function removeFriend(replay) {
  data.friends = data.friends.filter((c) => c !== toCode(replay));
  save();
}

export const name = () => data.name;
export function setName(value) { data.name = value; save(); }
export const skin = () => data.skin;
export function setSkin(value) { data.skin = value; save(); }

/** ランキングに登録していれば { key, id }。key は本人の証明なので、ほかの人に見せない。 */
export const ranked = () => (data.key ? { key: data.key, id: data.rankId } : null);
export function setRanked(value) { data.key = value?.key ?? ''; data.rankId = value?.id ?? ''; save(); }
export const soundOn = () => data.sound;
export function setSound(value) { data.sound = value; save(); }
