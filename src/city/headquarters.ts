import { GANG_BASE, type GangPalette } from "../gangs/defs";
import type { Lot } from "../layout";
import { GANG_IDS, type ProviderId } from "../types";
import { Batch, Effect } from "./batch";
import { ink, lip, mix, steel, tar, windows } from "./facades";
import { district, Layer } from "./growth";
import { harborMaster } from "./marina";

const roofHeight = (id: ProviderId) => id === "boat" ? 9.8 : 14.8 + district(id) * 5 % 7 * .67;

const plates = new Map(GANG_IDS.map(id => [id, { y: 0, size: 0, offset: 0 }]));

export function crownPlate(id: ProviderId, tier: number, cameraY: number) {
  const t = Math.min(1, Math.max(0, (cameraY - 125) / 240));
  const far = t * t * (3 - 2 * t);
  const scale = Math.min(1, cameraY / 70) + .46 * far;
  const y = (tier ? roofHeight(id) * (.4 + .15 * tier) + 2.1 : 5.3) + 2.9 + 3 * far;
  const plate = plates.get(id)!;
  plate.y = y; plate.offset = -6.58 * scale; plate.size = 4.02 * scale;
  return plate;
}

function crown(b: Batch, x: number, y: number, z: number, id: ProviderId, p: GangPalette) {
  const { primary, secondary, neon } = p;
  for (const side of [-1, 1]) {
    const cx = x + side * 5.26;
    const height = id === "luxor" ? 6.9 + side : id === "depot" ? 4.6 : 2.23;
    if (id === "luxor" || id === "depot" || id === "instabox") {
      b.box(cx, y + height / 2, z, 1.15, height, 1.39, primary);
      b.box(cx, y + height / 2, z + .77, .36, height, .22, neon, 1.2);
      b.solid("cone", cx, y + height + .8, z, 1.6, 1.9, 1.6, secondary, 1.66);
    } else if (id === "archil") {
      b.box(cx, y + 1.93, z, 2.12, 3.86, 2.02, p.dark);
      for (let i = 0; i < 3; i++) {
        const cy = y + .65 + 1.26 * i;
        b.box(cx, cy, z + 1.03, 1.86, 1.08, .18, primary);
        b.box(cx, cy, z + 1.17, .84, .21, .12, secondary, 1.25);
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
    } else if (id === "agents37" || id === "styne") {
      for (let i = 0; i < 3; i++) {
        b.box(cx, y + .4 + i * .76, z - i * .63, 2.12, .7, 3.8 - i, primary);
        b.box(cx, y + .65 + i * .76, z + 1.9 - i * 1.13, 2.16, .12, .19, neon, 1.25);
      }
    } else {
      b.solid("disc", cx, y + 1.41, z, 2.45, 2.84, 2.45, primary);
      for (let i = 0; i < 3; i++) b.solid("disc", cx, y + 1.1 + i * .84, z, 2.55, .12, 2.55, neon, 1.49);
      b.solid("gem", cx, y + 3.2, z, 1.6, 1.55, 1.6, id === "celesto" ? secondary : neon, 1.23);
    }
  }
}

function storefront(b: Batch, lot: Lot, p: GangPalette) {
  const { x, z } = lot;
  b.box(x, 1.75, z, 9.74, 3.5, 6.6, mix("#444e65", p.primary, .26));
  b.box(x, 3.57, z, 10.09, .45, 6.95, steel);
  b.box(x, 1.48, z + 3.4, 7.84, 2.96, .22, tar);
  b.box(x, 3.07, z + 3.68, 9.91, .29, 1.13, p.neon, .59);
}

export function headquarters(b: Batch, lot: Lot, id: ProviderId) {
  const { x, z } = lot, { palette: p, name, provider } = GANG_BASE[id];
  const { primary, neon, dark } = p;
  const h = roofHeight(id);
  b.layer(lot);
  b.face(x, h, z, 18.6, 5.23, b.art.shops.marquee(provider, name, neon), 1.28, 0, 0, Effect.MarqueeName);
  b.emblem(id, x - 6.58, h, z, 4.28, 0);
  b.face(x, 2.13, z + 6.98, 8.4, 2.16, b.art.shops.sign("NO KEY", "#ff5939", "poster"), 1, -.94, 0, Effect.NoKey);
  b.face(x, 2.13, z + 6.98, 8.4, 2.16, b.art.shops.sign("OFFLINE", "#ffac33", "poster"), 1, -.94, 0, Effect.Caution);
  b.face(x, .16, z + 7.69, 12.35, .8, b.art.shops.hazard(), 1, -Math.PI / 2, 0, Effect.Caution);
  b.layer(lot, Layer.Storefront);
  storefront(b, lot, p);
  b.layer(lot, Layer.Tower);
  b.pool(x + .65, .14, z, 38, 36, ink, 1, "shade");
  b.box(x, 2.59, z, 14.45, 5.2, 13.56, mix("#36425d", primary, .52));
  b.box(x, 5.25, z, 14.84, .7, 13.92, dark);
  lip(b, x, 5.56, z, 14.92, 14.06, neon, 1.22, .29);
  b.box(x, (h + 5.48) / 2, z - 1, 12.71, h - 5.48, 11.4, mix("#363e53", primary, .57));
  windows(b, x, (h + 5.5) / 2, z - 1, 12.71, h - 6.32, 11.4, b.area, .76);
  for (const s of [-1, 1]) {
    const cx = x + s * 5.03;
    b.box(cx, h * .5, z + 5.45, 1.16, h, 2.83, primary);
    b.box(cx, h * .5, z + 6.91, .32, h, .17, neon, 1.3);
    b.box(x + s * 1.22, 1.76, z + 6.91, 2.32, 3.55, .26, neon, .44);
  }
  b.box(x, 3.91, z + 6.97, 6.98, .47, 2.2, primary);
  b.box(x, 3.85, z + 8.05, 7, .22, .15, neon, 1.67);
  b.box(x, h, z - 1, 13.56, .68, 12.14, dark);
  lip(b, x, h + .33, z - 1, 13.61, 12.2, neon, 1.72, .32);
  if (id === "boat") harborMaster(b, lot, h);
  b.pool(x, .2, z + 7.6, 20, 12, neon, .26);
  b.layer(lot, Layer.Wings);
  for (const s of [-1, 1]) {
    b.box(x + s * 6.84, h * .44, z - .27, 1.41, h * .85, 10.35, mix(steel, primary, .64));
    b.box(x + s * 6.84, h * .87, z - .27, 1.52, .32, 10.58, neon, 1.18);
  }
  b.layer(lot, Layer.Crown);
  if (id !== "boat") crown(b, x, h + .41, z - 3.1, id, p);
}
