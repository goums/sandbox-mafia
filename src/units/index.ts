/** The motor pool: deterministic street traffic, instanced gang rides, crew and status effects. */
import { Box3, Frustum, Matrix4, Ray, Sphere, Vector3, type Camera, type Raycaster } from "three";
import type { UnitFactory, UnitLayer, UnitOptions } from "../contracts";
import type { CityLayout } from "../layout";
import { DEFAULT_PARKED_MINUTES } from "../parked";
import type { ProviderId } from "../types";
import { createEffects } from "./effects";
import { ambulanceGeometry, crewGeometry, rides, sirenGeometry, vehicleGeometry } from "./models";
import { arrangeYard, Driver } from "./motion";
import { ModelBatch, paintMaterial } from "./paint";
import { displayScale, vesselGeometry, vessels } from "./vessels";
import { isShutdown, Shutdowns } from "./shutdown";
import { Skirmishes } from "./skirmish";

const CAPACITY = 1500;
const CELL = 10, COLS = 48, ROWS = 32;
const triggers = new WeakMap<UnitLayer, (id: string) => boolean>();

/** Trigger the local shutdown animation without changing the app's fleet. */
export function debugShutdown(layer: UnitLayer, id: string) {
  return triggers.get(layer)?.(id) ?? false;
}

function cellOf(d: Driver) {
  return Math.floor(d.position.x / CELL) + COLS / 2 + (Math.floor(d.position.z / CELL) + ROWS / 2) * COLS;
}

class Traffic {
  clock = 0;
  private readonly first = new Int32Array(COLS * ROWS);
  private readonly next = new Int32Array(CAPACITY);

