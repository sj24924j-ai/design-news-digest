# コード動画

動画生成AIを使わず、**台本 → 音声合成 → コードで描いた映像 → mp4** を自動で作る仕組み。
1920×1080 / 30fps の横型動画を書き出す。

| 台本（`stories/`） | 内容 |
| --- | --- |
| `ai-news-2026-12-22.json` | 生成AIニュース 5選（2026年12月11日〜19日）約3分 |
| `code-video-poc.json` | 技術検証「コード動画のしくみ」約80秒 |

## 流れ

| 段階 | ファイル | 中身 |
| --- | --- | --- |
| 台本 | `stories/*.json` | シーンごとの見出し・ナレーション。`text` は字幕、`say` は読み上げ用の読み（英語名や数字の誤読対策） |
| 音声 | `tools/narrate.py` | 1行ずつ音声合成し `public/narration.wav` と `public/timeline.json`（各行の開始秒・長さ・声のクレジット）を出力 |
| BGM | `tools/bgm.py` | 動画尺に合わせて BGM をコードで合成（`public/bgm.wav`） |
| 映像 | `src/` | Remotion(React)。`timeline.json` の秒数だけを見て動くので、台本を変えても映像が自動で追従する |
| 書き出し | `npm run render` | `out/<台本名>.mp4` |

シーンの種類（台本の `type`）: `title` `list` `news` `pipeline` `bigtext` `chart` `sync` `edit` `outro`。
`news` は行に `point`（要点の番号）や `stat: true`（数字カード）を付けると、読み上げに合わせて表示される。
ナレーション中は BGM を自動で下げる（`src/CodeVideo.tsx` の `bgmVolume`）。

## 使い方

```bash
cd video
python3 -m venv .venv && .venv/bin/pip install "pyopenjtalk-plus[onnxruntime]" numpy soundfile
npm install
npm run build                                       # 既定の台本（生成AIニュース）で narrate → bgm → render
STORY=stories/code-video-poc.json npm run build     # 別の台本で作る
npm run studio                                      # ブラウザでプレビューしながら編集
```

Chromium の場所は環境変数 `REMOTION_BROWSER` で変えられる（未指定ならクラウド環境の chrome-headless-shell）。

## 音声エンジン

台本の `voice` で指定する（例: `{"engine": "voicevox", "style": 11, "speed": 1.08}`）。

- **VOICEVOX**（既定。`style` 11 = 玄野武宏 ノーマル）
  利用規約（[voicevox_vvm の TERMS.txt](https://github.com/VOICEVOX/voicevox_vvm)）への同意が必要。
  動画内に「VOICEVOX:キャラ名」のクレジットが必須で、エンディングに自動で入る。
- **Open JTalk**（`"engine": "openjtalk"`）。無料・同意不要だが声は機械的。

### VOICEVOX の導入

`video/.voicevox/` に次の3つを置く（Git には含めない）。バージョンは 2026年12月時点。

```bash
cd video
.venv/bin/pip install https://github.com/VOICEVOX/voicevox_core/releases/download/0.17.1/voicevox_core-0.17.1-cp310-abi3-manylinux_2_34_x86_64.whl
mkdir -p .voicevox/onnxruntime .voicevox/models/vvms .voicevox/dict
# ランタイム（wheel が要求する版: 1.23.2）
curl -sSfL https://github.com/VOICEVOX/onnxruntime-builder/releases/download/voicevox_onnxruntime-1.23.2/voicevox_onnxruntime-linux-x64-1.23.2.tgz \
  | tar xz --strip-components=1 -C .voicevox/onnxruntime
# 音声モデル（0.vvm=四国めたん/ずんだもん/春日部つむぎ, 2.vvm=九州そら, 4.vvm=玄野武宏/剣崎雌雄）
for m in 0 2 4; do curl -sSfL -o .voicevox/models/vvms/$m.vvm https://github.com/VOICEVOX/voicevox_vvm/releases/download/0.17.1/$m.vvm; done
# Open JTalk 辞書
curl -sSfL https://github.com/r9y9/open_jtalk/releases/download/v1.11.1/open_jtalk_dic_utf_8-1.11.tar.gz | tar xz -C .voicevox/dict
```

声の聴き比べ: `npm run voices` → `out/voices/compare.mp4`。
スタイルIDと声の対応は voicevox_vvm の README の対応表を参照。

## 「もしも○○だったら」縦型ショート

`npm run moon` で「もしも月が突然消えたら？」（1080×1920、約85秒）を `out/whatif-moon.mp4` に書き出します。

- 台本: `stories/whatif-moon.json`。`text` の `*…*` は字幕で金色になり、`stamp` は「○○後」の見出し、`cue` は映像と効果音を合わせる目印です
- 映像: `src/shorts/moon/`（宇宙は three.js、地上と海は SVG）。題材ごとに場面を描き起こします
- 素材: `tools/space_textures.py` が月面と天の川を生成します。地球は npm の three-globe に入っている NASA の画像です
- 音: `tools/moon_sound.py` がBGMと効果音を生成し、声と混ぜます。声がBGMより何dB大きいかも表示します
- Python の `scipy` と `pillow` も必要です（`.venv/bin/pip install scipy pillow`）

根拠にした数字: 潮はおよそ3分の1（[Popular Science](https://www.popsci.com/what-would-happen-if-moon-suddenly-disappeared)）、地軸の揺れ幅12〜38度（[NASA NTRS](https://ntrs.nasa.gov/citations/20040068133)）と最大約85度（Laskar ほか 1993）、年3.8cm（[NASA JPL](https://www.jpl.nasa.gov/news/apollo-11-experiment-continues-to-return-valuable-data/)）。

## ニュース台本を作るときの注意

- 事実は各社の公式発表（ブログ・プレスリリース・規制当局の発表）で確かめ、`source` に出典を書く。
- 企業の自己申告の数字（性能など）は、その旨を画面か読み上げで明示する。
- 台本の最後の `note` に、情報の基準日を書く。
