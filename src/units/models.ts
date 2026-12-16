import { BufferGeometry, Float32BufferAttribute } from "three";

/** Body dimensions in metres; the local +Z end is always the grille. */
export const rides = [
  { width: 0.84, length: 2.34, roof: 1.12, cabin: 0, offset: 0 },
  { width: 1.87, length: 3.85, roof: 1.44, cabin: 1.5, offset: -0.16 },
  { width: 2.02, length: 4.23, roof: 1.3, cabin: 1.38, offset: -0.38 },
  { width: 2.04, length: 4.45, roof: 2.02, cabin: 2.99, offset: -0.53 },
  { width: 1.94, length: 4.86, roof: 1.5, cabin: 2.48, offset: -0.19 },
  { width: 2.17, length: 4.77, roof: 2.12, cabin: 2.76, offset: -0.64 },
];

/** Material codes carried per vertex, shared by all body and crew batches. */
export const enum Finish {
  Rubber, Body, Paint, Edge, Chrome, Glass, Stripe, Head, Tail, Badge, Hood, Skin, Shirt, Coat, Red, Blue, Hub, Amber,
  Port, Starboard, Timber, Ivory, Rescue, Beacon,
}

type Point = [number, number, number];

/** Indexed flat-shaded primitives shared by the land and harbour fleets. */
export class Model {
  private positions: number[] = [];
  private uv: number[] = [];
  private faces: number[] = [];
  private finishes: number[] = [];

  face(p: Point[], finish: Finish) {
    const start = this.positions.length / 3;
    for (let i = 0; i < p.length; i++) {
      this.positions.push(...p[i]);
      this.uv.push(i === 1 || i === 2 ? 1 : 0, i >= 2 ? 1 : 0);
      this.finishes.push(finish);
      if (i > 1) this.faces.push(start, start + i - 1, start + i);
    }
  }

  panel(x: number, y: number, z: number, w: number, l: number, f: Finish) {
    const a = w / 2, b = l / 2;
    this.face([[x-a,y,z+b], [x+a,y,z+b], [x+a,y,z-b], [x-a,y,z-b]], f);
  }

  block(x: number, y: number, z: number, w: number, h: number, l: number, f: Finish, clip = 0, taper = 0, rake = 0) {
    const ring = (a: number, b: number, v: number): Point[] => {
      const r = Math.min(clip, a * 0.95, b * 0.95);
      return clip ? [
        [x-a+r,v,z+b], [x+a-r,v,z+b], [x+a,v,z+b-r], [x+a,v,z-b+r],
        [x+a-r,v,z-b], [x-a+r,v,z-b], [x-a,v,z-b+r], [x-a,v,z+b-r],
      ] : [[x-a,v,z+b], [x+a,v,z+b], [x+a,v,z-b], [x-a,v,z-b]];
    };
    const bottom = ring(w / 2, l / 2, y - h / 2), top = ring(w / 2 - taper, l / 2 - rake, y + h / 2);
    this.face(top, f);
    for (let i = 0; i < top.length; i++) {
      const j = (i + 1) % top.length;
      this.face([bottom[i], bottom[j], top[j], top[i]], f);
    }
  }

  wheel(x: number, z: number, radius: number, side: number) {
    const rim: Point[] = [], cap: Point[] = [], inner: Point[] = [], hub: Point[] = [];
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI * 0.2 * side;
      const y = Math.cos(angle) * radius, d = Math.sin(angle) * radius;
      rim.push([x, radius + y, z + d]);
      inner.push([x - side * 0.24, radius + y, z + d]);
      cap.push([x + side * 0.008, radius + y * 0.57, z + d * 0.57]);
      hub.push([x + side * 0.015, radius + y * 0.31, z + d * 0.31]);
    }
    this.face(rim, Finish.Rubber);
    this.face(cap, Finish.Hub);
    this.face(hub, Finish.Body);
    for (let i = 0; i < 10; i++) {
      const j = (i + 1) % 10;
      this.face([rim[i], inner[i], inner[j], rim[j]], Finish.Rubber);
    }
  }

  geometry() {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    geometry.setAttribute("finish", new Float32BufferAttribute(this.finishes, 1));
    geometry.setIndex(this.faces);
    geometry.computeVertexNormals();
    return geometry;
  }
}

