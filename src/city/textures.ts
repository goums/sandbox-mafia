import { CanvasTexture, SRGBColorSpace } from "three";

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
      c.strokeStyle = tint; c.lineWidth = store ? 4 : 3;
      if (store || style === "poster") {
        c.beginPath(); c.roundRect(10, 10, 492, 108, store ? 34 : 5); c.stroke();
      } else {
        c.fillStyle = tint;
        for (const y of [10, 115]) c.fillRect(12, y, 488, club ? 4 : 2);
      }
      c.textAlign = "center"; c.textBaseline = "middle";
      c.font = `${store ? "italic " : ""}900 ${club ? 86 : 82}px Arial, sans-serif`;
      const label = style === "project" ? text : text.toUpperCase();
      const cx = overflow > 0 ? 204 : 256;
      c.fillStyle = style === "project" ? "#bbcad8" : store || club ? "#fff4df" : "#e9f8ff";
      c.fillText(label, cx, 68, cx * 2 - 48);
      if (overflow > 0) {
        c.shadowBlur = 0; c.fillStyle = "#ff912a"; c.fillRect(405, 26, 89, 76);
        c.fillStyle = "#160d1f"; c.font = "900 52px monospace"; c.fillText(`+${overflow}`, 449, 67, 84);
      }
    }, lotId);
  }

  marquee(provider: string, name: string, neon: string) {
    const key = "family:" + provider;
    return this.tile(key, c => {
      for (const compact of [true, false]) {
        c.fillStyle = "#0d1423"; c.beginPath(); c.roundRect(6, 6, 500, 116, 18); c.fill();
        c.fillStyle = neon + "40"; c.fill();
        c.strokeStyle = neon; c.lineWidth = 6; c.stroke();
        c.textAlign = "center"; c.textBaseline = "middle";
        c.font = compact ? "900 85px Arial, sans-serif" : "900 80px Arial, sans-serif";
        for (const color of ["#fff", neon + "60"]) {
          c.fillStyle = color;
          c.fillText(provider, 320, compact ? 68 : 49, 322);
        }
        if (!compact) {
          c.fillStyle = neon; c.font = "bold 25px Arial, sans-serif";
          c.fillText("THE " + name.toUpperCase(), 318, 100, 333);
        }
        c.translate(0, 128);
      }
    }, key, 2);
  }

  windows(seed: number, tint: string, floors: number) {
    return this.tile(`windows:${seed}:${tint}:${floors}`, c => {
      const r = random(467 + seed);
      const cols = 5, w = 512 / cols, h = 128 / floors;
      c.fillStyle = "#101a2a"; c.fillRect(0, 0, 512, 128);
      for (let i = 0; i < cols; i++) for (let j = 0; j < floors; j++) {
        c.fillStyle = r() < .3 ? tint : "#435068";
        c.fillRect(i * w + w * .07, j * h + h * .17, w * .86, h * .65);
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
