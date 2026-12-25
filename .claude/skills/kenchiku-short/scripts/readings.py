"""台本がどう読まれるかをカナで出す。使い方: python readings.py <.voicevox フォルダ> <台本.json> …"""
import json,sys
from voicevox_core.blocking import OpenJtalk
j=OpenJtalk(sys.argv[1]+"/dict/open_jtalk_dic_utf_8-1.11")
for f in sys.argv[2:]:
    print("##",f)
    for s in json.load(open(f))["scenes"]:
        for l in s["lines"]: say=l.get("say") or l["text"].replace("*",""); print(" ",say,"→","".join("".join(m.text for m in a.moras)+("、" if a.pause_mora else "") for a in j.analyze(say)))
