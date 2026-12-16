import { Batch, Effect } from "./batch";
import { random } from "./textures";

export const mint = "#57edbb";
const honey = "#ffd08a", wood = "#aa6146", iron = "#213549";

function garden(c: CanvasRenderingContext2D) {
  const r = random(941);
  c.translate(256, 256);
  c.scale(8.46, 8.46);
  c.fillStyle = "#244c45";
  c.fillRect(-31, -31, 62, 62);
  for (let i = 0; i < 250; i++) {
    c.fillStyle = i % 2 ? "#18353a42" : "#4f856332";
    c.beginPath(); c.arc(60 * r() - 30, 60 * r() - 30, 1 + 4 * r(), 0, Math.PI * 2); c.fill();
  }
  c.beginPath();
  c.ellipse(0, 0, 17, 19.5, 0, 0, Math.PI * 2);
  c.moveTo(-31, 0); c.bezierCurveTo(-23, 6, -21, -3, -7, 0);
  c.lineTo(7, 0); c.bezierCurveTo(21, 3, 23, -6, 31, 0);
  c.moveTo(0, -31); c.lineTo(0, -19.5);
  c.moveTo(0, 31); c.lineTo(0, 19.5);
  for (const [width, color] of [[4, "#152936"], [3.5, "#b9af91"], [3, "#736569"]] as const) {
    c.strokeStyle = color; c.lineWidth = width; c.stroke();
  }
  for (let i = 0; i < 8500; i++) {
    c.fillStyle = i % 2 ? "#b5d29135" : "#12273a44";
    c.fillRect(61 * r() - 30.5, 61 * r() - 30.5, .14 + .26 * r(), .14);
  }
  c.beginPath();
  c.moveTo(-6, 0);
  c.bezierCurveTo(-6, -4, -17, -7, -8, -13);
  c.bezierCurveTo(2, -19, 17, -12, 8, -4);
  c.bezierCurveTo(1, 3, 16, 4, 10, 11);
  c.bezierCurveTo(4, 18, -12, 15, -8, 6);
  c.closePath();
  c.strokeStyle = "#102a39"; c.lineWidth = 2.2; c.stroke();
  c.strokeStyle = "#62968d"; c.lineWidth = 1.3; c.stroke();
  c.strokeStyle = mint; c.lineWidth = .46; c.stroke();
  const water = c.createLinearGradient(0, -15, 0, 15);
  water.addColorStop(0, "#146976"); water.addColorStop(.47, "#123b5b"); water.addColorStop(1, "#197989");
  c.fillStyle = water; c.fill(); c.clip();
  for (let i = 0; i < 520; i++) {
    c.fillStyle = i % 7 ? "#071f423b" : "#93f5ed66";
    c.fillRect(24 * r() - 12, 31 * r() - 16, .3 + r() * 1.8, .12 + .08 * r());
  }
  for (const [x, z] of [[-5, -11], [6, 8], [-5, 6]]) {
    for (let i = 0; i < 9; i++) {
      c.fillStyle = i ? "#4fa98b" : "#ffb7cd";
      c.beginPath(); c.arc(x + 3 * r(), z + 2 * r(), .22 + r() * .33, 0, 2 * Math.PI); c.fill();
    }
  }
}

function bridge(b: Batch, x: number, z: number) {
  const arch = (u: number) => .19 + 1.6 * (1 - u * u / 64);
  b.pool(x, .105, z, 26, 10, "#020c1b", 1, "shade");
  for (let i = -15; i <= 15; i++) {
    const u = i * .52;
    b.box(x + u, arch(u), z, .51, .24, 3.77, i % 2 ? "#c48963" : "#b57353");
  }
  for (const s of [-1, 1]) {
    const cz = z + s * 1.73;
    for (let u = -8; u <= 8; u += 2) {
      const y = arch(u);
      b.box(x + u, y + .49, cz, .21, 1.69, .21, wood);
      b.box(x + u, y + 1.37, cz, .25, .16, .25, honey, 1.8);
      if (u === 8) break;
      const next = arch(u + 2);
      b.beam(x + u, y + 1.15, cz, x + u + 2, next + 1.15, cz, .16, "#d85048", .93);
      b.beam(x + u, y - .12, cz, x + u + 2, next - .12, cz, .19, honey, 1.21);
    }
    b.pool(x + s * 4, .11, z + 2.2, 4, 10, honey, .53, "wet");
  }
}

