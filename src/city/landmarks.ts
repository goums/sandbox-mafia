import type { CityLayout } from "../layout";
import { Batch, district, Effect } from "./batch";
import { park } from "./park";
import { lamp } from "./streets";
import { random } from "./textures";

const bronze = "#957060", iron = "#4c5669", black = "#171c2a", amber = "#ffa53c";
const magenta = "#ff389d", ice = "#57f8ff", cream = "#ffdf91";

/** Corrugated shipping container, also used on the quayside. */
export function container(b: Batch, x: number, y: number, z: number, color: string, yaw = 0) {
  b.box(x, y + 1.35, z, 6.68, 2.7, 2.45, color, 0, yaw);
  for (let i = -7; i <= 7; i++) {
    const cx = x + Math.cos(yaw) * i * .43, cz = z - Math.sin(yaw) * i * .43;
    b.box(cx, y + 1.39, cz, .111, 2.74, 2.56, color, 0, yaw);
  }
  for (const s of [-1, 1]) {
    b.box(x + s * 3.25 * Math.cos(yaw), y + 1.36, z - s * 3.25 * Math.sin(yaw), .16, 2.86, 2.63, iron, 0, yaw);
  }
}

function burnBarrel(b: Batch, x: number, z: number) {
  b.solid("disc", x, .57, z, .86, 1.12, .86, "#9e4423");
  for (const h of [.2, .8, 1.1]) b.solid("disc", x, h, z, .92, .094, .92, iron);
  b.solid("disc", x, 1.14, z, .8, .1, .8, "#ffc23a", 3.4, Effect.Fire);
  for (let i = 0; i < 3; i++) {
    b.solid("gem", x + .18 * (i - 1), 1.48, z + Math.sin(i) * .17, .42, 1.33 - i * .27, .46, i ? "#ff741d" : cream, 2.27, Effect.Fire);
  }
  b.pool(x, .17, z, 9, 9, "#ff6d11", .98, "glow", Effect.Fire);
  b.face(x, 1.75, z, 4.9, 4.9, undefined, .74, -.76, 0, Effect.Fire, "glow", "#ff8117");
  b.face(x, 2.16, z, 2, 2.54, undefined, .14, -.4, 0, Effect.Smoke, "glow", "#b59881");
}

function wreck(b: Batch, x: number, z: number) {
  b.box(x, .38, z, 4.72, .51, 1.94, "#7d4a37");
  b.box(x, .69, z, 3.28, .18, 1.64, black);
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    b.box(x + s * 1.54, .3, z + k * .97, .72, .62, .12, black);
    b.beam(x + s * 1.46, .64, z + k * .85, x + s * .79, 1.55, z + k * .74, .109, bronze);
    b.beam(x + s * .79, 1.55, z + k * .74, x - s * .79, 1.55, z + k * .74, .12, bronze);
  }
  b.box(x + 2.24, .85, z, 1.04, .18, 1.93, bronze, 0, .28);
}

