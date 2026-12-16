import { GANG_BASE } from "../gangs/defs";
import type { CityLayout, Lot } from "../layout";
import type { ProviderId } from "../types";
import { Batch, district, Effect } from "./batch";
import { isGang, Layer } from "./growth";
import { ink, mix, tar } from "./facades";
import { headquarters } from "./headquarters";

function garage(b: Batch, x: number, z: number, dir: number, w: number, tint: string) {
  b.box(x, 1.37, z, w, 2.74, .23, ink);
  b.box(x, 1.26, z + dir * .12, w - .46, 2.41, .1, mix("#384155", tint, .14));
  for (let i = 1; i <= 3; i++) b.box(x, i * .58, z + dir * .18, w - .46, .064, .04, tar);
}

function house(b: Batch, lot: Lot, id: ProviderId) {
  const { x, z } = lot, { primary, neon, dark } = GANG_BASE[id].palette;
  const dir = id === "boat" ? -1 : 1;
  const cz = z - dir * 2.95, front = z + dir * 1.6;
  const wall = mix("#394762", primary, .23);
  b.pool(x + .75, .132, cz + .82, 31, 25, ink, 1, "shade");
  b.box(x, 2.29, cz, 13.25, 4.58, 9.1, wall);
  b.box(x, 3.98, cz, 13.42, 1.02, 9.17, dark);
  b.box(x, 4.72, cz, 13.82, .59, 9.54, mix("#4b5b71", primary, .53));
  b.box(x, 5.04, cz, 12.91, .21, 8.66, mix("#33425b", primary, .125));
  const glass = mix("#556983", primary, .14);
  for (const s of [-1, 1]) {
    const skylight = cz + s * 3.14;
    const center = x + s * 2.71;
    b.box(center, 5.27, skylight, 5.21, .28, 1.32, wall);
    b.box(center, 5.42, skylight, 4.87, .14, 1.02, glass);
    garage(b, x + s * 3.58, front, dir, 4.63, primary);
    b.box(x + s * 3.27, 3.95, front + dir * .06, 5.68, .58, .1, neon, .35);
    b.box(x + s * 6.74, 3.95, cz, .1, .58, 7.32, neon, .28);
  }
  b.box(x, 1.33, front + dir * .08, 1.67, 2.66, .19, dark);
  b.box(x, 1.71, front + dir * .19, 1.05, .88, .1, "#ffda93", .49);
  b.box(x, 3.03, front + dir * .43, 12.6, .37, 1.06, primary);
  b.box(x, 3.06, front + dir * .98, 12.6, .21, .1, neon, .78);
  if (id === "boat") {
    b.box(x, .11, z - 4.58, 13.47, .22, 4.74, "#745048");
    b.face(x, .24, z - 6.71, 12.7, .47, b.art.shops.hazard(), .62, -Math.PI / 2);
  } else {
    b.pad(x, .034, z + 4.59, 14.86, 5.76, mix("#253042", primary, .021));
    for (const i of [-1.5, -.5, .5, 1.5]) b.pad(x + i * 4.84, .063, z + 4.53, .11, 4.35, "#8393a2", .52);
    b.pad(x, .068, z + 4.56, 14.5, .11, "#8393a2", .52);
  }
  const tile = b.art.projects.tile("unused", () => {}, lot.id);
  b.face(x, 5.56, cz, 10.2, 2.81, tile, 1, 0, 0, Effect.Project, "projects");
}

function courtyard(b: Batch, lot: Lot, tint: string) {
  const { x, z } = lot;
  b.pool(x + .63, .12, z + .64, 24, 21, ink, .84, "shade");
  b.box(x, .29, z, 11.2, .58, 6.34, mix("#364557", tint, .14));
  b.box(x, .58, z, 10.27, .27, 5.42, "#24433d");
  for (const i of [-1, 0, 1]) {
    const cx = x + i * 3.37, h = i === 0 ? 4.03 : 3.04;
    b.box(cx, 1.45, z, .42, 2.11, .42, "#604645");
    b.solid("gem", cx, h * .5 + 1.31, z, 3.68, h, 3.85, mix("#286855", tint, .086));
    b.solid("gem", cx + .24, h * .65 + 1.65, z - .27, 2.5, h * .83, 2.71, mix("#478364", tint, .14));
  }
}

function warehouse(b: Batch, lot: Lot, id: ProviderId) {
  const { x, z } = lot, { primary } = GANG_BASE[id].palette;
  const dir = id === "boat" ? -1 : 1;
  const corner = lot.slot % 2 === 0 && lot.slot !== 4;
  const w = corner ? 11.35 : 13.1, d = corner ? 7.7 : 9.62, h = corner ? 2.95 : 3.43;
  const cz = z + (corner ? Math.sign(lot.slot - 4) * 1.82 : 0);
  const wall = mix("#364358", primary, .12);
  b.pool(x + .82, .11, cz + .73, 28, 23, ink, .92, "shade");
  b.box(x, h / 2, cz, w, h, d, wall);
  b.box(x, h, cz, w + .36, .32, d + .36, mix("#4d5b74", primary, .18));
  b.box(x, h + .16, cz, w - .53, .12, d - .53, mix("#394358", primary, .059));
  b.box(x, 1.22, cz + dir * d / 2, w * .66, 2.44, .16, tar);
  b.box(x, 2.44, cz + dir * (d / 2 + .18), w * .7, .21, .59, primary);
}

function filler(b: Batch, { x, z, slot }: Lot) {
  const horizontal = slot !== 3 && slot !== 5;
  const w = horizontal ? 11.34 : 7.6, d = horizontal ? 7.6 : 11.34;
  const cz = z + Math.sign(slot - 4) * 1.72;
  b.pool(x + .58, .11, cz + .73, w * 2.41, d * 2.41, ink, .93, "shade");
  b.box(x, .86, cz, w, 1.72, d, "#293344");
  b.box(x, 1.78, cz, w + .38, .28, d + .38, "#515a72");
  b.box(x, 1.93, cz, w - .56, .12, d - .56, "#414b60");
  b.box(x, .77, cz + d / 2, w * .58, 1.54, .18, ink);
}

/** Pre-batch parcel layers once. Ownership changes never upload building geometry. */
export function blocks(b: Batch, layout: CityLayout) {
  for (const lot of layout.lots) {
    const id = lot.turf;
    if (!isGang(id)) continue;
    b.area = district(id);
    if (lot.kind === "hq") headquarters(b, lot, id);
    else {
      const gardens = b.area % 2 ? [0, 8] : [2, 6];
      const garden = id !== "boat" && gardens.includes(lot.slot);
      b.area = 0;
      b.layer(lot, Layer.Neutral);
      if (garden) courtyard(b, lot, "#445368");
      else filler(b, lot);
      b.area = district(id);
      b.layer(lot, Layer.Claimed);
      if (garden) courtyard(b, lot, GANG_BASE[id].palette.primary);
      else warehouse(b, lot, id);
      b.layer(lot, Layer.Project);
      house(b, lot, id);
    }
  }
  b.area = 0; b.layer();
}

/** Repaint only changed labels into their permanent lot slots. */
export function hideouts(b: Batch, layout: CityLayout) {
  for (const h of layout.houses) {
    if (h.gang === "free") continue;
    b.art.projects.sign(h.label, GANG_BASE[h.gang].palette.neon, "project", h.overflow, h.lot.id);
  }
}
