import { GANG_BASE } from "../gangs/defs";
import type { CityLayout, Turf } from "../layout";
import type { ProviderId } from "../types";
import { Batch, district, Effect } from "./batch";
import { mix } from "./facades";
import { isGang } from "./growth";
import { mint } from "./park";
import { random } from "./textures";

const iron = "#354055";
const pavement: Partial<Record<ProviderId, string>> = {
  agents37: "#b2cb43", styne: "#ed965a", instabox: "#0ab69f", superserve: "#84f2a2",
  boat: "#2550ed", depot: "#0abede", orble: "#764cf3", munito: "#ae2dec",
};

export function lamp(b: Batch, x: number, z: number, direction: number, color: string, h = 4.6) {
  const tip = x + direction * 1.1;
  b.box(x, .42, z, .24, .84, .24, "#4b5260");
  b.box(x, h * .5, z, .105, h, .105, iron);
  b.beam(x, h - .52, z, tip, h, z, .085, iron);
  b.box(tip, h, z, .78, .145, .32, "#4f5264");
  b.box(tip, h - .078, z, .66, .09, .26, color, 1.7);
  b.face(tip, h - .12, z, 2.55, 2.55, undefined, .61, -.7, 0, Effect.None, "glow", color);
  b.pool(tip, .13, z, 9, 10, color, .21);
}

function boulevard(b: Batch, x: number, z: number, across: boolean, crossing: boolean) {
  function mark(u: number, v: number, w: number, d: number, color: string) {
    if (across) b.pad(x + u, .007, z + v, w, d, color);
    else b.pad(x + v, .007, z + u, d, w, color);
  }
  for (const i of [-1, 0, 1]) mark(i * 4.5, 0, 2.45, .17, "#786849");
  if (crossing) for (const s of [-1, 1]) {
    for (let i = -2; i <= 2; i++) mark(6.98 * s, i * 1.02, 1.48, .49, "#515969");
  }
}

function border(b: Batch, turf: Turf, tint: string) {
  const { x, z } = turf.center;
  const half = (turf.rect.x1 - turf.rect.x0) / 2 - 3.5;
  for (const s of [-1, 1]) {
    for (const across of [true, false]) {
      const cx = x + (across ? 0 : s * half), cz = z + (across ? s * half : 0);
      const length = half * 2 + .68;
      b.pad(cx, .099, cz, across ? length : 1.3, across ? 1.3 : length, "#152131");
      b.pad(cx, .14, cz, across ? length : .7, across ? .7 : length, tint, .84, 0, Effect.Edge);
      b.pad(cx, .16, cz, across ? length : 1.37, across ? 1.37 : length, tint, 2, 0, Effect.Highlight);
      b.pool(cx, .165, cz, across ? 94 : 6, across ? 6 : 94, tint, .092);
    }
    for (const t of [-1, 1]) {
      const cx = x + s * half, cz = z + t * half;
      b.box(cx, .37, cz, 1.69, .74, 1.69, iron);
      b.box(cx, .84, cz, 1.52, .22, 1.52, tint, 1.29, 0, Effect.Edge);
    }
  }
}

function paving(c: CanvasRenderingContext2D) {
  const light = c.createRadialGradient(256, 256, 0, 256, 256, 378);
  light.addColorStop(0, "#fff"); light.addColorStop(1, "#bfc1cc");
  c.fillStyle = light;
  c.fillRect(0, 0, 512, 512);
  const r = random(911);
  c.fillStyle = "#28304318";
  for (let i = 0; i < 2; i++) {
    c.translate(512, 0); c.rotate(Math.PI / 2);
    for (const k of [161, 351]) {
      c.fillRect(k - 24, 0, 48, 512);
      c.fillStyle = "#ffffff98";
      for (let x = 22; x < 512; x += 39) c.fillRect(k - 1, x, 2, 18);
      c.fillStyle = "#28304318";
    }
  }
  for (let i = 0; i < 1250; i++) c.fillRect(r() * 512, r() * 512, 1, 1);
}

export function streets(b: Batch, layout: CityLayout) {
  const { bounds, pitch } = layout;
  const asphalt = b.art.shops.tile("district", paving, "district", 4);
  const width = bounds.x1 - bounds.x0, depth = bounds.z1 - bounds.z0;
  b.pad(0, -.07, 6, width + 32, depth + 20, "#192132");
  b.pad(0, -.05, 0, width + 8, depth + 8, "#20293a");
  for (const { i, j, x, z } of layout.streets.nodes) {
    if (i < layout.cols && j === layout.rows) b.pad(x + pitch / 2, .007, bounds.z1 + 4, 12.5, .18, "#625e57");
    if (j < layout.rows && (i === 0 || i === layout.cols)) {
      b.pad(x + Math.sign(x) * 4, .007, z + pitch / 2, .18, 12.5, "#625e57");
    }
    if (i < layout.cols && j % 3 === 0) boulevard(b, x + pitch / 2, z, true, i % 3 === 1);
    if (j < layout.rows && i % 3 === 0) boulevard(b, x, z + pitch / 2, false, j % 3 === 1);
  }
  for (const turf of layout.turfs) {
    const { x, z } = turf.center;
    b.area = district(turf.id);
    if (isGang(turf.id)) {
      const { primary, neon } = GANG_BASE[turf.id].palette;
      const tint = pavement[turf.id] ?? primary;
      b.face(x, 0, z, 59, 59, asphalt, 1, -Math.PI / 2, 0, Effect.None, "shops", mix("#29344a", tint, .094));
      border(b, turf, neon);
    } else {
      if (turf.id === "plaza") b.pad(x, 0, z, 59, 59, "#3c2743");
      border(b, turf, turf.id === "plaza" ? "#ff54a7" : turf.id === "free" ? "#ff932c" : mint);
    }
  }
  b.area = 0;
}
