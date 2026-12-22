"""BGM をコードで合成する（外部の音源・サービスを使わない）。

静かなパッド（Am - F - C - G）にゆっくりしたアルペジオを重ねた、解説動画向けの控えめな曲。
長さは public/timeline.json の動画尺に合わせる。

使い方:  .venv/bin/python tools/bgm.py
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
BPM = 76
BEAT = 60 / BPM
BAR = BEAT * 4

# 1小節ごとのコード（MIDIノート番号）
CHORDS = [
    [57, 60, 64, 69],  # Am
    [53, 57, 60, 65],  # F
    [48, 55, 60, 64],  # C
    [55, 59, 62, 67],  # G
]


def hz(n: float) -> float:
    return 440.0 * 2 ** ((n - 69) / 12)


def env(n: int, attack: float, release: float) -> np.ndarray:
    e = np.ones(n)
    a, r = int(attack * SR), int(release * SR)
    e[:a] = np.linspace(0, 1, a)
    e[-r:] *= np.linspace(1, 0, r)
    return e


def lowpass(x: np.ndarray, cutoff: float) -> np.ndarray:
    # 1次IIRを2回かける簡易ローパス
    a = np.exp(-2 * np.pi * cutoff / SR)
    for _ in range(2):
        y = np.empty_like(x)
        acc = 0.0
        for i, v in enumerate(x):
            acc = (1 - a) * v + a * acc
            y[i] = acc
        x = y
    return x


def pad_note(freq: float, dur: float) -> np.ndarray:
    t = np.arange(int(dur * SR)) / SR
    x = np.zeros_like(t)
    for detune in (-0.12, 0.0, 0.12):  # わずかにずらして厚みを出す
        f = freq * 2 ** (detune / 12)
        x += np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)
    return x * env(len(t), 0.8, 1.2) / 3


def pluck(freq: float, dur: float) -> np.ndarray:
    t = np.arange(int(dur * SR)) / SR
    x = np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(2 * np.pi * 3 * freq * t)
    return x * np.exp(-t * 3.5) * env(len(t), 0.005, 0.05)


def main() -> None:
    timeline = json.loads((ROOT / "public/timeline.json").read_text(encoding="utf-8"))
    total = timeline["duration"]
    n = int(total * SR)
    pad = np.zeros(n + int((BAR + 3) * SR))
    arp = np.zeros_like(pad)

    bar = 0
    while bar * BAR < total:
        chord = CHORDS[bar % len(CHORDS)]
        s = int(bar * BAR * SR)
        for note in chord[:3]:
            seg = pad_note(hz(note - 12), BAR + 1.2)
            pad[s : s + len(seg)] += seg
        # 8分音符のアルペジオ（上下）
        pattern = chord + chord[-2:0:-1]
        for k in range(8):
            note = pattern[k % len(pattern)] + 12
            ps = s + int(k * BEAT / 2 * SR)
            seg = pluck(hz(note), 1.2)
            arp[ps : ps + len(seg)] += seg * (0.9 if k % 2 == 0 else 0.6)
        bar += 1

    pad = lowpass(pad, 1800)
    mix = 0.55 * pad + 0.22 * arp
    mix = mix[:n]
    mix *= env(n, 2.0, 3.0)  # 全体のフェードイン・アウト

    # 簡易ステレオ：左右で少し遅らせる
    d = int(0.012 * SR)
    left = mix
    right = np.concatenate([np.zeros(d), mix[:-d]])
    stereo = np.stack([left, right], axis=1)
    stereo = stereo / np.abs(stereo).max() * 0.7

    out = ROOT / "public/bgm.wav"
    sf.write(out, stereo, SR, subtype="PCM_16")
    print(f"BGM {total:.1f} 秒 → {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
