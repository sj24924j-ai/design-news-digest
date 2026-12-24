#!/bin/bash
# 横型の長い動画を、章ごとに分けて書き出し、最後につないで音を付ける。
#   bash tools/make_long.sh Meteor meteor            … 全部
#   bash tools/make_long.sh Meteor meteor 3 4        … 3・4番目のかたまりだけ描き直して、つなぎ直す（0から数える）
# 出来上がり: out/long-<dir>.mp4 ／ 途中のかたまり: out/parts-<dir>/
set -eu
cd "$(dirname "$0")/.."
ID=$1; DIR=$2; shift 2; ONLY=" $* "
PARTS=out/parts-$DIR; mkdir -p "$PARTS"
CHROME=${CHROME:-$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | tail -1)}
BUNDLE=$(mktemp -d); trap 'rm -rf "$BUNDLE"' EXIT
npx remotion bundle src/wide/index.ts --out-dir "$BUNDLE" --log=error >/dev/null
# 章の始まり（章カードが出るところ）で区切る
RANGES=$(python3 - "public/$DIR/timeline.json" <<'PY'
import json, math, sys
t = json.load(open(sys.argv[1])); n = math.ceil(t["duration"] * 30)
cuts = [0] + [round((s["start"] - s.get("gap", 0) + 0.2) * 30) for s in t["scenes"] if s.get("chapter")] + [n]
print("\n".join(f"{a}-{b - 1}" for a, b in zip(cuts, cuts[1:]) if b > a))
PY
)
i=0; : > "$PARTS/list.txt"
for r in $RANGES; do
  f=$(printf "%s/%02d.mp4" "$PARTS" $i); echo "file '$(basename "$f")'" >> "$PARTS/list.txt"
  if [ "$ONLY" = "  " ] || [[ "$ONLY" == *" $i "* ]] || [ ! -f "$f" ]; then
    s=$(date +%s); npx remotion render "$BUNDLE" "$ID" "$f" --frames="$r" --muted --gl=swangle --crf=20 --concurrency="$(nproc)" --log=error ${CHROME:+--browser-executable="$CHROME"}
    echo "part $i ($r) $(( $(date +%s) - s ))s"
  fi
  i=$((i + 1))
done
ffmpeg -v error -y -f concat -safe 0 -i "$PARTS/list.txt" -i "public/$DIR/mix.wav" -map 0:v -map 1:a -af "alimiter=limit=0.78:level=disabled" -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "out/long-$DIR.mp4"
echo "done out/long-$DIR.mp4"
