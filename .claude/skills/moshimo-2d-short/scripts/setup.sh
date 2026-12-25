#!/bin/sh
# 動画づくりに必要なものを video/ に入れる。入っているものは飛ばす。
# 使い方（リポジトリの一番上で）: sh .claude/skills/moshimo-2d-short/scripts/setup.sh [video フォルダ]
set -eu
cd "${1:-video}"
gh=https://github.com
get() { curl -sSfL --retry 3 "$1"; }

[ -d node_modules/remotion ] || npm install --no-audit --no-fund
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/python -c "import numpy, scipy, soundfile, PIL" 2>/dev/null || .venv/bin/pip install -q numpy scipy soundfile pillow
.venv/bin/python -c "import pyopenjtalk" 2>/dev/null || .venv/bin/pip install -q "pyopenjtalk-plus[onnxruntime]"
.venv/bin/python -c "import voicevox_core" 2>/dev/null ||
  .venv/bin/pip install -q $gh/VOICEVOX/voicevox_core/releases/download/0.17.1/voicevox_core-0.17.1-cp310-abi3-manylinux_2_34_x86_64.whl
mkdir -p .voicevox/onnxruntime .voicevox/models/vvms .voicevox/dict
[ -d .voicevox/onnxruntime/lib ] ||
  get $gh/VOICEVOX/onnxruntime-builder/releases/download/voicevox_onnxruntime-1.23.2/voicevox_onnxruntime-linux-x64-1.23.2.tgz | tar xz --strip-components=1 -C .voicevox/onnxruntime
# 4.vvm = 玄野武宏
[ -s .voicevox/models/vvms/4.vvm ] || { get $gh/VOICEVOX/voicevox_vvm/releases/download/0.17.1/4.vvm > .voicevox/models/vvms/4.tmp; mv .voicevox/models/vvms/4.tmp .voicevox/models/vvms/4.vvm; }
[ -d .voicevox/dict/open_jtalk_dic_utf_8-1.11 ] ||
  get $gh/r9y9/open_jtalk/releases/download/v1.11.1/open_jtalk_dic_utf_8-1.11.tar.gz | tar xz -C .voicevox/dict
# 月や地球の画像
[ -f public/moon/moon_disc.png ] || .venv/bin/python tools/space_textures.py public/moon
echo "準備ができました"
