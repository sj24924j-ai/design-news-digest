#!/bin/bash
# 使い方: finish3.sh <合成スクリプト> <音のフォルダ> <出力.mp4>   （k3d フォルダの中のパスで）
set -eu
cd "$(dirname "$0")"; S=$1; P=$2; OUT=$3; PY=${BPY:-../bl/bin/python}; T=$(mktemp -d); N=8; DUR=$("$PY" -c "import json;print(json.load(open('$P/timeline.json'))['duration'])")
seq 0 $((N-1)) | xargs -P 4 -I{} "$PY" -c "
import subprocess,sys; i={}; f=round(float('$DUR')*30); a,b=f*i//$N,f*(i+1)//$N
sys.exit(subprocess.call(['$PY','$S',str(a/30),str(b/30),'$T/%02d.mp4'%i]))"
for f in "$T"/*.mp4; do echo "file '$f'"; done > "$T/l.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$T/l.txt" -i "$P/mix.wav" -map 0:v -map 1:a -af "alimiter=limit=0.82:level=disabled" -c:v libx264 -preset medium -crf 21 -maxrate 22M -bufsize 44M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart -shortest "$OUT"
rm -rf "$T"; ffprobe -v error -count_packets -select_streams v -show_entries stream=width,height,nb_read_packets -of csv "$OUT"
