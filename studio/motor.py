import os
import sys
from math import cos, pi, radians, sin

from forge import (
    BRANDS,
    CACHE,
    box,
    cyl,
    glow,
    lathe,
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
from PIL import Image

CHROME = metal("d5d8e2", 0.84, 0.2)
BRASS = metal("ffc05a", 0.65, 0.27)
RUBBER = "10121c"
GLASS = metal("284565", 0.48, 0.14)
CREAM = "ffedbb"
DARK = metal("151828", 0.4, 0.38)
HEAD = glow("ffdf92", 7)
RED = glow("ff2825", 4)


def wheel(x, y, z, s, rim, spokes=False, flat=False):
    lathe(
        x,
        y,
        z,
        [
            (-1.5 * s, 2.95),
            (-1.2 * s, 3.7),
            (-0.72 * s, 3.95),
            (0.6 * s, 3.95),
            (1.25 * s, 3.7),
            (1.48 * s, 3.1),
        ],
        RUBBER,
        32,
        0.12,
        "y",
        0.76 if flat else 1,
    )
    for depth, r, m in [
        (1.46, 2.94, CREAM),
        (1.57, 2.22, rim),
        (1.68, 1.66, DARK),
        (1.8, 1.12, CHROME),
        (2, 0.56, rim),
    ]:
        cyl(x, y + s * depth, z, r, 0.22 * s, m, 0.08, 32, "y")
    if spokes:
        for i in range(10):
            a = i * pi / 5
            rod((x, y + s * 1.9, z), (x + 2.05 * cos(a), y + s * 1.9, z + 2.05 * sin(a)), 0.098, BRASS)


def arch(x, y, z, r, s, mat):
    points = []
    for i in range(19):
        a = radians(-8 + 196 * i / 18)
        points.append(
            [
                (x + d * cos(a), y + s * k, z + d * sin(a))
                for d, k in [(r - 0.19, -1.9), (r + 0.4, -1.9), (r + 0.48, 1.65), (r - 0.2, 1.9)]
            ]
        )
    loft(points, mat, 0.18)


def roof(x, w, h, color, trim, rake, open_top=False):
    bottom = 8.7
    if not open_top:
        loft([rect(x, 0, bottom, w, 12.9, 2), rect(x - rake * 0.45, 0, h, w - rake, 11.6, 2.4)], GLASS, 0.24)
        box(x - rake * 0.45, 0, h - 0.35, w - rake + 1.3, 12.7, 1.48, color, 0.53, 2.8)
        box(x - rake * 0.45, 0, h - 0.52, w - rake + 1.2, 12.45, 0.28, trim, 0.09, 2.75)
        for s in [-1, 1]:
            for q in [-1, 1]:
                rod(
                    (x + q * (w / 2 - 1.32), s * 5.92, bottom),
                    (x - rake * 0.45 + q * ((w - rake) / 2 - 1.26), s * 5.43, h),
                    0.44,
                    color,
                )
            for u in [-w * 0.19, w * 0.08] if w > 19 else [-0.48]:
                rod((x + u, 6.5 * s, bottom), (x + u - rake * 0.18, 5.76 * s, h), 0.32, color)
    else:
        box(x, 0, bottom - 0.27, w, 12.2, 0.36, "46222a", 0.1, 2)
        for a in [x - w * 0.32, x + w * 0.02]:
            box(a, 0, bottom, 2.7, 10.8, 2.2, "c26742", 0.6, 0.8)
            box(a - 0.9, 0, bottom + 1.3, 0.92, 10.6, 1.47, CREAM, 0.38, 0.4)
        for s in [-1, 1]:
            rod((x + w * 0.42, 6 * s, bottom), (x + w * 0.42 - rake, 5.6 * s, h), 0.29, trim)
        rod((x + w * 0.42 - rake, -5.6, h), (x + w * 0.42 - rake, 5.6, h), 0.32, trim)
        loft([rect(x + w * 0.42, 0, bottom, 0.55, 11.7), rect(x + w * 0.42 - rake, 0, h, 0.55, 10.9)], GLASS)


def motor(index, size=1, wreck=False, livery=None):
    base = livery or BRANDS[index]
    paint = metal(base, 0.25, 0.28)
    shade = metal(tint(base, "100f25", 0.53), 0.43, 0.28)
    trim = BRASS if index in [1, 4, 7, 14] else CHROME
    open_top = index in [0, 4, 8, 9]
    truck = index in [2, 11, 14]
    long = size - 1
    rear = -11.25 - long * 1.65
    front = 11.7 + long * 1.45
    w = 34 + long * 3.1
    high = [14, 15, 17, 16, 13, 17, 13, 14, 13, 12, 15, 16, 16, 16, 16][index]
    if wreck:
        paint = metal("463b41", 0.3, 0.65)
        shade = "201d24"
        trim = metal("784235", 0.32, 0.71)
        high = 11
        open_top = False
    running = 8.9
    box(-0.3, 0, 3.3, w * 0.93, 12.8, 3, DARK, 0.65, 2)
    loft(
        [
            rect(-0.75, 0, 4, w, 14.5, 3),
            rect(-0.72, 0, 7, w + 0.8, 15.5, 3.1),
            rect(-1, 0, running, w - 1.7, 13.6, 2.9),
        ],
        paint,
        0.36,
    )
    for s in [-1, 1]:
        box(0, 8 * s, 3.2, w - 5, 2.8, 1.15, shade, 0.35, 0.63)
        box(0, 9.2 * s, 3.64, w - 6, 0.38, 0.49, trim, 0.14)
        for x in [rear, front]:
            wheel(x, 8.1 * s, 3.9, s, trim, index in [0, 4, 8], wreck)
            arch(x, 8 * s, 3.9, 4.38, s, shade if index in [1, 2, 4, 5, 12, 14] else paint)
        rod((rear - 3, 7.52 * s, 7.84), (front - 4, 7.52 * s, 7.84), 0.2, trim)
        for x in [rear + 3, -1]:
            rod((x, 7.7 * s, 7), (x + 1.95, 7.7 * s, 7), 0.19, trim)
        for x in [front - 3, front + 1]:
            box(x, 8 * s, 8.5, 1.6, 1, 0.65, trim, 0.25)
    nose = w / 2 - 0.4
    grille = 9 if truck else 7.1
    loft(
        [
            rect(front - 0.55, 0, 7.1, 12.3, 12, 2.1),
            rect(front - 0.6, 0, 10.4, 12.3, 10.8, 2),
            rect(front - 0.73, 0, 11.5, 11.4, 9.3, 1.85),
        ],
        paint,
        0.38,
    )
    if index in [6, 8, 10]:
        box(nose, 0, 5.7, 1.6, 12, 3.8, trim, 0.56, 1)
        box(nose + 0.52, 0, 6, 1.1, 11, 3, DARK, 0.27, 0.38)
        for i in range(3):
            box(nose + 1.1, 0, 6.3 + i, 0.24, 10.4, 0.29, CHROME, 0.08)
    else:
        box(nose - 0.2, 0, 4.1, 1.7, grille, 7.2, trim, 0.63, 0.68)
        box(nose + 0.64, 0, 4.76, 0.4, grille - 1, 5.9, RUBBER, 0.14)
        for i in range(-4, 5):
            box(nose + 0.91, i * (grille - 1.6) / 9, 5, 0.22, 0.25, 5.36, trim, 0.08)
    for s in [-1, 1]:
        for i in range(5):
            box(front - 4.3 + i * 0.96, s * 5.58, 8.95, 0.36, 0.31, 1.6, DARK, 0.09)
        cyl(nose - 1.7, 6.98 * s, 8.1, 1.68, 2.3, trim, 0.16, 24, "x")
        cyl(nose + 0.5, 6.98 * s, 8.1, 1.26, 0.26, HEAD if not wreck else DARK, 0.12, 24, "x")
        if index in [4, 6, 8, 10]:
            cyl(nose + 0.4, 4.7 * s, 7.98, 0.88, 0.4, HEAD if not wreck else DARK, 0.1, 24, "x")
        cyl(-nose - 1.5, s * 5.4, 7.5, 0.95, 0.92, RED if not wreck else DARK, 0.13, 20, "x")
    for s in [-1, 1]:
        box(s * (nose + 1.3), 0, 3.3, 1.35, 18.4, 1.24, trim, 0.35, 0.53)
        for a in [-1, 1]:
            box(s * (nose + 1.3), a * 4.9, 2.92, 1.6, 0.8, 2.3, trim, 0.28)
        box(s * (nose + 2), 0, 2.77, 0.19, 4.35, 1.46, "ecceb0", 0.06)
    rod((front - 5, 0, 11.65), (front + 4.8, 0, 11.65), 0.16, trim)
    if index in [0, 3, 6, 8, 13] and not wreck:
        for s in [-1, 1]:
            box(front, s * 1.85, 11.54, 10.55, 1.48, 0.16, CREAM if index != 6 else shade, 0.07)
    if index in [5, 7, 14] and not wreck:
        box(front, 0, 11.44, 5.22, 4.8, 1.2, shade, 0.42, 0.68)
        for i in [-1, 0, 1]:
            box(front + 2.61, i * 1.2, 11.68, 0.12, 0.5, 0.62, trim, 0.05)
    if index == 4:
        oval(front + 4, 0, 12.27, 1.8, 0.42, 0.59, BRASS)
        rod((front + 4, 0, 11.5), (front + 5, 0, 13), 0.18, BRASS)
    if index == 1:
        for s in [-1, 1]:
            for i in range(3):
                rod((front - 2 + i * 1.6, 5.85 * s, 9.5), (front - 5 + i * 1.6, 7.9 * s, 6.6), 0.42, BRASS)
    if truck:
        roof(0.3, 11, high, paint, trim, 1)
        if index == 11:
            box(rear, 0, 8.8, 12, 13, 0.48, "8a5132", 0.18)
            for j in [-1, 1]:
                box(rear, 6.5 * j, 8.75, 13, 1, 3.6, paint, 0.27)
            for i in range(2):
                box(rear - 1, (-1) ** i * 2.7, 9.1, 7, 4.5, 3.64 + i * 2, "b37e49", 0.25)
                box(rear - 1, (-1) ** i * 2.7, 12.36 + i * 2, 7.1, 4.65, 0.54, "f6ce8f", 0.14)
        else:
            box(rear - 0.6, 0, 7.4, 12 + long * 2, 14.8, high - 5, paint, 0.84, 1.4)
            box(rear - 0.6, 0, high + 1.7, 12.35 + long * 2, 15.2, 1.2, shade, 0.38, 1)
            for s in [-1, 1]:
                if index == 14:
                    box(rear - 0.6, 7.5 * s, 11, 8, 0.5, 4.4, shade, 0.21)
                    for a in range(-3, 4):
                        box(rear - 0.6 + a, 7.86 * s, 11.5, 0.31, 0.33, 3.4, trim, 0.11)
                else:
                    cyl(rear - 0.45, 7.45 * s, 13.5, 3.6, s * 0.34, CREAM, 0.15, 24, "y")
                    cyl(rear - 0.45, 7.9 * s, 13.5, 2.7, s * 0.19, shade, 0.06, 6, "y")
    elif index == 10:
        oval(-3, 0, 8.6, 10.7, 7, 6.8, GLASS, 28)
        oval(-4, 0, 13, 7.6, 5, 2.55, paint, 24)
        for s in [-1, 1]:
            tube([(-3, 7 * s, 9), (-4, 5 * s, 13), (-5, 0, 15.5)], 0.28, trim)
    else:
        width = [16, 20, 14, 23, 18, 15, 16, 13, 19, 15, 20, 10, 21, 19, 20][index] + long * 1.9
        top = metal("faf1d2", 0.2) if index in [3, 12] else shade if index in [1, 7, 5] else paint
        if index == 13:
            top = metal("23211f", 0.3)
            box(-6, 0, high + 0.85, 8.7, 10, 3.3, top, 0.54, 0.86)
            for s in [-1, 1]:
                box(-6 + 2.9 * s, 0, high + 1, 0.63, 10.2, 3.3, BRASS, 0.12)
                box(-5, 7.66 * s, 5.8, 13, 0.29, 0.83, CREAM, 0.1)
                cyl(front, 5.1 * s, 11.8, 0.72, 0.68, BRASS, 0.12)
        roof(-3.65, width, high, top, trim, 3.2 if index in [6, 8] else 2.25, open_top)
        if index == 3:
            for s in [-1, 1]:
                box(-4, 7.6 * s, 5.5, 14, 0.42, 2.53, "984931", 0.08)
                for x in [-10, -5, 0, 3]:
                    box(x, 7.89 * s, 5.5, 0.38, 0.36, 2.53, CREAM, 0.07)
        if index in [0, 4, 8]:
            for s in [-1, 1]:
                loft(
                    [rect(rear, 0.0 + 6.5 * s, 7.5, 9, 1.3), rect(rear - 3, 6.5 * s, 12.4, 3, 0.72)],
                    paint,
                    0.25,
                )
                box(rear - 3, s * 6.5, 12.36, 3.25, 0.84, 0.35, trim, 0.12)
        if index == 12:
            box(-4, 0, high + 1, 4.8, 3.5, 2.3, glow("ffb22b", 2), 0.54, 0.6)
            for i in range(12):
                for s in [-1, 1]:
                    box(-10 + i, 7.69 * s, 7 - i % 2, 0.93, 0.3, 1, CREAM, 0.07)
        if index == 5:
            for s in [-1, 1]:
                box(-13, 6.68 * s, 8.6, 6.3, 0.89, 7, paint, 0.35)
                cyl(-12, 7.33 * s, 12, 1.7, 0.36 * s, BRASS, 0.09, 6, "y")
        if index == 9:
            for s in [-1, 1]:
                cyl(rear - 1, 5 * s, 11, 1.1, 5.2, trim, 0.18, 16)
            box(rear - 1, 0, 15.4, 4.6, 12.9, 0.88, paint, 0.32, 0.6)
        if index == 7:
            for a in [0, 2, 4]:
                for s in [-1, 1]:
                    rod((front - 4 + a, 4 * s, 10.14), (front - 5 + a, 6 * s, 13.5), 0.59, CHROME)
        if index in [1, 9]:
            cyl(-nose - 1, 0, 8.1, 3.92, -1.7, RUBBER, 0.44, 30, "x")
            cyl(-nose - 2.7, 0, 8.1, 2.98, -0.15, trim, 0.07, 30, "x")
            cyl(-nose - 2.85, 0, 8.1, 2.1, -0.15, paint, 0.07, 30, "x")
    if long == 1 and not wreck:
        if not open_top:
            for s in [-1, 1]:
                rod((-8, 3 * s, high + 1.8), (1, 3 * s, high + 1.8), 0.27, trim)
            box(-4, 0, high + 1.75, 8.4, 7, 2.44, "894029", 0.53, 0.8)
            for s in [-1, 1]:
                box(-4 + s * 2.4, 0, high + 1.75, 0.54, 7.2, 2.52, trim, 0.12)
        else:
            box(rear, 0, 9, 4.7, 10.1, 3.4, "804036", 0.51, 0.7)
    if wreck:
        loft([rect(9, 0, 11.3, 3, 10), rect(7, 0, 15, 2.4, 9)], shade, 0.36)
        box(14, 0, 11.4, 6, 8, 0.7, "17141b", 0.2)
        for i in range(5):
            oval(12 + i % 3, i - 2, 12.4, 1.3, 1, 0.74, glow("ec4c1a", 1.5))
        box(-4, 1, 12, 7, 8, 0.41, "24212a", 0.13, 1.3, 23)


def launch(size, wreck, service=None):
    length = 21 + (size - 1) * 2
    teak = "8c4334" if not wreck else "342932"
    paint = metal("2048c8", 0.32, 0.23) if not wreck else "3a3542"
    white = metal("fff0cc", 0.19) if not wreck else "716356"
    if service:
        paint = metal("e42225" if service == "medic" else "082350", 0.24, 0.26)
        white = metal("fffdf0", 0.11, 0.3)
        teak = white

    def shape(z, w, r):
        return [
            (x * length * r, y * w, z + (x**4) * 1.7)
            for x, y in [
                (-1, -0.67),
                (-0.9, -0.95),
                (-0.36, -1),
                (0.3, -0.95),
                (0.69, -0.69),
                (0.92, -0.34),
                (1.07, 0),
                (0.92, 0.34),
                (0.69, 0.69),
                (0.3, 0.95),
                (-0.36, 1),
                (-0.9, 0.95),
                (-1, 0.67),
            ]
        ]

    loft([shape(0, 6, 0.84), shape(2.3, 8.3, 0.93), shape(7.5, 9.4, 1)], paint, 0.42)
    loft([shape(6.7, 9.44, 1), shape(7.55, 9.48, 1.01)], white, 0.17)
    loft([shape(7.67, 9.14, 0.993), shape(7.99, 9.11, 0.99)], teak, 0.12)
    if service:
        rescue = service == "medic"
        blue = glow("006aff", 4)
        box(-3, 0, 8, 26, 15, 6, white, 0.7, 2)
        box(-3, 0, 14, 22, 14, 5, GLASS, 0.6, 2)
        for side in [-1, 1]:
            box(-3, side * 7, 14, 1.3, 1, 5, white, 0.18)
            box(-3, side * 7.5, 10, 24, 0.5, 2, paint, 0.1)
            if not rescue:
                for j in range(5):
                    box(-12 + j * 4.5, side * 7.9, 10 + j % 2, 2.2, 0.45, 1, white)
        box(-3, 0, 19, 25, 16, 1.5, white, 0.36, 2)
        if rescue:
            box(-5, 0, 20.5, 11, 3.9, 0.35, "ee1019")
            box(-5, 0, 20.5, 3.9, 11, 0.4, "ee1019")
        else:
            box(-6, 0, 20.5, 11, 12, 0.4, paint)
            cyl(-6, 0, 21, 3.65, 0.44, BRASS, 0.1, 6)
        box(5, 0, 20.5, 3.8, 14, 1.1, DARK, 0.21)
        for side in [-1, 1]:
            box(5, side * 4, 21.6, 3.3, 5.7, 2.3, RED if rescue or side < 0 else blue, 0.5)
        rod((-14, 0, 20), (-14, 0, 28), 0.42, CHROME)
        cyl(-14, 0, 28, 0.87, 1.2, HEAD)
    elif size == 0:
        for x in [-11, -3]:
            box(x, 0, 8, 5.6, 13.4, 1.7, white, 0.63, 1)
            box(x - 2, 0, 9, 1.7, 13, 2.2, paint, 0.6, 0.8)
        loft([rect(2, 0, 8, 1, 14), rect(0, 0, 12, 1, 13)], GLASS, 0.26)
    else:
        box(-2, 0, 8, 22, 14, 3.7, white, 0.75, 3)
        roof(-2, 15, 16, paint, CHROME, 3)
        box(-4, 0, 16.58, 15, 13.6, 1, white, 0.42, 2.7)
        rod((-6, 0, 17), (-6, 0, 24), 0.34, CHROME)
        rod((-5, 0, 17), (-9, 0, 24), 0.3, BRASS)
        box(-9, 0, 21, 6, 0.36, 3.1, paint, 0.13)
        cyl(-6, 0, 24, 0.65, 0.74, HEAD if not wreck else DARK)
        if size == 2:
            box(-14, 0, 9.2, 6.5, 11.3, 6.8, paint, 0.7, 1.85)
            cyl(-14, 0, 15.4, 2.5, 4.7, CHROME, 0.29)
            cyl(-14, 0, 19.94, 2.63, 1.4, RED, 0.24)
    for s in [-1, 1]:
        for x in [-13, -7, 2, 7]:
            cyl(x, 8.95 * s, 5.09, 1.09, 0.48 * s, BRASS, 0.13, 16, "y")
        for x in [-11, 0, 9]:
            rod((x, s * 8, 8), (x, s * 8, 11), 0.17, CHROME)
        tube(
            [(-12, s * 8, 11), (9, s * 8, 11), (length * 0.75, 5 * s, 11.5), (length * 0.93, 0, 12)],
            0.21,
            CHROME,
        )
    if wreck:
        box(-2, 1, 17.2, 9, 8, 1, "291e2a", 0.26, 1, 23)


def bake_rescue():
    atlas = Image.new("RGBA", (544, 480))
    for row, service in enumerate(["police", "medic"]):
        reset()
        moon(0.7)
        launch(2, False, service)
        box(0, 0, -1, 90, 90, 0.94, "353854", hidden=True)
        realize()
        for back in (False, True):
            tile = render(f"{service}-boat-{int(back)}", 68, 60, 4, 10, back, 0.24)
            atlas.paste(tile, (272 * int(back), row * 240))
    pack(atlas, "rescue", 94)


def bake_car(index, size=1):
    reset()
    moon(0.7)
    if index > len(BRANDS):
        launch(size, index == len(BRANDS) + 2)
    else:
        wreck = index == len(BRANDS)
        motor(1 if wreck else index, size, wreck)
    box(0, 0, -1, 90, 90, 0.94, "353854", hidden=True)
    realize()
    for back in (False, True):
        render(f"car-{index}-{size}-{int(back)}", 68, 60, 4, 10, back, 0.24)


def bake_fleet():
    rows = len(BRANDS) + 3
    atlas = Image.new("RGBA", (272 * 6, 240 * rows))
    for i in range(rows):
        for k in range(3):
            if i in [rows - 3, rows - 1] and k != 1:
                continue
            if not os.getenv("REPACK"):
                bake_car(i, k)
            for v in [0, 1]:
                im = Image.open(CACHE / f"car-{i}-{k}-{v}.png")
                atlas.paste(livery(im, i), (272 * (2 * k + v), 240 * i))
    pack(atlas, "fleet", 93)


if __name__ == "__main__":
    if sys.argv[1:] == ["rescue"]:
        bake_rescue()
    elif sys.argv[1:]:
        for n in sys.argv[1:]:
            bake_car(int(n))
    else:
        bake_fleet()
