import { GANG_BASE } from "../gangs/defs";
import { LOT_COLS, type CityLayout, type Lot } from "../layout";
import type { ProviderId } from "../types";
import { Batch, district, Effect } from "./batch";
import { isGang, Layer } from "./growth";
import { aircon, ink, lip, mix, roofing, serviceRoof, steel, tank, tar, windows } from "./facades";
import { headquarters } from "./headquarters";
import { boatShed } from "./marina";
import { random } from "./textures";

const storeSigns = [
  ["HOT SLICE", "#ff593e"], ["PAWN", "#ffcb42"], ["LUCKY 8", "#ff389a"],
  ["NOODLES", "#ff3b4b"], ["MOTEL", "#56baff"], ["ALL NIGHT", "#87ffdb"],
  ["DINER", "#ff5a95"], ["AUTO", "#5de5ff"], ["POOL", "#63ff9f"],
];
const walls = ["#35465b", "#72505a", "#454560", "#375061", "#514353", "#60637c"];

function loadingBay(b: Batch, x: number, z: number, w: number, tint: string, direction = 1) {
  b.box(x, 1.41, z, w, 2.82, .23, ink);
  b.box(x, 1.26, z + direction * .134, w - .38, 2.38, .1, mix(steel, tint, .19));
  for (let i = 0; i < 9; i++) b.box(x, .2 + i * .26, z + direction * .21, w - .39, .049, .04, tar);
  b.box(x, 2.75, z + direction * .15, w + .27, .24, .53, tint, .67);
}

function fireEscape(b: Batch, x: number, z: number, height: number) {
  for (const s of [-1, 1]) b.box(x + .19, height * .5, z + s * .37, .11, height + .92, .09, steel);
  for (let i = 0; i < height; i += .48) b.box(x + .19, i + .32, z, .096, .08, .77, steel);
  for (let i = 3.36; i < height - 1.7; i += 3.17) {
    b.box(x + .59, i, z + 1.36, 1.12, .19, 2.86, tar);
    b.box(x + 1.11, i + .76, z + 1.36, .09, .08, 2.86, steel);
    for (let k = 0; k <= 3; k++) b.box(x + 1.11, i + .41, z + k * .91, .07, .86, .07, steel);
  }
}

function filler(b: Batch, lot: Lot) {
  const { x, z, col, row } = lot, seed = col * 91 + row * 157;
  const r = random(Math.imul(seed, 0x9e3779b1) ^ 0x154c7e9), type = Math.floor(r() * 6);
  const w = 9.3 + r() * 4, d = 7.9 + r() * 4.6, h = type === 2 ? 9 + r() * 4 : type <= 1 ? 3.7 : 4.8 + r() * 3.1;
  const cx = x + (r() - .5) * (13.4 - w), cz = z - .9, front = cz + d / 2;
  const color = walls[Math.floor(r() * walls.length)], key = Math.floor(r() * storeSigns.length);
  const [shop, tint] = storeSigns[key];
  b.pool(cx + .8, .115, cz + .59, w * 2.33, d * 2.31, ink, 1, "shade");
  b.box(cx, h / 2, cz, w, h, d, color);
  b.box(cx, .37, cz, w + .2, .74, d + .2, tar);
  if (type !== 0) windows(b, cx, h * .49, cz, w, h * .69, d, seed, .71);
  b.box(cx, h, cz, w + .35, .36, d + .35, steel);
  b.box(cx, h + .18, cz, w - .27, .09, d - .27, mix(tar, color, .33));
  roofing(b, cx, h + .23, cz, w - .28, d - .28, mix("#3d4b69", color, .4));
  lip(b, cx, h + .36, cz, w + .2, d + .2, color, 0, .29);
  aircon(b, cx - w * .24, h + .23, cz - d * .24, type % 2 ? 1 : 2);
  if (type === 0) {
    loadingBay(b, cx, front + .06, w * .66, "#b1775a");
    b.face(cx, 3.53, front + .16, 5.37, .46, b.art.shops.hazard(), .61);
    for (let k = -1; k <= 1; k++) {
      b.box(cx + w * .24 * k, h + .38, cz + 1.46, 1.65, .29, d * .49, steel);
      b.box(cx + w * .24 * k, h + .55, cz + 1.46, 1.32, .09, d * .47, "#8ab1cf", .21);
    }
  } else {
    b.box(cx - .13, 1.17, front + .16, 1.71, 2.38, .33, ink);
    b.box(cx - .13, 1.23, front + .36, 1.32, 2.19, .09, "#664750");
    if (type === 2) {
      tank(b, cx + 2.18, h + .23, cz + 1.4);
      fireEscape(b, cx + w / 2, cz - .78, h);
    }
    else if (type === 4) {
      b.box(cx + 1.97, h + .85, cz - 1, 3.27, 1.3, 4, color);
      aircon(b, cx + 2.29, h + 1.5, cz - 1, 1);
    }
    if (type === 1 || type === 3 || type === 5) {
      const signY = type === 3 ? h + 2.5 : h + 1.47;
      const signW = type === 3 ? 10.8 : 7.76;
      for (const s of [-1, 1]) b.box(cx + s * 2.19, h + .87, front - 1.14, .15, type === 3 ? 2.05 : 1.27, .17, steel);
      b.face(cx, signY, front - .58, signW, signW * .32, b.art.shops.sign(shop, tint), 1.53, -.58, 0, type === 3 ? Effect.Flicker : Effect.None);
      b.box(cx, 2.69, front + .59, w * .94, .22, 1.24, mix(tar, tint, .25));
      b.box(cx, 2.61, front + 1.19, w * .95, .105, .13, tint, 1.6);
      if (type === 1) {
        lip(b, cx, h + .17, cz, w + .51, d + .51, tint, 1.29, .105);
        for (let i = -4; i <= 4; i++) b.box(cx + i * w * .101, 2.85, front + .52, w * .05, .091, 1.23, tint, .87);
      }
      if (type === 3) {
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
          b.box(cx + s * (w * .46 - i * .32), h * .5, front + .21, .124, h - .43 - i * .47, .18, tint, 1.15);
        }
      }
      if (type === 5) {
        for (let k = -2; k <= 2; k++) {
          b.box(cx + k * .92, h + .35, cz - 1.92, .72, .18, 2.49, steel);
          b.box(cx + k * .92, h + .52, cz - 1.92, .56, .13, 2.18, tint, .32);
        }
      }
      b.pool(cx, .124, front + 2, w, 6, tint, .26);
      b.pool(cx, .127, front + 4, 4, 10, tint, .56, "wet");
    }
  }
}

