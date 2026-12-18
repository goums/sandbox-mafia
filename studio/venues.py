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
    livery,
    loft,
    metal,
    moon,
    oval,
    pack,
    realize,
    rect,
    render,
    reset,
    rod,
    tint,
    tube,
)

INK = "121728"
ONYX = metal("1e2440", 0.24, 0.39)
OAK = "813c29"
GILT = metal("f4b04a", 0.62, 0.26)
GOLD = glow("ffaf3e", 3.8)
PEARL = glow("ffe4a1", 5)
MARBLE = "ddd0ba"
SMOKE = metal("364663", 0.38, 0.32)
LEAD = metal("546483", 0.45, 0.34)
BRICK = "9a4a3b"
NAMES = [
    "PIER 9",
    "VELVET",
    "BRICK CO",
    "HOTEL",
    "CASINO",
    "BUREAU",
    "JAZZ",
    "PALMS",
    "CINEMA",
    "GARDEN",
    "MOON",
    "DEPOT",
    "BISTRO",
    "RACING",
    "BANK",
    "RELAY",
]

LETTERS = {
    "A": "060310304346 0444",
    "B": "06003041423303 3344453606",
    "C": "401001051646",
    "D": "06003041453606",
    "E": "40000646 0333",
    "F": "400006 0333",
    "G": "4010010516464323",
    "H": "0006 4046 0343",
    "I": "0040 2026 0646",
    "J": "004045360605",
    "K": "0006 400346",
    "L": "000646",
    "M": "0600234046",
    "N": "06004640",
    "O": "103041453616050110",
    "P": "06003041423303",
    "Q": "103041453616050110 2446",
    "R": "06003041423303 2346",
    "S": "40100102133344453606",
    "T": "0040 2026",
    "U": "000516364540",
    "V": "002640",
    "W": "0016233640",
    "X": "0046 0640",
    "Y": "002340 2326",
    "Z": "00400646",
    "9": "164541301001021343",
}


def text(word, x, y, z, w, h, mat, side=0, weight=0.076):
    advance = w / (len(word) * 6 - 2)
    for j, letter in enumerate(word):
        for seg in LETTERS.get(letter, "").split():
            xyz = []
            for k in range(0, len(seg), 2):
                a = (j * 6 + int(seg[k])) * advance - w / 2
                u, v = (x + a, y) if not side else (x, y - a)
                xyz.append((u, v, z + (0.5 - int(seg[k + 1]) / 6) * h))
            tube(xyz, weight * h, mat)


def sign(title, x, y, z, width, height, neon, vertical=False):
    box(x, y, z, width, 11, height, ONYX, 0.8, 2.6)
    for k in [0, height - 1.4]:
        box(x, y, z + k, width + 0.8, 11.8, 1.4, GILT, 0.34, 2.8)
        box(x, y, z + k + 0.34, width + 1.18, 12, 0.66, neon, 0.2, 2.85)
    text(title, x, y + 5.97, z + height * 0.5, width - 9, height * 0.55, PEARL)
    for u in [-width * 0.5 + 2, width * 0.5 - 2]:
        for k in [4, 8, 12]:
            oval(x + u, y + 5.45, z + k, 0.62, 0.62, 0.62, PEARL, 8)


def band(x, y, z, w, d, col, r=4, dz=1.25):
    box(x, y, z, w, d, dz, col, min(0.28, dz * 0.25), r)


