import { Tag } from "../toy/hud";
import { mixV, project, type V3 } from "../toy/kit";

export type C = { pos: V3; look: V3; fov: number };
/** a→b へゆっくり動くカメラ。 */
export const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov = 40): C => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
/** 立体の点 q に付ける名札（横型の画面用）。 */
export const tag = (c: C, q: V3, dx: number, dy: number, o: number, text: string, color?: string) => { const [x, y] = project(c, q, [1920, 1080]); return <Tag x={x} y={y} dx={dx} dy={dy} o={o} color={color}>{text}</Tag>; };