function parking(b: Batch, x: number, z: number, primary: string, neon: string) {
  const surface = b.art.shops.tile("apron", c => {
    const r = random(753);
    c.fillStyle = "#e1dfef"; c.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 32; i++) {
      c.beginPath();
      const u = r() * 512;
      c.moveTo(u, r() * 32);
      c.quadraticCurveTo(u, 84, u + r() * 143 - 70, 128);
      c.strokeStyle = "#2123302b"; c.lineWidth = 4 + r() * 5; c.stroke();
    }
    for (let i = 0; i < 3700; i++) {
      c.fillStyle = i % 2 ? "#2f2d3733" : "#ffffff93";
      c.fillRect(r() * 512, r() * 128, r() * 3, 1);
    }
  });
  b.face(x, .014, z + 4.54, 14.87, 5.83, surface, 1, -Math.PI / 2, 0, Effect.None, "shops", mix("#1d293d", primary, .13));
  for (let i = -1.5; i <= 1.5; i++) b.pad(x + i * 4.94, .038, z + 4.57, .092, 5.01, neon, .53);
  for (let i = 0; i < 3; i++) b.pad(x, .034, z + 2.05 + i * 2.52, 14.83, .091, neon, .48);
  b.pool(x, .078, z + 2.64, 15, 7.6, neon, .21);
  for (const s of [-1, 1]) b.pool(x + s * 3.8, .088, z + 5.18, 2.8, 9, neon, .43, "wet");
}

function house(b: Batch, lot: Lot, id: ProviderId) {
  const { x, z, row, col } = lot;
  const dir = id === "boat" ? -1 : 1;
  const { primary, neon, dark } = GANG_BASE[id].palette;
  const seed = row * LOT_COLS + col, r = random(seed * 4357);
  const profile = (col * 3 + row * 7 + Math.floor(row / 2)) % 5;
  const height = profile === 0 ? 4.54 : 4.81 + r() * 2.19, w = 12.32 + r() * 1.36, cz = z - dir * 2.95;
  const front = z + dir * 1.6, roof = height + .23;
  const wall = mix("#38445d", primary, .32);
  b.pool(x + .6, .14, cz + .86, 28, 22, "#020313", 1, "shade");
  b.box(x, height / 2, cz, w, height, 9.1, wall);
  b.box(x, .34, cz, w + .14, .68, 9.16, dark);
  windows(b, x, height - 1.03, cz, w, 1.4, 9.1, seed, .86);
  for (const s of [-1, 1]) {
    b.box(x + s * (w / 2 - .22), height * .5, front + dir * .06, .4, height, .39, mix(tar, primary, .63));
    b.box(x + s * (w / 2 - .22), height * .56, front + dir * .28, .13, height * .82, .086, neon, 1.62);
    loadingBay(b, x + s * 3.44, front, 4.36, primary, dir);
  }
  b.box(x, 1.5, front + dir * .045, 1.9, 3.1, .25, dark);
  b.box(x, 1.39, front + dir * .22, 1.52, 2.78, .14, primary);
  b.box(x, 1.89, front + dir * .305, .99, .95, .08, neon, 1.28);
  b.box(x, 3.08, front + dir * .38, w - .53, .26, 1.02, wall);
  b.box(x, 3.01, front + dir * .91, w - .5, .114, .08, neon, 1.84);
  if (profile === 1 || profile === 4) {
    for (let i = -5; i <= 5; i++) b.box(x + i, 3.25, front + dir * .41, .47, .085, 1.07, neon, .68);
  }
  b.box(x, height, cz, w + .21, .4, 9.32, wall);
  b.box(x, height + .18, cz, w - .26, .1, 8.87, mix("#20273a", primary, .11));
  lip(b, x, roof + .03, cz, w + .24, 9.36, primary, .69, .28);
  lip(b, x, roof + .2, cz, w + .17, 9.28, neon, 1.08, .095);
  if (id === "boat") {
    boatShed(b, x, z, roof, neon);
  } else {
    serviceRoof(b, x, roof, cz, profile, GANG_BASE[id].palette, r() > .5 ? 1 : -1);
    parking(b, x, z, primary, neon);
  }
  const sign = b.art.projects.tile("unused", () => {}, lot.id);
  const tilt = id === "boat" ? -1.31 : -.7;
  b.face(x + 1.23, roof + .93, front - dir * 1.19, 9.13, 2.55, sign, 1.31, tilt, 0, Effect.None, "projects");
  b.emblem(id, x - 4.66, roof + 1.04, front - dir * 1.2, 2.73, tilt);
  if (id === "boat") b.face(x, 3.76, front - .43, 7.91, 1.25, sign, 1.1, -.44, Math.PI, Effect.None, "projects");
  for (const s of [-1, 1]) b.box(x + s * 3.08, roof + .41, front - dir * 1.51, .12, .82, .16, steel);
}

