// どのアプリからでも使えるランキング。使うには src/apps.js に記録の確かめ方を登録する。
// 失敗したら例外（通信できない・断られた）。名前は信用できない入力なので、表示は textContent で。
async function call(path, options) {
  const response = await fetch(`/scores/${path}`, { ...options, signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`ranking ${response.status}`);
  return response.json();
}
const send = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** [{ id, name, score, at }] 上位から順。 */
export const topScores = (app) => call(app);
/** その人のプレイの記録（文字列）。 */
export const replayOf = async (app, id) => (await call(`${app}/${id}`)).replay;
/** 登録する。自分の id を返す。すでにもっと高い記録があれば、そのまま残る。 */
export const submitScore = async (app, key, replay) => (await call(app, send('POST', { key, replay }))).id;
export const removeScore = (app, key) => call(app, send('DELETE', { key }));

export const newKey = () =>
  [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