def window_wall(x, y, z, w, d, rows, pitch, window, wall, frames, style=0):
    box(x, y, z, w, d, rows * pitch, wall, 0.42, 4)
    for side in (0, 1):
        length = d if side else w
        bays = max(3, int((length - 8) / window))
        gap = (length - 9) / bays

        def face(a, b, t, width, depth, h, m, bev=0.15):
            if side:
                box(x + w / 2 + b, y - a, z + t, depth, width, h, m, bev)
            else:
                box(x + a, y + d / 2 + b, z + t, width, depth, h, m, bev)

        for i in range(bays):
            a = (i - (bays - 1) * 0.5) * gap
            size = gap * (0.59 if style == 0 else 0.78)
            face(a, 0.16, 0.6, size + 0.93, 0.75, pitch * rows - 1.2, INK)
            for k in range(rows):
                offset = k * pitch + pitch * 0.17
                light = random.choice(
                    [
                        glow("ffa354", 1.4),
                        glow("ffd483", 1.78),
                        glow("ffa048", 1),
                        SMOKE,
                        SMOKE,
                        metal("233451"),
                        glow("9cdcff", 0.62),
                    ]
                )
                face(a, 0.56, offset, size, 0.28, pitch * 0.66, light, 0.075)
                face(a, 0.88, offset + pitch * 0.43, size, 0.48, 0.59, frames, 0.065)
                if style:
                    face(a, 0.82, offset, 0.64, 0.51, pitch * 0.64, frames, 0.08)
                face(a, 1, offset - 0.91, size + 1.2, 1.4, 0.77, frames)
            if style == 2:
                face(a - gap * 0.47, 1.22, 0.5, 1.5, 1.63, rows * pitch - 0.5, frames)
    band(x, y, z + pitch * rows - 0.7, w + 2, d + 2, frames, 4, 1.8)


def awning(x, y, z, w, color, side=False):
    for k in range(13):
        a = w * ((k + 0.5) / 13 - 0.5)
        mat = color if k % 2 == 0 else MARBLE
        if not side:
            loft([rect(x + a, y + step, z - step * 0.48, w / 13, 1.1) for step in (0, 9)], mat, 0.13)
            box(x + a, y + 9, z - 7.75, w / 13, 1.17, 3.6, mat, 0.38)
        else:
            loft([rect(x + step, y + a, z - step * 0.48, 1.1, w / 13) for step in (0, 9)], mat, 0.13)
            box(x + 9, y + a, z - 7.75, 1.17, w / 13, 3.6, mat, 0.38)


def entrance(i, w, d, wall, col, neon):
    for k, m in enumerate([LEAD, SMOKE, MARBLE]):
        band(0, 0, 1.6 * k, w + 11 - 2 * k, d + 11 - 2 * k, m, 8, 1.6)
    box(0, 0, 4.8, w, d, 26, wall, 1, 7)
    for side in [0, 1]:
        length = d if side else w
        n = 7
        for k in range(n):
            u = (k - 3) * (length - 11) / n
            door = not side and k == 3

            def pane(a, b, z, width, depth, h, m):
                if side:
                    box(w / 2 + b, a, z, depth, width, h, m, 0.18)
                else:
                    box(a, d / 2 + b, z, width, depth, h, m, 0.18)

            l = (length - 13) / n - 2.3
            pane(u, 0.24, 4.8, l + 1.7, 1, 20, ONYX)
            pane(
                u,
                0.85,
                5.4 if door else 8.2,
                l,
                0.44,
                17 if door else 14,
                SMOKE if door else glow("ff9641", 1.45 if k % 3 else 2.3),
            )
            pane(u, 1.2, 5.4, 0.66, 0.75, 17.2, GILT)
            pane(u, 1.3, 18, l + 0.4, 0.8, 0.98, GILT)
            pane(u + l / 2 + 1.2, 1.25, 4.8, 1.65, 2.64, 21, wall)
            if not door:
                pane(u, 1.2, 7.3, l + 1.8, 2, 0.86, MARBLE)
            else:
                for j in [-1, 1]:
                    pane(u + j * 2, 1.7, 9, 0.57, 0.83, 6, GOLD)
    for k, m in enumerate([ONYX, GILT, neon, wall]):
        band(0, 0, 25 + k * 1.72, w + 3 + k, d + 3 + k, m, 8, 1.72)
    for k in range(4):
        box(0, d / 2 + 11 - k * 2.53, k * 1.2, 43 - k * 0.9, 3.4, 1.28, MARBLE, 0.23)
        box(0, d / 2 + 11 - k * 2.53, k * 1.2 + 1.22, 20, 3.5, 0.12, "932340")
    for s in [-1, 1]:
        for k in [0, 1, 2]:
            x = s * 15
            y = d / 2 + 6 + k * 5.23
            cyl(x, y, 0, 0.57, 7.2, GILT, 0.08, 12)
            oval(x, y, 7.35, 0.98, 0.98, 0.98, GILT)
            if k > 0:
                tube([(x, y, 6.85), (x, y - 2.6, 5.25), (x, y - 5.25, 6.85)], 0.36, "a31d38")
    box(0, d / 2 + 6, 20, 67, 16, 3.6, col, 0.63, 2.5)
    for k in range(16):
        oval(-29 + k * 3.9, d / 2 + 14.1, 21, 0.61, 0.61, 0.61, PEARL, 8)
    sign(NAMES[i], 0, d / 2 + 9, 23, 72 if i != 2 else 82, 18, neon)
    light((0, d / 2 + 12, 14), "ff9741", 32, 4)
    for s in [-1, 1]:
        light((w / 2 + 4, s * d * 0.26, 16), "ffa03b", 14, 3)
    if i in [3, 6, 7, 9, 12]:
        awning(w / 2, -2, 25, d - 11, col, True)


