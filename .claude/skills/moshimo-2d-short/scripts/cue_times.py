"""台本の目印(cue)から、静止画を撮る秒を出す。video/ の中で実行する。

  python3 cue_times.py <名前>              … 各行の「3秒後」と「1秒後」（行が短ければ終わりの直前）
  python3 cue_times.py <名前> 3 lava two   … 選んだ行だけ、3秒後
  python3 cue_times.py <名前> list         … 目印・始まり・長さの一覧
  python3 cue_times.py <名前> chapters     … 説明文に貼れる、章の時刻
"""
import json
import sys

name, *rest = sys.argv[1:]
tl = json.load(open(f"public/{name}/timeline.json"))
lines = [l for s in tl["scenes"] for l in s["lines"]]
at = lambda ls, d: [f"{l['start'] + min(d, max(0, l['duration'] - 0.1)):.1f}" for l in ls]

if rest == ["list"]:
    for l in lines:
        print(f"{l.get('cue', '-'):10} {l['start']:7.2f} +{l['duration']:.2f}  {l['text']}")
elif rest == ["chapters"]:
    print(f"0:00 {tl['title']}")
    for s in tl["scenes"]:
        if s.get("chapter"):
            sec = round(s["start"] - float(s.get("gap", 0)) + 0.25)  # 章の扉が出る秒
            print(f"{sec // 60}:{sec % 60:02d} {s['chapter'][1]}")
elif rest:
    want = set(rest[1:])
    missing = want - {l.get("cue") for l in lines}
    if missing:
        sys.exit(f"台本にない目印: {', '.join(sorted(missing))}")
    print(*at([l for l in lines if not want or l.get("cue") in want], float(rest[0])))
else:
    print(*sorted({*at(lines, 1), *at(lines, 3)}, key=float))
