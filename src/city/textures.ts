import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

/** Repeatable city dressing without touching the fleet's random stream. */
export function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A local, pixel-authored surface. */
export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext("2d")!);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/** Normalized sub-rectangle, in texture coordinates (bottom-left origin). */
export type Tile = [number, number, number, number];

/** One sheet for permanent shop fronts and one reusable sheet for project signs. */
export class Sheet {
  private slots = new Map<string, { rect: Tile; key: string; index: number }>();
  private next = 0;
  readonly map = paint(2048, 2048, () => {});

  constructor(private columns = 4, private rows = 16) {}

  tile(key: string, draw: (c: CanvasRenderingContext2D) => void, slot = key, span = 1): Tile {
    const hit = this.slots.get(slot);
    if (hit?.key === key) return hit.rect;
    if (!hit && this.next % this.rows + span > this.rows) this.next += this.rows - this.next % this.rows;
    const i = hit?.index ?? this.next;
    if (i + span > this.rows * this.columns) throw new Error("City sign sheet is full");
    if (!hit) this.next += span;
    const c = (this.map.image as HTMLCanvasElement).getContext("2d")!;
    const w = Math.floor(2048 / this.columns), row = Math.floor(2048 / this.rows), h = row * span;
    const x = Math.floor(i / this.rows) * w, y = i % this.rows * row;
    c.save(); c.translate(x, y); c.scale(w / 512, row / 128);
    c.beginPath(); c.rect(0, 0, 512, 128 * span); c.clip();
    c.clearRect(0, 0, 512, 128 * span);
    draw(c); c.restore();
    const rect: Tile = [(x + 2) / 2048, 1 - (y + h - 2) / 2048, (w - 4) / 2048, (h - 4) / 2048];
    this.slots.set(slot, { rect, key, index: i }); this.map.needsUpdate = true;
    return rect;
  }

  sign(text: string, tint: string, style: "club" | "project" | "store" | "poster" = "store", overflow = 0, lotId?: string) {
    return this.tile(`${style}:${text}:${tint}:${overflow}`, c => {
      const store = style === "store", club = style === "club";
      c.fillStyle = "#080916"; c.fillRect(0, 0, 512, 128);
      const gradient = c.createLinearGradient(0, 0, 0, 128);
      gradient.addColorStop(0, tint + "55"); gradient.addColorStop(.5, tint + "0a"); gradient.addColorStop(1, tint + "24");
      c.fillStyle = gradient; c.fillRect(0, 0, 512, 128);
      c.strokeStyle = tint; c.shadowColor = tint; c.shadowBlur = 12; c.lineWidth = store ? 4 : 3;
      if (store || style === "poster") {
        c.beginPath(); c.roundRect(10, 10, 492, 108, store ? 34 : 5); c.stroke();
      } else {
        c.fillStyle = tint;
        for (const y of [10, 115]) c.fillRect(12, y, 488, club ? 4 : 2);
      }
      c.textAlign = "center"; c.textBaseline = "middle";
      c.font = `${store ? "italic " : ""}900 ${club ? 86 : 82}px Arial, sans-serif`;
      c.fillStyle = tint; c.shadowBlur = 14;
      const label = style === "project" ? text : text.toUpperCase();
      const cx = overflow > 0 ? 204 : 256;
      c.fillText(label, cx, 69, cx * 2 - 48);
      c.fillStyle = club || store ? "#fff4df" : "#e9f8ff";
      c.shadowBlur = 4; c.fillText(label, cx, 68, cx * 2 - 48);
      if (overflow > 0) {
        c.shadowBlur = 0; c.fillStyle = "#ff912a"; c.fillRect(405, 26, 89, 76);
        c.fillStyle = "#160d1f"; c.font = "900 52px monospace"; c.fillText(`+${overflow}`, 449, 67, 84);
      }
    }, lotId);
  }

