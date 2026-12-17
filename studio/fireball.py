import math
import os
from pathlib import Path

import numpy as np
from numba import njit, prange
from PIL import Image, ImageFilter

WIDTH, HEIGHT = 320, 384
FIELD = np.random.default_rng(506).uniform(-1, 1, (64, 64, 64)).astype(np.float32)


@njit(inline="always")
def fade(x):
    return x * x * (3 - 2 * x)


@njit(inline="always")
def saturate(x):
    return min(1.0, max(0.0, x))


@njit
def noise(x, y, z):
    i, j, k = math.floor(x), math.floor(y), math.floor(z)
    u, v, w = fade(x - i), fade(y - j), fade(z - k)
    i, j, k = i & 63, j & 63, k & 63
    a, b, c = (i + 1) & 63, (j + 1) & 63, (k + 1) & 63
    return (1 - w) * (
        (1 - v) * ((1 - u) * FIELD[k, j, i] + u * FIELD[k, j, a])
        + v * ((1 - u) * FIELD[k, b, i] + u * FIELD[k, b, a])
    ) + w * (
        (1 - v) * ((1 - u) * FIELD[c, j, i] + u * FIELD[c, j, a])
        + v * ((1 - u) * FIELD[c, b, i] + u * FIELD[c, b, a])
    )


@njit
def billow(x, y, z):
    n, weight = 0.0, 0.6
    for i in range(5):
        sample = noise(x, y, z)
        n += weight * (0.36 - abs(sample))
        x, y, z = 1.84 * y + 0.92 * z + 7, 2.05 * x, 1.84 * z - 0.92 * y
        weight *= 0.51
    return n


@njit
def ray(x, y, t, size, rise, drift):
    dx = (x - drift) / size
    dy = (y - rise) / size
    if dx * dx + dy * dy > 2.7:
        return 0.0, 0.0, 0.0, 0.0
    r, g, b, alpha = 0.0, 0.0, 0.0, 0.0
    roll = math.log1p(3 * t)
    for step in range(96):
        dz = 1.4 - step * 0.03
        radius = math.sqrt(dx * dx + dz * dz)
        if radius > 1.42:
            continue
        curl = dy + 0.74 * radius
        ring = math.sqrt((radius - 0.49) ** 2 + (dy - 0.15) ** 2)
        d = min(ring - 0.48, math.sqrt(radius**2 + (dy + 0.21) ** 2 * 0.76) - 0.81)
        if d > 0.43:
            continue
        u = dx * (2.6 + 0.47 * math.sin(roll * 3 + curl * 4))
        v = dy * 2.48 - 1.32 * roll + 0.62 * radius
        w = dz * 2.6 + 0.29 * roll
        warp = noise(u * 0.94, v * 0.89 + 5, w)
        f = billow(u + warp * 0.58, v + warp * 0.39, w + warp * 0.41)
        surface = 1.16 * f + 0.17 * warp - d - 0.08
        if surface <= 0:
            continue
        optical = saturate(surface * 3.8) * 0.43
        amount = (1 - alpha) * optical
        heat = saturate(
            0.97
            + 0.28 * math.exp(-t * 20)
            - t * 0.91
            - dy * 0.26
            - radius * 0.21
            + 0.54 * warp
            + 0.95 * f
            + surface * 0.61
        )
        light = saturate(0.34 + dy * 0.36 - dx * 0.21 + dz * 0.11 + f * 0.94 + warp * 0.11)
        rim = saturate(-dy * 0.7 + 0.08) * saturate(1.52 - t * 0.74)
        r += amount * (19 + light * 71 + rim * 103 + 336 * saturate(heat * 1.86) ** 3)
        g += amount * (19 + light * 68 + rim * 27 + 286 * heat**2.7)
        b += amount * (30 + light * 72 + rim * 7 + 195 * heat**7)
        alpha += amount
        if alpha > 0.994:
            break
    if alpha < 0.005:
        return 0.0, 0.0, 0.0, 0.0
    return min(255.0, r / alpha), min(255.0, g / alpha), min(255.0, b / alpha), alpha


@njit(parallel=True)
def frame(t):
    data = np.zeros((HEIGHT, WIDTH, 4), dtype=np.uint8)
    size = 10 + 51 * (1 - math.exp(-8 * t)) + 5 * t
    rise = size * 0.61 + 34 * t
    drift = t * (5 + 1.5 * t)
    for j in prange(HEIGHT):
        y = (315 - j) * 0.74
        for i in range(WIDTH):
            x = (i - 160) * 0.74
            r, g, b, a = ray(x, y, t, size, rise, drift)
            a *= fade(saturate((3.0 - t) * 0.87)) * fade(saturate((y + 46 - 0.01 * x * x) / 37))
            a *= saturate(min(i, WIDTH - 1 - i, j) * 0.045)
            data[j, i, 0] = r
            data[j, i, 1] = g
            data[j, i, 2] = b
            data[j, i, 3] = a * 255
    return data


def bake():
    atlas = Image.new("RGBA", (8 * WIDTH, 8 * HEIGHT))
    for i in range(64):
        t = 1.6 * (i / 64) + 1.4 * (i / 64) ** 2
        pixels = frame(t)
        hot = pixels[:, :, 1].astype(float) * pixels[:, :, 3] / 255
        bloom = Image.fromarray(np.uint8(np.maximum(0, hot - 80))).filter(ImageFilter.GaussianBlur(6))
        rgb = pixels[:, :, :3] + np.asarray(bloom)[:, :, None] * [0.97, 0.34, 0.12]
        pixels[:, :, :3] = np.uint8(np.minimum(255, rgb))
        atlas.paste(Image.fromarray(pixels), (i % 8 * WIDTH, i // 8 * HEIGHT))
    output = Path(os.getenv("OUTPUT", Path(__file__).resolve().parent.parent / "city"))
    atlas.save(output / "fireball.webp", quality=91, method=6, alpha_quality=87)


if __name__ == "__main__":
    bake()