function lantern(b: Batch, x: number, z: number) {
  b.box(x, 1.55, z, .15, 3.1, .15, iron);
  b.box(x, .45, z, .38, .84, .38, iron);
  b.solid("gem", x, 3.39, z, .83, 1.14, .83, honey, 2.7);
  b.solid("cone", x, 3.94, z, .78, .31, .78, iron);
  b.face(x, 3.39, z, 4.6, 4.6, undefined, .88, -.9, 0, Effect.None, "glow", honey);
  b.pool(x, .11, z, 11, 11, honey, .32);
}

export function park(b: Batch, x: number, z: number) {
  const r = random(437);
  b.face(x, .085, z, 60, 60, b.art.shops.tile("garden", garden, "garden", 4), .91, -Math.PI / 2);
  bridge(b, x, z);
  for (const [u, v] of [[-4.7, -10.6], [6.9, 9], [-4.6, 7.4]]) {
    b.solid("gem", x + u, .16, z + v, 1.37, .2, 1.5, "#72c88c", .68);
    b.solid("gem", x + u, .36, z + v, .69, .49, .71, "#ff90c1", 1.63);
    b.pool(x + u, .14, z + v, 5, 4, "#ffa5bf", .35);
  }
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      lantern(b, x + s * 9, z + t * 2.28);
      lantern(b, x + s * 14.8, z + t * 14.6);
      lantern(b, x + s * 2.66, z + t * 22.6);
      const bx = x + s * 6.35, bz = z + t * 21.21;
      for (const k of [-1, 1]) b.box(bx + k * 1.39, .38, bz, .2, .69, .91, iron);
      b.box(bx, .75, bz, 4.08, .2, 1, wood);
      b.box(bx, 1.19, bz + t * .43, 4.08, .77, .17, wood);
      for (const [u, v] of [[5, 26], [12, 24], [18, 20], [24, 24], [24, 15], [21, 9], [27, 7], [11.5, 5]]) {
        if (t > 0 && u === 5) continue;
        const cx = x + s * (u + r() * 2 - 1), cz = z + t * (v + r() * 2 - 1);
        const scale = .8 + .56 * r(), bloom = u === 18 || (u === 21 && s === t);
        b.pool(cx + .68, .12, cz + .63, 12, 11, "#00151f", 1, "shade");
        b.box(cx, 1.72, cz, .58, 3.48, .58, "#63463d");
        b.solid("gem", cx, 3.66, cz, 5.66 * scale, 5 * scale, 5.7 * scale, bloom ? "#9f5378" : "#20755b");
        b.solid("gem", cx + .72, 3.66 + scale, cz - .48, 4.24 * scale, 4.94 * scale, 4.38 * scale, bloom ? "#e18faa" : "#4b9c70");
        for (let k = 0; k < 3; k++) {
          b.solid("gem", cx + 4 * r() - 2, .53, cz + 4 * r() - 2, 2.3, 1.84, 2.43, "#378567");
        }
      }
    }
    b.pool(x, .11, z + s * 10, 20, 12, "#67fce9", .21, "wet");
    b.box(x + s * 8.25, 2.5, z + 26.6, .37, 5, .37, iron);
    b.box(x + s * 8.25, 2.13, z + 26.81, .13, 3.66, .08, mint, 1.32);
  }
  b.face(x, 5.25, z + 27, 20.2, 4.54, b.art.shops.sign("SANDBOX PARK", mint), 1.38, -.78);
  b.pool(x, .14, z + 26, 31, 12, mint, .34);
}
