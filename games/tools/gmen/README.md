# 「お客様の中に」の素材を作り直す道具

ゲームを動かすだけなら不要。`public/gmen/assets/` にできあがったものが入っている。
**棚の配置（`core.js` の `BOXES`）や商品の並び（`stock.js`）を変えたら、影と形が合わなくなるので「店」を作り直す。**

準備: Python に `bpy`（Blender）、`numpy`、`pillow` を入れる。

## 店（`assets/store/`）

```
node layout.mjs          # 配置を layout.json に書き出す
python tex.py            # 床・壁・値札などの画像
python store.py          # 形と照明（4コアで20分ほど。`python store.py quick` なら1分の下書き）
python tone.py .         # 照明のノイズをならして画像にする
cp out/store/* ../../public/gmen/assets/store/
```

`room.bin` と `light-*.webp` は対になっているので、必ず一緒に入れ替える。

## 商品の絵柄（`assets/labels.webp`）

`labels.html` をブラウザで開くと 2048×2048 の絵が出る。WebP で保存する。8×8 のマスの番号が `stock.js` の `labels`。

## 人物と動き（`assets/people/`）

[Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) を取得し、`ROCKETBOX=<取得した場所>` を付けて `python avatar.py $(cat avs.txt)` と `python clips.py`。

## 魚（`assets/store/fish.*`）

`python fish.py -- BarramundiFish.glb` のあと、`fish.png` を 512×512 の `fish.webp` にする。
