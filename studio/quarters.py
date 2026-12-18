import random

from forge import (
    BRANDS,
    box,
    cyl,
    glow,
    light,
    livery,
    metal,
    moon,
    oval,
    pack,
    realize,
    render,
    reset,
    tint,
)
from PIL import Image
from streets import STONE, bench, fountain, lamp, mobster, palma, shrub
from venues import (
    GILT,
    GOLD,
    INK,
    LEAD,
    MARBLE,
    NAMES,
    ONYX,
    SMOKE,
    awning,
    band,
    sign,
    tank,
    text,
    tiled_roof,
    window_wall,
)


def storefront(i, opened):
    reset()
    moon(2.2)
    random.seed(971 + i)
    brand = BRANDS[i]
    paint = metal(tint("1b2039", brand, 0.72), 0.35, 0.41)
    wall = tint(["765357", "454c63", "835d50", "557477"][i % 4], brand, 0.3)
    neon = glow(tint(brand, "ffffff", 0.35), 4) if opened else paint
    box(0, 0, -4, 240, 240, 4, STONE, hidden=True)
    for k, mat in enumerate([LEAD, MARBLE, SMOKE]):
        band(0, 0, k, 89 - k * 2, 68 - k * 2, mat, 5, 1)
    box(0, 0, 3, 79, 57, 24, wall, 0.8, 3)
    for j in range(5):
        x = (j - 2) * 14
        bottom = 3 if j == 2 else 7
        pane = glow("ffb154", 1.75) if opened or j == 2 else SMOKE
        box(x, 29, bottom, 12, 1.2, 22 - bottom, ONYX, 0.25)
        box(x, 29.7, bottom + 1, 10.5, 0.4, 20 - bottom, pane, 0.16)
        box(x, 30, bottom, 0.65, 0.7, 22 - bottom, GILT, 0.15)
        box(x, 30, 17, 11.8, 0.7, 0.8, GILT, 0.14)
        if j != 2:
            box(x, 30.4, 6, 13, 2.5, 1.5, MARBLE, 0.22)
    for j in [-1, 0, 1]:
        y = j * 15
        box(40, y, 7, 1.6, 12, 14, ONYX, 0.3)
        box(41, y, 8, 0.6, 10, 12, glow("ffb756", 1.6) if opened else SMOKE)
        for k in range(3):
            box(41.5, y, 9 + k * 4, 0.7, 10, 0.73, LEAD, 0.1)
    awning(40, 0, 24, 48, paint, True)
    band(0, 0, 25, 82, 61, GILT, 3, 2)
    band(0, 0, 27, 84, 63, neon, 3, 1.3)
    band(0, 0, 28.3, 85, 64, paint, 3, 2)
    z = 30
    if opened:
        window_wall(0, -2, z, 68, 49, 2, 14, 11, wall, paint, 2)
        z += 28
        band(0, -2, z, 72, 54, neon, 4, 1)
        band(0, -2, z + 1, 73, 55, paint, 4, 2)
        z += 3
        sign(NAMES[i], 0, 34, 22, 65, 16, neon)
    else:
        box(0, 33, 22, 65, 8, 14, ONYX, 0.65, 1.6)
        text(NAMES[i], 0, 37.3, 29, 55, 7.8, glow("ffd691", 0.6))
        for side in [-1, 1]:
            box(0, 33, 29 + side * 6, 66, 8.6, 1, GILT, 0.27)
    if i in [0, 7, 9, 12]:
        tiled_roof(0, -2, z, 74, 55, 13)
    elif i in [2, 11, 5]:
        tank(9, -6, z, 11)
    else:
        for k in range(2 + i % 2):
            band(0, -2, z + k * 2, 57 - k * 7, 38 - k * 6, paint, 4, 2)
        for k in [-1, 1]:
            box(k * 11, -3, z + 5, 15, 14, 5, LEAD, 0.8)
            cyl(k * 11, -3, z + 10, 5.7, 0.5, INK)
            for j in range(-2, 3):
                box(k * 11, -3 + j * 2, z + 10.5, 10, 0.8, 0.4, SMOKE)
    for k in range(3):
        box(0, 38 - k * 2.6, k, 20, 3, 1.12, MARBLE, 0.2)
    for s in [-1, 1]:
        oval(s * 9, 31, 16, 0.92, 0.92, 1.35, GOLD)
    light((0, 40, 11), "ff994c", 42 if opened else 11, 3)
    if opened:
        light((45, 10, 30), brand, 45, 4)
    realize()
    return livery(render(f"store-{i}-{int(opened)}", 176, 176, 2, 41, bloom=0.42), i)