def deco(i, wall, col, neon):
    floors = [4, 5, 5, 4, 4, 4, 4, 4, 4, 4, 5][i]
    tall = 32 + floors * 13
    w, d = (83, 61) if i == 1 else (93, 68)
    window_wall(0, 0, 32, w, d, floors, 13, 11, wall, SMOKE, 2)
    for side in (0, 1):
        for k in [-1, 1]:
            if side:
                x, y = w / 2, k * (d / 2 - 4)
            else:
                x, y = k * (w / 2 - 4), d / 2
            box(x, y, 32, 6.8, 7, tall - 25, col, 0.63, 1.2)
            box(x + side * 3.6, y + (1 - side) * 3.6, 34, 1.4, 1.4, tall - 28, neon, 0.29)
    for k in range(3):
        band(0, 0, tall + k * 1.54, w + 4 - k * 2, d + 4 - k * 2, [GILT, neon, wall][k], 5, 1.54)
    for a in [-1, 0, 1]:
        x = w / 2 + a * 3.6
        y = d / 2 - a * 3.6
        box(x, y, 32, 6, 6, tall - 14 - abs(a) * 6, col, 0.4, 1)
        box(x + 2.9, y + 2.9, 35, 1.7, 1.7, tall - 18 - abs(a) * 6, neon, 0.42)
    light((w / 2 + 8, d / 2 + 8, tall * 0.79), BRANDS[i], 80, 5)
    if i == 1:
        window_wall(0, 0, tall + 4, 49, 38, 1, 11, 8, col, GILT)
        for k in range(3):
            t = tall + 16 + 4 * k
            band(0, 0, t, 50 - 10 * k, 39 - 8 * k, col, 4, 3)
            band(0, 0, t + 3, 50 - 10 * k, 39 - 8 * k, neon, 4, 0.7)
            band(0, 0, t + 3.7, 49 - 10 * k, 38 - 8 * k, col, 4, 0.5)
        lathe(0, 0, tall + 28, [(0, 10), (5, 7), (8, 4), (17, 1.3), (24, 0.54)], GILT, 12, 0.23)
        oval(0, 0, tall + 53, 1.43, 1.43, 1.63, PEARL)
        for j in range(2):
            y = -6
            cyl(w / 2 + 4, y, tall - 14, 12 - j * 1.85, 2 + j * 2, [GILT, ONYX][j], 0.32, 40, "x")
        text("V", w / 2 + 8.3, -6, tall - 14, 10, 12, neon, 1, 0.098)
    elif i == 4:
        for z, r in [(0, 29), (3, 27), (6, 24)]:
            cyl(0, 0, tall + 4 + z, r, 3, GILT if z != 3 else GOLD, 0.27, 32)
        lathe(0, 0, tall + 13, [(0, 22), (5, 21), (12, 18), (17, 13), (21, 6), (22, 2)], GILT, 32, 0.42)
        for n in range(12):
            a = n * pi / 6
            tube(
                [
                    (r * cos(a), r * sin(a), tall + 13 + h)
                    for h, r in [(0, 22.2), (5, 21.2), (12, 18.2), (17, 13.2), (21, 6.2)]
                ],
                0.49,
                GOLD,
            )
        oval(0, 0, tall + 37, 3.7, 3.7, 4.2, PEARL)
        for s in [-1, 1]:
            for k in range(3):
                x = s * (w * 0.5 + 4 + k * 3.5)
                box(x, 1, 32, 3.8, 41 - k * 6, tall - 30 - k * 11, GILT, 0.75)
                band(x, 1, tall + 2 - k * 11, 4, 42 - k * 6, GOLD, 0.7)
    elif i == 3:
        window_wall(-9, -1, tall + 4, 55, 46, 2, 11, 8, col, MARBLE)
        for k in range(4):
            band(-9, -1, tall + 26 + k * 2.9, 58 - k * 8, 47 - k * 6, [neon, col, GILT, col][k], 8, 2.9)
        for k in range(4):
            band(0, 0, 31 + k * 14, w + 8, d + 9, MARBLE, 8, 1.9)
    else:
        cyl(0, 0, tall + 4, 20, 3, col, 0.33)
        cyl(0, 0, tall + 7, 18, 14, ONYX, 0.3)
        for k in range(3):
            cyl(0, 0, tall + 8 + k * 5, 18.5, 1.2, neon, 0.2)
        oval(0, 0, tall + 23, 14, 14, 14, metal("d7eaff", 0.38, 0.27), 32)
        rod((0, 0, tall + 35), (0, 0, tall + 52), 0.44, GILT)


