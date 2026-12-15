import { Color } from "three";
import { GANG_BASE, type GangPalette } from "../gangs/defs";
import type { CityLayout, Lot, Safehouse } from "../layout";
import type { ProviderId } from "../types";
import { Batch, district, Effect } from "./batch";
import { random } from "./textures";

const steel = "#56647c", tar = "#202638", ink = "#0b1020";
const mix = (a: string, b: string, weight: number) => new Color(a).lerp(new Color(b), weight);
const storeSigns = [
  ["HOT SLICE", "#ff593e"], ["PAWN", "#ffcb42"], ["LUCKY 8", "#ff389a"],
  ["NOODLES", "#ff3b4b"], ["MOTEL", "#56baff"], ["ALL NIGHT", "#87ffdb"],
  ["DINER", "#ff5a95"], ["AUTO", "#5de5ff"], ["POOL", "#63ff9f"],
];
const walls = ["#35465b", "#72505a", "#454560", "#375061", "#514353", "#60637c"];

function windows(b: Batch, x: number, y: number, z: number, w: number, h: number, d: number, seed: number, power = .75) {
  const variant = seed % 5;
  const map = b.art.shops.windows(variant, ["#ffc383", "#a4cfff", "#f37c84", "#89ece9", "#ffdb9f"][variant], h > 5 ? 3 : h > 2.7 ? 2 : 1);
  for (const s of [-1, 1]) {
    b.face(x, y, z + s * (d / 2 + .018), w - .66, h, map, power, 0, s < 0 ? Math.PI : 0);
    b.face(x + s * (w / 2 + .018), y, z, d - .77, h, map, power * .91, 0, s * Math.PI / 2);
  }
}

function lip(b: Batch, x: number, y: number, z: number, w: number, d: number, tone: Color | string, power = 0, size = .19) {
  for (const s of [-1, 1]) {
    b.box(x, y, z + s * (d - size) / 2, w, size, size, tone, power);
    b.box(x + s * (w - size) / 2, y, z, size, size, d - size * 2, tone, power);
  }
}

function aircon(b: Batch, x: number, y: number, z: number, count: number) {
  b.box(x, y + .28, z, 1.68 * count, .58, 1.66, "#71819a");
  b.pool(x + .35, y + .036, z + .18, count * 4 + 2, 4.8, "#030413", 1, "shade");
  for (let i = 0; i < count; i++) {
    const cx = x + (i - (count - 1) / 2) * 1.64;
    b.solid("disc", cx, y + .59, z, 1.33, .14, 1.33, tar);
    for (let k = 0; k < 3; k++) b.box(cx, y + .672, z, 1.11, .04, .109, steel, 0, k * Math.PI / 3);
    b.solid("disc", cx, y + .68, z, .26, .08, .26, "#8391a8");
  }
}

function tank(b: Batch, x: number, y: number, z: number) {
  for (const s of [-1, 1]) for (const a of [-1, 1]) {
    b.beam(x + s * 1.16, y, z + a * 1.16, x + s * .82, y + 2.2, z + a * .82, .16, steel);
    b.beam(x + s * 1.1, y, z + a * 1.1, x - s * .88, y + 2.1, z + a * .88, .07, tar);
  }
  b.solid("disc", x, y + 3.35, z, 3.15, 3, 3.15, "#795450");
  for (let i = 0; i < 3; i++) b.solid("disc", x, y + 2.05 + i * 1.26, z, 3.29, .14, 3.29, steel);
  b.solid("cone", x, y + 5.33, z, 3.78, 1.14, 3.78, "#6f788e");
  b.solid("gem", x, y + 5.96, z, .24, .24, .24, "#ff364f", 3, Effect.Beacon);
}

