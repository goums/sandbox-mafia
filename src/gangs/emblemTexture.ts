import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from "three";
import { GANG_IDS, type ProviderId } from "../types";
import { emblemSvg } from "./emblems";

const cache = new Map<string, CanvasTexture>();
const atlases = new Map<number, EmblemAtlas>();
const GRID = 4;

interface EmblemAtlas {
  texture: CanvasTexture;
  uv(id: ProviderId): [number, number, number, number];
}

function blank(size: number): CanvasTexture {
  const canvas = typeof document === "undefined" ? undefined : document.createElement("canvas");
  if (canvas) canvas.width = canvas.height = size;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  return texture;
}

async function paint(texture: CanvasTexture, id: ProviderId, x: number, y: number, size: number) {
  try {
    const context = texture.image?.getContext("2d");
    if (!context) return;
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(emblemSvg(id))}`;
    await image.decode();
    context.drawImage(image, x, y, size, size);
    texture.needsUpdate = true;
  } catch {
    // A failed SVG decode leaves just this decal transparent.
  }
}

/** A square canvas texture of the gang's emblem (transparent background). Fills in asynchronously once the SVG decodes; cached per id+size. */
export function emblemTexture(id: ProviderId, size = 256): CanvasTexture {
  const key = `${id}:${size}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const texture = blank(size);
  cache.set(key, texture);
  void paint(texture, id, 0, 0, size);
  return texture;
}

/** Cached 4×4 decal grid. Size is per tile; UV bounds use Three's bottom-left origin. */
export function emblemAtlas(size = 128): EmblemAtlas {
  const hit = atlases.get(size);
  if (hit) return hit;
  const texture = blank(size * GRID);
  const gutter = Math.floor(size / 32);
  GANG_IDS.forEach((id, index) => {
    const x = index % GRID * size;
    const y = Math.floor(index / GRID) * size;
    void paint(texture, id, x + gutter, y + gutter, size - 2 * gutter);
  });
  const atlas: EmblemAtlas = {
    texture,
    uv(id) {
      const index = GANG_IDS.indexOf(id);
      const u = index % GRID / GRID;
      const v = 1 - Math.floor(index / GRID) / GRID;
      return [u, v - 1 / GRID, u + 1 / GRID, v];
    },
  };
  atlases.set(size, atlas);
  return atlas;
}