def tank(x, y, z, r=12):
    for a in range(4):
        s = pi * a * 0.5
        rod(
            (x + r * cos(s), y + r * sin(s), z),
            (x + 0.72 * r * cos(s), y + 0.72 * r * sin(s), z + 17),
            0.86,
            ONYX,
        )
        rod(
            (x + r * cos(s), y + r * sin(s), z),
            (x + 0.72 * r * cos(s + pi / 2), y + 0.72 * r * sin(s + pi / 2), z + 17),
            0.61,
            LEAD,
        )
    cyl(x, y, z + 15, r, 20, OAK, 0.27, 32)
    for k in range(18):
        a = k * pi / 9
        rod(
            (x + r * cos(a), y + r * sin(a), z + 15),
            (x + r * cos(a), y + r * sin(a), z + 35),
            0.28,
            "b76d43",
            6,
        )
    for h in [15, 22, 33]:
        cyl(x, y, z + h, r + 0.7, 1.5, ONYX, 0.24)
    lathe(x, y, z + 35, [(0, r + 2), (1, r + 2), (8, 1)], LEAD, 24, 0.24)
    cyl(x, y, z + 42, 1.3, 2, GILT)


def factory(i, col, neon):
    brick = BRICK if i == 2 else "35567a"
    window_wall(0, 0, 32, 102, 84, 2, 16, 13, brick, ONYX, 1)
    band(0, 0, 65, 104, 86, brick, 2, 2)
    if i == 2:
        for k in [-1, 0, 1]:
            x = 30 * k
            loft([rect(x, 6, 67, 29, 56), rect(x + 13, 6, 81, 2, 56)], SMOKE, 0.26)
            for j in range(6):
                box(x + 14.5, -17 + j * 9, 68, 0.65, 7, 11, glow("ffd892", 1.36), 0.27)
        for x, h in [(-32, 53), (2, 64)]:
            lathe(
                x,
                -30,
                64,
                [(0, 11), (8, 11), (11, 8.4), (h - 4, 6.9), (h - 3, 8.1), (h, 8.1)],
                brick,
                32,
                0.44,
            )
            for j in range(3):
                cyl(x, -30, 64 + h - 10 - j * 10, 7.32 + j * 0.29, 4.5, MARBLE, 0.1)
            cyl(x, -30, 64 + h, 5.4, 0.6, INK)
            oval(x - 6, -30, 65 + h, 0.91, 0.91, 0.91, glow("ff3629", 5))
        for k in range(3):
            box(53.7, 25 - 20 * k, 39, 1.7, 16, 18, col, 0.48)
            box(54.64, 25 - 20 * k, 40, 0.48, 13, 15, neon, 0.36)
            box(55, 25 - 20 * k, 41, 0.66, 11, 13, brick, 0.19)
    else:
        for k in [-1, 1]:
            x = k * 24
            outline = [(x + 22 * cos(j * pi / 18), 68 + 21 * sin(j * pi / 18)) for j in range(19)]
            loft([[(u, y, v) for u, v in outline] for y in [-38, 38]], col, 0.45)
            for j in [-36, -17, 0, 17, 36]:
                tube([(u, j, v + 0.38) for u, v in outline], 0.62, LEAD)
            tube([(u, 38.8, v) for u, v in outline], 0.72, neon)
        for k in [-1, 1]:
            box(41, -21 * k, 67, 11, 14, 7, LEAD, 1)
        for h in [0, 10, 20, 30, 40, 50]:
            box(48, -31, 68 + h, 2.1, 2.1, 11, col, 0.16)
            if h:
                rod((48, -31, 68 + h), (8, -30, 68 + h), 0.89, GILT)
        box(26, -31, 119, 56, 5, 3, GILT, 0.36)
        tube([(48, -31, 118), (48, -31, 129), (2, -31, 120)], 0.67, GILT)
        rod((1, -31, 119), (1, -31, 99), 0.5, INK)
        box(1, -31, 97, 5, 5, 4, GILT, 0.8)


