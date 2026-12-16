import type { CityLayout, Lot } from "../layout";
import { Batch, Effect } from "./batch";
import { container } from "./landmarks";

const steel = "#5f6e87", tar = "#192435", brass = "#e8983c", ice = "#6beaff", amber = "#ffba69";
const navy = "#132d64", red = "#eb5642";

function lighthouse(b: Batch, x: number, y: number, z: number) {
  b.solid("disc", x, y + .57, z, 5.21, 1.14, 5.21, tar);
  for (let i = 0; i < 5; i++) {
    const w = 4.26 - i * .33;
    b.solid("disc", x, y + 2 + i * 1.83, z, w, 1.85, w, i % 2 ? red : "#f9ebd3");
    b.box(x, y + 2.29 + i * 1.83, z + w * .488, .52, .82, .16, tar);
    b.box(x, y + 2.29 + i * 1.83, z + w * .5 + .06, .31, .56, .094, amber, 1.38);
  }
  b.solid("disc", x, y + 10.41, z, 4.53, .5, 4.53, tar);
  b.solid("disc", x, y + 10.66, z, 4.6, .17, 4.6, ice, 1.59);
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * i / 5;
    b.box(x + 2.09 * Math.sin(a), y + 11.2, z + 2.09 * Math.cos(a), .1, 1.1, .1, steel);
  }
  b.solid("ring", x, y + 11.68, z, 4.38, 4.38, 4.38, steel, 0, Effect.None, -Math.PI / 2);
  b.solid("disc", x, y + 12.16, z, 2.46, 2.94, 2.46, "#ffe2a8", 2.94);
  for (const s of [-1, 1]) for (const a of [-1, 1]) {
    b.box(x + .92 * s, y + 12.16, z + .92 * a, .14, 3.06, .14, navy);
  }
  b.solid("cone", x, y + 14.29, z, 4.08, 1.72, 4.08, red);
  b.solid("gem", x, y + 15.36, z, .5, .5, .5, red, 4, Effect.Beacon);
  b.face(x, y + 12.18, z, 2, 2, undefined, 1, 0, 0, Effect.Lighthouse, "beam", amber);
  b.face(x, y + 12.18, z, 8, 8, undefined, .44, -.82, 0, Effect.None, "glow", amber);
}

/** The Boat headquarters doubles as harbour control. */
export function harborMaster(b: Batch, lot: Lot, h: number) {
  const { x, z } = lot;
  lighthouse(b, x - 4.26, h + .23, z - 3.29);
  b.box(x + 2.25, h + .78, z - 1.63, 7.6, .83, 8.3, navy);
  for (const s of [-1, 1]) {
    b.box(x + s * 3.28, 1.88, z - 6.91, 4.48, 3.76, .28, navy);
    for (let k = -2; k <= 2; k++) b.box(x + s * 3.28 + k * .72, 2.55, z - 7.08, .58, 1.28, .13, ice, .62);
  }
  b.box(x, 4.2, z - 6.85, 12.6, .32, 1.72, steel);
  b.box(x, 4.22, z - 7.72, 12.67, .18, .12, ice, 1.82);
}

function crane(b: Batch, x: number, z: number, dir: number) {
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    b.beam(x + s * 1.82, .12, z + k * 1.44, x + s * .91, 8.61, z + k * .91, .42, brass);
    b.beam(x + s * 1.82, .55, z + k * 1.44, x - s * .96, 7.74, z + k * .96, .16, steel);
  }
  b.box(x, 8.64, z, 3.92, .6, 3.26, tar);
  b.box(x, 9.89, z, 3.06, 2.37, 2.79, brass);
  b.box(x, 10.14, z, 3.17, 1.03, 2.92, "#87bce7", .46);
  b.box(x, 11.17, z, 3.66, .33, 3.48, tar);
  const reach = x + dir * 8.08;
  for (const s of [-1, 1]) b.beam(x, 10.81, z + s * .62, reach, 15.78, z - 6.11 + s * .36, .38, brass);
  b.beam(x, 11.05, z + 1, x, 16.27, z + 1.76, .26, brass);
  b.beam(x, 16.27, z + 1.76, reach, 15.86, z - 6.11, .13, steel);
  b.box(reach, 12.52, z - 6.11, .099, 6.58, .099, tar);
  b.solid("ring", reach, 8.92, z - 6.11, 1.19, 1.19, 2.9, brass);
  b.box(reach, 15.93, z - 6.11, .47, .37, .46, red, 4, 0, Effect.Beacon);
}

function finger(b: Batch, x: number, z: number) {
  b.box(x, .12, z, 1.46, .45, 8.64, "#373e53");
  for (let j = -4; j <= 4; j++) b.box(x, .38, z + j * .96, 1.49, .094, .9, "#515361");
  for (const s of [-1, 1]) {
    b.box(x + .68 * s, .44, z, .084, .092, 8.57, "#8793ae");
    b.box(x, .56, z + 4.11 * s, .48, 1.29, .46, tar);
    b.box(x, 1.25, z + 4.11 * s, .43, .113, .49, amber, .33);
    b.box(x + s * .7, .34, z - .51, .11, .36, 3.6, "#724135");
    b.box(x + s * .7, .52, z - .51, .11, .05, 3.6, amber, .39);
  }
}

