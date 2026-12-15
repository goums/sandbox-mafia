import { CanvasTexture, SRGBColorSpace } from "three";
import type { ProviderId } from "../types";
import { emblemSvg } from "./emblems";

const cache = new Map<string, CanvasTexture>();

/** A square canvas texture of the gang's emblem (transparent background). Fills in asynchronously once the SVG decodes; cached per id+size. */
export function emblemTexture(id: ProviderId, size = 256): CanvasTexture {
  const key = `${id}:${size}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  const img = new Image();
  img.onload = () => { canvas.getContext("2d")!.drawImage(img, 0, 0, size, size); tex.needsUpdate = true; };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(emblemSvg(id))}`;
  cache.set(key, tex);
  return tex;
}