def tiled_roof(x, y, z, w, d, h):
    ridge = w * 0.31
    loft([rect(x, y, z, w, d), rect(x, y, z + h, w - 2 * ridge, 2.2)], "9b3435", 0.47)
    for k in range(1, 7):
        t = k / 7
        band(x, y, z + h * t, w - 2 * ridge * t + 0.6, d - (d - 2.2) * t + 0.8, "bf5741", 0.4, 0.71)
    box(x, y, z + h, w - 2 * ridge + 2, 3.6, 2, "ef9769", 0.8)


def villa(i, wall, col, neon):
    marble = "e8cd9f" if i != 9 else "90bbab"
    window_wall(0, 0, 32, 96, 75, 2, 14, 14, marble, SMOKE, 1)
    if i == 7 or i == 12:
        tiled_roof(0, 0, 61, 106, 85, 22)
        if i == 7:
            window_wall(-26, 14, 59, 31, 31, 2, 14, 10, marble, col, 1)
            tiled_roof(-26, 14, 87, 38, 38, 15)
            for x in [-36, -9, 18, 36]:
                awning(x, 38, 55, 15, col)
        else:
            for k in [-1, 1]:
                box(k * 29, -8, 65, 12, 12, 32, BRICK, 0.41)
                band(k * 29, -8, 94, 15, 15, SMOKE, 2, 3)
            for x in [-27, 0, 27]:
                box(x, 40, 43, 17, 8, 1.6, ONYX, 0.5)
                for k in range(7):
                    rod((x - 8 + k * 2.66, 44, 44), (x - 8 + k * 2.66, 44, 50), 0.34, GILT)
                rod((x - 8, 44, 50), (x + 8, 44, 50), 0.55, ONYX)
    else:
        for a in [-1, 1]:
            x = 24 * a
            window_wall(x, 0, 61, 39, 58, 1, 14, 12, col, LEAD, 1)
            dome = [(x + 19 * cos(t * pi / 18), 75 + 17 * sin(t * pi / 18)) for t in range(19)]
            loft([[(u, v, h) for u, h in dome] for v in [-29, 29]], metal("528e89", 0.43, 0.17), 0.25)
            for k in range(7):
                tube([(u, -29 + k * 9.68, h) for u, h in dome], 0.77, MARBLE)
            for k in [3, 6, 9, 12, 15]:
                u, h = dome[k]
                rod((u, -29, h), (u, 29, h), 0.56, GILT)


