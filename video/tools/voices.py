"""声の聴き比べ用サンプルを作る。同じ一文を複数の VOICEVOX スタイルで読み上げ、1本の音声にまとめる。

出力: out/voices/<style>_<name>.wav と、全部をつないだ out/voices/compare.mp4（名前のテロップ付き）

使い方:  .venv/bin/python tools/voices.py
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

sys.path.insert(0, str(Path(__file__).resolve().parent))
from narrate import SR, VOICEVOX_DIR, OpenJTalk, Voicevox  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
TEXT = "この動画は、映像のすべてをプログラムで描いています。費用は、動画生成エーアイの、約にじゅうきゅうぶんのいちでした。"

# (スタイルID, 表示名)。ID は github.com/VOICEVOX/voicevox_vvm の対応表より
CANDIDATES = [
    (2, "四国めたん（ノーマル）"),
    (3, "ずんだもん（ノーマル）"),
    (8, "春日部つむぎ（ノーマル）"),
    (16, "九州そら（ノーマル）"),
    (11, "玄野武宏（ノーマル）"),
    (21, "剣崎雌雄（ノーマル）"),
]


def main() -> None:
    out = ROOT / "out/voices"
    out.mkdir(parents=True, exist_ok=True)
    vv_dir = VOICEVOX_DIR
    gap = np.zeros(int(0.8 * SR), dtype=np.float32)
    parts, subs, t = [], [], 0.0

    entries = [(None, "参考：今の声（Open JTalk）")] + CANDIDATES
    vv = None
    for i, (style, name) in enumerate(entries, 1):
        if style is None:
            audio = OpenJTalk(1.05)(TEXT)
        else:
            vv = vv or Voicevox(1.05, style, vv_dir)
            vv.style = style
            audio = vv(TEXT)
        audio = audio.astype(np.float32)
        audio /= max(1e-6, np.abs(audio).max()) / 0.89
        sf.write(out / f"{i:02d}_{name}.wav", audio, SR, subtype="PCM_16")
        dur = len(audio) / SR
        subs.append((t, t + dur + 0.8, f"{i}. {name}"))
        parts += [audio, gap]
        t += dur + 0.8
        print(f"  {i}. {name}  {dur:.1f}s")

    sf.write(out / "compare.wav", np.concatenate(parts), SR, subtype="PCM_16")

    # 名前が画面に出る確認用動画（ffmpeg の drawtext で各区間に表示）
    font = "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"
    draws = ",".join(
        f"drawtext=fontfile={font}:text='{name}':fontsize=64:fontcolor=white:"
        f"x=(w-text_w)/2:y=(h-text_h)/2:enable='between(t,{a:.2f},{b:.2f})'"
        for a, b, name in subs
    )
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-f", "lavfi", "-i", f"color=c=0x0E1424:s=1280x720:d={t:.2f}",
            "-i", str(out / "compare.wav"),
            "-vf", draws, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest",
            str(out / "compare.mp4"),
        ],
        check=True,
    )
    print(f"→ {out.relative_to(ROOT)}/compare.mp4")


if __name__ == "__main__":
    main()
