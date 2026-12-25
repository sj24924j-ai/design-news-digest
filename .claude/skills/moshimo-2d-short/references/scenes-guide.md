# 絵（src/shorts/<名前>/scenes.tsx）の描き方

2Dのイラストを SVG で描く。宇宙の場面だけ、3Dの地球や月を使う。

```tsx
import { AbsoluteFill } from "remotion";
import type { Views } from "../Short";
import { Sky, Svg, clamp01 } from "../kit";
import { GOLD, Label } from "../moon/hud";
import { cueAt, smooth, type P } from "../util";

const Hook: React.FC<P> = ({ scene, t, dur }) => {
  const at = cueAt(scene, "vanish");       // この行を読み始める秒（場面の頭から）
  const k = smooth(t, at, at + 0.5);       // なめらかに 0→1
  return <AbsoluteFill><Sky from="#02040B" to="#070B18" stars={1} /><Svg>{/* … */}</Svg></AbsoluteFill>;
};
export const oxygenViews: Views = { hook: Hook, fire: Fire /* 台本の id と同じ名前 */ };
```

`t` は場面が始まってからの秒、`dur` は場面の長さ。字幕・見出し・題名・音は `Short.tsx` が付けるので、描くのは背景と中身だけでよい。
最後に `Root.tsx` の `SHORTS` に `WhatIfOxygen: { dir: "oxygen", views: oxygenViews }` を足す。

## 画面の使い方（1080×1920）

| 高さ y | 使い道 |
|---|---|
| 0〜170 | 何も置かない（スマホの表示に隠れる） |
| 190〜400 | 見出し（stamp）。絵の大事な部分を重ねない |
| **420〜1240** | **主役の絵。ここで話が分かるように描く** |
| 1120〜1420 | hook だけ、大きな題名が入る |
| 1310〜1520 | 字幕 |
| 1520〜1920 | 地面や海などの背景だけ（ボタンや説明文に隠れる） |

右端の約130pxも下の方はボタンに隠れるので、文字を置かない。

## 使える部品

- `kit.tsx`: `Sky` `Svg` `Person` `City` `Tree` `Grass` `Hills` `Flakes` `House` `mix`（色を混ぜる）
- `props.tsx`: `Flame` `Smoke` `Mol`（分子） `Arrow` `Check` `Cross` `Warn` `Hero`（表情のある主人公）
- `moon/hud.tsx`: `Label`（画面内の文字） `Note`（注記） `GOLD`
- `moon/globe.tsx`: `Space`（3Dの地球・月・太陽） `toPx`（3Dの位置を画面の位置に直す）
- ほかの作品の部品も読み込める。例: `sleep/scenes` の `Face`、`spin/scenes` の `Car`

## 見ごたえを出すコツ

- **言葉と同時に動かす。** 「消えます」と言う瞬間に消えると伝わる。`cueAt` を使う
- 1場面の中で、2〜3秒ごとに何かを変える（寄る、別の絵に替わる、数字が増える）。待ち時間も、風・波・まばたきなどで小さく動かす
- 数字は大きく出し、数え上げる。比べるときは並べて描く
- 起きた瞬間に、白い光や揺れを短く入れる
- 人や動物には表情を付ける

## 気をつけること

- 動きは `t` だけで計算し、乱数は `rand(種)` を使う。`Math.random()` や時計を使うと、書き出したコマごとに絵が変わってちらつく
- 3Dの設定値を `<shaderMaterial uniforms={…}>` で渡さない。連続の書き出しで更新されなくなり、静止画では気づけない。`globe.tsx` のように作る
- 重い絵（大量の粒など）は `useMemo` で一度だけ作る