def monument(i, wall, col, neon):
    window_wall(0, 0, 32, 91, 75, 2, 17, 13, wall, ONYX, 1)
    if i == 14:
        for k in range(6):
            x = -43 + k * 17.2
            for z, r, h, m in [(30, 4, 5, SMOKE), (35, 3.3, 31, MARBLE), (64, 4, 3, GILT)]:
                cyl(x, 40, z, r, h, m, 0.38, 16)
        for j in range(5):
            cyl(47, 34 - 17 * j, 32, 3.7, 34, MARBLE, 0.38, 16)
        band(0, 0, 67, 106, 93, MARBLE, 3, 4)
        roof = [(-54, 71), (54, 71), (0, 94)]
        loft([[(x, y, z) for x, z in roof] for y in [-46, 46]], col, 0.53)
        tube([(-54, 46, 71), (0, 46, 94), (54, 46, 71)], 1.88, GILT)
        cyl(0, 46, 80, 6, 2, GILT, 0.44, 24, "y")
    else:
        for k in range(2):
            band(0, 0, 67 + k * 4, 97 - 5 * k, 83 - 5 * k, SMOKE if k else col, 5, 4)
        window_wall(0, 0, 75, 39, 39, 1, 21, 9, wall, col)
        for axis in ["x", "y"]:
            x, y = (20, 0) if axis == "x" else (0, 20)
            cyl(x, y, 86, 11, 2, GILT, 0.4, 32, axis)
            cyl(x + (2 if x else 0), y + (2 if y else 0), 86, 9.5, 0.7, PEARL, 0.22, 32, axis)
            tube(
                [
                    (x + 3 if x else -6, y + 3 if y else 6, 88),
                    (x + 3 if x else 0, y + 3 if y else 0, 86),
                    (x + 3 if x else 1, y + 3 if y else -1, 93),
                ],
                0.71,
                INK,
            )
        loft([rect(0, 0, 97, 45, 45), rect(0, 0, 118, 10, 10)], metal("487776"), 0.68)
        rod((0, 0, 118), (0, 0, 131), 0.78, GILT)


def cabaret(i, wall, col, neon):
    if i == 6:
        for a in range(3):
            w = 97 - 7 * a
            d = 76 - a * 5
            band(0, 0, 32 + 15 * a, w, d, SMOKE, 17, 13.4)
            band(0, 0, 45 + 15 * a, w + 5, d + 5, MARBLE, 17, 2.4)
            band(0, 0, 46 + 15 * a, w + 5.6, d + 5.6, neon, 17, 0.93)
            for k in range(-3, 4):
                box(
                    k * 8,
                    d / 2,
                    34 + 15 * a,
                    6,
                    0.58,
                    8,
                    glow("76d1f8", 1.4) if k % 3 else glow("ffd491"),
                    0.24,
                )
                box(w / 2, k * 6, 34 + 15 * a, 0.58, 4.9, 8, glow("ffd491") if k % 3 else SMOKE, 0.24)
        band(0, 0, 78, 64, 43, "d5d2b2", 11, 2)
        band(0, 0, 80, 60, 39, glow("13677a", 1.3), 10, 1)
        for x in [-22, -9, 13]:
            box(x, 26, 78, 7.8, 11, 2, MARBLE, 0.75, 1)
        for y in [-18, 18]:
            cyl(50, y, 51, 10, 3, ONYX, 0.27, 32, "x")
            oval(53, y + 2, 48, 0.68, 3, 2.3, neon)
            rod((53, y, 48), (53, y, 57), 0.65, neon)
            rod((53, y, 57), (53, y - 5, 55), 0.85, neon)
    else:
        window_wall(0, 0, 32, 100, 75, 2, 14, 12, wall, ONYX, 1)
        for k in range(3):
            band(0, 0, 61 + k * 2, 102 - 4 * k, 77 - 4 * k, neon if k == 1 else col, 6, 2)
        if i == 8:
            box(0, 19, 65, 86, 9, 31, ONYX, 0.65, 1.5)
            for h in [66, 93]:
                box(0, 24, h, 85, 1.22, 1.35, GOLD, 0.23)
            for x in [-25, 0, 25]:
                star = [
                    (
                        x + sin(a * pi / 5) * (10 if a % 2 == 0 else 4.5),
                        80 + cos(a * pi / 5) * (10 if a % 2 == 0 else 4.5),
                    )
                    for a in range(10)
                ]
                loft([[(u, y, z) for u, z in star] for y in [23.5, 25.3]], GOLD, 0.33)
            for s in [-1, 1]:
                cyl(49 * s, 25, 33, 6, 63, col, 0.4)
                for k in range(3):
                    cyl(49 * s, 25, 84 + 4 * k, 6.53, 1.8, neon, 0.28)
                oval(49 * s, 25, 98, 3, 3, 3, PEARL)
        else:
            tank(-21, -4, 67, 16)
            for k in range(2):
                box(25, 12 - k * 23, 67, 20, 14, 6, LEAD, 0.4)
                cyl(25, 12 - k * 23, 73, 5, 1, INK)
            for j in range(4):
                for k in range(10):
                    box(51, -30 + 6 * k, 34 + j * 6, 1.4, 6, 6, INK if (j + k) % 2 else MARBLE)


