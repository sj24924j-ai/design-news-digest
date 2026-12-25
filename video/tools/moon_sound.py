"""「もしも月が消えたら」用のBGMと効果音をコードで作り、ナレーションと混ぜて mix.wav にする。

使い方:  .venv/bin/python tools/moon_sound.py public/moon
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt, sosfiltfilt

SR = 48000
rng = np.random.default_rng(4)


def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output="sos"), x)


def tt(d):
    return np.arange(int(d * SR)) / SR


def noise(d):
    return rng.standard_normal(int(d * SR))


def env(n, a, r):
    """立ち上がり a 秒、終わり r 秒で消える音量カーブ。"""
    t = np.arange(n) / SR
    return np.clip(t / a, 0, 1) * np.clip((n / SR - t) / r, 0, 1)


def boom(d=3.2):
    t = tt(d)
    f = 34 + 70 * np.exp(-t * 7)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.7) + filt(noise(d), "low", 900) * np.exp(-t * 5) * 0.5


def whoosh(d=0.9):
    x = noise(d)
    k = np.linspace(0, 1, len(x))
    a, b = filt(x, "band", [300, 900]), filt(x, "band", [1200, 4500])
    return (a * (1 - k) + b * k) * np.sin(np.pi * k**1.6) ** 2


def riser(d):
    t = tt(d)
    f = 180 * 2 ** (t / d * 2.2)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3 + filt(noise(d), "band", [800, 5000]) * 0.5) * (t / d) ** 3


def bell(f, d=2.6):
    t = tt(d)
    return sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * k) for m, a, k in ((1, 1, 1.8), (2.76, 0.35, 3.2), (5.4, 0.14, 6)))


def main() -> None:
    d = Path(sys.argv[1])
    tl = json.loads((d / "timeline.json").read_text(encoding="utf-8"))
    n = int(tl["duration"] * SR)
    scenes = {s["id"]: s for s in tl["scenes"]}
    cue = {(s["id"], l["cue"]): l["start"] for s in tl["scenes"] for l in s["lines"] if l.get("cue")}
    fx = np.zeros((n, 2))
    music = np.zeros((n, 2))

    def put(bus, x, at, gain, pan=0.0):
        i = int(at * SR)
        x = x[max(0, -i) :]
        i = max(0, i)
        x = x[: n - i] * gain
        bus[i : i + len(x), 0] += x * min(1, 1 - pan)
        bus[i : i + len(x), 1] += x * min(1, 1 + pan)

    # --- BGM：場面ごとに和音を変える、低いパッド＋鼓動 ---
    A = 440.0
    hz = lambda m: A * 2 ** ((m - 69) / 12)
    plan = {
        "hook": [38, 50, 57, 62], "light": [38, 50, 57, 65], "night": [34, 53, 58, 62], "tide": [36, 52, 55, 60],
        "coral": [41, 53, 57, 60, 64], "axis": [38, 50, 56, 62, 65], "return": [34, 50, 58, 65], "end": [36, 52, 60, 64, 67],
    }
    for s in tl["scenes"]:
        a, b = max(0.0, s["start"] - 0.6), min(tl["duration"], s["end"] + 0.6)
        t = tt(b - a)
        for k, m in enumerate(plan[s["id"]]):
            for side in (-1, 1):
                f = hz(m) * (1 + side * 0.0025)
                x = sum(np.sin(2 * np.pi * f * h * t + h * k) / h**1.7 for h in range(1, 7))
                x *= env(len(t), 1.0, 1.0) * (1 + 0.25 * np.sin(2 * np.pi * (0.11 + 0.03 * k) * t + k))
                put(music, x, a, 0.05 if k else 0.09, side * 0.7)
    # 鼓動：怖い場面だけ速く
    t0 = scenes["light"]["start"]
    while t0 < scenes["return"]["start"] - 0.4:
        th = tt(0.5)
        hit = np.sin(2 * np.pi * np.cumsum(42 + 50 * np.exp(-th * 30)) / SR) * np.exp(-th * 9)
        put(music, hit, t0, 0.34)
        put(music, hit, t0 + 0.26, 0.2)
        t0 += 1.05 if t0 > cue["axis", "wobble"] else 1.7
    # 最後は明るい鈴の旋律
    for i, m in enumerate([72, 76, 79, 84, 79, 76, 83, 79, 84]):
        put(music, bell(hz(m)), scenes["return"]["start"] + 1.4 + i * 1.7, 0.05, (-1) ** i * 0.4)

    # --- 効果音 ---
    v = cue["hook", "vanish"]
    put(fx, riser(v), 0.0, 0.32)
    put(fx, boom(), v - 0.12, 0.4)
    put(fx, filt(noise(2.4), "high", 3500) * np.exp(-tt(2.4) * 2.2), v, 0.04)
    for s in tl["scenes"][1:]:
        put(fx, whoosh(), s["start"] - 0.75, 0.42)
        put(fx, boom(1.6), s["start"] - 0.3, 0.3)
    put(fx, bell(1318), cue["light", "arrive"] + 1.0, 0.2)
    put(fx, boom(2.2), cue["night", "dark"], 0.55)
    for i, m in enumerate([81, 84, 88, 93]):
        put(fx, bell(hz(m)), cue["night", "milkyway"] - 0.5 + i * 0.22, 0.09, i / 3 - 0.5)
    # 虫の声（夜）
    s = scenes["night"]
    x = noise(s["end"] - s["start"])
    t = tt(len(x) / SR)[: len(x)]
    put(fx, np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 26 * t) > 0) * (np.sin(2 * np.pi * 0.9 * t) > 0.2) * env(len(t), 0.6, 0.6), s["start"], 0.012, 0.4)
    # 波（潮が引くと小さくなる）
    s = scenes["tide"]
    x = filt(noise(s["end"] - s["start"]), "band", [180, 2600])
    t = np.arange(len(x)) / SR
    calm = np.interp(t, [0, cue["tide", "shrink"] - s["start"], cue["tide", "shrink"] - s["start"] + 1.8], [1, 1, 0.35])
    put(fx, x * (0.35 + 0.65 * (0.5 - 0.5 * np.cos(2 * np.pi * t / 2.5)) ** 2) * calm * env(len(x), 0.5, 0.6), s["start"], 0.16)
    put(fx, whoosh(1.4), cue["tide", "flat"] + 1.6, 0.22, 0.6)
    # 泡（産卵）→ 合図が消えると止まる
    c0, c1 = cue["coral", "spawn"], cue["coral", "silence"]
    for _ in range(70):
        d0 = 0.05 + rng.random() * 0.07
        t = tt(d0)
        f = 500 + rng.random() * 900
        put(fx, np.sin(2 * np.pi * (f * t + f * 4 * t**2)) * np.sin(np.pi * t / d0), c0 + rng.random() * (c1 - c0), 0.07, rng.random() * 1.6 - 0.8)
    put(fx, boom(2.0), c1, 0.3)
    # 地球がきしむ → 灼熱 → 極寒
    w = cue["axis", "wobble"]
    t = tt(4.2)
    put(fx, filt(np.sign(np.sin(2 * np.pi * np.cumsum(38 + 6 * np.sin(2 * np.pi * 0.7 * t)) / SR)), "low", 170) * env(len(t), 0.6, 1.2), w, 0.09)
    put(fx, boom(1.6), cue["axis", "hot"] - 0.1, 0.2)
    put(fx, filt(noise(1.5), "low", 500) * env(int(1.5 * SR), 0.1, 0.5), cue["axis", "hot"], 0.12)
    put(fx, boom(1.6), cue["axis", "cold"] - 0.1, 0.18)
    wind = filt(noise(3.2), "band", [500, 1500])
    t = np.arange(len(wind)) / SR
    put(fx, wind * (0.6 + 0.4 * np.sin(2 * np.pi * 0.8 * t)) * env(len(wind), 0.3, 1.2), cue["axis", "cold"], 0.16)
    b = cue["return", "back"]
    for i, m in enumerate([72, 76, 79, 84]):
        put(fx, bell(hz(m)), b + i * 0.09, 0.11, i / 3 - 0.5)

    # --- ナレーションと混ぜる（声の間はBGMと効果音を下げる） ---
    voice, vsr = sf.read(d / "narration.wav")
    voice = resample_poly(voice, SR, vsr)[:n]
    voice = np.pad(voice, (0, n - len(voice)))
    voice = filt(voice, "high", 70)
    level = sosfiltfilt(butter(1, 3, "low", fs=SR, output="sos"), np.abs(voice))
    talk = np.clip(level / 0.04, 0, 1)[:, None]
    bed = music * 0.42 * (1 - 0.45 * talk) + fx * 0.75 * (1 - 0.72 * talk)
    bed = sosfilt(butter(2, 45, "high", fs=SR, output="sos"), bed, axis=0)  # スマホで鳴らない超低音を削る
    mix = voice[:, None] * 1.6 + bed
    fade = np.clip((tl["duration"] - np.arange(n) / SR) / 1.4, 0, 1)[:, None]
    mix = np.tanh(mix * fade * 1.3) * 0.89
    sf.write(d / "mix.wav", mix, SR, subtype="PCM_16")
    for s in tl["scenes"]:  # 声がBGM・効果音より何dB大きいか（8以上が目安）
        seg = [slice(int(x["start"] * SR), int((x["start"] + x["duration"]) * SR)) for x in s["lines"]]
        print(f'  {s["id"]:7}', [round(float(20 * np.log10(np.std(voice[k] * 1.6) / np.std(bed[k].mean(1))))) for k in seg])
    print(f"→ {d}/mix.wav {n / SR:.1f}秒")


if __name__ == "__main__":
    main()