function scooter(m: Model) {
  for (const side of [-1, 1]) {
    m.wheel(side * 0.12, 0.84, 0.34, side);
    m.wheel(side * 0.12, -0.84, 0.34, side);
  }
  m.block(0, 0.37, 0, 0.63, 0.17, 1.75, Finish.Chrome, 0.14);
  m.block(0, 0.59, -0.52, 0.75, 0.44, 1.03, Finish.Paint, 0.19, 0.06, 0.06);
  m.block(0, 0.85, -0.38, 0.56, 0.14, 0.88, Finish.Rubber, 0.12);
  m.block(0, 0.76, 0.62, 0.73, 0.85, 0.57, Finish.Paint, 0.14, 0.06, 0.08);
  m.block(0, 1.17, 0.46, 1.02, 0.08, 0.11, Finish.Chrome);
  m.block(0, 1.15, 0.84, 0.41, 0.24, 0.14, Finish.Head, 0.05);
  m.block(0, 0.7, -1.04, 0.42, 0.16, 0.1, Finish.Tail);
  m.block(0, 0.98, -0.81, 0.74, 0.31, 0.67, Finish.Body, 0.08);
  m.panel(0, 1.143, -0.81, 0.66, 0.66, Finish.Badge);
}

/** One merged, faceted model for each size tier. */
export function vehicleGeometry(tier: number) {
  const m = new Model();
  if (tier === 0) { scooter(m); return m.geometry(); }
  const { width: w, length: l, roof, cabin, offset: z } = rides[tier];
  const van = tier === 3, muscle = tier === 2, limo = tier === 4, truck = tier === 5;
  const half = l / 2, belt = truck ? 1.19 : van ? 1.03 : muscle ? 0.82 : 0.9;
  const rake = truck ? 0.23 : van ? 0.16 : muscle ? 0.55 : 0.44;
  const top = w - (truck ? 0.27 : van ? 0.21 : 0.4);
  const pane = cabin + rake * 2;
  const hood = half - pane / 2 - z - 0.12;
  const hoodZ = half - hood / 2 - 0.08;
  const radius = truck ? 0.46 : van ? 0.4 : 0.35;
  m.block(0, 0.31, 0, w - 0.1, 0.31, l - 0.04, Finish.Rubber, 0.19);
  m.block(0, 0.44, 0, w, 0.14, l, truck ? Finish.Chrome : Finish.Body, 0.18);
  m.block(0, (belt + 0.48) / 2, 0, w, belt - 0.48, l - 0.06, Finish.Body, 0.19, 0.04, 0.04);
  m.block(0, belt - 0.06, 0, w - 0.04, 0.13, l - 0.13, Finish.Paint, 0.17, 0.04, 0.03);
  m.block(0, (belt + roof - 0.1) / 2, z, w - 0.14, roof - belt - 0.1, pane, Finish.Glass, 0.14, (w - 0.14 - top) / 2, rake);
  if (van || truck) {
    m.block(0, (roof + belt) / 2 - 0.03, z - 0.51, w - 0.1, roof - belt, cabin - 0.65, Finish.Body, 0.15, 0.055, 0.06);
  }
  m.block(0, roof - 0.075, z, top + 0.06, 0.12, cabin + 0.08, Finish.Chrome, 0.13, 0.025, 0.025);
  m.block(0, roof - 0.01, z, top + 0.02, 0.1, cabin + 0.03, Finish.Paint, 0.13, 0.045, 0.04);
  const emblem = Math.min(top - 0.08, cabin - 0.02);
  m.panel(0, roof + 0.051, z, emblem, emblem, Finish.Badge);
  m.panel(0, belt + 0.014, hoodZ, w - 0.46, hood, Finish.Hood);
  const rear = half + z - pane / 2;
  if (rear > 0.26) m.panel(0, belt + 0.017, -half + rear * 0.5 + 0.04, w * 0.44, rear - 0.08, Finish.Body);
  for (const side of [-1, 1]) {
    const x = side * (w / 2 + 0.014);
    m.wheel(x, half - 0.74, radius, side);
    m.wheel(x, -half + 0.73, radius, side);
    if (truck) m.wheel(x, -half + 1.69, radius, side);
    m.block(x, 0.55, 0, 0.036, 0.082, l - 0.44, Finish.Stripe);
    m.block(x, belt + 0.085, z + pane / 2 - 0.28, 0.22, 0.12, 0.21, Finish.Body, 0.05);
    m.block(side * (top * 0.5 - 0.09), roof + 0.036, z, 0.042, 0.026, cabin - 0.23, Finish.Edge);
    if (!truck && !van) {
      m.block(side * (top * 0.5 + 0.05), (belt + roof) / 2, z, 0.11, roof - belt - 0.06, 0.085, Finish.Body);
      if (limo) for (const spot of [-0.74, 0.74]) {
        m.block(side * (top * 0.5 + 0.05), (belt + roof) / 2, z + spot, 0.11, roof - belt - 0.06, 0.08, Finish.Chrome);
      }
    } else {
      for (let j = 0; j < 3; j++) m.block(x - 0.06 * side, belt + 0.5 + j * 0.1, -half + 0.78, 0.061, 0.045, 0.76, Finish.Chrome);
      m.block(side * (top / 2 - 0.13), roof + 0.091, z, 0.052, 0.085, cabin - 0.19, Finish.Chrome);
    }
    const lampX = side * (w / 2 - 0.38);
    m.block(lampX, belt - 0.137, half - 0.081, 0.45, 0.2, 0.14, Finish.Head, 0.05);
    m.block(lampX, belt - 0.131, -half + 0.062, 0.48, 0.22, 0.13, Finish.Tail, 0.04);
    if (muscle) m.block(side * 0.57, belt + 0.09, -half + 0.25, 0.08, 0.19, 0.1, Finish.Chrome);
    if (muscle || truck) {
      for (let i = -1; i <= 1; i++) {
        m.block(side * (w / 2 - 0.23), belt + 0.028, hoodZ + i * 0.13, 0.19, 0.042, 0.078, Finish.Rubber);
      }
    }
    if (limo) m.panel(side * (top / 2 - 0.16), roof + 0.048, z, 0.085, cabin - 0.11, Finish.Body);
  }
  m.block(0, belt - 0.17, half - 0.05, w - 1.24, 0.24, 0.063, Finish.Rubber);
  m.block(0, belt - 0.18, half - 0.008, w - 1.28, 0.038, 0.047, Finish.Chrome);
  m.block(0, 0.52, -half + 0.012, 0.43, 0.135, 0.052, Finish.Shirt);
  if (muscle) m.block(0, belt + 0.19, -half + 0.25, w - 0.12, 0.09, 0.31, Finish.Body, 0.06);
  if (truck) {
    for (let i = -2; i <= 2; i++) m.block(i * 0.32, roof + 0.091, z + cabin / 2 - 0.05, 0.17, 0.13, 0.16, Finish.Amber);
    m.block(0, roof + 0.074, z - cabin / 2 + 0.1, 1.45, 0.09, 0.15, Finish.Chrome);
    for (const sign of [-1, 1]) m.block(sign * 0.41, 0.8, half + 0.02, 0.09, 0.89, 0.11, Finish.Chrome);
    m.block(0, 0.67, half + 0.046, w - 0.3, 0.11, 0.12, Finish.Chrome);
  }
  return m.geometry();
}

