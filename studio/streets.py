import sys
import random
from math import cos, sin, pi
from forge import (
    BRANDS,
    box,
    cyl,
    glow,
    lathe,
    light,
    loft,
    mesh,
    metal,
    moon,
    oval,
    pack,
    realize,
    rect,
    render,
    reset,
    rod,
    tube,
)
from venues import INK, ONYX, OAK, GILT, GOLD, SMOKE, LEAD, band, window_wall, awning, tank

STONE = "768099"
IRON = metal("252c40", 0.48, 0.35)
IVORY = "f7deb1"
COPPER = metal("bc6d44", 0.48, 0.4)
TREE = ["17584e", "2f8160", "307958", "3a906f", "125956", "477d5d"]


def palma(x, y, h, lean):
    def trunk(t):
        return x + lean * t * t, y - 3 * sin(t * pi), 3 + t * h

    for i in range(12):
        a = i / 12
        b = (i + 1) / 12
        r = 2.35 - 0.8 * a
        loft(
            [rect(*trunk(a), 2 * r, 2 * r, r * 0.83), rect(*trunk(b), r * 1.7, r * 1.7, r * 0.79)],
            "935734" if i % 2 else "714531",
            0.16,
        )
    x, y, z = trunk(1)
    for i in range(12):
        angle = i * 2.4
        length = random.uniform(0.34, 0.5) * h
        tip = 1 - i / 9
        u, v = cos(angle), sin(angle)

        def leaf(t, lateral, drop):
            return (
                x + length * t * u - v * lateral,
                y + length * t * v + u * lateral,
                z + length * (0.53 * sin(t * 2.6) + t * (tip - 0.87)) - drop,
            )

        color = TREE[i % 6]
        for k in range(8):
            a = k / 8
            b = (k + 1) / 8
            rod(leaf(a, 0, 0), leaf(b, 0, 0), 0.37, "4b9063", 6)
            for s in [-1, 1]:
                r = length * (0.055 + 0.107 * sin(b * pi))
                points = [
                    leaf(a, 0, 0),
                    leaf(b, 0, 0),
                    leaf(b + 0.051, r * 0.8 * s, 2.86),
                    leaf(a + 0.044, r * s, 2.4),
                ]
                mesh(color, points, [(0, 1, 2), (0, 2, 3)])
    for k in [-1, 1]:
        oval(x + 2 * k, y + 1, z - 2, 2, 2, 2.2, OAK)


def shrub(x, y, z, size):
    for k in range(8):
        a = 2 * pi * k / 7
        s = random.uniform(0.36, 0.63) * size
        oval(
            x + cos(a) * size * 0.57, y + sin(a) * size * 0.57, z + s * 0.52, s, s * 0.86, s, TREE[k % 6], 10
        )
    oval(x, y, z + size * 0.77, size * 0.72, size * 0.68, size * 0.75, TREE[1], 11)


def lamp(x, y, h=35):
    z = h + 3
    lathe(
        x,
        y,
        3,
        [(0, 3.45), (1, 3.6), (1.95, 2.5), (8, 1.84), (10, 1.08), (h - 1, 0.81), (h, 2)],
        IRON,
        18,
        0.13,
    )
    for t in [6, 13, z - 4]:
        cyl(x, y, t, 1.76, 1.1, GILT, 0.13, 16)
    lathe(x, y, z, [(0, 1.44), (1, 3.5), (2, 3.2), (3, 2.65)], GILT, 8, 0.12)
    lathe(x, y, z, [(2, 2.4), (9, 3.62)], glow("ffca65", 9), 6)
    for a in range(6):
        u, v = cos(a * pi / 3), sin(a * pi / 3)
        rod((x + 2.4 * u, y + 2.4 * v, z + 1), (x + 3.62 * u, y + 3.62 * v, z + 9), 0.22, IRON)
    lathe(x, y, z, [(9, 4.55), (10, 4.55), (13, 0.87)], IRON, 6, 0.2)
    oval(x, y, z + 13, 1, 1, 1.5, GILT)
    light((x, y, z - 5), "ffac4b", 295, 6.2)


