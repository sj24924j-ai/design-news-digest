import { Easing, interpolate } from "remotion";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** t が from から dur 秒かけて 0→1 になる（ease-out）。 */
export const ease = (t: number, from: number, dur = 0.6) =>
  // from が Infinity（その行がない＝表示しない）のときは常に 0
  Number.isFinite(from) ? interpolate(t, [from, from + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) : 0;

/** 下から浮かび上がる表示。 */
export const rise = (t: number, from: number, dur = 0.6, dist = 40) => {
  const p = ease(t, from, dur);
  return { opacity: p, transform: `translateY(${(1 - p) * dist}px)` };
};

export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