function salvageMark(b: Batch, x: number, z: number) {
  const decal = b.art.shops.tile("salvage", c => {
    c.scale(4, 1); c.translate(64, 64);
    c.strokeStyle = "#d89540"; c.lineWidth = 2;
    c.setLineDash([8, 3]);
    c.beginPath(); c.arc(0, 0, 59, 0, 2 * Math.PI); c.stroke();
    c.setLineDash([]);
    c.beginPath(); c.arc(0, 0, 54, 0, 2 * Math.PI); c.stroke();
    c.fillStyle = "#c68942";
    for (const sign of [-1, 1]) {
      c.save(); c.rotate(sign * .8);
      c.fillRect(-3, -43, 6, 86);
      for (const end of [-1, 1]) {
        c.beginPath(); c.arc(0, 41 * end, 7, 0, Math.PI * 2); c.fill();
        c.clearRect(-3, 42 * end - 5, 6, 10);
      }
      c.restore();
    }
    c.fillStyle = "#23242f"; c.beginPath(); c.arc(0, 0, 30, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#d7a96d"; c.beginPath(); c.arc(0, -5, 24, 0, Math.PI * 2); c.fill();
    c.fillRect(-15, 10, 30, 16);
    c.fillStyle = "#302535";
    for (const sign of [-1, 1]) {
      c.beginPath(); c.ellipse(sign * 10, -1, 7.8, 6.4, -sign * .34, 0, Math.PI * 2); c.fill();
    }
    c.beginPath(); c.moveTo(0, 5); c.lineTo(-4, 12); c.lineTo(4, 12); c.fill();
    for (let i = -1; i <= 1; i++) c.fillRect(i * 7 - 1.5, 17, 3, 9);
    const r = random(318);
    for (let i = 0; i < 2400; i++) c.clearRect(r() * 128 - 64, r() * 128 - 64, r() * 1.84, r() * .77);
  });
  b.face(x, .051, z + 1.67, 22.5, 22.5, decal, .44, -Math.PI / 2, -.098);
}

function junkyard(b: Batch, x: number, z: number) {
  const r = random(547);
  b.area = district("free");
  const dust = b.art.shops.tile("dust", c => {
    c.fillStyle = "#413b41"; c.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 4600; i++) {
      c.fillStyle = r() > .5 ? "#c3956624" : "#0a0f2045";
      c.fillRect(r() * 512, r() * 128, r() * 4, r() * 1.15);
    }
    c.strokeStyle = "#17141f77"; c.lineWidth = 1.38;
    for (let i = 0; i < 6; i++) {
      const a = r() * 512, h = r() * 128;
      for (const d of [0, 3]) {
        c.beginPath(); c.ellipse(a, h, 53 + d * 4, 16 + d, 0, .45, 5.9); c.stroke();
      }
    }
  });
  for (let i = -1.5; i < 2; i++) b.face(x, .013, z + 14.8 * i, 59.2, 14.82, dust, .77, -Math.PI / 2);
  const fence = b.art.shops.tile("fence", c => {
    c.strokeStyle = "#657384"; c.lineWidth = 2.5;
    for (let i = -10; i < 50; i++) for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16 + s * 78, 128); c.stroke();
    }
  });
  for (const s of [-1, 1]) for (const axis of [true, false]) {
    const yaw = axis ? 0 : Math.PI / 2;
    for (let i = -5; i <= 5; i++) {
      const cx = x + (axis ? i * 5.38 : s * 29.59), cz = z + (axis ? s * 29.59 : i * 5.38);
      if (Math.abs(i) === 2) continue;
      b.face(cx, 1.08, cz, 5.4, 2.09, fence, .79, 0, yaw);
      b.box(cx, 2.11, cz, 5.4, .091, .091, iron, 0, yaw);
      for (const side of [-1, 1]) {
        b.box(cx + (axis ? side * 2.69 : 0), 1.24, cz + (axis ? 0 : side * 2.69), .13, 2.48, .13, iron);
      }
      if (Math.abs(i) % 2) b.face(cx + (axis ? 0 : .11), 1.33, cz + (axis ? .11 : 0), 5.37, .41, b.art.shops.hazard(), .8, 0, yaw);
    }
  }
  for (let i = -5; i <= 5; i++) for (let j = -3; j <= 3; j++) {
    if (Math.hypot(i, j) > 2.1) b.pad(x + i * 4.7, .039, z + j * 5.4, .088, 3.2, "#f6b957", .24);
  }
  salvageMark(b, x, z);
  for (let i = 0; i < 35; i++) {
    const cx = x + (r() - .5) * 52, cz = z + (r() - .5) * 47;
    b.pool(cx, .092, cz, 3 + r() * 5, 5 + r() * 4, i % 3 ? "#9b6249" : "#506383", .45, "wet");
  }
  for (const s of [-1, 1]) {
    container(b, x + s * 20.4, 0, z - 26.95, s > 0 ? "#aa5029" : "#2b6985");
    container(b, x + s * 21.5, 2.7, z - 26.96, "#76505a", s * .08);
    container(b, x + s * 12.9, 0, z - 25.53, "#86603a", .17 * s);
    container(b, x + s * 24.74, 0, z + 25.46, "#9e4429", -.19 * s);
    for (let i = 0; i < 8; i++) {
      const cx = x + s * (14 + r() * 6), cz = z + 23.16 + r() * 4.48;
      b.box(cx, .76, cz, 1.57, 1.48, 1.57, bronze);
      b.box(cx, .85, cz, .19, 1.43, 1.61, iron);
      b.box(cx, .85, cz, 1.61, 1.43, .19, iron);
    }
    for (let i = -1; i <= 1; i++) {
      burnBarrel(b, x + s * 28.3, z + i * 19.08);
      lamp(b, x + s * 29, z + i * 19.08 + 2, -s, amber, 6.7);
    }
    lamp(b, x + s * 7.94, z - 26, -s, amber, 6.88);
    burnBarrel(b, x + s * 5.7, z + 24);
    b.pool(x + s * 16, .114, z - 21, 24, 16, amber, .28);
    wreck(b, x + s * 3.4, z + 26.69 + s * .7);
    for (let i = -1; i <= 1; i++) {
      const cx = x + s * 28.03, cz = z + i * 17.71;
      b.pool(cx - s * 5.66, .113, cz, 25, 18, "#ff9b49", .136);
    }
  }
  b.box(x, 2.61, z - 26.63, 15.66, 5.19, 5.66, "#704635");
  b.box(x, 5.28, z - 26.63, 16.2, .34, 6.2, iron);
  b.face(x, 2.81, z - 23.73, 13.9, 2.2, b.art.shops.windows(7, "#ffa459", 1), 1);
  b.face(x, 6.54, z - 23.21, 22, 4.62, b.art.shops.sign("No Man’s Land", amber, "poster"), 1.26, -.73);
  b.face(x, 4.02, z - 20.78, 13.7, 1.91, b.art.shops.sign("Freelancers", "#e6b680", "club"), 1, -.73);
  b.area = 0;
}

