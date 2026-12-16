import { Color, Mesh, MeshStandardMaterial, PlaneGeometry } from "three";
import { GANG_BASE } from "../gangs/defs";
import type { CityLayout, Lot, Turf } from "../layout";
import { Batch, district, Effect } from "./batch";
import { isGang, Layer } from "./growth";
import { mint } from "./park";
import { asphalt, random } from "./textures";

const iron = "#354055", curb = "#586077";
export const backdropMargin = 832;

/** One shared reflective street surface; the harbour starts beyond the seawall. */
export function roadway(layout: CityLayout) {
  const { x0, x1, z0, z1 } = layout.bounds;
  const w = x1 - x0 + 2 * backdropMargin, d = z1 - z0 + backdropMargin;
  const map = asphalt();
  map.repeat.set(w / 16, d / 16);
  const m = new MeshStandardMaterial({ map, roughness: .29, metalness: .19, bumpMap: map, bumpScale: .09, envMapIntensity: .47 });
  const mesh = new Mesh(new PlaneGeometry(w, d), m);
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(0, -.012, d / 2 + layout.harbor.shoreZ);
  return { mesh, dispose() { map.dispose(); mesh.geometry.dispose(); m.dispose(); } };
}

function lane(b: Batch, x: number, z: number, horizontal: boolean, major: boolean, crossing: boolean) {
  function mark(u: number, v: number, w: number, d: number, color: string, power: number) {
    if (horizontal) b.pad(x + u, .006, z + v, w, d, color, power);
    else b.pad(x + v, .006, z + u, d, w, color, power);
  }
  if (major) {
    for (const s of [-1, 1]) mark(0, .125 * s, 11.5, .075, "#d6a660", .39);
  } else {
    for (let i = -1; i <= 1; i++) mark(i * 4, 0, 1.74, .09, "#afbbd7", .27);
  }
  for (const s of [-1, 1]) {
    if (crossing || major) {
      for (let i = -3; i <= 3; i++) mark(7.07 * s, i * .74, 1.28, .34, "#abb8cd", .29);
      mark(5.83 * s, 1.4 * s, .14, 2.15, "#acb9ca", .31);
    }
    mark(0, 2.72 * s, 15.8, .062, "#9faabe", .24);
  }
}

/** Sodium lamps with reflected glints and a soft core. */
export function lamp(b: Batch, x: number, z: number, direction: number, color: string, h = 4.6) {
  const tip = x + direction * 1.1;
  b.box(x, .42, z, .24, .84, .24, "#4b5260");
  b.box(x, h * .5, z, .105, h, .105, iron);
  b.beam(x, h - .52, z, tip, h, z, .085, iron);
  b.box(tip, h, z, .78, .145, .32, "#4f5264");
  b.box(tip, h - .078, z, .66, .09, .26, color, 3.8);
  b.face(tip, h - .12, z, 2.55, 2.55, undefined, 1.26, -.7, 0, Effect.None, "glow", color);
  b.pool(tip, .13, z, 9, 10, color, .4);
  b.pool(tip, .14, z + 1.55, 1.8, 8.8, color, .68, "wet");
}

