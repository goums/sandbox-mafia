import random
from math import cos, pi, sin

from forge import (
    BRANDS,
    box,
    cyl,
    glow,
    lathe,
    light,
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
    tube,
)
from streets import IRON, IVORY, STONE, lamp, mobster
from venues import (
    GILT,
    GOLD,
    LEAD,
    MARBLE,
    OAK,
    ONYX,
    SMOKE,
    awning,
    band,
    sign,
    window_wall,
)

BLUE = metal("26429b", 0.35, 0.37)
RED = metal("c73428", 0.22, 0.47)


def guard(x, y, z, r):
    for k in range(18):
        a = k * pi / 9
        b = a + pi / 9
        p = x + r * cos(a)
        q = y + r * sin(a)
        rod((p, q, z), (p, q, z + 9), 0.41, ONYX)
        for h in [4, 9]:
            rod(
                (p, q, z + h),
                (x + r * cos(b), y + r * sin(b), z + h),
                0.49,
                GILT if h == 9 else ONYX,
            )


def beacon(x, y):
    cyl(x, y, 3, 25, 3, IRON, 1)
    cyl(x, y, 6, 23, 4, IVORY, 0.8)
    for i in range(5):
        r = 20 - i * 1.84
        lathe(
            x,
            y,
            10 + 15 * i,
            [(0, r), (15, r - 1.84)],
            IVORY if i % 2 == 0 else RED,
            40,
            0.16,
        )
        if i % 2 == 0:
            for axis in ("x", "y"):
                u, v = (x + r - 0.87, y) if axis == "x" else (x, y + r - 0.87)
                cyl(u, v, 17 + 15 * i, 3, 1.18, GILT, 0.24, 24, axis)
                cyl(u, v, 17 + 15 * i, 2.24, 1.41, SMOKE, 0.18, 24, axis)
    for h, r, m in [(84, 13, RED), (86, 17, ONYX), (88, 17.3, MARBLE)]:
        cyl(x, y, h, r, 2, m, 0.49)
    guard(x, y, 90, 15.42)
    lathe(x, y, 89, [(0, 10), (4, 11), (6, 11), (7, 9)], IRON, 24, 0.22)
    cyl(x, y, 96, 9, 15, glow("ffdd87", 10), 0.31, 32)
    for k in range(8):
        a = k * pi / 4
        rod(
            (x + 9 * cos(a), y + 9 * sin(a), 94),
            (x + 9 * cos(a), y + 9 * sin(a), 112),
            0.62,
            GILT,
        )
    lathe(x, y, 111, [(0, 13), (1, 13), (3, 10), (7, 7), (10, 1)], RED, 32, 0.4)
    lathe(x, y, 121, [(0, 3), (5, 1), (11, 0.33)], GILT, 12, 0.18)
    oval(x, y, 132, 0.86, 0.86, 0.86, GOLD)
    light((x + 8, y + 6, 100), "ffab3b", 120, 6)


def container(x, y, z, color):
    box(x, y, z, 50, 17, 18, color, 0.72)
    for i in [-1, 1]:
        box(x, y + i * 8.7, z + 8, 49, 0.6, 2, color, 0.15)
        for j in range(13):
            box(x - 22 + j * 3.65, y + i * 8.46, z + 1, 1, 0.71, 16, color, 0.16)
        for k in [-1, 1]:
            box(x + 24 * k, y + 8 * i, z, 1.66, 1.66, 18.34, SMOKE, 0.23)
        box(x + 25, y + i * 4, z + 1, 1.2, 6.8, 16, color, 0.2)
        cyl(x + 25.8, y + i * 4, z + 1, 0.47, 16, LEAD, 0.14, 10)
    for k in range(10):
        box(x - 21 + k * 4.6, y, z + 18, 1.67, 15, 0.51, color, 0.17)
    box(x + 11, y + 9, z + 11, 11, 0.41, 4, MARBLE, 0.14)


def crate(x, y, z):
    box(x, y, z, 14, 14, 14, "a46131", 0.42)
    for h in [z + 0.9, z + 12]:
        box(x, y, h, 14.7, 14.7, 1.6, "db9a53", 0.27)
    for n in [-1, 1]:
        box(x + 6.52 * n, y, z, 1.6, 14.68, 14, "c98248", 0.27)
        rod((x + 6 * n, y + 7.12, z + 1), (x - 6 * n, y + 7.12, z + 13), 0.76, "e09a5a")
        box(x + n * 3.5, y, z + 14, 0.44, 14.5, 0.45, OAK, 0.11)


