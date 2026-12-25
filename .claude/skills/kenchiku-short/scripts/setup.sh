#!/bin/bash
# 建築ショートの道具を作業フォルダに入れる。入っているものは飛ばす。
# 使い方: bash setup.sh <作業フォルダ> [リポジトリの kenchiku フォルダ]
set -eu
HERE=$(cd "$(dirname "$0")/.." && pwd); W=$(mkdir -p "$1" && cd "$1" && pwd); R=${2:-}; if [ -n "$R" ]; then R=$(cd "$R" && pwd); fi
gh=https://github.com; get() { curl -sSfL --retry 3 "$1"; }
# 1 道具（いま作業フォルダにあるものは上書きしない）
mkdir -p "$W/k3d" "$W/tools" "$W/fonts"
if [ -n "$R" ]; then cp -rn "$R"/blender/. "$W/k3d/"; cp -n "$R"/tools/*.py "$W/tools/"; fi
mkdir -p "$W/stories"; cp -n "$HERE"/kit/stories/*.json "$W/stories/"; cp -rn "$HERE"/kit/k3d/. "$W/k3d/"; cp -n "$HERE"/kit/tools/*.py "$W/tools/"; cp -n "$HERE"/scripts/{sheet.py,check_video.sh,readings.py} "$W/k3d/"; cp -f "$HERE"/scripts/readings.py "$W/tools/"
# 2 描画（Blender の Python 版は 3.13 だけで動く）
if ! "$W/bl/bin/python" -c "import bpy,cv2,OpenEXR,PyOpenColorIO,skimage" 2>/dev/null; then
  command -v uv >/dev/null || python3 -m pip install -q uv
  uv venv -q --python 3.13 "$W/bl"
  uv pip install -q --python "$W/bl/bin/python" bpy==5.2.6 numpy pillow opencv-python-headless OpenEXR opencolorio==2.6.0 scipy scikit-image
fi
# 3 声
[ -x "$W/venv/bin/python" ] || python3 -m venv "$W/venv"
"$W/venv/bin/python" -c "import numpy,scipy,soundfile,voicevox_core" 2>/dev/null || "$W/venv/bin/pip" install -q numpy scipy soundfile $gh/VOICEVOX/voicevox_core/releases/download/0.17.1/voicevox_core-0.17.1-cp310-abi3-manylinux_2_34_x86_64.whl
V="$W/.voicevox"; mkdir -p "$V/onnxruntime" "$V/models/vvms" "$V/dict"
[ -d "$V/onnxruntime/lib" ] || get $gh/VOICEVOX/onnxruntime-builder/releases/download/voicevox_onnxruntime-1.23.2/voicevox_onnxruntime-linux-x64-1.23.2.tgz | tar xz --strip-components=1 -C "$V/onnxruntime"
[ -s "$V/models/vvms/4.vvm" ] || { get $gh/VOICEVOX/voicevox_vvm/releases/download/0.17.1/4.vvm > "$V/models/vvms/4.tmp"; mv "$V/models/vvms/4.tmp" "$V/models/vvms/4.vvm"; }   # 4 = 玄野武宏
[ -d "$V/dict/open_jtalk_dic_utf_8-1.11" ] || get $gh/r9y9/open_jtalk/releases/download/v1.11.1/open_jtalk_dic_utf_8-1.11.tar.gz | tar xz -C "$V/dict"
# 4 字幕の書体（どちらも自由に使える OFL）
F=https://raw.githubusercontent.com/google/fonts/main/ofl
for f in zenkakugothicnew/ZenKakuGothicNew-Black zenkakugothicnew/ZenKakuGothicNew-Bold shipporimincho/ShipporiMincho-ExtraBold; do [ -s "$W/fonts/${f#*/}.ttf" ] || get "$F/$f.ttf" > "$W/fonts/${f#*/}.ttf"; done
echo "準備ができました: $W"