function tree(b: Batch, x: number, z: number, scale: number) {
  b.pool(x + .47, .157, z, 7, 6, "#05061a", 1, "shade");
  b.solid("disc", x, .38, z, 2.17, .66, 2.17, "#52536a");
  b.box(x, 1.59, z, .46, 3.1, .48, "#634347");
  b.solid("gem", x, 3.4, z, 3.84 * scale, 4.36 * scale, 3.81 * scale, "#196151");
  b.solid("gem", x + .41, 4.36, z + .24, 2.87 * scale, 3.27 * scale, 2.97 * scale, "#257860");
  b.solid("disc", x, .74, z, 2.21, .074, 2.21, ice, .91);
}

function casinoGarden(b: Batch, x: number, z: number, i: number, j: number, r: () => number) {
  const accent = i * j === 1 ? cream : j ? magenta : ice;
  for (const k of [-1, 1]) for (const s of [-1, 1]) {
    if (j === 0 && s === i) {
      b.box(x + k * 4.6, 1.63, z + s * 4.42, 1.53, 3.04, 1.53, "#523658");
      b.solid("gem", x + k * 4.6, 4.5, z + s * 4.42, 2.11, 3.27, 2.11, magenta, 1.63);
    } else {
      tree(b, x + k * 4.76, z + s * 4.56, .81 + r() * .39);
    }
    b.box(x + k * 4.89, .51, z + s * 1.49, 2.42, .46, .68, bronze);
    b.box(x + k * 4.89, .89, z + s * 1.84, 2.42, .89, .16, bronze);
  }
  const suit = j === 0 ? (i < 0 ? "♠" : "♥") : i * j === 1 ? "♦" : "♣";
  const emblem = b.art.shops.tile(suit, c => {
    c.textAlign = "center"; c.textBaseline = "middle";
    c.scale(4, 1);
    c.shadowBlur = 8; c.shadowColor = "#ffffff"; c.fillStyle = "#ffffff";
    c.font = "bold 132px serif"; c.fillText(suit, 64, 67, 124);
  });
  b.solid("disc", x, .3, z, 7, .52, 7, "#35283d");
  b.solid("ring", x, .65, z, 6.93, 6.93, 6.93, accent, 1.41, Effect.None, -Math.PI / 2);
  b.face(x, .61, z, 5.63, 5.63, emblem, 1.66, -Math.PI / 2, 0, Effect.None, "shops", accent);
  b.pool(x, .8, z, 12, 12, accent, .2);
}

function fountain(b: Batch, x: number, z: number) {
  for (let i = 0; i < 3; i++) {
    const w = 13.87 - i * 1.64, y = .42 + i * .4;
    b.solid("disc", x, y, z, w, .61, w, "#6a7295");
    b.solid("ring", x, y + .31, z, w, w, w, i === 1 ? cream : ice, 1.51, Effect.None, -Math.PI / 2);
  }
  b.solid("disc", x, 1.58, z, 9.63, .12, 9.63, "#1585ba", .93);
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12, dx = Math.cos(a), dz = Math.sin(a);
    b.solid("gem", x + 6.31 * dx, .94, z + 6.31 * dz, .36, .36, .36, cream, 2.49, Effect.Marquee);
    b.beam(x + 4.1 * dx, 1.6, z + 4.1 * dz, x + 2.98 * dx, 3, z + 2.98 * dz, .092, ice, 1.66);
    b.beam(x + 2.98 * dx, 3, z + 2.98 * dz, x + 1.67 * dx, 2.32, z + 1.67 * dz, .092, ice, 1.66);
  }
  b.solid("disc", x, 3, z, 3.2, 3.1, 3.2, iron);
  b.solid("disc", x, 4.58, z, 5.3, .39, 5.3, cream, 1.28);
  const a = .46, cs = Math.cos(a), sn = Math.sin(a);
  b.box(x, 6.88, z, 4.23, 4.23, 4.23, "#ffb64c", 0, a);
  for (const k of [-1, 0, 1]) for (const l of [-1, 0, 1]) {
    if (Math.abs(k) === Math.abs(l)) {
      b.solid("disc", x + (k * cs + l * sn) * 1.15, 9.02, z + (l * cs - k * sn) * 1.15, .82, .16, .82, "#49283f");
    }
    for (let i = 0; i < 4; i++) {
      const visible = [k !== 0, k === l, !k && !l, k && l][i];
      if (!visible) continue;
      const heading = a + i * Math.PI / 2, c = Math.cos(heading), s = Math.sin(heading);
      b.solid("disc", x + k * c * 1.04 + s * 2.12, 6.88 + l * 1.1, z - k * s * 1.04 + c * 2.12, .71, .11, .71, "#49283f", 0, Effect.None, Math.PI / 2, heading);
    }
  }
  b.solid("ring", x, 7.42, z, 9.84, 9.84, 9.84, magenta, 2.74, Effect.None, -.78);
  b.pool(x, .19, z, 27, 27, ice, .44);
}

