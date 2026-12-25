#!/bin/sh
# 「もしも」ショートを1本作る。使い方: npm run short -- spin
set -eu
name=${1:?"typhoon3d / whale3d / dinoday3d / jump3d / elev3d / blood3d / invisible3d / cube3d / fuji3d / light3d / jupiter3d / space3d / ring3d / deep3d / giant3d / ice3d / blackout3d / hole3d / friction3d / gravity3d / oxygen3d / oxygen / tiny / insect / dino / mars / hole / ocean / sleep / spin / human / sun / moon のどれかを指定してください"}
case $name in
  typhoon3d) id=Typhoon3D ;;
  whale3d) id=Whale3D ;;
  dinoday3d) id=DinoDay3D ;;
  jump3d) id=Jump3D ;;
  elev3d) id=Elev3D ;;
  blood3d) id=Blood3D ;;
  invisible3d) id=Invisible3D ;; cube3d) id=Cube3D ;; fuji3d) id=Fuji3D ;; light3d) id=Light3D ;; jupiter3d) id=Jupiter3D ;;
  space3d) id=Space3D ;; ring3d) id=Ring3D ;; deep3d) id=Deep3D ;; giant3d) id=Giant3D ;; ice3d) id=Ice3D ;;
  blackout3d) id=Blackout3D ;; hole3d) id=Hole3D ;; friction3d) id=Friction3D ;; gravity3d) id=Gravity3D ;; oxygen3d) id=Oxygen3D ;; oxygen) id=WhatIfOxygen ;; tiny) id=WhatIfTiny ;; insect) id=WhatIfInsect ;; dino) id=WhatIfDino ;; mars) id=WhatIfMars ;;
  hole) id=WhatIfHole ;; ocean) id=WhatIfOcean ;; sleep) id=WhatIfSleep ;;
  spin) id=WhatIfSpin ;; human) id=WhatIfHuman ;; sun) id=WhatIfSun ;; moon) id=WhatIfMoon ;;
  *) echo "知らない名前です: $name" >&2; exit 1 ;;
esac
py=.venv/bin/python
[ -f public/moon/moon_disc.png ] || $py tools/space_textures.py public/moon
$py tools/narrate.py --script "stories/whatif-$name.json" --out "public/$name"
if [ "$name" = moon ]; then $py tools/moon_sound.py public/moon; else $py tools/short_sound.py "public/$name"; fi
npx remotion render src/shorts/index.ts "$id" "out/whatif-$name.mp4" --gl=swangle --crf=20 --concurrency="${CONCURRENCY:-4}" --log=error \
  --browser-executable="${REMOTION_BROWSER:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}"
