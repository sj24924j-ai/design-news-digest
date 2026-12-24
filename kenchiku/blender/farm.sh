#!/bin/bash
# 全カットの本描画。止まっても、もう一度実行すれば続きから。
cd "$(dirname "$0")"
job(){ for s in "$@"; do "${BPY:-../bl/bin/python}" render.py $s 2>&1 | grep --line-buffered -E "^[A-Z][0-9] |Error|Trace"; done; }
job A1,A2,B1,B2,C1,C2,H2,E2,D2 > ../keys/log1 &
job G1,G2,G3,H1 F2 N2 E1 E3 D1 F1 > ../keys/log2 &
wait; echo ALLDONE >> ../keys/log1
