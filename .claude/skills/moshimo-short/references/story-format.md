# 台本（stories/whatif-*.json）の書き方

手本: `video/stories/whatif-oxygen.json`（秒ごとに進む型）、`whatif-tiny.json`（困りごとが続く型）。

```json
{
 "title": "もしも酸素が5秒だけ消えたら？",
 "voice": {"engine": "voicevox", "style": 11, "speed": 1.1},
 "timing": {"lead_in": 0.35, "line_gap": 0.3, "scene_gap": 0.95, "tail": 2.0},
 "scenes": [
  {"id": "hook", "chord": [38, 50, 57, 62], "title": ["もしも*酸素*が", "*5秒だけ*消えたら？"], "pre": "酸素が消えて", "lines": [
    {"text": "もしも、*酸素*が", "say": "もしも、さんそが、"},
    {"text": "*5秒だけ消えたら*？", "say": "ごびょうだけ、消えたら？", "cue": "vanish", "sfx": [["boom", -0.1, 0.4]]}
  ]},
  {"id": "fire", "stamp": "1秒", "chord": [36, 52, 55, 60], "pulse": 1.0, "lines": [
    {"text": "世界中の*火*が、いっせいに消えます", "say": "世界中の火が、いっせいに消えます。", "cue": "out", "sfx": [["power", 0.7, 0.25]]}
  ]}
 ]
}
```

## 場面

| 項目 | 意味 |
|---|---|
| `id` | 場面の名前。`scenes.tsx` の部品と同じ名前にする |
| `title` | hook だけ。冒頭の大きな題名（2行） |
| `pre` | hook だけ。見出しの上に出る小さな文字（「酸素が消えて」＋「1秒」のように続く） |
| `stamp` | 上に出る見出し。「3日後」「落ちても平気」など10字以内。`現実` は特別で「でも、現実は」と表示される |
| `plain` | `true` にすると、その場面だけ `pre` を出さない。見出しが時間ではないときに使う |
| `chord` | BGMの和音（MIDI番号3〜5個）。不安は短調、`return` と `end` は明るい長調にする |
| `pulse` | 心臓のような低い音の間隔（秒）。緊張する場面だけ |
| `melody` | `true` で鈴の旋律。`return` と `end` に使う |
| `amb` | 環境音 `[種類, 音量]`。`crickets` `birds` `tick` `rain` `wind`。音量は0.01〜0.05と小さめに |

## 行

| 項目 | 意味 |
|---|---|
| `text` | 字幕。`*…*` は金色（1行に1〜2か所）。`\n` で改行 |
| `say` | 読み上げ用の文。間違えやすい漢字と数字はひらがなで書く（例: 5秒 → ごびょう）。区切りたい所に「、」 |
| `cue` | 映像を合わせる目印。`cueAt(scene, "名前")` で開始秒が取れる。**hook の2行目には必ず付ける**（ないと音の処理が止まる） |
| `sfx` | 効果音 `[[名前, 行頭からのずれ秒, 音量]]`。音量は0.2〜0.4。1行1〜2個まで |

効果音の名前は `tools/short_sound.py` の `FX` にある。主なもの:
衝撃 `boom` `crack` `roar`／風や水 `wind` `waves` `bubbles` `drip` `drain`／停止や低下 `power` `skid` `shrink`／時計 `tickfast` `slowclock` `alarm`／明るい音 `ding` `bells` `birds` `pop` `beep`／その他 `fire` `ice` `dust` `rumble` `warp` `stretch` `howl` `whoosh`

声が効果音に埋もれないよう、まわりの音は自動で下がる。