def mobster(x, y, coat, hatband, s=1):
    def obj(a, b, z, w, d, h, m):
        oval(x + s * a, y + s * b, 3 + s * z, w * s, d * s, h * s, m)

    def link(a, b, r, m):
        rod((x + s * a[0], y + s * a[1], 3 + s * a[2]), (x + s * b[0], y + s * b[1], 3 + s * b[2]), s * r, m)

    for n in [-1, 1]:
        obj(1.4 * n + 0.72, 0.7, 0.85, 1.4, 1.9, 0.84, ONYX)
        link((1.45 * n, 0, 1.1), (n, 0, 6.3), 1.06, coat)
        link((n * 2.8, 0, 11), (n * 3.3, 1.3, 7.7), 1.08, coat)
        obj(n * 3.22, 1.33, 7.2, 0.85, 0.8, 1, "ba7049")
    lathe(
        x,
        y,
        3,
        [(4.4 * s, 3.7 * s), (8 * s, 2.6 * s), (11 * s, 3 * s), (12 * s, 2.2 * s)],
        coat,
        16,
        0.26,
        aspect=0.73,
    )
    obj(0, 1.61, 10.6, 1.35, 0.6, 2.31, IVORY)
    link((0, 2.1, 11.4), (0, 2.1, 8.71), 0.38, hatband)
    obj(0, 0, 14.7, 3.34, 3.19, 3.74, "d3895e")
    obj(0.27, 2.92, 14, 0.85, 0.84, 0.64, "bc7352")
    obj(0, 0, 16.5, 4.58, 4.04, 0.69, coat)
    obj(0, 0, 18.4, 3.5, 3.1, 2.53, coat)
    cyl(x, y, 3 + 16.9 * s, 3.48 * s, 1.18 * s, hatband, 0.12, 24, aspect=0.9)
    for n in [-1, 1]:
        obj(n * 1.12, 2.79, 15, 0.71, 0.41, 0.56, INK)
        obj(n * 1.01, 2.24, 8, 0.27, 0.2, 0.28, GILT)
    link((1.42, 2.56, 13.42), (3.3, 4.66, 13.72), 0.32, OAK)
    obj(3.32, 4.66, 13.75, 0.34, 0.34, 0.32, GOLD)


def fountain(x, y):
    water = metal("1e9fbc", 0.22, 0.17)
    for h, r, m in [(3, 22, LEAD), (4, 20, STONE), (6, 18.5, water)]:
        cyl(x, y, h, r, 2.1, m, 0.66, 40)
    for i in range(12):
        a = pi * i / 6
        u, v = cos(a), sin(a)
        cyl(x + 19 * u, y + 19 * v, 6, 1.34, 1.66, glow("63f2ee", 2), 0.38, 12)
        if i % 2:
            tube(
                [(x + u * 14 * t / 8, y + v * 14 * t / 8, 16 + 10 * sin(t * pi / 8) - t) for t in range(9)],
                0.45,
                glow("80dcff", 1.98),
                6,
            )
    lathe(x, y, 7, [(0, 6), (2, 5), (5, 2), (7, 2), (9, 9), (11, 9)], GILT, 24, 0.37)
    cyl(x, y, 18, 8.4, 0.74, water, 0.36)
    lathe(x, y, 18, [(0, 2.7), (4, 1.4), (6, 4), (7, 4)], GILT, 20, 0.26)
    oval(x, y, 26, 2.8, 2.8, 2.8, glow("80ecff", 2.1))
    light((x, y, 17), "48faff", 100, 4)


def bench(x, y, side=0):
    for i in [-1, 1]:
        box(x + 9 * i, y, 3, 1.6, 7.8, 4.6, IRON, 0.34)
        box(x + 9 * i, y - 3, 6, 1.5, 1.5, 8, IRON, 0.25)
    for i in range(3):
        box(x, y - 2.4 + i * 2.45, 7, 24, 2.16, 0.86, "a95a35", 0.21)
        box(x, y - 3.3, 8.8 + i * 2.2, 24, 1.17, 1.94, "ba7145", 0.2)


