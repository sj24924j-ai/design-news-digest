# チャンネルのアイコンとバナー

`icon.png`（1600×1600）と `banner.jpg`（2560×1440）が完成品。設定文は `channel.md`。

- アイコンは「？」の形をした架空の建物。円で切り抜かれる前提の構図
- バナーは、動画で作った5つの建物を1つの水辺に並べた架空の風景。大きさの比率も実物どおりではない
- 題字は、どの画面でも切れない中央の 1546×423 に収めてある

## 作り直し方

建物の模型は `kenchiku/blender/` のものを使う（このフォルダと同じ場所にない時は、環境変数 `KBL` で場所を渡す）。先に `kenchiku/blender/atama/` で `python sculpt.py` を1回。Python と書体の準備は `kenchiku/README.md` と同じ。

    python icon.py <絶対パス>/icon.png 100        # 2つ目の数字は大きさ（%）。試し描きは 40
    python banner.py <絶対パス>/bg.png 100         # CPU 4つで約3分
    python text.py bg.png banner <書体のフォルダ>   # 題字を重ねる。banner_check.png で中央の枠を確認

建物の並びとカメラは `layout.py`。