  seed(cars: Driver[]) {
    for (let side = 0; side < 2; side++) {
      const lane = cars.filter(d => d.boat && d.mode === "cruise" && d.slot.index % 2 === side);
      for (let i = 0; i < lane.length; i++) lane[i].shippingLane(lane.length, (i + .11 + side * .38) / lane.length);
    }
    for (let i = 0; i < cars.length; i++) {
      const d = cars[i];
      if (!d.onRoad || d.mode !== "cruise") continue;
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

function pick(cars: Driver[], { ray, near, far }: Raycaster, showcase: boolean) {
  let nearest: string | null = null, score = Infinity, direct = false;
  for (let i = 0; i < cars.length; i++) {
    const d = cars[i];
    if (d.removed || d.fade < 0.18) continue;
    const distance = ray.distanceSqToPoint(d.position);
    if (distance > (d.boat ? 100 : 25)) continue;
    const x = ray.origin.x - d.position.x, z = ray.origin.z - d.position.z;
    const s = Math.sin(d.heading), c = Math.cos(d.heading);
    const { length, width, roof } = (d.boat ? vessels : rides)[d.tier];
    const scale = showcase && d.boat ? displayScale(d.tier) : 1;
    const dir = ray.direction;
    localRay.origin.set(x * c - z * s, ray.origin.y, x * s + z * c);
    localRay.direction.set(dir.x * c - dir.z * s, dir.y, dir.x * s + dir.z * c);
    localBounds.min.set(-width / 2 * scale, 0, -length / 2 * scale);
    localBounds.max.set(width / 2 * scale, (d.tier === 0 ? 2.12 : roof) * scale, length / 2 * scale);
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
export const createUnitLayer: UnitFactory = ({ scene, sfx }) => {
  let options: UnitOptions = { parkedMinutes: DEFAULT_PARKED_MINUTES, shootouts: true, skirmishes: true };
  const paint = paintMaterial();
  const traffic = new Traffic(), effects = createEffects(scene, CAPACITY);
  const incidents = new Shutdowns();
  const skirmishes = new Skirmishes(() => traffic.clock);
  const vehicles = rides.map((_, tier) => new ModelBatch(scene, vehicleGeometry(tier), paint, CAPACITY));
  const boats = vessels.map((_, tier) => new ModelBatch(scene, vesselGeometry(tier), paint, 96));
  const captain = new ModelBatch(scene, crewGeometry("captain"), paint, 96);
  const stand = new ModelBatch(scene, crewGeometry("stand"), paint, CAPACITY);
  const hands = new ModelBatch(scene, crewGeometry("hands"), paint, CAPACITY);
  const rider = new ModelBatch(scene, crewGeometry("ride"), paint, CAPACITY);
  const siren = new ModelBatch(scene, sirenGeometry(), paint, CAPACITY);
  const ambulance = new ModelBatch(scene, ambulanceGeometry(), paint, 4);
  const batches = [...vehicles, ...boats, captain, stand, hands, rider, siren, ambulance];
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
    const lights = showcase || d.action === "victim" || (d.action !== "spin" && (d.mode === "exit" || d.mode === "arrival" ||
      state === "running" || (state === "deploying" && !d.boat)));
    const busted = !showcase && state === "error" && d.parked;
    const flash = Math.sin(time * 17 + d.seed * 27) > 0 ? 1 : 0;
    const h = d.heading, s = Math.sin(h), c = Math.cos(h);
    if (d.boat) {
      const hull = vessels[d.tier];
      const scale = showcase ? displayScale(d.tier) : 1;
      const phase = time * 1.85 + d.seed * 117;
      const bob = showcase ? .19 : .065 + Math.sin(phase) * .064 + (hover ? .18 : 0);
      const roll = showcase ? 0 : Math.cos(phase * .87) * .042 + (busted || d.action === "spin" ? -.31 : 0);
      boats[d.tier].put(d, x, bob, z, h, lights, d.seed, scale, roll);
      if (state !== "stopped" || d.action || showcase) {
        const dx = -(hull.deck + .17) * Math.sin(roll);
        captain.put(d, x + (c * dx + s * hull.helm) * scale, bob + (hull.deck + .17) * Math.cos(roll) * scale, z + (-s * dx + c * hull.helm) * scale,
          h + .13 * Math.sin(phase), lights, d.seed, (d.tier < 2 ? .76 : 1.03) * scale, roll);
      }
      effects.draw(d, time, lights, selected === id, hover, showcase, flash, far);
      return;
    }
    const y = (hover ? 0.22 : 0.045) + (lights ? 0.014 * Math.sin(time * 16 + d.seed * 150) : 0);
    vehicles[d.tier].put(d, x, y, z, h, lights, d.seed);
    const bar = d.tier === 0 ? -0.81 : offset * 0.75;
    if (busted) siren.put(d, x + s * bar, y + roof, z + c * bar, h, true, flash, d.tier === 0 ? 0.67 : 1);
    if (!showcase && d.parked && (!d.action || d.action === "victim") && (state !== "stopped" || d.action)) {
      const side = (s > 0 ? -1 : 1) * (width / 2 + 0.28);
      const phase = time * 2 + d.seed * 27;
      const turn = h + Math.sign(side) * (busted ? 1.46 : 0.95) + 0.12 * Math.sin(phase);
      (busted || d.action ? hands : stand).put(d, x + c * side - s * 0.36, 0.06 + 0.02 * Math.cos(phase),
        z - s * side - c * 0.36, turn, false, d.seed, 1.08);
    } else if (d.tier === 0 && lights) {
      rider.put(d, x - s * 0.087, y + 0.37, z - c * 0.087, h, true, d.seed);
    }
    effects.draw(d, time, lights, selected === id, hover, showcase, flash, far);
  }

  const layer: UnitLayer = {
    setUnits(units, nextLayout) {
      layout = nextLayout;
      const now = Date.now();
      const seen = new Set<string>();
      const pending: Driver[] = [];
      for (const u of units) {
        const slot = layout.slotOf(u.id), home = layout.houseOf(u.id) ?? (showcase ? layout.houseById("house:free") : undefined);
        if (!slot || !home || seen.has(u.id) || seen.size >= CAPACITY) continue;
        seen.add(u.id);
        const current = active.get(u.id);
        if (current && !current.removed && !showcase) {
          const before = current.unit.state;
          const changing = before !== u.state && !(before === "stopping" && u.state === "stopped");
          if (current.action === "skirmish") {
            if (changing || current.relocated(slot, home)) skirmishes.cancel(current);
          } else if (current.action && changing) incidents.cancel(current);
          if (options.shootouts && isShutdown(before, u.state)) {
            current.action = "victim";
            pending.push(current);
          }
        }
        const arrival = slot.berth && u.state === "deploying" && current?.unit.state !== "deploying";
        const d = current ?? new Driver(u, slot, home, layout, populated, showcase);
        if (current) d.sync(u, slot, home, layout, showcase);
        else active.set(u.id, d);
        if (arrival && !showcase) sfx?.("blip", d.position);
        d.classify(options.parkedMinutes, now);
      }
      for (const [id, d] of active) if (!seen.has(id)) {
        if (d.action === "skirmish") skirmishes.cancel(d);
        else if (d.action) incidents.cancel(d);
        if (showcase || !populated || active.size > CAPACITY) active.delete(id);
        else if (!d.removed) d.depart(layout);
      }
      drivers.length = 0;
      for (const d of active.values()) drivers.push(d);
      for (const d of pending) {
        d.action = null;
        if (!incidents.start(d, drivers, layout)) {
          d.park();
          d.dust = 1;
        }
      }
      if (!showcase) arrangeYard(drivers, traffic.clock);
      if (!populated && !showcase) traffic.seed(drivers);
      populated = true;
    },
    update(dt, time) {
      const now = Date.now();
      if (!showcase) {
        traffic.advance(drivers, dt);
        incidents.advance(dt, sfx);
        if (layout) skirmishes.advance(dt, drivers, layout, sfx);
      }
      effects.begin(camera);
      if (camera) frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const far = camera ? Math.min(1, Math.max(0, (camera.position.y - 34) / 185)) : 0;
      for (const batch of batches) batch.mesh.count = 0;
      for (let i = drivers.length - 1; i >= 0; i--) {
        const d = drivers[i];
        if (!showcase) d.age(now);
        if (d.removed && d.fade <= 0) {
          active.delete(d.unit.id);
          drivers[i] = drivers[drivers.length - 1];
          drivers.pop();
          continue;
        }
        bounds.radius = d.boat ? 19 : 10;
        bounds.center.copy(d.position);
        if (!camera || frustum.intersectsSphere(bounds)) render(d, time, far);
      }
      for (let i = 0; i < skirmishes.scenes.length; i++) {
        const scene = skirmishes.scenes[i];
        if (scene.firing) effects.volley(scene.match.a, scene.match.b, scene.volley, far);
      }
      for (const incident of incidents.scenes) {
        effects.shutdown(incident, time, far);
        const pass = incident.responder;
        if (pass && pass.alpha > 0) {
          const { x, y, z } = pass.position;
          ambulance.put(incident.victim, x, y, z, pass.heading, true, Math.sin(time * 18) > 0 ? 0 : 1, 1, 0, pass.alpha);
        }
      }
      for (const batch of batches) batch.flush();
      effects.flush();
    },
    pick: (ray) => pick(drivers, ray, showcase),
    setSelected(id) { selected = id; },
    setHovered(id) { hovered = id; },
    setCamera(value) { camera = value; },
    setOptions(value) {
      options = value;
      if (!value.shootouts) incidents.cancel();
      skirmishes.setEnabled(value.skirmishes);
      const now = Date.now();
      for (const d of drivers) d.classify(value.parkedMinutes, now);
    },
    setShowcase(on) {
      if (on === showcase) return;
      showcase = on;
      populated = false;
      incidents.cancel();
      skirmishes.cancel();
      if (layout) for (const d of drivers) if (!d.removed) d.reset(layout, false, showcase);
    },
    positionOf: (id) => active.get(id)?.position,
    stats() {
      const byState: Record<string, number> = {};
      for (const d of drivers) byState[d.unit.state] = (byState[d.unit.state] ?? 0) + 1;
      return { drawn: drivers.length, byState };
    },
    dispose() {
      triggers.delete(layer);
      if (debug.__mafiaUnits?.layer === layer) delete debug.__mafiaUnits;
      for (const batch of batches) batch.dispose();
      paint.uniforms.hoods.value.dispose();
      paint.dispose();
      effects.dispose();
      active.clear();
      drivers.length = 0;
    },
  };
  function debugSkirmish(a: ProviderId, b: ProviderId) {
    if (!layout || showcase) return false;
    const match = skirmishes.start(drivers, layout, a, b);
    return match ? { x: match.crossing.x, z: match.crossing.z, first: match.a.unit.id, second: match.b.unit.id } : false;
  }
  const debug = globalThis as typeof globalThis & {
    __mafiaUnits?: { layer: UnitLayer; debugShutdown: (id: string) => boolean; debugSkirmish: typeof debugSkirmish };
  };
  triggers.set(layer, id => {
    const d = active.get(id);
    if (!d || !layout || showcase || !incidents.start(d, drivers, layout, true)) return false;
    d.unit = { ...d.unit, state: "stopped", stoppedAt: new Date().toISOString() };
    d.classify(options.parkedMinutes, Date.now());
    return true;
  });
  if (import.meta.env?.DEV || (typeof location !== "undefined" && new URLSearchParams(location.search).has("debug"))) {
    debug.__mafiaUnits = { layer, debugShutdown: id => debugShutdown(layer, id), debugSkirmish };
  }
  return layer;
};