/** A pinstripe suit, bright lapels, brimmed hat, and a pose that reads from above. */
export function crewGeometry(pose: "stand" | "hands" | "ride" | "captain") {
  const m = new Model();
  const riding = pose === "ride", hands = pose === "hands";
  for (const side of [-1, 1]) {
    m.block(side * 0.15, 0.33, 0, 0.21, 0.57, 0.24, Finish.Coat);
    m.block(side * 0.16, 0.12, 0.066, 0.23, 0.17, 0.36, Finish.Rubber, 0.045);
    if (hands) {
      m.block(side * 0.4, 1.06, 0.02, 0.38, 0.21, 0.21, Finish.Coat);
      m.block(side * 0.54, 1.29, 0.03, 0.19, 0.52, 0.21, Finish.Coat);
      m.block(side * 0.54, 1.52, 0.03, 0.2, 0.071, 0.22, Finish.Shirt);
      m.block(side * 0.54, 1.66, 0.03, 0.22, 0.25, 0.2, Finish.Skin, 0.05);
    } else {
      const resting = !riding && side === 1;
      m.block(side * (resting ? 0.41 : 0.37), resting ? 1.06 : 0.91, riding ? 0.2 : 0,
        resting ? 0.37 : 0.17, riding || resting ? 0.19 : 0.47, riding ? 0.51 : 0.22, Finish.Coat);
      m.block(side * (resting ? 0.57 : 0.39), resting ? 1.05 : riding ? 0.91 : 0.67, riding ? 0.44 : 0.04, 0.18, 0.19, 0.18, Finish.Skin, 0.042);
    }
  }
  m.block(0, 0.85, 0, 0.55, 0.64, 0.4, Finish.Body, 0.06);
  m.block(0, 1.01, 0.195, 0.25, 0.34, 0.034, Finish.Shirt);
  m.block(0, 0.99, 0.218, 0.083, 0.36, 0.032, Finish.Paint);
  m.block(0, 1.33, 0.072, 0.43, 0.39, 0.41, Finish.Skin, 0.09);
  m.block(0, 1.33, 0.289, 0.41, 0.1, 0.043, Finish.Rubber);
  if (pose === "captain") {
    m.block(0, 1.52, 0.09, 0.59, 0.09, 0.69, Finish.Rubber, 0.12);
    m.block(0, 1.64, 0, 0.63, 0.21, 0.57, Finish.Ivory, 0.14, -0.04, -0.025);
    m.block(0, 1.57, 0.27, 0.15, 0.13, 0.07, Finish.Amber);
    return m.geometry();
  }
  m.block(0, 1.53, 0, 0.79, 0.07, 0.68, Finish.Paint, 0.17);
  m.block(0, 1.64, 0, 0.54, 0.21, 0.48, Finish.Coat, 0.1, 0.045, 0.04);
  m.block(0, 1.59, 0, 0.54, 0.066, 0.5, Finish.Stripe, 0.1);
  return m.geometry();
}

