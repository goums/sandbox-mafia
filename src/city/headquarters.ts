import { GANG_BASE, type GangPalette } from "../gangs/defs";
import type { Lot } from "../layout";
import type { ProviderId } from "../types";
import { Batch, Effect } from "./batch";
import { aerial, ink, lip, mix, roofing, steel, tar, windows } from "./facades";
import { Layer } from "./growth";
import { harborMaster } from "./marina";

function crown(b: Batch, x: number, y: number, z: number, id: ProviderId, p: GangPalette) {
  const { primary, secondary, neon } = p;
  for (const side of [-1, 1]) {
    const cx = x + side * 5.26;
    const height = id === "luxor" ? 6.9 + side : id === "depot" ? 4.6 : 2.23;
    if (id === "luxor" || id === "depot" || id === "instabox") {
      b.box(cx, y + height / 2, z, 1.15, height, 1.39, primary);
      b.box(cx, y + height / 2, z + .77, .36, height, .22, neon, 1.9);
      b.solid("cone", cx, y + height + .8, z, 1.6, 1.9, 1.6, secondary, 1.66);
    } else if (id === "archil") {
      b.box(cx, y + 1.93, z, 2.12, 3.86, 2.02, p.dark);
      for (let i = 0; i < 3; i++) {
        const cy = y + .65 + 1.26 * i;
        b.box(cx, cy, z + 1.03, 1.86, 1.08, .18, primary);
        b.box(cx, cy, z + 1.17, .84, .21, .12, secondary, 1.7);
      }
      b.box(cx, y + 3.91, z, 2.26, .16, 2.17, neon, 1.72);
    } else if (id === "avrea") {
      b.solid("disc", cx, y + 1.04, z, 2.64, 2.09, 2.64, secondary);
      b.solid("disc", cx, y + 2.11, z, 2.81, .27, 2.81, neon, 1.82);
      b.solid("gem", cx, y + 2.35, z, 3.02, 2.84, 3.02, primary);
      b.solid("gem", cx, y + 3.92, z, .56, .64, .56, neon, 2.5);
    } else if (id === "munito" || id === "orble" || id === "briq") {
      for (let i = 0; i < 3; i++) {
        b.box(cx, y + .69 + i * 1.43, z - i * .39, 1.58, 1.31, 1.5, primary);
        b.box(cx, y + .97 + i * 1.43, z - i * .39 + .77, 1.19, .23, .12, i === 2 ? secondary : neon, 2);
      }
    } else if (id === "boat" || id === "agents37" || id === "styne") {
      for (let i = 0; i < 3; i++) {
        b.box(cx, y + .4 + i * .76, z - i * .63, 2.12, .7, 3.8 - i, primary);
        b.box(cx, y + .65 + i * .76, z + 1.9 - i * 1.13, 2.16, .12, .19, neon, 1.7);
      }
    } else {
      b.solid("disc", cx, y + 1.41, z, 2.45, 2.84, 2.45, primary);
      for (let i = 0; i < 3; i++) b.solid("disc", cx, y + 1.1 + i * .84, z, 2.55, .12, 2.55, neon, 1.49);
      b.solid("gem", cx, y + 3.2, z, 1.6, 1.55, 1.6, id === "celesto" ? secondary : neon, 1.23);
    }
  }
}

function storefront(b: Batch, lot: Lot, id: ProviderId) {
  const { x, z } = lot, { palette: p, name, provider } = GANG_BASE[id];
  const cz = z - 2.8;
  b.pad(x, .011, z, 13.74, 13.92, "#252837");
  for (let i = -2; i <= 2; i++) b.pad(x + i * 2.99, .024, z + 3.48, .071, 5.22, "#6f7483", .42);
  b.box(x, 1.69, cz, 8.27, 3.34, 6.26, mix("#3b3f51", p.primary, .16));
  b.box(x, 3.52, cz, 8.65, .38, 6.59, steel);
  roofing(b, x, 3.71, cz, 8.44, 6.37, mix("#363e55", p.primary, .11));
  b.box(x - 1.17, 1.58, cz + 3.22, 5.14, 2.42, .18, ink);
  b.box(x + 2.55, 1.39, cz + 3.21, 1.88, 2.79, .18, tar);
  for (let i = 0; i < 9; i++) b.box(x - 1.17, .61 + i * .23, cz + 3.35, 5.14, .073, .075, "#475269");
  b.box(x, 3.23, cz + 3.43, 8.31, .18, .69, p.neon, .6);
  b.emblem(id, x - 2.73, 4.69, cz + 1.46, 2.37, -.92);
  b.face(x + 1.25, 4.57, cz + 1.46, 5.68, 2.36, b.art.shops.marquee(provider, name, p.neon), .95, -.92);
  b.face(x, 1.74, cz + 3.64, 4.47, 1.22, b.art.shops.sign("CLOSED", "#ff7345", "poster"), 1.19, -.44);
  b.pool(x, .14, cz + 4.16, 8, 5.55, "#fe8345", .12);
  b.face(x, 4.56, cz - 1.79, 6.07, 1.88, b.art.shops.sign("NO KEY", "#ff5939", "poster"), 1, -1.11, 0, Effect.NoKey);
  b.face(x, 4.56, cz - 1.79, 6.07, 1.88, b.art.shops.sign("OFFLINE", "#ffac33", "poster"), 1, -1.11, 0, Effect.Caution);
  b.face(x, .88, cz + 3.77, 8.3, .53, b.art.shops.hazard(), 1, -.6, 0, Effect.Caution);
  for (const s of [-1, 1]) {
    b.box(x + s * 5.82, .64, z + 5.92, .23, 1.21, .23, steel);
    b.box(x + s * 5.82, 1.23, z + 5.92, .24, .18, .24, "#ffad46", .52);
  }
}