def wharf(tier=2):
    reset()
    moon(3.5)
    random.seed(984)
    box(0, -138, -13, 136, 31, 15, STONE, 1.62, 4)
    box(-141, -75, -13, 35, 44, 15, STONE, 1.43, 3)
    box(0, -54, -16, 254, 151, 19, SMOKE, 1.5, 4)
    box(0, -54, 0, 255, 152, 3, STONE, 0.65, 4)
    box(0, -54, 3, 249, 146, 0.58, LEAD, 0.26, 3)
    for j in range(15):
        x = -120 + j * 17
        box(x, 21, -15, 4, 3.2, 18, IRON, 0.75)
        if j % 2 == 0:
            cyl(x, 19, 3, 2.34, 4, ONYX, 0.17)
            cyl(x, 19, 7, 3, 1.26, GILT, 0.16)
    for x in sorted([0, -99, 99][: tier + 1]):
        for side in [-1, 1]:
            box(x + side * 9, 71, -6, 4, 105, 7, "532f20", 0.65)
        for j in range(18):
            box(
                x,
                24 + 5.48 * j,
                -1,
                25,
                5.33,
                2.83,
                random.choice(["995335", "ab6541", "b76d49", "9a623f"]),
                0.36,
            )
        for side in [-1, 1]:
            for j in range(4):
                y = 28 + j * 30
                u = x + 12.4 * side
                cyl(u, y, -16, 2.25, 24, "6a422e", 0.45)
                cyl(u, y, 5.4, 2.44, 2, IVORY, 0.28)
                if j:
                    tube(
                        [(u, y - 30 * t / 8, 5 - 3.9 * sin(t * pi / 8)) for t in range(9)],
                        0.37,
                        "cb9557",
                    )
        lamp(x + 10, 115, 22)
    for y in [-107, -86, -65][: tier + 1 if tier < 3 else 0]:
        container(82, y, 3.6, ["d3603b", "2652af", "d19a45"][(-y - 65) // 21])
    if tier == 2:
        container(82, -93, 22, "478f92")
    if tier == 3:
        window_wall(80, -86, 4, 53, 55, 4, 13, 10, BLUE, MARBLE, 1)
        for k in range(3):
            band(80, -86, 56 + k * 4, 59 - k * 7, 61 - k * 7, MARBLE, 4, 3)
            band(80, -86, 59 + k * 4, 59 - k * 7, 61 - k * 7, glow("4382ff", 4), 4, 1)
        awning(80, -58, 18, 49, BLUE)
    for k in range(min(6, tier * 3)):
        crate(62 + (k % 3) * 15, -27 + 15 * (k // 3), 3.6)
    if tier >= 2:
        for k in [0, 1]:
            crate(67 + k * 15, -23, 17.7)
    beacon(-96, -12)
    lamp(117, 8, 31)
    lamp(-115, -89, 30)
    if tier >= 2:
        box(-10, -55, 3, 92, 72, 68, SMOKE, 0.95, 4, hidden=True)
    if tier:
        mobster(-34, 7, "252338", BRANDS[0])
        mobster(7, 5, "252338", BRANDS[0])
        light((-16, -4, 19), "ffac4f", 100, 6)
    realize()
    name = "yard-0" if tier == 2 else f"pier-{tier}"
    pack(render(name, 544, 384, 2.5, 36, bloom=0.51), name)


def clubhouse():
    reset()
    moon(3)
    random.seed(917)
    box(0, 0, -4, 240, 240, 4, STONE, hidden=True)
    band(0, 0, 0, 105, 83, LEAD, 6, 3)
    band(0, 0, 3, 101, 80, MARBLE, 6, 2)
    window_wall(0, 0, 5, 97, 76, 1, 23, 13, BLUE, MARBLE, 1)
    window_wall(0, 0, 29, 91, 68, 1, 16, 11, "477da1", SMOKE, 1)
    band(0, 0, 46, 97, 72, MARBLE, 4, 2)
    band(0, 0, 48, 98, 73, glow("4f9afd", 4), 4, 1)
    awning(49, 0, 22, 68, BLUE, True)
    for k in range(4):
        box(0, 50 - k * 3, 1.25 * k, 36, 3.58, 1.28, STONE, 0.21)
    for s in [-1, 1]:
        cyl(41 * s, 39, 3, 1.7, 24, IVORY, 0.33)
        cyl(41 * s, 39, 26, 2.15, 2, GILT, 0.28)
    sign("PIER 9", 0, 41, 21, 72, 17, glow("4382ff", 3))
    for k in range(2):
        y = -16 + k * 32
        roof = [
            (-52, y - 19, 49),
            (52, y - 19, 49),
            (52, y + 19, 49),
            (-52, y + 19, 49),
        ]
        loft([roof, rect(0, y, 63, 90, 1.8)], BLUE, 0.66)
        for j in range(-5, 6):
            x = 8.6 * j
            tube([(x, y - 18, 49.8), (x, y, 64), (x, y + 18, 49.8)], 0.51, LEAD)
    rod((24, -14, 56), (24, -14, 95), 0.62, GILT)
    box(32, -14, 82, 15, 0.76, 10, BLUE, 0.21)
    box(32, -14, 86, 15.22, 0.84, 2.1, IVORY, 0.18)
    oval(24, -14, 95, 1.18, 1.18, 1.18, GOLD)
    light((0, 54, 18), "ff9833", 56, 4)
    realize()
    pack(render("hq-0", 312, 312, 3, 73, bloom=0.38), "hq-0")


def buoy():
    reset()
    moon(0.53)
    lathe(0, 0, 0, [(0, 9), (3, 10), (5, 8), (8, 4)], RED, 24, 0.42)
    cyl(0, 0, 5, 7, 1, IVORY, 0.17)
    for k in range(4):
        a = k * pi / 2
        rod((5 * cos(a), 5 * sin(a), 6), (2 * cos(a), 2 * sin(a), 17), 0.66, IRON)
    cyl(0, 0, 17, 3, 1.3, IRON, 0.26)
    oval(0, 0, 20, 1.93, 1.93, 2.5, glow("ff4031", 7))
    realize()
    pack(render("buoy", 52, 52, 3, 11, bloom=0.47), "buoy")


if __name__ == "__main__":
    buoy()
    clubhouse()
    for stage in range(4):
        wharf(stage)
