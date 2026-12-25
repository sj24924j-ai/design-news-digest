# 横型の場面とサムネイル

部品・人形・よくある失敗は `.claude/skills/moshimo-3d-short/references/scenes-3d.md`。ここは横型で違う点だけ。

## 枠（src/wide/Film.tsx）

```tsx
import { Film, type FilmDef } from "../Film";
import { cam, tag, type C } from "../cam";

const def: FilmDef = {
  dir: "fuji", rows: ["もしも*富士山*が", "*噴火したら*？"], note: "※冒頭の注記",
  build: ({ t, at }) => {
    const F = (c: string) => at(c) - 0.2;                      // カットは行の0.2秒前に切り替える
    const model = (p: number): C => cam([0.8,7.6,9.4],[0.4,7,8.6],[0.2,-0.8,-2],[0.1,-0.8,-2.1],p,42);
    return {
      title: [at("cast") - 0.1, at("past") - 0.2],             // 題名を出す秒と消す秒
      count: { label: "噴火から", value: "約3", unit: "時間" }, // 右上の札。いらない場面は null
      white: 0,                                                 // 画面を白く光らせる度合い（爆発の瞬間）
      shots: [
        { from: 0, place: null, view: (u, p) => <Stage {...model(p)}>…</Stage> },
        { from: F("three"), place: "富士山から東京を見る模型", view: …,
          over: (u, p) => tag(model(p), [0, 1, 0], -330, -90, inOut(u, 0.3, 99), "富士山") },
      ],
    };
  },
};
```

章の扉・場所・右上の札・字幕・音は枠が出す。名札は `tag(カメラ, 立体の点, 横のずれ, 縦のずれ, 濃さ, 文字, 色)`。
カメラは `view` と `over` で同じものを使う（違うと名札がずれる）。

## 画面の使い方（1920×1080）

| 場所 | 使い道 |
|---|---|
| 左上 y44 | 場所の文字 |
| 左 x64・y130 | 目盛り。`<Gauge top={130} …>`。文字が長いときは `w={620}` などで広げる |
| 右上 | 経過の札 |
| 中央 y330〜680 | 冒頭の題名。その間、主役は上か下に少しのぞかせる |
| 下の約2割 | 字幕。主役の足もとは y850 より上に |

視野40、距離8なら、縦は約±2.9、横は約±5.2メートル映る。
目盛りと場所の文字は、空や地面など**無地の上**に来るようにする。家や木の上だと読めない。むずかしければ名札に変える。

右上の「○日目」は、確かな想定がある数字だけ出す。流れを見せるための目安なら、報告で「目安」と伝える。昔の話や備えの章では消す。

## 長い動画ならではの工夫

- 40〜54カットになる。模型（見下ろし）→ 人の目の高さ → 断面 → 数の比較、と見え方を順に変える
- 同じ舞台を2〜3回使ってよい。時間帯・天気・カメラを変える（例: 富士山を昼・夜・夕焼けで）
- 冒頭の景色に最後で戻ると、まとまりが出る
- 大げさな白い光はごく短く、弱く（0.8以下・0.5秒以内）

## サムネイル（1280×720）

`Thumb.tsx` の `EruptionThumb` を手本にする。
- 左上に小さめの題（70px前後）、左下に2行の大きな問いかけ（約164px、2行目を黄色）。文字の太いふちは `line` を使う
- 問いかけは題名と違う言葉にして、答えは書かない（例: 「東京は／どうなる？」「1人で／何日もつ？」）
- 右に、驚いた人形か主役を大きく。**右下は再生時間が重なる**ので、大事なものを置かない
- 小さく表示されても、何の話か1秒で分かるか確かめる

```bash
CH=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell | tail -1)
npx remotion still src/wide/index.ts <ID> out/thumb-<名前>.png --gl=swangle --log=error --browser-executable=$CH
```