function beacon(b: Batch, x: number, z: number, color: string) {
  b.solid("disc", x, .22, z, 1.22, .58, 1.22, tar);
  b.solid("cone", x, 1.25, z, 1.12, 2.11, 1.12, color);
  b.solid("disc", x, 2.23, z, .54, .49, .54, color, 3.1, Effect.Beacon);
  b.pool(x, .06, z + 1.19, 3.2, 8, color, .86, "wet", Effect.Beacon);
}

/** Open fairways flank the mooring fingers; no fixed obstructions in the bow approaches. */
export function marina(b: Batch, layout: CityLayout) {
  const { harbor } = layout, { cols, rows, shoreZ, rect } = harbor;
  const { x } = layout.turfOf("boat").center;
  b.box(x, .21, shoreZ + .93, 66, .65, 2.18, steel);
  b.box(x, .29, shoreZ - .93, 60.62, .69, 2.77, "#70513c");
  b.box(x, .61, shoreZ - 2.14, 60.65, .21, .26, ice, 1.17);
  for (let i = -30; i <= 30; i++) b.box(x + i * .97, .647, shoreZ - .85, .066, .046, 2.37, "#362539");
  for (let i = 0; i < cols - 1; i++) {
    const cx = harbor.berth(i).x + 5.5;
    b.box(cx, .14, shoreZ - 5, 1.47, .49, 5.76, steel);
    for (let j = 0; j < 6; j++) b.box(cx, .41, shoreZ - 2.75 - j * .93, 1.51, .12, .872, "#70513c");
    for (const s of [-1, 1]) {
      b.box(cx + s * .68, .81, shoreZ - 5, .08, .12, 5.68, "#8097b0");
      b.box(cx + s * .68, .54, shoreZ - 5, .12, .72, .12, steel);
    }
  }
  for (let i = -7; i <= 7; i++) {
    const cx = x + i * 4.17;
    b.solid("disc", cx, .84, shoreZ - 1.91, .54, .97, .54, tar);
    b.solid("disc", cx, 1.34, shoreZ - 1.91, .68, .17, .68, brass);
    b.solid("ring", cx, .52, shoreZ - 2.36, .97, .97, 2.83, tar);
  }
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const berth = harbor.berth(row * cols + col);
      if (col < cols - 1) finger(b, berth.x + 5.5, berth.z);
      if ((row + col) % 2) continue;
      const cx = berth.x + (col < cols - 1 ? 5.47 : -5.47), cz = berth.z + (col === cols - 1 ? 2.88 : -2.85);
      b.box(cx, 1.12, cz, .14, 1.8, .14, steel);
      b.box(cx, 2.1, cz, .47, .35, .47, ice, 1.18);
      b.box(cx, 2.35, cz, .65, .15, .65, tar);
      b.face(cx, 2.07, cz, 2.38, 2.25, undefined, .29, -.96, 0, Effect.None, "glow", ice);
      b.pool(cx, .09, cz, 5.83, 7.45, ice, .14);
      b.pool(cx + .71, .08, cz + 1.63, 2.85, 8.33, ice, .15, "wet");
    }
    for (const s of [-1, 1]) beacon(b, x + s * 54.44, harbor.berth(row * cols).z - 6.23, s < 0 ? red : "#42fdb5");
  }
  for (const s of [-1, 1]) {
    const cx = x + s * 30.32, cz = shoreZ + 2.36;
    crane(b, cx, cz, -s);
    for (let k = 0; k < 2; k++) {
      container(b, cx + s * (5.87 + 7.14 * k), 0, shoreZ + 1.04, k ? "#1b4778" : "#d46636");
      if (!k) container(b, cx + s * 6.08, 2.74, shoreZ + 1.04, "#485f78");
    }
    const jetty = rect.z0 - 9.71;
    b.box(x + s * 49.61, .38, jetty, 52.82, 1.69, 5.66, steel);
    b.box(x + s * 49.61, 1.44, jetty - 2.66, 52.82, .85, .34, tar);
    for (let i = 0; i < 16; i++) b.solid("gem", x + s * (24 + i * 3.38), .42, jetty + 2.26, 4.25, 2.96, 4.34, "#516076");
    for (let i = 0; i < 5; i++) b.box(x + s * (24.5 + i * 11), 1.81, jetty, .84, 1.33, .94, amber, 1.41);
    if (s < 0) lighthouse(b, x + s * 26.83, 1.33, jetty);
    else beacon(b, x + s * 22.31, jetty + 3.75, "#42fdb5");
  }
}
