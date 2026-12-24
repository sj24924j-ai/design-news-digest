#!/bin/bash
# 3・4本目の本描画（前の描画が終わってから順に）。もう一度実行すれば続きから。
cd "$(dirname "$0")"; mkdir -p ../keys3 ../keys4
until grep -q ALLDONE ../keys2.log; do sleep 15; done
r(){ nice -n 8 ${BPY:-../bl/bin/python} $1/render.py $2 2>&1 | grep --line-buffered -E "^[A-Z][0-9] |Error:|Trace" >> ../$3.log; }
: > ../keys3.log; for s in A2 E1 F2 C3 G1,G2 A1,B1,B2,C1,C2,C4,D1,D2,F1,F3; do KOUT=../keys3 r moere $s keys3; done; echo ALLDONE >> ../keys3.log
: > ../keys4.log; for s in F2 H1,H2 C2 E1 A1,A2,B1,B2,C1,D1,D2,E2,F1,G1,G2; do KOUT=../keys4 r meiji $s keys4; done; echo ALLDONE >> ../keys4.log
