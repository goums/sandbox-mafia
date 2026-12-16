import { Color } from "three";
import { Batch } from "./batch";

/** Shared structural colours. */
export const steel = "#56647c", tar = "#202638", ink = "#0b1020";
/** Blend the gang palette into the city's base materials. */
export const mix = (a: string, b: string, weight: number) => new Color(a).lerp(new Color(b), weight);

/** Lit window strips, with a shared canvas tile per variant. */
export function windows(b: Batch, x: number, y: number, z: number, w: number, h: number, d: number, seed: number, power = .75) {
  const variant = seed % 5;
  const map = b.art.shops.windows(variant, ["#ffc383", "#a4cfff", "#f37c84", "#89ece9", "#ffdb9f"][variant], h > 5 ? 3 : h > 2.7 ? 2 : 1);
  for (const s of [-1, 1]) {
    b.face(x, y, z + s * (d / 2 + .018), w - .66, h, map, power, 0, s < 0 ? Math.PI : 0);
    b.face(x + s * (w / 2 + .018), y, z, d - .77, h, map, power * .91, 0, s * Math.PI / 2);
  }
}

/** Parapet or light strip around all four elevations. */
export function lip(b: Batch, x: number, y: number, z: number, w: number, d: number, tone: Color | string, power = 0, size = .19) {
  for (const s of [-1, 1]) {
    b.box(x, y, z + s * (d - size) / 2, w, size, size, tone, power);
    b.box(x + s * (w - size) / 2, y, z, size, size, d - size * 2, tone, power);
  }
}
