# 建築紹介ショート

有名な建築を、写真のような3DCGで紹介する縦型ショート動画（約1分）を作る仕組み。動画生成AIも、他人の写真や映像も使わない。

台本（JSON）→ 声（VOICEVOX）→ 立体模型と光の計算（Blender / Cycles）→ コマの補間・色・字幕 → mp4

| 題 | 台本 | 長さ |
| --- | --- | --- |
| 埼玉に現れた巨大な岩（角川武蔵野ミュージアム） | `stories/kadokawa.json` | 約66秒 |

## 作り方

声の道具（VOICEVOX・玄野武宏）は「1分のもしも」と同じ。作業フォルダ（以下 `$W`）を1つ決めて使う。

1. 声の準備: `claude/dazzling-brown-5v1ir6` ブランチの `.claude/skills/moshimo-short/scripts/setup.sh` を実行し、できた `.voicevox/` をここに置く（またはリンクする）
2. 声と音: `python tools/narrate.py --script stories/kadokawa.json --out $W/pub` → `python tools/short_sound.py $W/pub`
3. 描画の準備: Python 3.13 の仮想環境に `bpy==5.2.6 numpy pillow opencv-python-headless OpenEXR opencolorio==2.6.0` を入れる。字幕の書体（Zen Kaku Gothic New Black、Shippori Mincho ExtraBold）は Google Fonts から `$W/fonts/` に置く
4. 本描画: `BPY=<仮想環境のpython> KOUT=$W/keys bash blender/farm.sh`（CPU 4つで約1時間半。止まっても続きから）
5. 仕上げ: `bash blender/finish.sh`（環境変数は 4 と同じ。`PUB=$W/pub FONTS=$W/fonts`）

`render.py <カット> --test` で小さな試し描き、`comp.py --still <秒,秒> 出力.jpg` で字幕つきの静止画を作れる。

## 仕組み

- 全コマを描くと十数時間かかるので、1秒に4〜9枚だけ本描画し、間は奥行きとカメラの動きから計算して補う。水面の映り込みは、鏡の向こうの建物として動かす
- `cams.py` カットの一覧とカメラ、`museum.py` 建物（61枚の三角形に石を1枚ずつ貼る）、`env.py` 水盤・広場・街・空、`interior.py` 本棚劇場、`macro.py` 石の大写し、`comp.py` 補間・色・字幕・寸法線
- 建物の形は写真を見て似せたもので、図面どおりではない。隣の建物・神社・街並み・本・画面の絵柄は簡略化した架空のもの

## 根拠にした情報（検索結果の要約で確認）

- 三角形61面・石2万枚・約1200トン・高さ約36m・誤差プラスマイナス1mm・割り肌: [日経クロステック](https://xtech.nikkei.com/atcl/nxt/column/18/00933/101100057/)、[同・施工の記事](https://xtech.nikkei.com/atcl/nxt/column/18/00933/100600056/)、[dolive](https://dolive.media/264/)。面の数を66とする記事、高さを30mとする記事もある
- 地形に近づける意図: [美術手帖の隈研吾インタビュー](https://bijutsutecho.com/magazine/interview/22261)
- 本棚劇場の高さ約8m・投影: [Forbes JAPAN](https://forbesjapan.com/articles/detail/37972)、[KAI-YOU](https://kai-you.net/article/78513)。冊数は資料で2万〜5万と差があるため、動画では言わない
- 「ビルなら10階建てくらい」は 36m ÷ 1階 約3.6m の自分の計算
