import { Easing, interpolate } from "remotion";
import type { Scene } from "../types";

export { ease, lerp } from "../anim";
export type P = { scene: Scene; t: number; dur: number };

/** 目印(cue)を付けた行の開始秒（シーン開始からの相対）。 */
export const cueAt = (scene: Scene, cue: string) => {
  const l = scene.lines.find((x) => x.cue === cue);
  if (!l) throw new Error(`cue "${cue}" が ${scene.id} にありません`);
  return l.start - scene.start;
};

/** なめらかな 0→1（始まりも終わりもゆっくり）。 */
export const smooth = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });

/** 決まった種から毎回同じ乱数列を作る。 */
export const rand = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
};
