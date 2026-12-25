/** 地球の中の密度（PREM の近似式）から、空気のない穴を落ちたときの深さと速さを計算する。 */
const R = 6371, G = 6.674e-11;
const L: [number, number[]][] = [[1221.5, [13.0885, 0, -8.8381]], [3480, [12.5815, -1.2638, -3.6426, -5.5281]], [5701, [7.9565, -6.4761, 5.5283, -3.0807]], [5771, [5.3197, -1.4836]], [5971, [11.2494, -8.0298]], [6151, [7.1089, -3.8045]], [6346.6, [2.691, 0.6924]], [6356, [2.9]], [6368, [2.6]], [6371, [1.02]]];
const rho = (r: number) => 1000 * L.find(([a]) => r <= a)![1].reduce((s, k, i) => s + k * (r / R) ** i, 0);
const M: number[] = [0];
for (let i = 0; i < R; i++) M.push(M[i] + 4 * Math.PI * ((i + 0.5) * 1000) ** 2 * rho(i + 0.5) * 1000);
const g = (r: number) => { const i = Math.min(R - 1, Math.floor(r)); return r < 1 ? 0 : (G * (M[i] + (M[i + 1] - M[i]) * (r - i))) / (r * 1000) ** 2; };
const DT = 0.25, D: number[] = [0], V: number[] = [0];
while (D[D.length - 1] < R) { const d = D[D.length - 1], v = V[V.length - 1] + g(Math.max(0, R - d)) * DT; V.push(v); D.push(d + (v * DT) / 1000); }
/** 真ん中に着く秒（約1145） */
export const HALF = (D.length - 1) * DT;
/** w: 飛びこんでからの秒 → 深さ(近いほうの地面から km)・秒速(km)・真ん中を過ぎたか。 */
export const fallAt = (w: number) => {
  const c = ((w % (4 * HALF)) + 4 * HALF) % (4 * HALF), leg = c % (2 * HALF), far = leg > HALF, x = (far ? 2 * HALF - leg : leg) / DT, i = Math.min(D.length - 2, Math.floor(x)), f = x - i;
  const depth = Math.min(R, D[i] + (D[i + 1] - D[i]) * f), y = (R - depth) / R;
  return { depth, speed: (V[i] + (V[i + 1] - V[i]) * f) / 1000, /** 東京側が +1、裏側が -1 */ pos: (c > 2 * HALF ? -1 : 1) * (far ? -y : y), past: far };
};
const T: [number, number][] = [[0, 15], [12.3, 180], [35, 600], [100, 1300], [660, 1600], [2700, 2700], [2891, 4000], [5150, 5200], [6371, 5500]];
/** まわりの温度のおおよその推定。 */
export const heat = (d: number) => { const i = Math.max(0, T.findIndex(([x], k) => k > 0 && d <= x) - 1), [a, p] = T[i], [b, q] = T[i + 1]; const v = p + ((q - p) * (d - a)) / (b - a); return v < 100 ? Math.round(v / 5) * 5 : v < 1000 ? Math.round(v / 20) * 20 : Math.round(v / 100) * 100; };
