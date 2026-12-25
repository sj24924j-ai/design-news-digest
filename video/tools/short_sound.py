"""「もしも」ショート用：台本(timeline.json)の指示どおりにBGMと効果音を作り、声と混ぜて mix.wav にする。

場面の chord（和音, MIDI番号）/ pulse（鼓動の間隔秒）/ melody（鈴の旋律）/ amb（[環境音, 音量]）と、
行の sfx（[[効果音, 行頭からのずれ秒, 音量], …]）を読む。声が小さく埋もれる行は、自動でまわりの音を下げる。

使い方:  .venv/bin/python tools/short_sound.py public/spin
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from moon_sound import SR, bell, boom, env, filt, noise, riser, rng, tt, whoosh
from scipy.signal import butter, resample_poly, sosfilt

VOICE_OVER_BED_DB = 9  # 声がまわりの音より最低これだけ大きいようにする


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def scatter(d, count, make):
    out = np.zeros(int((d + 0.5) * SR))
    for _ in range(count):
        x = make()
        i = int(rng.random() * d * SR)
        out[i : i + len(x)] += x[: len(out) - i]
    return out


def bubble():
    d = 0.05 + rng.random() * 0.07
    t = tt(d)
    f = 400 + rng.random() * 900
    return np.sin(2 * np.pi * (f * t + f * 4 * t**2)) * np.sin(np.pi * t / d)


def chirp():
    d = 0.07 + rng.random() * 0.1
    t = tt(d)
    f = 2600 + rng.random() * 2200
    x = np.sin(2 * np.pi * (f * t + (rng.random() - 0.4) * 6000 * t**2)) * np.sin(np.pi * t / d) ** 2
    return np.tile(np.pad(x, (0, int(0.04 * SR))), rng.integers(1, 4))


def snap():
    d = 0.03 + rng.random() * 0.12
    return filt(noise(d), "band", [600 + rng.random() * 1500, 5000]) * np.exp(-tt(d) * 40)


def glide(f0, f1, d, k=2.0):
    t = tt(d)
    f = f1 + (f0 - f1) * np.exp(-t * k)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def tick(f=2100.0):
    return (np.sin(2 * np.pi * f * tt(0.05)) + noise(0.05) * 0.3) * np.exp(-tt(0.05) * 110)


def slowing(times):
    """times 秒の位置で鳴る時計の音。"""
    out = np.zeros(int((times[-1] + 0.2) * SR))
    for i, a in enumerate(times):
        x = tick(2100 if i % 2 else 1700)
        out[int(a * SR) : int(a * SR) + len(x)] += x
    return out


def fx_wind(d=3.4):
    x = filt(noise(d), "band", [350, 1500])
    t = np.arange(len(x)) / SR
    return x * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t)) * env(len(x), 0.35, 1.4)


def fx_waves(d=3.6):
    x = filt(noise(d), "band", [150, 2400])
    return x * env(len(x), 0.8, 2.2)


FX = {
    "boom": boom,
    "whoosh": whoosh,
    "wind": fx_wind,
    "waves": fx_waves,
    "rumble": lambda: filt(noise(3.2), "band", [45, 260]) * env(int(3.2 * SR), 0.4, 1.6) * 2.4,
    "skid": lambda: filt(np.sign(glide(950, 240, 1.1, 2.4)) * 0.5 + noise(1.1) * 0.6, "band", [500, 3800]) * env(int(1.1 * SR), 0.03, 0.8),
    "power": lambda: (np.sign(glide(420, 45, 1.2, 4.0)) * 0.4 + glide(420, 45, 1.2, 4.0)) * env(int(1.2 * SR), 0.01, 0.9) * 0.6,
    "fire": lambda: scatter(2.6, 90, snap) * 0.8 + np.pad(filt(noise(2.6), "low", 500) * env(int(2.6 * SR), 0.3, 1.0), (0, int(0.5 * SR)))[: int(3.1 * SR)] * 0.6,
    "crack": lambda: scatter(0.5, 14, snap) * 1.4,
    "ice": lambda: scatter(0.7, 9, lambda: snap() * 1.2 + 0) + np.pad(glide(2400, 500, 0.5, 9) * np.exp(-tt(0.5) * 9) * 0.35, (0, int(0.7 * SR))),
    "bubbles": lambda: scatter(2.8, 60, bubble),
    "birds": lambda: scatter(2.6, 12, chirp),
    "dust": lambda: filt(noise(2.4), "high", 3500) * np.exp(-tt(2.4) * 2.2),
    "ding": lambda: bell(1318),
    "bells": lambda: sum(np.pad(bell(hz(m)), (int(i * 0.1 * SR), int((3 - i) * 0.1 * SR))) for i, m in enumerate([72, 76, 79, 84])),
    "warp": lambda: (glide(70, 210, 2.2, 0.7) + 0.6 * glide(74, 223, 2.2, 0.7)) * env(int(2.2 * SR), 0.6, 1.1) * (1 + 0.4 * np.sin(2 * np.pi * 6 * tt(2.2))) * 0.6,
    "stretch": lambda: filt(np.sign(glide(120, 900, 2.6, 0.5)) * 0.4 + glide(120, 900, 2.6, 0.5), "low", 2200) * env(int(2.6 * SR), 0.3, 0.6) * 0.6,
    "drain": lambda: filt(noise(2.4), "band", [200, 1800]) * env(int(2.4 * SR), 0.1, 1.6) + scatter(1.9, 30, bubble) * 0.4,
    "slowclock": lambda: slowing(np.cumsum(0.16 * 1.32 ** np.arange(9))),
    "tickfast": lambda: slowing(np.arange(18) * 0.09),
    "alarm": lambda: np.concatenate([np.sin(2 * np.pi * 1950 * tt(0.07)) * env(int(0.07 * SR), 0.005, 0.02), np.zeros(int(0.05 * SR))] * 5),
    "pop": lambda: glide(1500, 260, 0.12, 30) * np.exp(-tt(0.12) * 26) + filt(noise(0.12), "band", [900, 5000]) * np.exp(-tt(0.12) * 60) * 0.5,
    "drip": lambda: glide(420, 1500, 0.16, 12) * np.exp(-tt(0.16) * 18),
    "beep": lambda: np.concatenate([np.sin(2 * np.pi * 1200 * tt(0.12)) * env(int(0.12 * SR), 0.01, 0.03), np.zeros(int(0.1 * SR)), np.sin(2 * np.pi * 1600 * tt(0.16)) * env(int(0.16 * SR), 0.01, 0.05)]),
    "shrink": lambda: glide(320, 2300, 0.8, 2.2) * env(int(0.8 * SR), 0.03, 0.35) * 0.7,
    "roar": lambda: filt(np.sign(np.sin(2 * np.pi * np.cumsum(72 + 46 * np.sin(np.pi * tt(1.9) / 1.9) + 9 * np.sin(2 * np.pi * 23 * tt(1.9))) / SR)) * 0.6 + noise(1.9) * 0.5, "band", [90, 1300]) * env(int(1.9 * SR), 0.18, 0.9),
    "howl": lambda: (lambda t: np.sin(2 * np.pi * np.cumsum(330 + 210 * np.sin(np.pi * np.clip(t / 2.4, 0, 1)) ** 0.6 + 5 * np.sin(2 * np.pi * 5 * t)) / SR) * env(len(t), 0.4, 1.0))(tt(2.8)),
    # お寺の鐘・火事を知らせる半鐘・拍子木
    "temple": lambda: sum(np.sin(2 * np.pi * 98 * m * tt(4.5)) * np.exp(-tt(4.5) * d) * g for m, d, g in [(1, 0.7, 1), (1.012, 0.7, 0.7), (2.02, 1.1, 0.6), (2.74, 1.6, 0.4), (4.1, 3.0, 0.25)]) * env(int(4.5 * SR), 0.004, 0.8) * 0.5,
    "hansho": lambda: sum(np.pad(sum(np.sin(2 * np.pi * 780 * m * tt(0.7)) * np.exp(-tt(0.7) * d) for m, d in [(1, 5), (2.32, 8), (3.7, 14)]) * 0.35, (int(i * 0.22 * SR), int((5 - i) * 0.22 * SR))) for i in range(6)),
    "clap": lambda: sum(np.pad((np.sin(2 * np.pi * 1650 * tt(0.12)) + 0.6 * np.sin(2 * np.pi * 2900 * tt(0.12))) * np.exp(-tt(0.12) * 55), (int(i * 0.32 * SR), int((1 - i) * 0.32 * SR))) for i in range(2)) * 0.7,
}


def ambience(kind, d):
    n = int(d * SR)
    t = np.arange(n) / SR
    if kind == "crickets":
        x = np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 26 * t) > 0) * (np.sin(2 * np.pi * 0.9 * t) > 0.2)
    elif kind == "birds":
        x = scatter(d, int(d * 3), chirp)[:n]
    elif kind == "tick":
        x = np.resize(np.pad(slowing(np.array([0, 0.5])), (0, SR))[:SR], n)
    elif kind == "rain":
        x = filt(noise(d + 0.01), "band", [900, 7000])[:n]
    else:
        x = filt(noise(d + 0.01), "band", [300, 1100])[:n] * (0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t))
    return x * env(n, 0.7, 0.7)


def main() -> None:
    d = Path(sys.argv[1])
    tl = json.loads((d / "timeline.json").read_text(encoding="utf-8"))
    total = tl["duration"]
    n = int(total * SR)
    scenes = tl["scenes"]
    fx, music = np.zeros((n, 2)), np.zeros((n, 2))

    def put(bus, x, at, gain, pan=0.0):
        i = int(at * SR)
        x = x[max(0, -i) :]
        i = max(0, i)
        x = x[: max(0, n - i)] * gain
        bus[i : i + len(x), 0] += x * min(1, 1 - pan)
        bus[i : i + len(x), 1] += x * min(1, 1 + pan)

    for si, s in enumerate(scenes):
        a, b = max(0.0, s["start"] - 0.6), min(total, s["end"] + 0.6)
        t = tt(b - a)
        # prog があれば和音を順に替える（長い動画で同じ響きが続かないように）。無ければ chord を鳴らし続ける
        chords = s.get("prog") or [s["chord"]]
        count = max(1, round((b - a) / 5.6)) if len(chords) > 1 else 1
        step = (b - a) / count
        for ci in range(count):
            t = tt(step + (1.0 if count > 1 else 0.0))
            for k, m in enumerate(chords[ci % len(chords)]):
                for side in (-1, 1):
                    f = hz(m) * (1 + side * 0.0025)
                    x = sum(np.sin(2 * np.pi * f * h * t + h * k) / h**1.7 for h in range(1, 7))
                    x *= env(len(t), 1.0, 1.0) * (1 + 0.25 * np.sin(2 * np.pi * (0.11 + 0.03 * k) * t + k))
                    put(music, x, a + ci * step, 0.05 if k else 0.09, side * 0.7)
            if s.get("arp"):  # 和音の音を1つずつ、鈴で静かにたどる
                notes = chords[ci % len(chords)][1:]
                for j in range(int(step / s["arp"])):
                    put(music, bell(hz(notes[j % len(notes)] + 12)), a + ci * step + j * s["arp"], 0.045, (-1) ** j * 0.5)
        if s.get("pulse"):
            q = s["start"]
            while q < s["end"] - 0.4:
                th = tt(0.5)
                hit = np.sin(2 * np.pi * np.cumsum(42 + 50 * np.exp(-th * 30)) / SR) * np.exp(-th * 9)
                put(music, hit, q, 0.34)
                put(music, hit, q + 0.26, 0.2)
                q += s["pulse"]
        if s.get("melody"):
            q, i = s["start"] + 0.9, 0
            while q < s["end"] - 0.8:
                put(music, bell(hz([72, 76, 79, 84, 79, 76, 83, 79][i % 8])), q, 0.07, (-1) ** i * 0.4)
                q, i = q + 1.3, i + 1
        if s.get("amb"):
            put(fx, ambience(s["amb"][0], s["end"] - s["start"]), s["start"], s["amb"][1])
        if si:
            put(fx, whoosh(), s["start"] - 0.75, 0.42)
            put(fx, boom(1.6), s["start"] - 0.3, 0.25)
        for l in s["lines"]:
            for name, off, gain in l.get("sfx", []):
                put(fx, FX[name](), l["start"] + off, gain, rng.random() * 0.5 - 0.25)
    first = next(l["start"] for l in scenes[0]["lines"] if l.get("cue"))
    put(fx, riser(first), 0.0, 0.25)

    voice, vsr = sf.read(d / "narration.wav")
    voice = resample_poly(voice, SR, vsr)[:n]
    voice = filt(np.pad(voice, (0, n - len(voice))), "high", 70) * 1.6
    bed = sosfilt(butter(2, 45, "high", fs=SR, output="sos"), music * 0.42 + fx * 0.75, axis=0)
    # 行ごとに、声が十分大きく聞こえるところまで下げる
    gain = np.ones(n)
    for l in (l for s in scenes for l in s["lines"]):
        i, j = int(l["start"] * SR), int((l["start"] + l["duration"]) * SR)
        gap = 20 * np.log10(np.std(voice[i:j]) / (np.std(bed[i:j].mean(1)) + 1e-9))
        w = slice(max(0, i - int(0.13 * SR)), j + int(0.13 * SR))
        gain[w] = np.minimum(gain[w], 10 ** (min(-4.0, gap - VOICE_OVER_BED_DB) / 20))
    k = int(0.12 * SR)
    c = np.cumsum(np.pad(gain, (k, k), mode="edge"))
    gain = (c[2 * k :] - c[: -2 * k]) / (2 * k)
    bed *= gain[:, None]
    mix = voice[:, None] + bed
    fade = np.clip((total - np.arange(n) / SR) / 1.4, 0, 1)[:, None]
    mix = np.tanh(mix * fade * 1.3) * 0.89
    sf.write(d / "mix.wav", mix, SR, subtype="PCM_16")
    worst = min(20 * np.log10(np.std(voice[int(l["start"] * SR) : int((l["start"] + l["duration"]) * SR)]) / np.std(bed[int(l["start"] * SR) : int((l["start"] + l["duration"]) * SR)].mean(1))) for s in scenes for l in s["lines"])
    print(f"→ {d}/mix.wav {total:.1f}秒 / 声とまわりの音の差 最小 {worst:.1f}dB")


if __name__ == "__main__":
    main()
