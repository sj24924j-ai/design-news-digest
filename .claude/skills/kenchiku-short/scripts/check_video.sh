#!/bin/sh
# 書き出した動画を調べる。sh check_video.sh <動画.mp4> <一覧画像.png>
set -eu
f=$1; sheet=$2
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate -show_entries format=duration,size -of default=nw=1 "$f"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$f" | awk '{print ($1>=61?"--- 長さ 合格 ":"--- 長さ 不足（61秒以上にする） ") $1 "秒"}'
echo "--- 音量（I: 目安 -18〜-14 LUFS、Peak: -1 以下）"
ffmpeg -nostats -i "$f" -af ebur128=peak=true -vn -f null - 2>&1 | grep -E "^ +(I|Peak):"
echo "--- 黒い画面・固まった場面（下に何も出なければ合格）"
ffmpeg -nostats -i "$f" -vf "scale=270:-1,blackdetect=d=0.15:pix_th=0.02,freezedetect=n=0.0003:d=2" -an -f null - 2>&1 | grep -oE "black_start.*|freeze_(start|duration).*" || true
ffmpeg -v error -y -i "$f" -vf "fps=1/2.6,scale=196:-1,tile=11x3" -frames:v 1 "$sheet"
echo "--- 一覧画像: $sheet"