function furniture(b: Batch, lot: Lot, tint: string) {
  const { x, z, col, row } = lot;
  const s = (col + row) % 2 ? 1 : -1;
  const bx = x + s * 7.72, bz = z + 7.6;
  lamp(b, bx, bz, s, (row * 3 + col) % 4 ? "#ffc68b" : "#86d9ff");
  if ((col + row * 2) % 3 === 0) {
    const tx = x - s * 7.65;
    b.box(tx, 1.65, bz, .11, 3.3, .11, iron);
    b.box(tx, 3.24, bz, .48, 1.21, .46, "#0c1421");
    const on = (row + col) % 2 === 0;
    for (let i = 0; i < 3; i++) {
      const bright = (i === 0 && on) || (i === 2 && !on);
      b.box(tx, 3.62 - i * .37, bz + .225, .245, .22, .1, ["#ff3536", "#ffac2a", "#43ff93"][i], bright ? 3.1 : .08);
    }
    const mx = x - s * 4, mz = z + 9;
    b.solid("disc", mx, .002, mz, .92, .025, .92, "#687283");
    b.solid("disc", mx, .018, mz, .78, .022, .78, "#16202c");
    for (let i = -1; i <= 1; i++) b.pad(mx, .031, mz + i * .18, .51, .058, "#73758b", .52);
    if ((row + col) % 3 !== 0) {
      for (let i = 0; i < 3; i++) {
        b.face(mx + i * .13, .53, mz, 1.8, 2.1, undefined, .17, -.39, i * .65, Effect.Smoke, "glow", "#a3c7e5");
      }
    }
  }
  if (row % 2 === 0 && lot.slot % 3 !== 2) {
    const px = x + 7.54, pz = z - 7.49;
    b.box(px, 2.63, pz, .15, 5.27, .15, iron);
    b.box(px, 4.99, pz, .16, .17, 1.25, iron);
    for (const offset of [-.45, .46]) for (let k = 0; k < 4; k++) {
      const sag = (u: number) => 5.1 - 4.3 * u * (1 - u);
      b.beam(px + k * 5.5, sag(k / 4), pz + offset, px + (k + 1) * 5.5, sag((k + 1) / 4), pz + offset, .036, "#0a0c19");
    }
    if (lot.slot % 3 === 1) b.box(px + 22, 2.63, pz, .15, 5.27, .15, iron);
  }
  b.pool(x + s * 8.8, .07, z - 2.5, 3.5, 15, tint, .45, "wet");
  if (lot.kind !== "plaza") {
    const tx = x - s * 7.42, tz = z - 4.43;
    if ((row * 7 + col) % 3 === 1) {
      b.box(tx, .64, tz, .86, 1.12, 1.68, "#2c5857");
      b.box(tx, 1.24, tz, .94, .17, 1.76, "#172636");
      b.box(tx, 1.34, tz, .73, .09, .1, iron);
      for (const k of [-1, 1]) b.solid("gem", tx, .38, tz + 1.71 + k * .39, .64, .71, .72, "#212533");
    } else if (lot.slot % 3 === 0) {
      b.solid("disc", tx, .49, tz, .46, .84, .46, "#be4534");
      b.solid("disc", tx, .86, tz, .55, .14, .55, "#ffc268", .48);
      b.box(tx, .62, tz, .69, .2, .23, "#d56032");
    }
    if ((col + 3 * row) % 5 === 1) {
      const booth = x + s * 7.4;
      b.box(booth, 1.36, z - 2.38, .83, 2.63, 1.69, "#8a2937");
      b.box(booth, 1.5, z - 2.38, .87, 1.68, 1.77, "#172437");
      b.box(booth, 2.48, z - 2.38, .94, .18, 1.84, "#ffd199", 1.55);
      b.box(booth, 2.68, z - 2.38, 1.07, .21, 1.97, "#ad343e");
    }
  }
}

function sidewalk(b: Batch, lot: Lot, tint: string) {
  const { x, z } = lot;
  const pavement = new Color("#475268").lerp(new Color(tint), .13);
  for (const s of [-1, 1]) {
    b.box(x + s * 7.42, .046, z, 1.16, .115, 16, pavement);
    b.box(x + s * 7.91, .073, z, .18, .135, 15.91, curb);
    b.pad(x + s * 7.91, .149, z, .16, 13.5, tint, .32);
    b.box(x, .046, z + s * 7.48, 13.7, .115, 1.04, pavement);
    b.pad(x, .113, z + s * 7.86, 13.6, .18, tint, .28);
    for (let i = -3; i <= 3; i++) {
      b.pad(x + s * 7.32, .111, z + i * 2, .94, .034, "#181b2a");
      b.pad(x + i * 2, .111, z + s * 7.4, .036, .7, "#181b2a");
    }
  }
}

function border(b: Batch, turf: Turf, tint: string) {
  const { x, z } = turf.center;
  for (const s of [-1, 1]) {
    for (const axis of [true, false]) {
      const cx = x + (axis ? 0 : s * 30.2), cz = z + (axis ? s * 30.2 : 0);
      b.pad(cx, .157, cz, axis ? 60.5 : .24, axis ? .24 : 60.5, tint, .92, 0, Effect.Edge);
      b.pad(cx, .164, cz, axis ? 60.65 : .53, axis ? .53 : 60.65, tint, 2.8, 0, Effect.Highlight);
      b.pool(cx, .17, cz, axis ? 76 : 7, axis ? 7 : 76, tint, .17);
    }
  }
}

