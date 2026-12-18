import math
import os
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
from math import sin, cos, pi, radians, sqrt

import bpy
import bmesh
from mathutils import Vector
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = Path(os.getenv("OUTPUT", ROOT / "city"))
CACHE = Path(os.getenv("CACHE", ROOT / "dist" / "bakes"))
OUTPUT.mkdir(exist_ok=True, parents=True)
CACHE.mkdir(exist_ok=True, parents=True)

BRANDS = [
    "263FA9",
    "702CF6",
    "F06A3C",
    "3ECF8E",
    "FFC547",
    "819B68",
    "6EE7F9",
    "10B981",
    "F04C24",
    "B2FAB4",
    "5B3FD9",
    "00AAFF",
    "D9A07A",
    "D88D26",
    "CA5551",
    "E27D4E",
]
SCALE = 0.1
PROJECTION = 0.51
UP = sqrt(2 * (1 - PROJECTION**2))
groups = defaultdict(lambda: ([], []))


def rgb(hexcolor):
    return tuple((int(hexcolor[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


def tint(a, b, t):
    return "".join(
        f"{round(int(a[i : i + 2], 16) * (1 - t) + int(b[i : i + 2], 16) * t):02x}" for i in (0, 2, 4)
    )


def metal(color, strength=0.68, rough=0.28):
    return color, strength, rough, 0


def glow(color, power=2.5):
    return color, 0.08, 0.32, power


@lru_cache(None)
def material(spec):
    col, m, r, e = (spec, 0, 0.63, 0) if isinstance(spec, str) else spec
    mat = bpy.data.materials.new(str(spec))
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*rgb(col), 1)
    bsdf.inputs["Metallic"].default_value = m
    bsdf.inputs["Roughness"].default_value = r
    if e:
        bsdf.inputs["Emission Color"].default_value = (*rgb(col), 1)
        bsdf.inputs["Emission Strength"].default_value = e
        mat.cycles.emission_sampling = "NONE"
    if m > 0.15:
        bsdf.inputs["Coat Weight"].default_value = 0.42
        bsdf.inputs["Coat Roughness"].default_value = 0.2
    return mat


def mesh(mat, verts, faces, bevel=0, smooth=False, hidden=False):
    v, f = groups[mat, bevel, smooth, hidden]
    k = len(v)
    v.extend((x * SCALE, -y * SCALE, z * SCALE) for x, y, z in verts)
    f.extend(tuple(i + k for i in face) for face in faces)


def loft(rings, mat, b=0, smooth=False, hidden=False):
    size = len(rings[0])
    faces = [tuple(range(size)), tuple(range((len(rings) - 1) * size, len(rings) * size))]
    for j in range(len(rings) - 1):
        for i in range(size):
            a = j * size + i
            k = j * size + (i + 1) % size
            faces.append((a, k, k + size, a + size))
    mesh(mat, [pt for ring in rings for pt in ring], faces, b, smooth, hidden)


def rect(x, y, z, w, d, r=0, angle=0):
    a = radians(angle)
    if r:
        points = [
            (sx * (w / 2 - r) + r * cos(t * pi / 12), sy * (d / 2 - r) + r * sin(t * pi / 12))
            for sx, sy, start in [(1, 1, 0), (-1, 1, 6), (-1, -1, 12), (1, -1, 18)]
            for t in range(start, start + 7)
        ]
    else:
        points = [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]
    return [(x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a), z) for u, v in points]


def box(x, y, z, w, d, h, mat, b=0, r=0, angle=0, hidden=False):
    loft([rect(x, y, z + t * h, w, d, r, angle) for t in (0, 1)], mat, b, hidden=hidden)


def lathe(x, y, z, rings, mat, n=32, b=0, axis="z", aspect=1, smooth=False):
    def orient(a, b, c):
        if axis == "y":
            return (x + a, y + c, z + b)
        if axis == "x":
            return (x + c, y + a, z + b)
        return (x + a, y + b, z + c)

    loft(
        [
            [orient(r * cos(j * 2 * pi / n), r * sin(j * 2 * pi / n) * aspect, h) for j in range(n)]
            for h, r in rings
        ],
        mat,
        b,
        smooth,
    )


def cyl(x, y, z, r, h, mat, b=0, n=32, axis="z", aspect=1):
    lathe(x, y, z, [(0, r), (h, r)], mat, n, b, axis, aspect)


def oval(x, y, z, w, d, h, mat, n=16):
    lathe(
        x,
        y,
        z,
        [(h * sin(i * pi / 12), w * cos(i * pi / 12)) for i in [-5.94, *range(-5, 6), 5.94]],
        mat,
        n,
        aspect=d / w,
        smooth=True,
    )


def rod(a, b, r, mat, n=10):
    vec = (Vector(b) - Vector(a)).normalized()
    v = vec.orthogonal().normalized()
    u = vec.cross(v)
    loft(
        [
            [Vector(pt) + r * (u * cos(t * 2 * pi / n) + v * sin(t * 2 * pi / n)) for t in range(n)]
            for pt in (a, b)
        ],
        mat,
    )


def tube(points, r, mat, n=8):
    for a, b in zip(points, points[1:]):
        rod(a, b, r, mat, n)
    for x, y, z in points[1:-1]:
        oval(x, y, z, r, r, r, mat, 8)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    groups.clear()
    material.cache_clear()
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.render.film_transparent = True
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 4
    scene.cycles.samples = int(os.getenv("SAMPLES", 8))
    scene.cycles.max_bounces = 3
    scene.cycles.diffuse_bounces = 1
    scene.cycles.glossy_bounces = 2
    scene.cycles.sample_clamp_indirect = 3
    scene.cycles.use_denoising = True
    scene.cycles.pixel_filter_type = "BLACKMAN_HARRIS"
    scene.cycles.filter_width = 1.25
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = -0.37
    scene.world = bpy.data.worlds.new("Twilight sky")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.29, 0.41, 0.69, 1)
    bg.inputs[1].default_value = 0.55
    camera = bpy.data.objects.new("Vibe City", bpy.data.cameras.new("Orthographic"))
    scene.collection.objects.link(camera)
    camera.data.type = "ORTHO"
    camera.data.clip_end = 800
    scene.camera = camera
    return scene


def realize():
    scene = bpy.context.scene
    for (spec, b, smooth, hidden), (v, f) in groups.items():
        data = bpy.data.meshes.new(str(spec))
        data.from_pydata(v, [], f)
        bm = bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.to_mesh(data)
        bm.free()
        data.materials.append(material(spec))
        obj = bpy.data.objects.new(str(spec), data)
        scene.collection.objects.link(obj)
        if hidden:
            obj.visible_camera = False
        if smooth or b:
            data.polygons.foreach_set("use_smooth", np.ones(len(data.polygons), dtype=bool))
        if b:
            mod = obj.modifiers.new("Cast radius", "BEVEL")
            mod.width = b * SCALE
            mod.segments = 3
            mod.limit_method = "ANGLE"
            mod.angle_limit = radians(32)
            mod.harden_normals = True
            normal = obj.modifiers.new("Planar highlights", "WEIGHTED_NORMAL")
            normal.keep_sharp = True
    groups.clear()


def light(pos, color, power, size, target=None, ratio=1):
    kind = "AREA" if target else "POINT"
    data = bpy.data.lights.new("Lantern", kind)
    data.color = rgb(color)
    data.energy = power
    if target:
        data.shape = "RECTANGLE"
        data.size = size * SCALE
        data.size_y = size * ratio * SCALE
    else:
        data.shadow_soft_size = size * SCALE
    lamp = bpy.data.objects.new(kind, data)
    bpy.context.scene.collection.objects.link(lamp)
    lamp.location = Vector((pos[0], -pos[1], pos[2])) * SCALE
    if target:
        aim = Vector((target[0], -target[1], target[2])) * SCALE
        lamp.rotation_euler = (aim - lamp.location).to_track_quat("-Z", "Y").to_euler()


def moon(span=1):
    def area(coords, col, power, width, ratio):
        light([i * span for i in coords], col, power * span**2, width * span, (0, 0, 0), ratio)

    area((65, 12, 77), "fff0e4", 710, 36, 1.3)
    area((-57, 48, 45), "a8cfff", 510, 48, 0.48)
    area((-10, -55, 60), "95afff", 1280, 41, 0.46)
    area((8, 59, 15), "ffba86", 175, 26, 0.22)


def render(name, width, height, scale, offset=0, back=False, bloom=0.36):
    scene = bpy.context.scene
    angle = math.asin(PROJECTION)
    camera = scene.camera
    sign = -1 if back else 1
    direction = Vector((sign * cos(angle) / sqrt(2), -sign * cos(angle) / sqrt(2), sin(angle)))
    camera.location = direction * 230 + Vector((0, 0, offset * SCALE / UP))
    camera.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
    camera.data.ortho_scale = max(width, height) * SCALE / sqrt(2)
    scene.render.resolution_x = round(width * scale)
    scene.render.resolution_y = round(height * scale)
    path = CACHE / f"{name}.png"
    if os.getenv("SAVE_BLEND"):
        bpy.ops.wm.save_as_mainfile(filepath=str(CACHE / f"{name}.blend"))
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    image = Image.open(path).convert("RGBA")
    image = ImageEnhance.Color(image).enhance(1.22)
    if bloom:
        data = np.array(image).astype(float) / 255
        bright = np.clip((data[:, :, :3].max(axis=2) - 0.87) / 0.13, 0, 1) * data[:, :, 3]
        radiance = Image.fromarray(np.uint8(data[:, :, :3] * bright[:, :, None] * 255))
        lightfield = sum(
            np.asarray(radiance.filter(ImageFilter.GaussianBlur(scale * s))).astype(float) / 255 * w
            for s, w in [(1.5, 0.7), (5, 1.1), (13, 1)]
        )
        result = 1 - (1 - data[:, :, :3]) * np.clip(1 - lightfield * bloom, 0, 1)
        data[:, :, :3] = result
        image = Image.fromarray(np.uint8(np.clip(data * 255, 0, 255)))
        image.save(path)
    return image


def pack(image, name, quality=92):
    image.save(OUTPUT / f"{name}.webp", quality=quality, method=6, alpha_quality=95)


def livery(image, index):
    if index not in (1, 10):
        return image
    pixels = np.asarray(image).astype(float)
    blue = np.maximum(0, pixels[:, :, 2] - np.maximum(pixels[:, :, 1], pixels[:, :, 0]))
    pixels[:, :, 0] += blue * (0.56 if index == 1 else 0.37)
    pixels[:, :, 1] -= blue * 0.1
    return Image.fromarray(np.uint8(np.clip(pixels, 0, 255)))