/** The empty storefront, then progressively larger headquarters layers. */
export function headquarters(b: Batch, lot: Lot, id: ProviderId) {
  const { x, z } = lot, { palette: p, name, provider } = GANG_BASE[id];
  const { primary, neon, dark } = p;
  const h = id === "boat" ? 8.34 : 12.48 + (b.area * 5 % 7) * .65;
  b.layer(lot, Layer.Storefront);
  storefront(b, lot, id);
  b.layer(lot, Layer.Tower);
  b.pool(x + .65, .127, z, 33, 33, ink, 1, "shade");
  b.box(x, 2.59, z, 14.45, 5.2, 13.56, mix("#36425d", primary, .52));
  windows(b, x, 2.84, z, 14.45, 3.04, 13.56, b.area, .87);
  b.box(x, 5.25, z, 14.84, .7, 13.92, dark);
  lip(b, x, 5.56, z, 14.92, 14.06, neon, 1.64);
  b.box(x, (h + 5.48) / 2, z - 1, 12.71, h - 5.48, 11.4, mix("#363e53", primary, .57));
  windows(b, x, (h + 5.5) / 2, z - 1, 12.71, h - 6.32, 11.4, b.area, .94);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const cx = x + s * (4.39 + i * .8);
      b.box(cx, h * .5, z + 5.45, .51, h + .5 - i * .6, 2.6, primary);
      b.box(cx, h * .5, z + 6.88, .165, h - i * .7, .19, neon, 1.6);
    }
  }
  b.box(x, 1.89, z + 6.95, 5.38, 3.79, .41, dark);
  for (const s of [-1, 1]) b.box(x + s * 1.16, 1.65, z + 7.18, 2.19, 3.25, .12, neon, .46);
  b.box(x, 3.91, z + 6.97, 6.98, .47, 2.2, primary);
  b.box(x, 3.85, z + 8.05, 7, .17, .15, neon, 2.4);
  b.box(x, h, z - 1, 13.56, .68, 12.14, dark);
  lip(b, x, h + .33, z - 1, 13.61, 12.2, neon, 2.07, .21);
  if (id === "boat") harborMaster(b, lot, h);
  else {
    b.solid("disc", x, h + .54, z - 1.44, 9.6, .4, 9.6, primary);
    b.solid("disc", x, h + .79, z - 1.44, 9.14, .31, 9.14, dark);
    b.solid("ring", x, h + 1, z - 1.44, 9.31, 9.31, 9.31, neon, 1.75, Effect.None, -Math.PI / 2);
    b.emblem(id, x, h + 2.82, z - 1.72, 8.05, -1.18);
  }
  b.face(x, h + 1.75, z + 5.6, 15.56, 4.27, b.art.shops.marquee(provider, name, neon), 1.42, -.91);
  b.face(x, h + 4.34, z + 1.6, 12.4, 3.91, b.art.shops.sign("NO KEY", "#ff5939", "poster"), 1, -.98, 0, Effect.NoKey);
  b.face(x, 2.06, z + 7.57, 14.77, 1.09, b.art.shops.hazard(), 1, -.41, 0, Effect.Caution);
  b.face(x, h + 4.35, z + 1.58, 12.86, 3.74, b.art.shops.sign("OFFLINE", "#ffac33", "poster"), 1, -.98, 0, Effect.Caution);
  b.pool(x, .2, z + 8.4, 17, 9, neon, .52);
  b.pool(x, .21, z + 10.32, 7, 10.5, neon, .74, "wet");
  b.layer(lot, Layer.Wings);
  for (const s of [-1, 1]) {
    b.box(x + s * 6.84, h * .44, z - .27, 1.41, h * .85, 10.35, mix(steel, primary, .64));
    for (let j = 0; j < 3; j++) {
      b.box(x + s * 7.6, h * (.45 + j * .14), z - .27, .12, .17, 10.3, neon, 1.33);
      b.box(x + s * 6.84, h * (.45 + j * .14), z + 4.96, 1.48, .17, .15, neon, 1.33);
    }
  }
  b.layer(lot, Layer.Crown);
  if (id !== "boat") crown(b, x, h + .41, z - 3.1, id, p);
  else aerial(b, x + 5.26, h + .41, z - 3.1, 4.72);
  b.layer(lot, Layer.Spotlight);
  for (const s of [-1, 1]) {
    b.solid("disc", x + s * 5.74, h + .88, z + 1.56, 1.11, 1.32, 1.11, steel);
    b.solid("disc", x + s * 5.74, h + 1.64, z + 1.56, 1.12, .23, 1.12, neon, 2.43);
    b.face(x + s * 5.74, h + 1.72, z + 1.56, 1, 1, undefined, 1, 0, 0, Effect.Sweep, "beam", neon);
  }
}
