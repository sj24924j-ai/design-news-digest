# コード動画（技術検証）

動画生成AIを使わず、**台本 → 音声合成 → コードで描いた映像 → mp4** を自動で作る仕組みの検証。
仮のテーマ「コード動画のしくみ」で約90秒の横型動画（1920×1080 / 30fps）を作る。

## 流れ

| 段階 | ファイル | 中身 |
| --- | --- | --- |
| 台本 | `script.json` | シーンごとの見出し・ナレーション。`text` は字幕、`say` は読み上げ用の読み（誤読対策） |
| 音声 | `tools/narrate.py` | 1行ずつ音声合成し `public/narration.wav` と `public/timeline.json`（各行の開始秒・長さ）を出力 |
| BGM | `tools/bgm.py` | 動画尺に合わせて BGM をコードで合成（`public/bgm.wav`） |
| 映像 | `src/` | Remotion(React)。`timeline.json` の秒数だけを見て動くので、台本を変えても映像が自動で追従する |
| 書き出し | `npm run render` | `out/video.mp4` |

ナレーション中は BGM を自動で下げる（`src/CodeVideo.tsx` の `bgmVolume`）。

## 使い方

```bash
cd video
python3 -m venv .venv && .venv/bin/pip install "pyopenjtalk-plus[onnxruntime]" numpy soundfile
npm install
npm run build        # narrate → bgm → render を順に実行し out/video.mp4 を作る
npm run studio       # ブラウザでプレビューしながら編集
```

台本だけ直したいときは `script.json` を編集して `npm run build`。
Chromium の場所は環境変数 `REMOTION_BROWSER` で変えられる（未指定ならこのクラウド環境の chrome-headless-shell）。

## 音声エンジン

- 既定: **Open JTalk**（`pyopenjtalk-plus`、MIT）。無料・同意不要だが声は機械的。
- **VOICEVOX** にも差し替えられる（`npm run narrate -- --engine voicevox --style 3`）。
  ただし音声モデルの利用規約への同意と、動画内のクレジット表記（例「VOICEVOX:ずんだもん」）が必要。
  VOICEVOX コアの wheel と downloader の出力（`~/voicevox/vv`）を用意すること。このコードパスはまだ動作未確認。
