/** The motor pool: deterministic street traffic, instanced gang rides, crew and status effects. */
import { Box3, Frustum, Matrix4, Ray, Sphere, Vector3, type Camera, type Raycaster } from "three";
import type { UnitFactory } from "../contracts";
import type { CityLayout } from "../layout";
import { createEffects } from "./effects";
import { crewGeometry, rides, sirenGeometry, vehicleGeometry } from "./models";
import { arrangeYard, Driver } from "./motion";
import { ModelBatch, paintMaterial } from "./paint";

const CAPACITY = 1500;
const CELL = 10, COLS = 48, ROWS = 32;

function cellOf(d: Driver) {
  return Math.floor(d.position.x / CELL) + COLS / 2 + (Math.floor(d.position.z / CELL) + ROWS / 2) * COLS;
}

class Traffic {
  clock = 0;
  private readonly first = new Int32Array(COLS * ROWS);
  private readonly next = new Int32Array(CAPACITY);

  seed(cars: Driver[]) {
    for (let i = 0; i < cars.length; i++) {
      const d = cars[i];
      if (d.mode !== "cruise") continue;
      for (let attempt = 0; attempt < 10; attempt++) {
        let free = true;
        for (let k = 0; k < cars.length; k++) {
          if (k >= i && cars[k].mode === "cruise") continue;
          if (cars[k].position.distanceToSquared(d.position) < 24) { free = false; break; }
        }
        if (free) break;
        d.stagger();
      }
    }
  }

  advance(cars: Driver[], dt: number) {
    this.clock += dt;
    this.first.fill(-1);
    for (let i = 0; i < cars.length; i++) {
      const d = cars[i];
      if (!d.onRoad) continue;
      const cell = cellOf(d);
      this.next[i] = this.first[cell];
      this.first[cell] = i;
    }
    for (let i = 0; i < cars.length; i++) {
      const d = cars[i];
      d.advance(dt, d.onRoad ? this.headway(cars, d) : 1);
    }
  }

  private headway(cars: Driver[], d: Driver) {
    const cell = cellOf(d), s = Math.sin(d.heading), c = Math.cos(d.heading);
    let speed = 1;
    for (let row = cell - COLS; row <= cell + COLS; row += COLS) for (let col = row - 1; col <= row + 1; col++) {
      for (let k = this.first[col]; k >= 0; k = this.next[k]) {
        const other = cars[k];
        if (other === d) continue;
        const dx = other.position.x - d.position.x, dz = other.position.z - d.position.z;
        const ahead = dx * s + dz * c;
        if (ahead <= 0 || ahead > 9 || Math.abs(dx * c - dz * s) > 1.48 || Math.cos(other.heading - d.heading) < 0.5) continue;
        const spacing = (rides[d.tier].length + rides[other.tier].length) * 0.5;
        speed = Math.min(speed, Math.max(0, (ahead - spacing) / 4));
      }
    }
    return speed;
  }
}

const localRay = new Ray(), localBounds = new Box3(), hit = new Vector3();

function pick(cars: Driver[], { ray, near, far }: Raycaster) {
  let nearest: string | null = null, score = Infinity, direct = false;
  for (let i = 0; i < cars.length; i++) {
    const d = cars[i];
    if (d.removed || d.fade < 0.18) continue;
    const distance = ray.distanceSqToPoint(d.position);
    if (distance > 25) continue;
    const x = ray.origin.x - d.position.x, z = ray.origin.z - d.position.z;
    const s = Math.sin(d.heading), c = Math.cos(d.heading);
    const { length, width, roof } = rides[d.tier];
    const dir = ray.direction;
    localRay.origin.set(x * c - z * s, ray.origin.y, x * s + z * c);
    localRay.direction.set(dir.x * c - dir.z * s, dir.y, dir.x * s + dir.z * c);
    localBounds.min.set(-width / 2, 0, -length / 2);
    localBounds.max.set(width / 2, d.tier === 0 ? 2.12 : roof, length / 2);
    const exact = !!localRay.intersectBox(localBounds, hit);
    if (!exact) {
      if (direct) continue;
      localBounds.expandByScalar(Math.min(1.75, 0.16 + ray.origin.y * 0.005));
      if (!localRay.intersectBox(localBounds, hit)) continue;
    }
    const depth = hit.distanceTo(localRay.origin);
    if (depth < near || depth > far) continue;
    const cost = exact ? depth : distance;
    if ((exact && !direct) || cost < score) { nearest = d.unit.id; score = cost; direct = exact; }
  }
  return nearest;
}

