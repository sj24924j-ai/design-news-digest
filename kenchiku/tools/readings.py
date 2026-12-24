"""台本の読み上げが、どう発音されるかをカナで表示する。読み間違いを耳で聞く前に見つけるための道具。

  .venv/bin/python tools/readings.py whatif-light3d whatif-cube3d
"""
import json
import sys
from pathlib import Path

from voicevox_core.blocking import OpenJtalk

ROOT = Path(__file__).resolve().parent.parent
jtalk = OpenJtalk(str(ROOT / ".voicevox/dict/open_jtalk_dic_utf_8-1.11"))
for name in sys.argv[1:]:
    print("##", name)
    for scene in json.loads((ROOT / "stories" / f"{name}.json").read_text())["scenes"]:
        for line in scene["lines"]:
            say = line.get("say", line["text"].replace("*", ""))
            kana = "".join("".join(m.text for m in a.moras) + ("、" if a.pause_mora else "") for a in jtalk.analyze(say))
            print(f"  {say} → {kana}")
