// プレイの記録と再生。1回のプレイは「seed・タップした刻み・終わった刻み」だけで完全に再現できる。
// ゴーストは記録済みのものを、オンライン対戦は相手から届きつつあるものを、同じ Rival が再生する。
import { Course, Player } from './core.js';

/** core.js の数値やコース生成を変えたら必ず上げる。古い記録とは結果が合わなくなるため。 */
export const RULES = 1;
const MAX_STEPS = 120 * 60 * 15;
export const MAX_NAME = 10;

export const cleanName = (name) =>
  String(name ?? '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, MAX_NAME) || 'プレイヤー';

/** タップの刻みを、前回との差の36進数で並べた文字列にする。 */
export function encodeTaps(taps) {
  return taps.map((tap, i) => (tap - (i ? taps[i - 1] : 0)).toString(36)).join('.');
}

/** 不正な文字列なら null。 */
export function decodeTaps(text) {
  if (text === '') return [];
  if (typeof text !== 'string' || !/^[0-9a-z]{1,4}(\.[0-9a-z]{1,4})*$/.test(text)) return null;
  let now = 0;
  const taps = text.split('.').map((d) => (now += parseInt(d, 36)));
  return taps.every((tap, i) => i === 0 || tap > taps[i - 1]) ? taps : null;
}

/** 記録を最後まで再生したときの到達高度。 */
export function replayHeight({ seed, taps, end }) {
  const rival = new Rival(new Course(seed), { taps, known: end, over: true });
  rival.advance(end, end);
  return rival.player.best;
}

/** 友達に送れる文字列。 */
export function toCode({ seed, taps, end, name }) {
  return `TC${RULES}-${seed.toString(36)}-${end.toString(36)}-${encodeTaps(taps)}-${encodeURIComponent(cleanName(name))}`;
}

/** 前後に文章が付いていてもよい。読めなければ null。 */
export function fromCode(text) {
  const found = new RegExp(`TC${RULES}-([0-9a-z]{1,7})-([0-9a-z]{1,5})-([0-9a-z.]*)-(\\S+)`).exec(text);
  if (!found) return null;
  const seed = parseInt(found[1], 36);
  const end = parseInt(found[2], 36);
  const taps = decodeTaps(found[3]);
  if (!taps || seed >= 2 ** 32 || end > MAX_STEPS) return null;
  let name = '';
  try { name = decodeURIComponent(found[4]); } catch { /* 名前だけ壊れているなら既定名 */ }
  const replay = { seed, taps, end, name: cleanName(name) };
  return { ...replay, height: replayHeight(replay) };
}

/** 記録どおりに動くボール。known は「そこまでは記録が届いている」刻み。 */
export class Rival {
  constructor(course, { name = '', color = '#fff', taps = [], known = 0, over = false } = {}) {
    Object.assign(this, { name, color, taps, known, over });
    this.player = new Player(course);
    this.before = { ...this.player };
    this.step = 0;
    this.next = 0;                 // 次に再生するタップの番号
  }

  /** 最後まで再生し終えた。 */
  get done() { return this.over && (this.step >= this.known || !this.player.alive); }

  /** goal の刻みへ向けて、1回に最大 most 刻みだけ進める。 */
  advance(goal, most = 2) {
    this.before = { ...this.player };
    const end = Math.min(goal, this.known, this.step + most);
    while (this.step < end && this.player.alive) {
      const tap = this.taps[this.next] === this.step;
      if (tap) this.next++;
      this.player.step(tap);
      this.step++;
    }
  }
}
