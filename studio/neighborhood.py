import random
from PIL import Image
from forge import box, cyl, glow, lathe, metal, moon, oval, pack, realize, render, reset, rod
from motor import motor, BRASS, CHROME, DARK, RED
from venues import INK, LEAD, SMOKE, OAK, band, window_wall, tiled_roof, tank
from streets import STONE, shrub, lamp, palma, filler


def suburbs(index):
    reset()
    moon(3.75)
    random.seed(182 + index)
    band(0, 0, -3, 268, 268, INK, 18, 3)
    band(0, 0, 0, 264, 264, STONE, 17, 3)
    band(0, 0, 3, 246, 246, "465466", 14, 1)
    if index in (0, 1):
        for x in [-66, 54]:
            for y in [-64, 52]:
                wall = random.choice(["827783", "6b696d", "897365", "877b75", "86726c"])
                floors = random.randint(1, 2)
                window_wall(x, y, 4, 69, 55, floors, 15, 13, wall, SMOKE, 1)
                tiled_roof(x, y, 5 + 15 * floors, 75, 61, 19)
                box(x - 19, y + 6, 17, 7, 8, 12 + 15 * floors, OAK, 0.65)
                box(x, y + 33, 5, 19, 8, 1.6, LEAD, 0.3)
                for k in [-1, 1]:
                    shrub(x + k * 24, y + 38, 4, 10)
        for j in [-90, -16, 72]:
            palma(-7, j, 52, 7)
    elif index == 2:
        for i in [-1, 1]:
            y = i * 57
            window_wall(-36, y, 4, 125, 95, 2, 17, 15, "72494a", SMOKE, 1)
            for n in range(3):
                box(-78 + n * 42, y, 40, 38, 88, 8, LEAD, 0.6)
                for k in range(-2, 3):
                    box(-78 + n * 42, y + k * 15, 48, 32, 2, 1, STONE, 0.18)
            for n in [0, 1]:
                x = 51 + n * 37
                lathe(x, y, 4, [(0, 16), (6, 17), (48, 17), (54, 15), (59, 4)], LEAD, 32, 0.54)
                for h in [9, 20, 48]:
                    cyl(x, y, h, 17.6, 1.6, SMOKE, 0.23)
        for i in [-1, 1]:
            x = 51 + i * 30
            lathe(x, 0, 4, [(0, 14), (12, 14), (18, 9), (86, 8), (89, 9)], "98483d", 24, 0.44)
            for z in (58, 72):
                cyl(x, 0, z, 9, 6, "968795")
            cyl(x, 0, 93, 6.5, 0.35, INK)
    elif index == 3:
        for x in [-67, 55]:
            for y in [-65, 54]:
                floors = random.randint(3, 6)
                window_wall(x, y, 4, 87, 84, floors, 14, 14, "57536a" if x < 0 else "6a575d", LEAD, 1)
                band(x, y, 4 + 14 * floors, 90, 87, STONE, 4, 2)
                if x * y > 0:
                    tank(x - 14, y, 6 + 14 * floors)
                else:
                    for k in [-18, 18]:
                        box(x + k, y, 6 + 14 * floors, 23, 29, 8, SMOKE, 0.4)
        for x in range(-90, 100, 30):
            shrub(x, 0, 4, 8)
    elif index == 4:
        band(0, 0, 4, 225, 225, "2b4d45", 9, 1)
        for n in range(29):
            x, y = random.randint(-97, 97), random.randint(-97, 97)
            if abs(x) < 23 or abs(y) < 23:
                continue
            rod((x, y, 4), (x, y, 31), 3, OAK)
            shrub(x, y, 22, 17)
        for i in [-1, 1]:
            box(i * 57, 0, 5, 105, 16, 0.7, "948272")
        box(0, 0, 5, 16, 225, 0.8, "948272")
        cyl(0, 0, 6, 32, 3, LEAD, 0.71)
        cyl(0, 0, 9, 28, 1, metal("267f85"))
        cyl(0, 0, 10, 8, 9, STONE, 0.31)
        oval(0, 0, 25, 6, 6, 6, BRASS)
        for i in [-1, 1]:
            lamp(i * 33, -17, 25)
    else:
        for i in [-1, 0, 1]:
            filler(i * 70, -66, i + 3)
            filler(i * 70, 63, i + 1)
            palma(i * 68, 26, 38, 4)
        for n in range(-5, 6):
            box(n * 19, 0, 4, 1, 22, 0.32, "b8ac95")
    lamp(98, 105, 26)
    lamp(-109, 23, 27)
    realize()
    pack(render("outer-" + str(index), 544, 422, 1.5, 65, bloom=0.2), "outer-" + str(index), 85)