function warehouse(b: Batch, lot: Lot, tint: string, main: string, north: boolean) {
  const { x, z } = lot, dir = north ? -1 : 1;
  const style = (lot.slot + lot.row * 2 + lot.col) % 4;
  const cz = z - dir * 1.47, w = style === 2 ? 10.88 : 12.35, d = 10.42, h = style === 1 ? 5.13 : 3.75;
  b.box(x, h / 2, cz, w, h, d, mix("#42485d", main, .35));
  b.box(x, h, cz, w + .33, .38, d + .33, mix(steel, main, .38));
  b.box(x, h + .21, cz, w - .22, .12, d - .22, mix("#353b51", main, .18));
  roofing(b, x, h + .27, cz, w - .32, d - .32, mix("#465779", main, .29));
  lip(b, x, h + .31, cz, w + .13, d + .12, tint, .76, .17);
  if (style === 1) windows(b, x, h - 1.18, cz, w, 1.13, d, lot.col * 17 + lot.row, .54);
  for (const s of [-1, 1]) {
    loadingBay(b, x + s * w * .23, cz + dir * d / 2, w * .41, main, dir);
    b.box(x + s * w * .5, h * .72, cz, .11, .27, d - .14, tint, .51);
    if (style === 0 || (s < 0 && style !== 3)) {
      b.box(x + s * 3.31, h + .49, cz, 1.69, .51, 7.5, steel);
      b.box(x + s * 3.31, h + .83, cz, 1.45, .16, 7.27, tint, .27);
      for (let i = -2; i <= 2; i++) b.box(x + s * 3.31, h + .92, cz + i * 1.35, 1.62, .11, .12, tar);
    }
  }
  if (style === 1) {
    aircon(b, x + 2.44, h + .29, cz - 2.08, 2);
    aircon(b, x + 2.44, h + .29, cz + .28, 2);
  } else if (style === 2) {
    tank(b, x + 1.49, h + .32, cz - 1.51);
  } else if (style === 3) {
    for (let i = -1; i <= 1; i++) {
      b.box(x, h + .49, cz + i * 2.41, 8.51, .65, 1.96, mix(steel, main, .33));
      b.box(x, h + .85, cz + i * 2.41, 8.13, .12, .45, tint, .42);
    }
  }
  if (north) {
    b.face(x, .14, cz + dir * 7.34, w, .56, b.art.shops.hazard(), .73, -Math.PI / 2);
  }
  b.pool(x, .14, cz + dir * 5.61, w, 8, tint, .24);
  b.pool(x, .15, cz + dir * 7.73, w * .77, 9.54, tint, .27, "wet");
}

/** Pre-batch parcel layers once. Ownership changes never upload building geometry. */
export function blocks(b: Batch, layout: CityLayout) {
  for (const lot of layout.lots) {
    const id = lot.turf;
    if (!isGang(id)) continue;
    b.area = district(id);
    if (lot.kind === "hq") headquarters(b, lot, id);
    else {
      const p = GANG_BASE[id].palette;
      b.area = 0;
      b.layer(lot, Layer.Neutral);
      if (id === "boat" && lot.row === 0) warehouse(b, lot, "#789dba", "#565f77", true);
      else filler(b, lot);
      b.area = district(id);
      b.layer(lot, Layer.Claimed);
      warehouse(b, lot, p.neon, p.primary, id === "boat");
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
