import type { CityLayout } from "../layout";
import type { Batch } from "./batch";
import { marina } from "./marina";
import { random } from "./textures";

export function harbor(b: Batch, layout: CityLayout) {
  const { shoreZ, rect } = layout.harbor;
  const sea = b.art.shops.tile("sea", c => {
    const gradient = c.createLinearGradient(0, 128, 0, 99);
    gradient.addColorStop(0, "#224660");
    gradient.addColorStop(.14, "#183851");
    gradient.addColorStop(.67, "#142740");
    gradient.addColorStop(1, "#151c2c");
    c.fillStyle = gradient; c.fillRect(0, 0, 512, 128);
  });
  b.face(0, -.12, shoreZ - 440, 2000, 880, sea, 1, -Math.PI / 2);
  const r = random(124);
  for (let i = 0; i < 185; i++) {
    const x = (r() - .5) * 440, z = shoreZ - 5 - r() * 114;
    b.pad(x, -.075, z, 1.3 + r() * 5.8, .16 + r() * .21, "#2e5576", .48);
    if (i % 3 === 0) b.pad(x - 1.81, -.075, z + .76, 2.05, .18, "#2e5576", .54);
  }
  for (const side of [-1, 1]) {
    const end = side > 0 ? rect.x1 : rect.x0;
    const edge = side * (layout.bounds.x1 + 4);
    const length = Math.abs(edge - end);
    b.box((edge + end) / 2, .04, shoreZ - 4, length, .42, .81, "#516078");
    for (let i = 3; i < length; i += 21) {
      b.box(end + side * i, .49, shoreZ - 4, .75, 1, .75, "#445065");
      b.box(end + side * i, 1, shoreZ - 4, .78, .2, .78, "#ffd6a3", .89);
    }
  }
  marina(b, layout);
}
