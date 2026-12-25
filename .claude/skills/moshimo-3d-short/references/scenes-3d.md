# 立体の場面の作り方

目次: 1 枠 ／ 2 画面の使い方 ／ 3 部品 ／ 4 見せ方の工夫 ／ 5 よくある失敗

## 1 枠（src/toy/Toy.tsx）

```tsx
import { Toy, type ToyDef } from "../../toy/Toy";
import { Gauge, Tag, inOut } from "../../toy/hud";
import { Stage, mixV, project, type V3 } from "../../toy/kit";

const cam = (a: V3, b: V3, l: V3, m: V3, p: number, fov = 46) => ({ pos: mixV(a, b, p), look: mixV(l, m, p), fov });
const def: ToyDef = {
  dir: "fuji3d", rows: ["もしも*富士山*が", "*噴火したら*？"], note: "※冒頭に小さく出す注記",
  build: ({ t, at, end }) => ({
    title: at("three") - 0.4,            // 大きな題名を上に縮める秒
    clock: { label: "噴火から", value: "3", unit: "時間" },  // いらなければ null
    hits: [at("go")], flash: [],         // 画面を一瞬沈ませる／光らせる秒
    shots: [
      { from: 0, place: "山のふもと", view: (u, p) => <Stage {...cam([0,1.6,8],[0,1.5,7.2],[0,1.4,0],[0,1.4,0],p)}><Hill t={t} /></Stage> },
      { from: at("three") - 0.2, place: "東京", view: …, over: (u, p) => <Gauge … /> },
    ],
  }),
};
export const Fuji3D = ({ timeline }) => <Toy def={def} timeline={timeline} />;
```

- `u` はカットが始まってからの秒、`p` は 0→1 の進み。カットは**行の始まりの0.2秒前**に切り替える
- 題名・時計・場所・字幕・音は枠が出す。書くのは立体と、名札・目盛りだけ
- 地球や月の写真を使うときは `useTextures([...EARTH_TEX, …])` で読み、`tex ? <Toy …/> : null` とする（`jupiter3d/index.tsx`）
- 手本: `jupiter3d`（計算どおりの大きさで空に置く）、`fuji3d`（模型と暮らし）、`space3d`、`giant3d`（大きさ比べ）

## 2 画面の使い方（1080×1920）

| 高さ y | 使い道 |
|---|---|
| 0〜120 | 何も置かない |
| 128〜190 | 小さくなった題名 |
| 210〜380 | 時計（ある場合）。場所は時計ありで400、なしで230あたり |
| 330／560 | 目盛り（`Gauge` の `top`）。時計なし330、あり560 |
| **480〜1230** | **主役。ここだけで話が分かるように** |
| 1262〜1480 | 字幕と小さな字幕 |

視野46〜48、距離8なら、横は約±2、縦は約±3.5メートルまで映る。人形は約1.75メートル。

## 3 部品

作る前に `grep -n "export const" src/toy/*.tsx src/shorts/*3d/world.tsx` で探す。直前の `/** */` に、向き・大きさ・原点が書いてある。

| 場所 | 中身 |
|---|---|
| `kit.tsx` | `Stage` `Ball` `Box` `Rod` `Mat` `Halo`（光） `Puff`（煙） `SkyDome` `Stars` `Pines` `Doll` `Dog`、姿勢 `stand` `walk` `sitDown` `floaty` `slipping` `slideSit` `mixPose` |
| `town.tsx` | `Daylight` `Clouds` `Lawn` `RoundTree` `Home` `Tower` `Shop` `Car` `Bench` `Lamp` |
| `props.tsx` | `Room` `Table` `Umbrella` `Falling`（雨・灰） `Ghosted`（透明な体） |
| `camp.tsx` `sky.tsx` `sea.tsx` `isle.tsx` | たき火・湖／旅客機・雲の海／波・氷・ペンギン・クジラ／砂浜・島・船・ヘリ・動物 |
| `rock.tsx` `volcano.tsx` `lava.tsx` `cube.tsx` `jupiter.tsx` `globe.ts` | 隕石・探査機・恐竜／富士山・噴煙・灰／溶岩・火砕流／四角い地球／木星／地球儀の上の都市 |

人の見た目は `gravity3d/world` の `GIRL` `PAPA`、親子と犬は `ring3d/world` の `Fam`。
人形: 足もとが原点、正面が +z、右手が −x。口は `smile` `open` `flat` の3つだけ、`brow` を上げると困り顔、`eyes` 1.5 で見開く。持ち物は `hold`、ひげやヘルメットは `face`。

補助: `smooth(x,a,b)`（a<b のこと） `ease(t,開始,長さ)` `lerp` `rand(seed)` は `shorts/util`、`clamp01` は `shorts/kit`。

## 4 見せ方の工夫

- カメラは、カットの間ずっとゆっくり寄るか引く。止めない
- 近景 → 模型で見下ろす → 断面 → 人の顔、のように距離を毎回変える
- 数字は言うだけにせず、目盛り・大きさ比べ・数が増える並びで見せる
- 名札（`Tag`）は1カット2つまで。`project(カメラ, 立体の点)` で位置を出す
- 模型や想像の場面は、`place` に「（模型）」「（想像図）」と書く
- 人形は画面の右か左に寄せ、変化が起きるものと一緒に映す。表情で「困る」「驚く」を伝える
- 並べる木や岩は `rand(seed)` か黄金比（`(i*0.618034)%1`）で散らす。`(i*3.7)%22` のような式は、きれいな列に見えてしまう

## 5 よくある失敗

静止画で、まずここを見る。
- 名札・目盛り・場所の文字が、互いに、または題名と重なる（いちばん多い）
- 主役が字幕の裏に隠れる。上下の余白を見て `look` の高さを動かす
- カットの始まり1秒に何も起きていない、または先に結果が見えている（溶岩より先に湯気が出る、など）
- 数字の表示が字幕や時計の数字と食い違う
- 顔が暗い。夜は手前に弱い光を足す
- 手足・持ち物が体や床にめりこむ。車輪・木・家が浮いている
- 面に細かい網目やちらつき → 2つの面が重なっている。少しずらす。遠くから見る場面では、もっと大きくずらす（距離700なら0.6以上）
- 大きな平たい面に黒い三角 → 影を落とす側と受ける側の両方になっている。片方をやめる
- 遠くから見下ろす場面で空がおかしい → `SkyDome` の外に出ている。`<color attach="background">` にする
- 円すいや箱は中心が原点。地面に置くときは高さの半分だけ上げる
- `<shaderMaterial uniforms>` に値を渡さない。続けて書き出すと更新されない（静止画では気づけない）
- `Stars` の `size` は画素の大きさ。ふつう4
- `Onigiri` は近くで見ると形が変なので、`isle.tsx` の `Rice` を使う
