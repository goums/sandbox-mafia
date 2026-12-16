import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from "three";
import { GANG_IDS, type ProviderId } from "../types";
import { GANG_BASE } from "./defs";
import { monogram } from "./emblems";
import { loadLogo, logoInfo, logoPlate, onLogoChange } from "./logos";

export { logoInfo };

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

function paint(texture: CanvasTexture, id: ProviderId, x: number, y: number, size: number) {
  const context = texture.image?.getContext("2d");
  if (!context) return;
  const draw = (image: HTMLImageElement | null) => {
    const { initial, ink, background } = monogram(id);
    context.clearRect(x, y, size, size);
    context.fillStyle = image ? logoPlate(id) : background;
    context.beginPath();
    context.roundRect(x, y, size, size, size * .18);
    context.fill();
    if (image) {
      const scale = size * .82 / Math.max(image.naturalWidth, image.naturalHeight);
      const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
      context.drawImage(image, x + (size - w) / 2, y + (size - h) / 2, w, h);
    } else {
      context.fillStyle = ink;
      context.textAlign = "center";
      context.font = `bold ${size * .59}px sans-serif`;
      context.fillText(initial, x + size / 2, y + size * .62);
      context.font = `bold ${size * .14}px sans-serif`;
      context.fillText(GANG_BASE[id].provider, x + size / 2, y + size * .84, size * .86);
    }
    texture.needsUpdate = true;
  };
  draw(null);
  onLogoChange((changed, image) => { if (changed === id) draw(image); });
  const ready = logoInfo(id).ready;
  const result = loadLogo(id);
  if (ready) void result.then(draw);
}

/** Square, cached logo plate. Text is visible until a CORS-clean mark arrives. */
export function emblemTexture(id: ProviderId, size = 256): CanvasTexture {
  const key = `${id}:${size}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const texture = blank(size);
  cache.set(key, texture);
  paint(texture, id, 0, 0, size);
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
    paint(texture, id, x + gutter, y + gutter, size - 2 * gutter);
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