function roofing(b: Batch, x: number, y: number, z: number, w: number, d: number, tint: Color) {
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

function aerial(b: Batch, x: number, y: number, z: number, h: number) {
  for (const s of [-1, 1]) {
    b.beam(x + s * .73, y, z, x, y + h, z, .114, steel);
    b.beam(x + s * .68, y, z, x - s * .43, y + h * .47, z, .097, steel);
    b.beam(x + s * .39, y + h * .47, z, x - s * .17, y + h * .78, z, .085, steel);
  }
  b.box(x, y + h + .47, z, .105, 1.4, .1, steel);
  b.box(x, y + h + 1.26, z, .25, .25, .25, "#ff294b", 4, 0, Effect.Beacon);
}

function serviceRoof(b: Batch, x: number, y: number, z: number, profile: number, palette: GangPalette, side: number) {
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

function loadingBay(b: Batch, x: number, z: number, w: number, tint: string) {
  b.box(x, 1.41, z, w, 2.82, .23, ink);
  b.box(x, 1.26, z + .134, w - .38, 2.38, .1, mix(steel, tint, .19));
  for (let i = 0; i < 9; i++) b.box(x, .2 + i * .26, z + .21, w - .39, .049, .04, tar);
  b.box(x, 2.75, z + .15, w + .27, .24, .53, tint, .67);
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

function filler(b: Batch, lot: Lot, palette: GangPalette) {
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
  b.box(cx + w / 2, h - .36, cz, .12, .18, d, palette.neon, .52);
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

function house(b: Batch, h: Safehouse, id: ProviderId) {
  const { x, z, row, col } = h.lot;
  const { primary, neon, dark } = GANG_BASE[id].palette;
  const seed = row * 16 + col, r = random(seed * 4357);
  const profile = (col * 3 + row * 7 + Math.floor(row / 2)) % 5;
  const height = profile === 0 ? 4.54 : 4.81 + r() * 2.19, w = 12.32 + r() * 1.36, cz = z - 2.95;
  const front = h.door.z, roof = height + .23;
  const wall = mix("#38445d", primary, .32);
  b.pool(x + .6, .14, cz + .86, 28, 22, "#020313", 1, "shade");
  b.box(x, height / 2, cz, w, height, 9.1, wall);
  b.box(x, .34, cz, w + .14, .68, 9.16, dark);
  windows(b, x, height - 1.03, cz, w, 1.4, 9.1, seed, .86);
  for (const s of [-1, 1]) {
    b.box(x + s * (w / 2 - .22), height * .5, front + .06, .4, height, .39, mix(tar, primary, .63));
    b.box(x + s * (w / 2 - .22), height * .56, front + .28, .13, height * .82, .086, neon, 1.62);
    loadingBay(b, x + s * 3.44, front, 4.36, primary);
  }
  b.box(h.door.x, 1.5, front + .045, 1.9, 3.1, .25, dark);
  b.box(x, 1.39, front + .22, 1.52, 2.78, .14, primary);
  b.box(x, 1.89, front + .305, .99, .95, .08, neon, 1.28);
  b.box(x, 3.08, front + .38, w - .53, .26, 1.02, wall);
  b.box(x, 3.01, front + .91, w - .5, .114, .08, neon, 1.84);
  if (profile === 1 || profile === 4) {
    for (let i = -5; i <= 5; i++) b.box(x + i, 3.25, front + .41, .47, .085, 1.07, neon, .68);
  }
  b.box(x, height, cz, w + .21, .4, 9.32, wall);
  b.box(x, height + .18, cz, w - .26, .1, 8.87, mix("#20273a", primary, .11));
  lip(b, x, roof + .03, cz, w + .24, 9.36, primary, .69, .28);
  lip(b, x, roof + .2, cz, w + .17, 9.28, neon, 1.08, .095);
  serviceRoof(b, x, roof, cz, profile, GANG_BASE[id].palette, r() > .5 ? 1 : -1);
  const sign = b.art.projects.sign(h.label, neon, "project", h.overflow, h.lot.id);
  b.face(x + 1.23, roof + .93, front - 1.19, 9.13, 2.55, sign, 1.31, -.7, 0, Effect.None, "projects");
  b.emblem(id, x - 4.66, roof + 1.04, front - 1.2, 2.73, -.7);
  for (const s of [-1, 1]) b.box(x + s * 3.08, roof + .41, front - 1.51, .12, .82, .16, steel);
  parking(b, x, z, primary, neon);
}

function crown(b: Batch, x: number, y: number, z: number, id: ProviderId, p: GangPalette) {
  const { primary, secondary, neon } = p;
  for (const side of [-1, 1]) {
    const cx = x + side * 5.26;
    const height = id === "luxor" ? 6.9 + side : id === "depot" ? 4.6 : 2.23;
    if (id === "luxor" || id === "depot" || id === "instabox") {
      b.box(cx, y + height / 2, z, 1.15, height, 1.39, primary);
      b.box(cx, y + height / 2, z + .77, .36, height, .22, neon, 1.9);
      b.solid("cone", cx, y + height + .8, z, 1.6, 1.9, 1.6, secondary, 1.66);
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

function headquarters(b: Batch, lot: Lot, id: ProviderId) {
  const { x, z } = lot, { palette: p, name } = GANG_BASE[id];
  const { primary, neon, dark } = p;
  const h = 8.93 + (b.area * 5 % 7) * .67;
  b.pool(x + .65, .127, z, 33, 33, ink, 1, "shade");
  b.box(x, 2.59, z, 14.45, 5.2, 13.56, mix("#36425d", primary, .52));
  windows(b, x, 2.84, z, 14.45, 3.04, 13.56, b.area, .87);
  b.box(x, 5.25, z, 14.84, .7, 13.92, dark);
  lip(b, x, 5.56, z, 14.92, 14.06, neon, 1.64);
  b.box(x, (h + 5.48) / 2, z - 1, 12.71, h - 5.48, 11.4, mix("#363e53", primary, .57));
  windows(b, x, (h + 5.5) / 2, z - 1, 12.71, h - 6.32, 11.4, b.area, .94);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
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
  crown(b, x, h + .41, z - 3.1, id, p);
  b.solid("disc", x, h + .54, z - 1.44, 9.6, .4, 9.6, primary);
  b.solid("disc", x, h + .79, z - 1.44, 9.14, .31, 9.14, dark);
  b.solid("ring", x, h + 1, z - 1.44, 9.31, 9.31, 9.31, neon, 1.75, Effect.None, -Math.PI / 2);
  b.emblem(id, x, h + 2.72, z - 1.72, 8.92, -1.18);
  b.face(x, h + 1.04, z + 5.73, 14.76, 3.23, b.art.shops.sign(name, neon, "club"), 1.46, -.81);
  b.face(x, h + 4.34, z + 1.6, 12.4, 3.91, b.art.shops.sign("NO KEY", "#ff5939", "poster"), 1, -.98, 0, Effect.NoKey);
  b.face(x, 2.06, z + 7.57, 14.77, 1.09, b.art.shops.hazard(), 1, -.41, 0, Effect.Caution);
  b.face(x, h + 4.35, z + 1.58, 12.86, 3.74, b.art.shops.sign("OFFLINE", "#ffac33", "poster"), 1, -.98, 0, Effect.Caution);
  b.pool(x, .2, z + 8.4, 17, 9, neon, .52);
  b.pool(x, .21, z + 10.32, 7, 10.5, neon, .74, "wet");
}

/** Every replaceable shop is built once and hidden while its lot hosts a project. */
export function blocks(b: Batch, layout: CityLayout) {
  for (const lot of layout.lots) {
    const id = lot.turf;
    if (id === "plaza" || id === "free") continue;
    b.area = district(id);
    if (lot.kind === "hq") headquarters(b, lot, id);
    else {
      b.lot = lot.id;
      filler(b, lot, GANG_BASE[id].palette);
      b.lot = undefined;
    }
  }
  b.area = 0;
}

/** Build just the live hideouts and their project signs. */
export function hideouts(b: Batch, layout: CityLayout) {
  for (const h of layout.houses) {
    if (h.gang === "free") continue;
    b.area = district(h.gang);
    house(b, h, h.gang);
  }
}