function plaza(b: Batch, x: number, z: number) {
  const r = random(389);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const cx = x + i * 22, cz = z + j * 22;
    b.box(cx, .034, cz, 14.31, .17, 14.31, "#515470");
    for (const k of [-1, 1]) {
      b.pad(cx + k * 6.55, .128, cz, .16, 13.3, j ? magenta : ice, .83);
      b.pad(cx, .128, cz + k * 6.55, 13.22, .16, j ? magenta : ice, .83);
    }
    if (i !== 0) casinoGarden(b, cx, cz, i, j, r);
  }
  const back = z - 22;
  b.box(x, 3.12, back, 14.8, 6.22, 12.4, "#45244a");
  b.face(x, 3.23, back + 6.23, 14.19, 5.32, b.art.shops.windows(9, "#ffb451", 2), 1.2);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const cx = x + s * (7.43 + j * .94), h = 12.47 - j * 1.57;
      b.box(cx, h / 2, back, .88, h, 3.25, "#702b46");
      b.box(cx, h / 2, back + 1.73, .29, h, .26, j % 2 ? ice : magenta, 2.85);
      b.box(cx, h + .51, back, .32, 1.57, .47, cream, 2.36);
    }
  }
  b.box(x, 5.82, back + 6.54, 15.2, 1.56, 2.76, "#aa6639");
  b.face(x, 6.45, back + 8.05, 13.97, 3.04, b.art.shops.sign("Casino", cream), 2.27, -.61, 0, Effect.Flicker);
  for (let i = -13; i <= 13; i++) b.solid("gem", x + i * .55, 5.04, back + 8.94, .3, .3, .3, cream, 3.91, Effect.Marquee);
  const title = b.art.shops.tile("mafia", c => {
    c.fillStyle = "#100b24"; c.fillRect(0, 0, 512, 128);
    c.shadowColor = magenta; c.shadowBlur = 12;
    c.strokeStyle = magenta; c.lineWidth = 5; c.strokeRect(8, 8, 496, 112);
    c.textAlign = "center"; c.textBaseline = "middle";
    c.font = "900 italic 83px Arial,sans-serif"; c.fillStyle = "#fff5e2";
    c.fillText("SANDBOX", 157, 69, 268);
    c.fillStyle = "#ff509a"; c.fillText("MAFIA", 401, 69, 176);
  });
  b.face(x, 11.78, back + 3.66, 31.84, 8.85, title, 1.86, -.79);
  for (const s of [-1, 1]) b.box(x + s * 9, 6.11, back + 2, .45, 12.2, .52, iron);
  b.pool(x, .17, back + 7.9, 32, 21, magenta, .56);
  fountain(b, x, z);
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) tree(b, x + side * 5, z + 22 + i * 4.34, 1);
    for (let i = 0; i < 7; i++) b.pad(x + side * 1.98, .133, z + 16 + 2 * i, .26, 1.3, cream, .84);
  }
}

/** The public districts break up the commercial grid. */
export function landmarks(b: Batch, layout: CityLayout) {
  const yard = layout.turfOf("free").center, square = layout.turfOf("plaza").center;
  const garden = layout.turfOf("park").center;
  junkyard(b, yard.x, yard.z);
  b.area = district("plaza");
  plaza(b, square.x, square.z);
  b.area = district("park");
  park(b, garden.x, garden.z);
  b.area = 0;
}