def filler(x, y, idx):
    colors = ["625f72", "98675e", "5e7d93", "865e6c", "a48678"]
    wall = colors[idx % len(colors)]
    col = ["a93739", "416a8d", "48937c", "a97854"][idx % 4]
    box(x, y, 3, 52, 47, 2.35, STONE, 0.52, 4)
    h = (2 + idx % 2) * 13
    window_wall(x, y, 5, 48, 43, 2 + idx % 2, 13, 10, wall, ONYX, 1)
    band(x, y, h + 6, 51, 46, LEAD, 4, 2)
    band(x, y, h + 8, 47, 42, SMOKE, 3, 1)
    awning(x, y + 22, 18, 40, col)
    if idx % 3 == 0:
        tank(x, y - 4, h + 9, 9.7)
    else:
        for i in [-1, 1]:
            box(x + 9 * i, y - 4, h + 9, 13, 15, 6, STONE, 0.65)
            cyl(x + 9 * i, y - 4, h + 15, 5, 0.43, INK)
            for j in range(-2, 3):
                box(x + 9 * i, y - 4 + j * 1.55, h + 15.53, 8, 0.7, 0.44, LEAD, 0.12)
    light((x, y + 26, 11), "ff9e45", 14, 2.6)


def yard(index):
    reset()
    random.seed(index + 231)
    moon(3.85)
    band(0, 0, -3, 264, 264, INK, 18, 3)
    band(0, 0, 0, 260, 260, STONE, 17, 3)
    band(0, 0, 2.93, 253, 253, "515c73", 14, 0.34)
    band(0, 0, 3.12, 215, 215, "48516a", 12, 0.27)
    for k in range(-6, 7):
        for side in [-1, 1]:
            box(k * 18, side * 118, 3.22, 0.52, 17, 0.13, "293149")
            box(side * 118, k * 18, 3.22, 17, 0.52, 0.13, "293149")
    box(0, 0, 3.5, 111, 94, 85, SMOKE, 1.1, 5, hidden=True)
    for a in [-1, 1]:
        for b in [-1, 1]:
            x, y = a * 105, b * 105
            if a == b == 1:
                continue
            if a == b == -1:
                for j in range(3):
                    shrub(x + 15 + j * 28, y + 15, 3.3, 12)
                palma(-91, -75, 55, 8)
                continue
            if (index % 4 == 1 and a == 1) or (index % 4 == 2 and a == -1) or index % 4 == 3:
                filler(a * 77, b * 79, index + a)
            else:
                band(a * 76, b * 75, 3.3, 55, 57, SMOKE, 8, 3)
                band(a * 76, b * 75, 6.3, 51, 53, "294b4b", 7, 0.6)
                for n in range(4):
                    shrub(
                        a * 76 - 14 + (n % 2) * 28, b * 75 - 14 + (n // 2) * 28, 7, 10 + 3 * random.random()
                    )
                palma(a * 76, b * 75, 60 + random.uniform(-6, 6), 7 * a)
        lamp(114 * a, -41 * a, 30)
        lamp(-60 * a, 114 * a, 30)
    if index % 2 == 0:
        fountain(82, 81)
    else:
        band(77, 80, 3.3, 47, 41, SMOKE, 9, 2)
        for n in [-1, 1]:
            shrub(77 + 11 * n, 79, 5.3, 10)
        palma(76, 80, 48, 7)
    for x, y in [(20, 90), (90, 9)]:
        band(x, y, 3.34, 32, 15, ONYX, 4, 2)
        for n in [-1, 0, 1]:
            shrub(x + 9 * n, y, 5, 5.4)
    palma(-46, 86, 51, -6)
    palma(86, -27, 47, 4)
    bench(45, 99)
    lamp(104, 100, 30)
    for x in [-23, 23]:
        mobster(x, 70, "252339", BRANDS[index], 1.08)
    light((0, 62, 16), "ff953b", 80, 4)
    light((65, 0, 20), BRANDS[index], 95, 8)
    realize()
    im = render("yard-" + str(index), 544, 384, 2.5, 36, bloom=0.33)
    pack(im, "yard-" + str(index), 89)


if __name__ == "__main__":
    for i in sys.argv[1:] or range(1, len(BRANDS)):
        yard(int(i))
