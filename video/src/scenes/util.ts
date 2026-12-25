import type { Scene } from "../types";

/** シーン内での i 行目の開始秒（シーン開始からの相対）。 */
export const lineAt = (scene: Scene, i: number) => scene.lines[i].start - scene.start;

/** 条件に合う最初の行の開始秒。 */
export const lineWhere = (scene: Scene, pred: (l: Scene["lines"][number]) => boolean) => {
  const l = scene.lines.find(pred);
  return l ? l.start - scene.start : Infinity;
};