/** Alternating lenses, batched separately from the car roof. */
export function sirenGeometry() {
  const m = new Model();
  m.block(0, 0.13, 0, 1.28, 0.115, 0.33, Finish.Rubber, 0.05);
  m.block(-0.32, 0.24, 0, 0.62, 0.185, 0.31, Finish.Blue, 0.06);
  m.block(0.32, 0.24, 0, 0.62, 0.185, 0.31, Finish.Red, 0.06);
  return m.geometry();
}

/** A boxy emergency van with a white roof, reflective bands, and alternating beacons. */
export function ambulanceGeometry() {
  const m = new Model();
  m.block(0, .46, 0, 2.05, .48, 4.79, Finish.Body, .15);
  m.block(0, 1.32, -.58, 2.1, 1.93, 3.62, Finish.Ivory, .11);
  m.block(0, 1.05, 1.52, 1.96, .92, 1.84, Finish.Ivory, .14);
  m.block(0, 1.62, 1.62, 1.85, .87, 1.33, Finish.Glass, .11, .12, .24);
  m.block(0, 2.06, 1.53, 1.81, .16, 1.03, Finish.Ivory, .11);
  for (const side of [-1, 1]) {
    m.wheel(1.087 * side, 1.52, .42, side);
    m.wheel(1.087 * side, -1.56, .42, side);
    m.block(1.059 * side, 1.02, -.58, .05, .29, 3.6, Finish.Rescue);
    m.block(1.059 * side, 1.69, -.6, .056, .69, .21, Finish.Rescue);
    m.block(1.059 * side, 1.69, -.6, .064, .21, .69, Finish.Rescue);
    m.block(side * .42, 2.26, 1.54, .78, .26, .4, side > 0 ? Finish.Blue : Finish.Red, .058);
    m.block(side * .6, .98, 2.42, .52, .26, .15, Finish.Head);
    m.block(side * .77, 1.94, -2.38, .32, .37, .1, Finish.Tail);
  }
  m.panel(0, 2.3, -.54, .49, 1.54, Finish.Rescue);
  m.panel(0, 2.31, -.54, 1.54, .49, Finish.Rescue);
  return m.geometry();
}