def annex(x, y, style):
    floors = {"mill": 3, "villa": 3, "marina": 5, "tower": 5}[style] + (1 if x > 0 else -1)
    wall = {"mill": "9c4f3c", "villa": "baa585", "marina": "386589", "tower": "444c68"}[style]
    trim = {"mill": LEAD, "villa": MARBLE, "marina": MARBLE, "tower": GILT}[style]
    neon = glow("72e8ff", 3.5) if style == "marina" else GOLD
    window_wall(x, y, 4, 53, 46, floors, 13, 9, wall, trim, 2 if style == "tower" else 1)
    for j in range(1, floors + 1):
        band(x, y, 4 + j * 13, 56, 49, LEAD, 4, 1)
    z = 5 + floors * 13
    if style == "villa":
        tiled_roof(x, y, z, 61, 56, 16)
    elif style == "mill":
        band(x, y, z, 57, 51, SMOKE, 3, 3)
        tank(x, y, z + 3, 11)
    else:
        for k in range(3):
            band(x, y, z + k * 3, 56 - k * 8, 49 - k * 8, ONYX, 4, 3)
            band(x, y, z + k * 3 + 2, 57 - k * 8, 50 - k * 8, neon, 4, 0.9)
        if style == "tower":
            cyl(x, y, z + 9, 6, 5, GILT)
            oval(x, y, z + 15, 3, 3, 3, GOLD)
    awning(x, y + 23, 18, 43, "933c32" if style in ["tower", "mill"] else "207280")
    light((x, y + 28, 14), "ffaa51", 32, 3)


def grounds(tier, style="tower"):
    reset()
    random.seed(701 + tier)
    moon(3.85)
    band(0, 0, -3, 264, 264, INK, 18, 3)
    band(0, 0, 0, 260, 260, STONE, 17, 3)
    band(0, 0, 3, 253, 253, "515c73", 14, 0.35)
    band(0, 0, 3.3, 215, 215, "39445b", 12, 0.25)
    for k in range(-6, 7):
        for side in [-1, 1]:
            box(k * 18, side * 118, 3.35, 0.52, 17, 0.14, "293149")
            box(side * 118, k * 18, 3.35, 17, 0.52, 0.14, "293149")
    for s in [-1, 1]:
        lamp(s * 112, -s * 46, 29)
        x, y = s * 77, -s * 77
        if tier == 3:
            annex(x, y, style)
            palma(s * 59, -s * 42, 57, s * 7)
        elif (style == "yard" and s > 0) or (style == "garden" and s < 0):
            for k in [-1, 1]:
                box(x + k * 9, y - 7, 3.6, 17, 30, 12, "784e36" if k == 1 else "4b7062", 0.7, 1.8)
                for j in [-1, 0, 1]:
                    box(x + k * 9 + j * 5, y - 7, 15.6, 1.1, 28, 0.32, GILT)
            shrub(x + 1, y + 21, 3.6, 9)
        else:
            band(x, y, 3.6, 57, 52, LEAD, 6, 2)
            band(x, y, 5.6, 53, 48, "264249", 5, 1)
            for k in [-1, 1]:
                shrub(x + k * 11, y - k * 8, 6, 12)
            if tier or (s == -1 and style != "yard") or style == "garden":
                palma(x, y, 57, 8 * s)
        if tier:
            mobster(21 * s, 68, "262335", "df9e62")
            lamp(s * 52, -s * 114, 29)
    if tier == 3:
        fountain(77, 77)
        for x in [-23, 16, 55]:
            box(91, x, 3.7, 31, 1.1, 0.15, STONE)
    else:
        bench(57 if style == "tower" else -33, 90 if style == "tower" else 83)
        for k in range(5):
            x = -61 + k * 25
            box(x, -76, 3.7, 1, 36, 0.15, STONE)
        for k in [-1, 0, 1]:
            shrub(70 + k * 12, 74, 3.5, 7)
        if style == "garden":
            palma(68, 69, 41, -7)
        if tier:
            palma(72, 79, 50, 6)
    for k in range(3):
        shrub(-81 + 20 * k, -92, 3.6, 10)
    if tier:
        light((0, 54, 15), "ff953b", 61, 5)
    realize()
    name = f"grounds-{tier}" if style == "tower" else f"grounds-{style}"
    pack(render(name, 544, 384, 2.25, 36), name, 89)


if __name__ == "__main__":
    for tier in [0, 1, 3]:
        grounds(tier)
    for style in ["marina", "mill", "villa"]:
        grounds(3, style)
    for style in ["yard", "garden"]:
        grounds(0, style)
    for stage in range(2):
        atlas = Image.new("RGBA", (4 * 352, 4 * 352))
        for i in range(len(BRANDS)):
            atlas.paste(storefront(i, stage), (i % 4 * 352, i // 4 * 352))
        pack(atlas, f"stores-{stage}")
