#!/bin/sh
# 静止画を並べた確認用の1枚を作る（video/ の中で実行）。
# sh sheet.sh <bundle> <ID> <出力.png> <横の枚数> <秒>…
# 横型は W=600 を頭に付けて、1枚を大きくする（例: W=600 sh sheet.sh …）
set -eu
bundle=$1; id=$2; out=$3; cols=$4; shift 4
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
node "$(dirname "$0")/stills.mjs" . "$bundle" "$id" "$tmp" "$@" 2>&1 | grep -E "秒: |Error" || true
[ "$(ls "$tmp" | wc -l)" = $# ] || { echo "書き出せなかった静止画があります" >&2; exit 1; }
ffmpeg -v error -y -i "$tmp/%03d.png" -vf "scale=${W:-300}:-1,tile=${cols}x$(( ($# + cols - 1) / cols ))" -frames:v 1 "$out"
echo "$out"
