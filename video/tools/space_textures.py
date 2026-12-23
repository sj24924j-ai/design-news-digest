"""宇宙もの用の画像素材を用意する。月面と天の川はコードで生成、地球は NASA の画像（three-globe 同梱）を使う。

使い方:  .venv/bin/python tools/space_textures.py public/moon
"""

from __future__ import annotations

import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom

ROOT = Path(__file__).resolve().parent.parent
rng = np.random.default_rng(7)


def noise(h: int, w: int, base: int, octaves: int, gain: float = 0.5) -> np.ndarray:
    """横方向がつながるフラクタルノイズ（0〜1）。"""
    out, amp = np.zeros((h, w)), 1.0
    for o in range(octaves):
        n = base * 2**o
        g = rng.random((max(2, n * h // w) + 3, n))
        g = np.concatenate([g, g[:, :3]], axis=1)
        z = zoom(g, (h / (g.shape[0] - 3), w / n), order=3)[:h, :w]
        out += amp * z
        amp *= gain
    return (out - out.min()) / (out.max() - out.min())


def moon(out: Path, w: int = 2048) -> None:
    h = w // 2
    lat = (0.5 - (np.arange(h) + 0.5) / h) * np.pi
    lon = ((np.arange(w) + 0.5) / w) * 2 * np.pi
    lo, la = np.meshgrid(lon, lat)
    p = np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], -1).astype(np.float32)

    height = (noise(h, w, 8, 6) - 0.5) * 0.35
    rays = np.zeros((h, w))
    # クレーター：大きいものほど少ない。球面上の距離で描くので極でも歪まない
    # 実際の月の目立つクレーター（緯度, 経度, 半径rad, 光条の強さ）。u=0.5 が地球を向いた面
    named = [(-43, -11, 0.028, 1.3), (10, -20, 0.030, 0.8), (8, -38, 0.016, 0.6), (-9, 61, 0.045, 0.25), (52, -9, 0.033, 0.0), (24, -47, 0.018, 0.5), (-58, -14, 0.075, 0.0)]
    for i in range(1500 + len(named)):
        r = 0.006 * (1 - rng.random() * 0.985) ** -0.62
        r = min(r, 0.13)
        c = rng.normal(size=3)
        c /= np.linalg.norm(c)
        ray = 0.35 if r > 0.03 and rng.random() < 0.08 else 0.0
        if i >= 1500:
            b, l, r, ray = named[i - 1500]
            b, l = np.radians(b), np.radians(l + 180)
            c = np.array([np.cos(b) * np.cos(l), np.cos(b) * np.sin(l), np.sin(b)])
        d = np.arccos(np.clip(p @ c.astype(np.float32), -1, 1)) / r
        m = d < 2.2
        dm = d[m]
        bowl = np.where(dm < 1, dm**2 - 1, 0) * 0.8
        rim = np.exp(-(((dm - 1.0) / 0.22) ** 2)) * 0.55
        height[m] += (bowl + rim) * min(1, r * 14)
        if ray > 0:  # 若いクレーターの光条
            ang = np.arctan2(p @ np.cross(c, [0.3, 0.5, 0.8]).astype(np.float32), p @ np.cross(c, np.cross(c, [0.3, 0.5, 0.8])).astype(np.float32))
            streak = np.clip(np.sin(ang * 11 + r * 90) * np.sin(ang * 5 + 1), 0, 1) ** 2
            rays += streak * np.exp(-d / (9 if i >= 1500 else 3.2)) * (d > 0.9) * 0.6 * ray + 0.35 * ray * np.exp(-((d / 2.2) ** 2))
    # 月の「海」（緯度, 経度, 半径の度数）。輪郭をノイズで崩す
    seas = [(33, -16, 19), (28, 18, 11), (9, 30, 13), (17, 59, 7.5), (-6, 51, 10), (-15, 35, 6), (-20, -16, 11), (-24, -39, 6.5), (20, -56, 19), (0, -45, 16), (-8, -25, 11), (13, 4, 6), (56, 0, 8), (56, -25, 7), (56, 25, 6)]
    wob = (noise(h, w, 14, 6, 0.62) - 0.5) * 2.4
    maria = np.zeros((h, w))
    for b, l, r in seas:
        b, l, r = np.radians(b), np.radians(l + 180), np.radians(r)
        c = np.array([np.cos(b) * np.cos(l), np.cos(b) * np.sin(l), np.sin(b)], dtype=np.float32)
        d = np.arccos(np.clip(p @ c, -1, 1)) / r + wob
        maria = np.maximum(maria, 1 / (1 + np.exp((d - 1) * 9)))
    maria *= 0.8 + 0.4 * noise(h, w, 12, 5)
    albedo = 0.66 + 0.14 * (noise(h, w, 32, 4) - 0.5) - 0.30 * maria + 0.10 * height + 0.22 * np.clip(rays, 0, 1)
    rgb = np.stack([albedo * 1.0, albedo * 0.985, albedo * 0.95], -1)
    Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).save(out / "moon_color.jpg", quality=93)
    hh = (height - np.percentile(height, 0.2)) / (np.percentile(height, 99.8) - np.percentile(height, 0.2))
    Image.fromarray((np.clip(hh, 0, 1) * 255).astype(np.uint8)).save(out / "moon_bump.jpg", quality=95)

    # 地上から見た満月（正面の円盤）
    n = 900
    yy, xx = np.mgrid[0:n, 0:n]
    X, Y = (xx + 0.5) / n * 2 - 1, 1 - (yy + 0.5) / n * 2
    r2 = X**2 + Y**2
    Z = np.sqrt(np.clip(1 - r2, 0, 1))
    u = ((np.arctan2(X, Z) / (2 * np.pi) + 0.5) * w).astype(int) % w
    v = np.clip(((0.5 - np.arcsin(np.clip(Y, -1, 1)) / np.pi) * h).astype(int), 0, h - 1)
    disc = np.clip(rgb[v, u] * 1.42 - 0.10, 0, 1) * (0.72 + 0.28 * Z[..., None])
    alpha = np.clip((1 - np.sqrt(r2)) * n / 4, 0, 1)
    rgba = np.concatenate([disc, alpha[..., None]], -1)
    Image.fromarray((np.clip(rgba, 0, 1) * 255).astype(np.uint8)).save(out / "moon_disc.png")


