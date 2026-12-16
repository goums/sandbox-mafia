import { Color } from "three";
import type { GangPalette } from "../gangs/defs";
import { Batch, Effect } from "./batch";
import { random } from "./textures";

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

/** Roof-mounted condenser fans. */
export function aircon(b: Batch, x: number, y: number, z: number, count: number) {
  b.box(x, y + .28, z, 1.68 * count, .58, 1.66, "#71819a");
  b.pool(x + .35, y + .036, z + .18, count * 4 + 2, 4.8, "#030413", 1, "shade");
  for (let i = 0; i < count; i++) {
    const cx = x + (i - (count - 1) / 2) * 1.64;
    b.solid("disc", cx, y + .59, z, 1.33, .14, 1.33, tar);
    for (let k = 0; k < 3; k++) b.box(cx, y + .672, z, 1.11, .04, .109, steel, 0, k * Math.PI / 3);
    b.solid("disc", cx, y + .68, z, .26, .08, .26, "#8391a8");
  }
}

/** Wooden rooftop water tower. */
export function tank(b: Batch, x: number, y: number, z: number) {
  for (const s of [-1, 1]) for (const a of [-1, 1]) {
    b.beam(x + s * 1.16, y, z + a * 1.16, x + s * .82, y + 2.2, z + a * .82, .16, steel);
    b.beam(x + s * 1.1, y, z + a * 1.1, x - s * .88, y + 2.1, z + a * .88, .07, tar);
  }
  b.solid("disc", x, y + 3.35, z, 3.15, 3, 3.15, "#795450");
  for (let i = 0; i < 3; i++) b.solid("disc", x, y + 2.05 + i * 1.26, z, 3.29, .14, 3.29, steel);
  b.solid("cone", x, y + 5.33, z, 3.78, 1.14, 3.78, "#6f788e");
  b.solid("gem", x, y + 5.96, z, .24, .24, .24, "#ff364f", 3, Effect.Beacon);
}

/** Shared weathered roof surface. */
export function roofing(b: Batch, x: number, y: number, z: number, w: number, d: number, tint: Color) {
  const tile = b.art.shops.tile("roof", c => {
    const r = random(136);
    c.fillStyle = "#afb5cc"; c.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
      const u = i * 64, v = j * 32;
      c.fillStyle = r() > .5 ? "#fefaff1c" : "#575c7629"; c.fillRect(u, v, 64, 32);
      c.fillStyle = "#22253877"; c.fillRect(u, v, 64, 1); c.fillRect(u, v, 2, 32);
      for (let k = 0; k < 70; k++) {
        c.fillStyle = k % 2 ? "#141b2626" : "#ffffff36"; c.fillRect(u + r() * 64, v + r() * 32, r() * 3, 1);
      }
    }
    c.strokeStyle = "#090f3788"; c.lineWidth = 7; c.strokeRect(0, 0, 512, 128);
  });
  b.face(x, y + .023, z, w, d, tile, 1, -Math.PI / 2, 0, Effect.None, "shops", tint);
}

/** Lattice antenna with a blinking red light. */
export function aerial(b: Batch, x: number, y: number, z: number, h: number) {
  for (const s of [-1, 1]) {
    b.beam(x + s * .73, y, z, x, y + h, z, .114, steel);
    b.beam(x + s * .68, y, z, x - s * .43, y + h * .47, z, .097, steel);
    b.beam(x + s * .39, y + h * .47, z, x - s * .17, y + h * .78, z, .085, steel);
  }
  b.box(x, y + h + .47, z, .105, 1.4, .1, steel);
  b.box(x, y + h + 1.26, z, .25, .25, .25, "#ff294b", 4, 0, Effect.Beacon);
}

/** A project-specific industrial roof silhouette. */
export function serviceRoof(b: Batch, x: number, y: number, z: number, profile: number, palette: GangPalette, side: number) {
  const { neon, primary } = palette;
  const wall = mix("#46546c", primary, .17);
  const cx = x + side * 3.6;
  roofing(b, x, y, z, 11.91, 8.71, mix("#394666", primary, .11));
  if (profile === 0) {
    b.box(x, y + 1.29, z - 1.56, 10.12, 2.58, 4.68, wall);
    windows(b, x, y + 1.42, z - 1.56, 10.12, 1.46, 4.68, 3, .74);
    b.box(x, y + 2.65, z - 1.56, 10.39, .24, 4.93, steel);
    lip(b, x, y + 2.79, z - 1.56, 10.43, 4.97, neon, .82, .134);
    aircon(b, cx - side * .69, y + 2.78, z - 1.76, 2);
    aerial(b, x - side * 3.22, y + 2.78, z - 2.9, 2.82);
  } else if (profile === 1) {
    for (let i = -1; i <= 1; i++) {
      const sx = x + i * 3.53;
      b.box(sx, y + .23, z - 1.37, 2.54, .52, 4.71, steel);
      b.box(sx, y + .52, z - 1.37, 2.19, .12, 4.45, neon, .4);
      for (let j = -1; j <= 1; j++) b.box(sx, y + .64, z - 1.37 + j * 1.08, 2.41, .12, .108, tar);
    }
  } else if (profile === 2) {
    aircon(b, x - side * 3.19, y, z - 1.31, 2);
    tank(b, cx - side * .9, y + .1, z - 1.34);
    b.box(x, y + .17, z - 1.52, .24, .26, 4.77, steel);
  } else if (profile === 3) {
    b.box(cx - side * 1.07, y + .86, z - 1.54, 5, 1.75, 4.65, wall);
    b.box(cx - side * 1.07, y + 1.83, z - 1.54, 5.17, .14, 4.83, steel);
    for (let i = -1; i <= 1; i++) {
      const sx = cx - side * 1.07 + i * 1.29;
      b.solid("disc", sx, y + 2.63, z - 2.6, .92, 1.47, .92, "#804a48");
      b.solid("disc", sx, y + 3.37, z - 2.6, 1.12, .18, 1.12, steel);
      b.solid("disc", sx, y + 3.48, z - 2.6, .77, .05, .77, ink);
      b.face(sx, y + 4.09, z - 2.6, 2.7, 3.36, undefined, .16, -.49, 0, Effect.Smoke, "glow", "#c3d3ef");
    }
    aircon(b, x - side * 2.89, y, z - 1, 1);
  } else {
    aircon(b, x - side * 3.34, y, z - 1.97, 2);
    b.box(cx, y + .51, z - 1.4, 2.53, 1.04, 3.05, wall);
    b.box(cx, y + 1.06, z - 1.4, 2.74, .13, 3.31, steel);
    b.box(cx, y + .76, z + .17, 2.07, .22, .11, neon, .94);
    b.box(x + side * .34, y + .15, z - 1.98, .14, .2, 3.57, steel);
    aerial(b, cx, y + 1.12, z - 1.44, 3.71);
  }
}
