#!/bin/sh
# 書き出した動画を調べる。sh check_video.sh <動画.mp4> <一覧画像.png>
set -eu
f=$1; sheet=$2
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate -show_entries format=duration,size -of default=nw=1 "$f"
echo "--- 音量（I: 目安 -18〜-14 LUFS、Peak: -1 以下）"
ffmpeg -nostats -i "$f" -af ebur128=peak=true -vn -f null - 2>&1 | grep -E "^ +(I|Peak):"
echo "--- 黒い画面・固まった場面（下に何も出なければ合格）"
ffmpeg -nostats -i "$f" -vf "scale=270:-1,blackdetect=d=0.15:pix_th=0.02,freezedetect=n=0.0003:d=2" -an -f null - 2>&1 | grep -oE "black_start.*|freeze_(start|duration).*" || true
# 縦は2.6秒ごと、横は3.6秒ごとの一覧。長さに合わせて段の数を決める
set -- $(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -show_entries format=duration -of default=nw=1:nk=1 "$f")
if [ "$1" -gt "$2" ]; then step=3.6; w=426; cols=8; else step=2.6; w=196; cols=11; fi
rows=$(awk "BEGIN { n = $3 / $step / $cols; print (n > int(n)) ? int(n) + 1 : int(n) }")
ffmpeg -v error -y -i "$f" -vf "fps=1/$step,scale=$w:-1,tile=${cols}x$rows" -frames:v 1 "$sheet"
echo "--- 一覧画像: $sheet"
