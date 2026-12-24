#!/bin/bash
# 2本目の全カットの本描画。止まっても、もう一度実行すれば続きから。k3d フォルダで実行する。
cd "$(dirname "$0")/.."; mkdir -p ../keys2
for s in A1,A2,A3,B1,B2,C1,C2,D1,E2,H1,H2 F1 F2 G1 N2 E1 D2; do nice -n 8 "${BPY:-../bl/bin/python}" fuji/render.py $s 2>&1 | grep --line-buffered -E "^[A-Z][0-9] |Error|Trace"; done > ../keys2.log
echo ALLDONE >> ../keys2.log