  marquee(provider: string, name: string, neon: string) {
    return this.tile("family:" + provider, c => {
      const gradient = c.createLinearGradient(0, 0, 0, 128);
      gradient.addColorStop(0, "#141324"); gradient.addColorStop(1, "#040914");
      c.fillStyle = gradient; c.fillRect(0, 0, 512, 128);
      c.fillStyle = neon; c.shadowColor = neon; c.shadowBlur = 9;
      c.fillRect(7, 4, 498, 4); c.fillRect(7, 120, 498, 4);
      c.textAlign = "center"; c.textBaseline = "middle"; c.font = "900 85px Arial,sans-serif";
      c.fillText(provider, 256, 48, 455);
      c.fillStyle = "#fff"; c.shadowBlur = 4; c.fillText(provider, 256, 47, 455);
      c.fillStyle = neon; c.shadowBlur = 2; c.font = "bold 27px Arial,sans-serif";
      c.fillText(`THE ${name.toUpperCase()}`, 256, 102, 433);
    });
  }

  windows(seed: number, tint: string, floors: number, skyline = false) {
    return this.tile(`windows:${seed}:${tint}:${floors}:${skyline}`, c => {
      const r = random(467 + seed);
      const cols = skyline ? 12 : 6 + seed % 3;
      const w = 512 / cols, h = 128 / floors;
      c.fillStyle = skyline ? "#080e20" : "#14192a"; c.fillRect(0, 0, 512, 128);
      for (let i = 0; i < cols; i++) for (let j = 0; j < floors; j++) {
        const x = i * w, y = j * h, b = r();
        c.fillStyle = b < (skyline ? .76 : .43) ? "#202d44" : r() < .26 ? "#ffc574" : tint;
        c.globalAlpha = .38 + r() * .62;
        c.fillRect(x + w * .09, y + h * .12, w * .8, h * .69);
        c.fillStyle = "#091027"; c.globalAlpha = .52;
        c.fillRect(x + w * .09, y + h * .12, w * .8, h * .11);
        if (!skyline) {
          c.fillRect(x + w * .46, y + h * .12, w * .04, h * .69);
          c.fillRect(x + w * .09, y + h * .32, w * .8, h * .055);
          c.fillStyle = "#758699"; c.fillRect(x, y + h * .84, w, h * .025);
        }
      }
    });
  }

  hazard() {
    return this.tile("caution", c => {
      c.fillStyle = "#171121"; c.fillRect(0, 0, 512, 128);
      c.fillStyle = "#ffad29";
      for (let x = -40; x < 560; x += 40) {
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 22, 0); c.lineTo(x - 2, 128); c.lineTo(x - 24, 128); c.fill();
      }
    });
  }
}

/** Broken wet reflections; the alpha carries the horizontal rain ripples. */
export function halo(streaks: boolean) {
  return paint(128, 256, c => {
    const r = random(132);
    const p = c.createImageData(128, 256);
    for (let j = 0; j < 256; j++) {
      const offset = streaks ? (r() - .5) * .36 : 0, a = streaks ? .16 + r() ** 3 * .84 : 1;
      for (let i = 0; i < 128; i++) {
        const k = (j * 128 + i) * 4;
        const d = (i / 64 - 1 + offset) ** 2 + (j / 128 - 1) ** 2;
        p.data[k] = p.data[k + 1] = p.data[k + 2] = 255;
        p.data[k + 3] = Math.max(0, 1 - Math.sqrt(d)) ** 2 * a * 255;
      }
    }
    c.putImageData(p, 0, 0);
  });
}

/** Tileable aggregate with tar seams, cracks, drains and grit. */
export function asphalt() {
  const map = paint(512, 512, c => {
    const r = random(5371), p = c.createImageData(512, 512);
    for (let i = 0; i < p.data.length; i += 4) {
      const l = 36 + r() * 24 + r() ** 30 * 32;
      p.data[i] = l * .78; p.data[i + 1] = l * .88; p.data[i + 2] = l * 1.09; p.data[i + 3] = 255;
    }
    c.putImageData(p, 0, 0);
    for (let i = 0; i < 60; i++) {
      let x = r() * 512, y = r() * 512;
      c.beginPath(); c.moveTo(x, y);
      for (let j = 0; j < 12; j++) c.lineTo(x += r() * 8 - 2, y += r() * 10 - 5);
      c.strokeStyle = i % 3 ? "#09091755" : "#a8bec41f"; c.stroke();
    }
  });
  map.wrapS = map.wrapT = RepeatWrapping;
  return map;
}