def civic_vehicle(index):
    reset()
    moon(0.77)
    if index == 0:
        motor(3, 1, livery="111723")
        for s in [-1, 1]:
            box(-2, s * 7.73, 4.68, 12, 0.4, 4.19, "fbefd5", 0.16)
            cyl(-2, s * 8.03, 6.73, 1.8, 0.41 * s, BRASS, 0.12, 6, "y")
            cyl(-4, 3 * s, 17, 1.94, 1.54, DARK, 0.22)
            cyl(-4, 3 * s, 18.5, 1.64, 1.96, RED if s < 0 else glow("3a96ff", 4), 0.36)
    elif index == 1:
        motor(2, 2, livery="f4ebd7")
        for s in [-1, 1]:
            box(-12.9, 7.74 * s, 12.9, 13, 0.64, 1.95, "d52426", 0.16)
            box(-13, 8.64 * s, 8.7, 10.1, 0.66, 10.1, "ba2c20", 0.32)
            box(-13, 9.08 * s, 9.86, 2.41, 0.66, 7.74, "fff6c8", 0.12)
            box(-13, 9.08 * s, 12.42, 7.74, 0.66, 2.41, "fff6c8", 0.12)
        box(-13, 0, 20.14, 12.9, 15.33, 0.69, "f4ebd7", 0.21)
        box(-13, 0, 20.91, 11.63, 11.63, 0.4, "bc271f", 0.19)
        box(-13, 0, 21.33, 9, 2.73, 0.4, "fffbe4")
        box(-13, 0, 21.33, 2.73, 9, 0.42, "fffbe4")
        cyl(0, 0, 17.4, 2.1, 0.87, CHROME, 0.17)
        cyl(0, 0, 18.23, 1.88, 2.3, RED, 0.41)
    elif index == 2:
        motor(12, 1, livery="ffb418")
        for s in [-1, 1]:
            for k in range(13):
                box(k - 10, 7.94 * s, 7 - k % 2, 0.97, 0.34, 1, INK, 0.08)
        box(-4, 0, 17.3, 7, 3.5, 2.54, glow("ffcc39", 1.9), 0.28)
    else:
        motor(11, 2, livery="716452")
        box(-12.8, 0, 8.7, 14, 14, 10, "b8935d", 0.25)
        for k in range(5):
            box(-12.8, 0, 9 + 2 * k, 14.4, 14.35, 0.24, OAK)
        for k in [-1, 1]:
            box(-12.8 + k * 4, 0, 8.8, 0.66, 14.56, 10.33, DARK)
        box(-12.8, 0, 18.8, 14.4, 14.48, 0.45, "e6cf94")
    box(0, 0, -1, 90, 90, 0.94, "353854", hidden=True)
    realize()
    return [render(f"civic-{index}-{v}", 68, 60, 4, 10, bool(v), 0.29) for v in (0, 1)]