def relay(col, neon):
    graphite = metal("302d2a", 0.44, 0.31)
    for k in range(3):
        z = 32 + k * 23
        w, d = 96 - k * 15, 76 - k * 11
        window_wall(0, 0, z, w, d, 1, 20, 12, graphite, col, 2)
        for j, mat in enumerate([GILT, neon, MARBLE]):
            band(0, 0, z + 19 + j * 1.3, w + 4, d + 4, mat, 5, 1.3)
        for s in [-1, 1]:
            box(s * (w / 2 - 4), d / 2, z, 5, 5, 19, col, 0.48, 1.1)
            box(w / 2, s * (d / 2 - 4), z, 5, 5, 19, col, 0.48, 1.1)
    band(0, 0, 101, 49, 49, graphite, 5, 4)
    band(0, 0, 105, 45, 45, neon, 5, 2)
    band(0, 0, 107, 42, 42, graphite, 5, 3)
    for z in [110, 137]:
        for s in [-1, 1]:
            rod((-13.5, s * 13.5, z), (13.5, s * 13.5, z), 0.93, PEARL)
            rod((s * 13.5, -13.5, z), (s * 13.5, 13.5, z), 0.93, PEARL)
    for x in [-13.5, 13.5]:
        for y in [-13.5, 13.5]:
            rod((x, y, 110), (x, y, 137), 0.93, PEARL)
    box(0, 0, 111, 26, 26, 25, graphite, 1.5, 2)
    light((0, 24, 113), "ff9357", 65, 6)


def venue(index):
    reset()
    moon(3.3)
    random.seed(index * 93 + 120)
    brand = BRANDS[index]
    wall = metal(tint("555579", brand, 0.3), 0.21, 0.43)
    col = metal(tint("101025", brand, 0.71), 0.4, 0.28)
    neon = glow(tint(brand, "ffffff", 0.2), 4)
    box(0, 0, -3, 240, 240, 3, "54526a", hidden=True)
    if index in [2, 11]:
        wall = BRICK if index == 2 else SMOKE
    entrance(index, 112, 92, wall, col, neon)
    if index in [1, 3, 4, 10]:
        deco(index, wall, col, neon)
    if index in [2, 11]:
        factory(index, col, neon)
    if index in [5, 14]:
        monument(index, wall, col, neon)
    if index in [7, 9, 12]:
        villa(index, wall, col, neon)
    if index in [6, 8, 13]:
        cabaret(index, wall, col, neon)
    if index == 15:
        relay(col, neon)
    realize()
    img = render("hq-" + str(index), 312, 312, 3, 73, bloom=0.53)
    pack(livery(img, index), "hq-" + str(index))


if __name__ == "__main__":
    for i in sys.argv[1:] or range(1, len(BRANDS)):
        venue(int(i))