function territory(b: Batch, turf: Turf) {
  if (!isGang(turf.id)) return;
  const family = GANG_BASE[turf.id];
  const tint = family.palette.neon;
  const sign = b.art.shops.marquee(family.provider, family.name, tint);
  b.area = district(turf.id);
  for (const lot of turf.lots) {
    const { x, z, slot } = lot;
    b.layer(lot, Layer.Kerb);
    for (const s of [-1, 1]) {
      b.pad(x + s * 7.91, .156, z, .23, 14.6, tint, .53);
      b.pad(x, .121, z + s * 7.86, 14.6, .23, tint, .44);
      b.pool(x + s * 8.48, .169, z, 5.7, 22, tint, .162);
    }
    for (const side of [-1, 1]) for (const horizontal of [false, true]) {
      const canConnect = horizontal ? Math.floor(slot / 3) + side : slot % 3 + side;
      const next = canConnect >= 0 && canConnect < 3 ? turf.lots[slot + side * (horizontal ? 3 : 1)] : undefined;
      b.layer(lot, Layer.Boundary, next);
      const h = horizontal ? 1 : 0;
      const cx = x + (1 - h) * side * 10.51, cz = z + h * side * 10.51;
      b.pad(cx, .11, cz, horizontal ? 22 : .21, horizontal ? .21 : 22, tint, 1.14, 0, Effect.Edge);
      b.pad(cx, .116, cz, horizontal ? 22 : .51, horizontal ? .51 : 22, tint, 2.9, 0, Effect.Highlight);
      b.pool(cx, .105, cz, horizontal ? 38 : 4.67, horizontal ? 4.67 : 38, tint, .21);
    }
  }
  for (const s of [-1, 1]) {
    const lot = turf.lots[s === 1 ? 7 : 1];
    b.layer(lot, Layer.Gateway, turf.lots[lot.slot + s]);
    const gx = lot.x + 11 * s, gz = lot.z + s * 7.5;
    for (const side of [-1, 1]) {
      b.box(gx + side * 3.36, 2.33, gz, .38, 4.67, .58, iron);
      b.box(gx + side * 3.36, 2.61, gz + .31, .125, 3.83, .1, tint, 1.55);
    }
    b.box(gx, 4.42, gz, 7.34, .53, .56, "#162333");
    b.box(gx, 4.76, gz, 7.42, .12, .65, tint, 1.4);
    b.face(gx, 4.66, gz + .4, 5.13, 1.72, sign, 1.3, -.71);
    b.face(gx, 2.11, gz + .12, 6.46, .75, b.art.shops.hazard(), 1, -.39, 0, Effect.Caution);
    b.pool(gx, .04, gz + 1.7, 7, 8, tint, .5, "wet");
  }
  b.layer(); b.area = 0;
}

/** Lattice, carriageways, pavement, signals and the gang boundaries. */
export function streets(b: Batch, layout: CityLayout) {
  const r = random(1201);
  const open = [layout.turfOf("free").rect, layout.turfOf("park").rect];
  const pedestrian = (x: number, z: number) => open.some(rect => x > rect.x0 && x < rect.x1 && z > rect.z0 && z < rect.z1);
  const half = layout.pitch / 2;
  for (const n of layout.streets.nodes) {
    const { x, z, i, j } = n;
    const quay = j === 0 && x + half > layout.harbor.rect.x0 && x + half < layout.harbor.rect.x1;
    if (i < layout.cols && !quay && !pedestrian(x + half, z)) {
      lane(b, x + half, z, true, j % 3 === 0, (i + j) % 2 === 0);
    }
    if (j < layout.rows && !pedestrian(x, z + half)) {
      lane(b, x, z + half, false, i % 3 === 0, (i + j) % 2 !== 0);
    }
    if (r() < .56) b.pool(x + r(), .024, z, 4, 8, "#6b9cd4", .13, "wet");
  }
  for (const turf of layout.turfs) {
    const tint = turf.id === "plaza" ? "#ff54a7" : turf.id === "free" ? "#ff932c" : turf.id === "park" ? mint : "#66778a";
    if (!isGang(turf.id)) {
      b.area = district(turf.id);
      border(b, turf, tint);
      b.area = 0;
    } else territory(b, turf);
    if (turf.id === "free" || turf.id === "park") continue;
    for (const lot of turf.lots) {
      sidewalk(b, lot, tint);
      furniture(b, lot, tint);
    }
  }
  b.area = 0;
}
