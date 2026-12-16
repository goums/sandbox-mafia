import os
from forge import box, cyl, glow, light, loft, material, metal, pack, realize, render, reset, rgb

ASPHALT = metal("353d50", 0.08, 0.62)
SEA = metal("105657", 0.25, 0.34)


def wall(delta, z):
    a = -3300 - delta
    b = 3300 + delta
    d = 190 + delta
    e = -150 + delta
    return [(a, a, z), (b, a, z), (b, d, z), (e, d, z), (e, 530 + delta, z), (a, 530 + delta, z)]


def sea():
    box(0, 0, -38, 6900, 6900, 23, SEA)
    nodes = material(SEA).node_tree.nodes
    links = material(SEA).node_tree.links
    coords = nodes.new("ShaderNodeTexCoord")
    stretch = nodes.new("ShaderNodeVectorMath")
    stretch.operation = "SCALE"
    stretch.inputs["Scale"].default_value = 0.82
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 0.85
    noise.inputs["Detail"].default_value = 2.5
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.43
    bump.inputs["Distance"].default_value = 0.47
    links.new(coords.outputs["Object"], stretch.inputs[0])
    links.new(stretch.outputs["Vector"], noise.inputs["Vector"])
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    bsdf = nodes.get("Principled BSDF")
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    bsdf.inputs["Emission Color"].default_value = (*rgb("12667f"), 1)
    bsdf.inputs["Emission Strength"].default_value = 0.15


def city():
    reset()
    sea()
    light((1600, -2900, 2450), "c2d6ff", 260000, 1500, (0, 0, 0), 0.68)
    light((-700, 2800, 2100), "ffe7c7", 128000, 1800, (0, 0, 0), 0.7)
    loft([wall(1, -18), wall(1, -8)], "273e56", 1)
    loft([wall(0, -8), wall(0, 1)], "607187", 0.73)
    loft([wall(-8, 0), wall(-8, 1.18)], ASPHALT, 0.07)
    for i in range(4):
        for j in range(4):
            if (i, j) in [(3, 3), (2, 3)]:
                continue
            x = (i - 2) * 340
            y = (j - 2) * 340
            box(x, y, 1.23, 255, 255, 8, ASPHALT, 1.5, 15, hidden=True)
            for u, v in [(114, -41), (-114, 41), (60, -114), (-60, 114), (104, 100)]:
                light((x + u, y + v, 28), "ffae64", 585, 7.3)
    for k in range(-2138, 2670, 56):
        edge = [(k, 184 if k > -150 else 524)]
        if 180 < k < 510:
            edge.append((-156, k))
        for x, y in edge:
            cyl(x, y, 1, 4.6, 2.24, "394855", 0.51, 16)
            cyl(x, y, 3.2, 3.36, 4.2, "222939", 0.38, 16)
            cyl(x, y, 7.4, 3.62, 2.7, glow("ffd266", 4), 0.42, 16)
            cyl(x, y, 10, 3.85, 1, "343345", 0.27, 16)
            if k % 3:
                light((x, y, 11), "ffa445", 96, 4.4)
    for i in [-99, 0, 99]:
        light((i + 11, 455, 27), "ffac50", 305, 5)
    realize()
    im = render("waterfront", 5800, 3420, float(os.getenv("LEVEL", ".76")), 220, bloom=0)
    pack(im, "waterfront", 88)


if __name__ == "__main__":
    city()
