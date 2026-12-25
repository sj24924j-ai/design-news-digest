---
name: moshimo-3d-long
description: 「もしも○○だったら？」の横型の長い動画の立体（3D）版（1920×1080・3〜5分・章立て・YouTubeの通常投稿用）を、題材決め → 事実確認 → 章立ての台本 → 立体の映像 → 確認 → 書き出し → サムネイル → 章の時刻入りの説明文まで、ひと続きで作る。「横動画を作って」「3Dの横動画」「通常投稿の動画」「3〜5分の動画」「ショートのくわしい版」「ショートに関連動画として付ける動画」「長い方をもう1本」「長い動画のサムネイル」などと言われたら必ずこのスキルを使う。縦型ショートの制作には使わない（立体は moshimo-3d-short、2Dは moshimo-2d-short）。
---

# 「もしも○○だったら？」立体（3D）の横型の長い動画の作り方

design-news-digest リポジトリの `video/` にある仕組みで作る。立体ショートと同じ部品・同じ作風で、章に分けて「何が起きるか」と「なぜか」を順番に追う。
利用者とのやりとりは日本語で、専門用語を使わずに書く。

同じリポジトリのほかの2つのスキルの道具を一緒に使う。以下 `K=.claude/skills/moshimo-2d-short`、`D=.claude/skills/moshimo-3d-short` とする。

## 利用者が決めたこと

改めて聞かず、これに合わせる。今回の依頼で違う指示があれば、そちらを優先する。

- 長さは3〜5分。**ショートのくわしい版は5分くらい**
- 題材の承認は要らない。最初に「この題材で作ります」と一言だけ伝えて進む
- 動画の中に、声や画像のクレジットを出さない。**説明文に必ず `VOICEVOX:玄野武宏`** を入れる（規約で必要）
- 声は玄野武宏（style 11、speed 1.08。ショートより少しゆっくり）
- 書き出しが終わったら、動画ファイルそのものを送る。サムネイルと投稿文もセットで渡す

## 流れ

### 0. 準備

```bash
sh $K/scripts/setup.sh   # 入っているものは飛ばす。video/ がなければ作業ブランチを確かめる
```

VOICEVOX の規約には利用者が2026年12月に同意済み。別の人が使うときは、先に本人の同意を確認する。

### 1. 題材を決める

`video/README.md` の「横型の長い動画」の表で、作ったものを確かめる。
- **新しい題材**: 6つほどの章に割れて、途中で場所や時間が大きく動くもの
- **ショートのくわしい版**: もとのショートの台本（`stories/whatif-*.json`）を読み、そこで話した要点は残したまま、前ぶれ・しくみ・その後・昔の記録・自分ならどうするか、を足す。引きのばすのではなく、新しく分かることを各章に入れる。ショートと数字が食い違わないこと
  - どのショートが公開済みかは、ここからは分からない。題材を選んだら伝え、違えば言ってもらう

### 2. 調べる

40〜55行の台本になるので、章ごとに2〜3個、確かな事実を集める。大学・公的機関・科学誌を優先する。
- 事実ごとに、出典・条件（「大規模な場合」「風向きしだい」など）・要約だけで確かめたかどうかを控える
- 確かめられない話は使わない。災害は公的な想定に沿い、怖がらせるだけで終わらせず、備えまで話す
- 自分の計算は、前提と一緒に控える

出典は `video/README.md` の「根拠にした情報」に1行足す。

### 3. 台本

`references/story-long.md` を読んでから `video/stories/long-<名前>.json` を書き、読みと長さを確かめる:

```bash
cd video
.venv/bin/python tools/readings.py long-<名前>
.venv/bin/python tools/narrate.py --script stories/long-<名前>.json --out public/<名前>
.venv/bin/python tools/short_sound.py public/<名前>
python3 ../$K/scripts/cue_times.py <名前> list      # 目印と長さの一覧
```

絵に取りかかる前に長さを決めきる。後から行を足すと、書き出し直しに1時間近くかかる。

### 4. 場面

`references/scenes-wide.md` と `$D/references/scenes-3d.md`（部品とよくある失敗）を読んでから、`src/wide/<名前>/world.tsx`（舞台）と `index.tsx`（カット割り）を書く。もとのショートの場面は、カメラを横型に直せばそのまま使える。
登録する場所: `src/wide/Root.tsx` の `FILMS`、`.gitignore`（`public/<名前>/`）、`README.md` の表。

### 5. 静止画で直しきる

全カットを、始まって1秒後と3秒後の2回見る。40枚で1分ほど:

```bash
npx tsc -p . --noEmit
npx remotion bundle src/wide/index.ts --out-dir /tmp/b --log=error
W=600 sh ../$K/scripts/sheet.sh /tmp/b <ID> /tmp/s3.png 4 $(python3 ../$K/scripts/cue_times.py <名前> 3)
W=600 sh ../$K/scripts/sheet.sh /tmp/b <ID> /tmp/s1.png 4 $(python3 ../$K/scripts/cue_times.py <名前> 1)
```

必ず自分の目で見て直す。題名と章の扉も1枚ずつ撮る。`src/toy/` など共通の部品を変えたら、それを使う古い動画の静止画を変更前後で比べる。

### 6. 書き出して調べる

3分半で約35分、5分弱で約50分かかる。裏で動かし、その間にサムネイルとREADMEを仕上げてコミットする:

```bash
bash tools/make_long.sh <ID> <名前>           # out/long-<名前>.mp4
bash tools/make_long.sh <ID> <名前> 3         # 3番目のかたまりだけ描き直す（0から数える）
bash tools/make_long.sh <ID> <名前> 99        # 描き直さず、音だけ付け直す
sh ../$K/scripts/check_video.sh out/long-<名前>.mp4 /tmp/check.png
```

合格の目安は 1920×1080・3〜5分・音量 −18〜−14 LUFS・ピーク −1 dB 以下・黒い画面や固まった場面なし。一覧画像も見る。直しは、その場面が入ったかたまりだけ描き直せばよい。

### 7. サムネイル

`src/wide/Thumb.tsx` に足し、`Root.tsx` に `<Still>`（1280×720）を登録する。作り方は `references/scenes-wide.md` の最後。

### 8. 送る・報告する

動画とサムネイルを送り、`references/copy-long.md` の型で投稿文を渡す。くわしい版なら、関連動画の付け方も添える。続けて短く:
1. 音は聞けないので、一度通して聞いてほしいこと
2. 内容の確かさ。要約だけで確かめた事実・自分の計算・演出の目安を分けて書く

mp4 と `public/<名前>/` はコミットしない。