def pedestrian(index, step):
    reset()
    moon(0.43)
    skin = ["b66c4b", "d8915e", "8c4e32", "d9916a"][index]
    coat = ["262236", "fff5dc", "498da5", "b22f51"][index]
    for side in (-1, 1):
        stride = [0, 1, 0, -1][step] * side
        x = 1.3 * side
        y = 2.6 * stride
        z = 1 + max(stride, 0) * 0.5
        rod((x, 0, 7), (x, y, z), 1.03, INK)
        oval(x, y + 0.48, z, 1.22, 2, 0.91, OAK if index == 2 else DARK)
        rod((side * 2.63, 0, 11), (side * 3.55, -y, 7.4), 1.16, coat)
        oval(side * 3.55, -y, 7.18, 1, 0.88, 1.2, skin)
    lathe(
        0,
        0,
        0,
        [(4.85, 4 if index == 3 else 3), (8, 2.58), (11, 3.14), (12, 2.3)],
        coat,
        16,
        0.24,
        aspect=0.77,
    )
    oval(0, 0, 15.3, 3.68, 3.46, 3.95, skin)
    oval(0, 3.12, 14.9, 0.65, 0.66, 0.74, skin)
    for s in [-1, 1]:
        oval(s * 1.46, 3.08, 15.7, 0.49, 0.46, 0.66, INK)
    if index == 0:
        oval(0, 0, 17.38, 5.2, 4.48, 0.72, coat)
        lathe(0, 0, 17.42, [(0, 3.84), (3.8, 3.48), (4.13, 2.77)], coat, 20, 0.27)
        cyl(0, 0, 18, 3.95, 0.98, BRASS, 0.18)
        rod((0, 2.36, 11.8), (0, 2.36, 8.6), 0.5, "d42520")
    elif index == 1:
        cyl(0, 0, 18, 3.57, 2.9, "f4efdf", 0.44)
        for k in (-1, 0, 1):
            oval(k * 2, 0, 21.3, 2.2, 3.18, 2.15, "fffced")
        box(0, 2.14, 5.25, 4.63, 0.44, 5.36, "6491ab", 0.14)
    elif index == 2:
        oval(0, 0, 18, 4, 3.75, 2.13, "b06132")
        oval(0, 2.9, 17.33, 3.53, 2.4, 0.38, OAK)
    else:
        oval(0, -1.75, 16, 4.22, 3.5, 4.58, "3d2523")
        oval(0, 0, 18.26, 4.18, 3.64, 2.36, "d84453")
        oval(0, 0, 17.5, 5.66, 5, 0.49, "d84453")
        oval(0, 0, 11.7, 2.56, 2.52, 0.52, "ffe2ae")
    realize()
    return [render(f"walk-{index}-{step}-{v}", 24, 40, 3, 15, bool(v), 0) for v in (0, 1)]


def actors():
    cars = Image.new("RGBA", (544, 960))
    people = Image.new("RGBA", (576, 480))
    for i in range(4):
        for v, im in enumerate(civic_vehicle(i)):
            cars.paste(im, (v * 272, i * 240))
        for step in range(4):
            for v, im in enumerate(pedestrian(i, step)):
                people.paste(im, ((step * 2 + v) * 72, i * 120))
    pack(cars, "civic", 94)
    pack(people, "people", 94)
    reset()
    moon(0.31)
    enamel = metal("e53823", 0.26, 0.31)
    lathe(
        0,
        0,
        0,
        [(0, 4.1), (2, 4.1), (2.5, 3.3), (11, 3.3), (12, 3.8), (13, 3.8), (15, 2), (15.5, 1)],
        enamel,
        24,
        0.15,
    )
    for side in [-1, 1]:
        cyl(3 * side, 0, 8, 1.94, side * 2.5, BRASS, 0.16, 12, "x")
    cyl(0, 0, 15, 1.22, 1.6, CHROME, 0.11, 6)
    cyl(0, 0, 11.3, 3.85, 0.77, BRASS, 0.15)
    realize()
    pack(render("hydrant", 22, 30, 3, 11), "hydrant")


if __name__ == "__main__":
    actors()
    for index in range(6):
        suburbs(index)