def stars(h: int, w: int, n: int, power: float, density: np.ndarray | None = None) -> np.ndarray:
    img = np.zeros((h, w, 3))
    ys, xs = rng.integers(0, h, n), rng.integers(0, w, n)
    if density is not None:
        keep = rng.random(n) < density[ys, xs]
        ys, xs = ys[keep], xs[keep]
    mag = rng.random(len(ys)) ** power
    tint = rng.choice([[1, 0.86, 0.72], [0.78, 0.87, 1], [1, 1, 1]], len(ys))
    np.add.at(img, (ys, xs), tint * mag[:, None])
    big = np.zeros_like(img)
    b = mag > 0.75
    big[ys[b], xs[b]] = tint[b] * mag[b, None]
    return img * 1.1 + gaussian_filter(big, (1.3, 1.3, 0)) * 7 + gaussian_filter(big, (5, 5, 0)) * 16


def milkyway(out: Path, w: int = 1300, h: int = 2100) -> None:
    y, x = np.mgrid[0:h, 0:w]
    u = (x - w * 0.52) * np.cos(0.42) + (y - h * 0.38) * np.sin(0.42) * -1  # 帯を横切る方向
    v = (x - w * 0.52) * np.sin(0.42) + (y - h * 0.38) * np.cos(0.42)
    warp = (noise(h, w, 4, 5) - 0.5) * 260
    band = np.exp(-(((u + warp * 0.5) / 210) ** 2)) * np.exp(-((v / 1150) ** 2))
    core = np.exp(-(((u + warp * 0.3) / 120) ** 2) - (((v - 160) / 380) ** 2))
    dust = np.clip((noise(h, w, 7, 6, 0.6) - 0.47) * 4.2, 0, 1) * np.exp(-(((u + warp * 0.9) / 95) ** 2))
    cloud = 0.55 + 0.9 * noise(h, w, 10, 6, 0.6)
    glow = band * cloud * (1 - 0.86 * dust)
    img = np.zeros((h, w, 3))
    img += glow[..., None] * np.array([0.40, 0.44, 0.62])
    img += (core * cloud * (1 - 0.9 * dust))[..., None] * np.array([0.72, 0.50, 0.36])
    img += (band * np.clip(noise(h, w, 9, 4) - 0.66, 0, 1) * 1.6)[..., None] * np.array([0.8, 0.25, 0.45])
    img += np.array([0.012, 0.018, 0.045])
    img += stars(h, w, 26000, 9, np.clip(0.22 + band * 1.2, 0, 1)) + stars(h, w, 60000, 20, np.clip(band * (1 - 0.8 * dust), 0, 1)) * 0.8
    img = 1 - np.exp(-img * 1.5)
    Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save(out / "milkyway.jpg", quality=92)
    few = stars(h, w, 420, 3) * 0.8  # 月明かりがあるときの星（明るいものだけ）
    Image.fromarray((np.clip(few, 0, 1) * 255).astype(np.uint8)).save(out / "stars_few.png")


def main() -> None:
    out = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "public/moon")
    out.mkdir(parents=True, exist_ok=True)
    src = ROOT / "node_modules/three-globe/example"
    for name in ("img/earth-blue-marble.jpg", "img/earth-night.jpg", "img/earth-topology.png", "img/earth-water.png", "clouds/clouds.png"):
        shutil.copy(src / name, out / Path(name).name)
    moon(out)
    milkyway(out)
    print(f"→ {out}")


if __name__ == "__main__":
    main()
