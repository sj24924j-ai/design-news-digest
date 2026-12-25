#!/bin/bash
# 補間・字幕・音をまとめて1本の mp4 にする。使い方: finish.sh [出力.mp4]
set -eu
cd "$(dirname "$0")"; OUT=${1:-../out/kadokawa.mp4}; PY=${BPY:-../bl/bin/python}; P=${PUB:-../pub}; mkdir -p "$(dirname "$OUT")"; T=$(mktemp -d)
DUR=$("$PY" -c "import json;print(json.load(open('$P/timeline.json'))['duration'])"); N=8
seq 0 $((N-1)) | xargs -P 4 -I{} "$PY" -c "
import subprocess,sys; i={}; d=float('$DUR'); n=$N; f=round(d*30); a,b=f*i//n,f*(i+1)//n
sys.exit(subprocess.call(['$PY','comp.py',str(a/30),str(b/30),'$T/%02d.mp4'%i]))"
for f in "$T"/*.mp4; do echo "file '$f'"; done > "$T/l.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$T/l.txt" -i "$P/mix.wav" -map 0:v -map 1:a -af "alimiter=limit=0.82:level=disabled" -c:v libx264 -preset slow -crf 20 -maxrate 14M -bufsize 28M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart -shortest "$OUT"
rm -rf "$T"; echo "done $OUT"