/** Create one layer per city. Every class shares paint and all effects are batched. */
export const createUnitLayer: UnitFactory = ({ scene }) => {
  const paint = paintMaterial();
  const traffic = new Traffic(), effects = createEffects(scene, CAPACITY);
  const vehicles = rides.map((_, tier) => new ModelBatch(scene, vehicleGeometry(tier), paint, CAPACITY));
  const stand = new ModelBatch(scene, crewGeometry("stand"), paint, CAPACITY);
  const hands = new ModelBatch(scene, crewGeometry("hands"), paint, CAPACITY);
  const rider = new ModelBatch(scene, crewGeometry("ride"), paint, CAPACITY);
  const siren = new ModelBatch(scene, sirenGeometry(), paint, CAPACITY);
  const batches = [...vehicles, stand, hands, rider, siren];
  const active = new Map<string, Driver>();
  const drivers: Driver[] = [];
  const frustum = new Frustum(), vp = new Matrix4(), bounds = new Sphere();
  bounds.radius = 10;
  let selected: string | null = null, hovered: string | null = null;
  let camera: Camera | undefined, layout: CityLayout | undefined;
  let showcase = false, populated = false;

  function render(d: Driver, time: number, far: number) {
    const { x, z } = d.position, { width, roof, offset } = rides[d.tier];
    const { state, id } = d.unit;
    const hover = hovered === id;
    const lights = showcase || d.mode === "exit" || d.mode === "arrival" || state === "running" || state === "deploying";
    const busted = !showcase && state === "error" && d.parked;
    const flash = Math.sin(time * 17 + d.seed * 27) > 0 ? 1 : 0;
    const h = d.heading, s = Math.sin(h), c = Math.cos(h);
    const y = (hover ? 0.22 : 0.045) + (lights ? 0.014 * Math.sin(time * 16 + d.seed * 150) : 0);
    vehicles[d.tier].put(d, x, y, z, h, lights, d.seed);
    const bar = d.tier === 0 ? -0.81 : offset * 0.75;
    if (busted) siren.put(d, x + s * bar, y + roof, z + c * bar, h, true, flash, d.tier === 0 ? 0.67 : 1);
    if (!showcase && d.parked && state !== "stopped") {
      const side = (s > 0 ? -1 : 1) * (width / 2 + 0.28);
      const phase = time * 2 + d.seed * 27;
      const turn = h + Math.sign(side) * (busted ? 1.46 : 0.95) + 0.12 * Math.sin(phase);
      (busted ? hands : stand).put(d, x + c * side - s * 0.36, 0.06 + 0.02 * Math.cos(phase),
        z - s * side - c * 0.36, turn, false, d.seed, 1.08);
    } else if (d.tier === 0 && lights) {
      rider.put(d, x - s * 0.087, y + 0.37, z - c * 0.087, h, true, d.seed);
    }
    effects.draw(d, time, lights, selected === id, hover, showcase, flash, far);
  }

  return {
    setUnits(units, nextLayout) {
      layout = nextLayout;
      const seen = new Set<string>();
      for (const u of units) {
        const slot = layout.slotOf(u.id), home = layout.houseOf(u.id) ?? (showcase ? layout.houseById("house:free") : undefined);
        if (!slot || !home || seen.has(u.id) || seen.size >= CAPACITY) continue;
        seen.add(u.id);
        const current = active.get(u.id);
        if (current) current.sync(u, slot, home, layout, showcase);
        else active.set(u.id, new Driver(u, slot, home, layout, populated, showcase));
      }
      for (const [id, d] of active) if (!seen.has(id)) {
        if (showcase || active.size > CAPACITY) active.delete(id);
        else if (!d.removed) d.depart(layout);
      }
      drivers.length = 0;
      for (const d of active.values()) drivers.push(d);
      if (!showcase) arrangeYard(drivers, traffic.clock);
      if (!populated && !showcase) traffic.seed(drivers);
      populated = true;
    },
    update(dt, time) {
      if (!showcase) traffic.advance(drivers, dt);
      if (camera) frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const far = camera ? Math.min(1, Math.max(0, (camera.position.y - 34) / 185)) : 0;
      for (const batch of batches) batch.mesh.count = 0;
      for (let i = drivers.length - 1; i >= 0; i--) {
        const d = drivers[i];
        if (d.removed && d.fade <= 0) {
          active.delete(d.unit.id);
          drivers[i] = drivers[drivers.length - 1];
          drivers.pop();
          continue;
        }
        bounds.center.copy(d.position);
        if (!camera || frustum.intersectsSphere(bounds)) render(d, time, far);
      }
      for (const batch of batches) batch.flush();
      effects.flush();
    },
    pick: (ray) => pick(drivers, ray),
    setSelected(id) { selected = id; },
    setHovered(id) { hovered = id; },
    setCamera(value) { camera = value; },
    setShowcase(on) {
      if (on === showcase) return;
      showcase = on;
      if (layout) for (const d of drivers) if (!d.removed) d.reset(layout, false, showcase);
    },
    positionOf: (id) => active.get(id)?.position,
    stats() {
      const byState: Record<string, number> = {};
      for (const d of drivers) byState[d.unit.state] = (byState[d.unit.state] ?? 0) + 1;
      return { drawn: drivers.length, byState };
    },
    dispose() {
      for (const batch of batches) batch.dispose();
      paint.uniforms.hoods.value.dispose();
      paint.dispose();
      effects.dispose();
      active.clear();
      drivers.length = 0;
    },
  };
};
