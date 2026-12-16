import { Vector3 } from "three";
import type { CityLayout, Safehouse, StreetNode, UnitSlot, Vec2 } from "../layout";
import type { Unit } from "../types";
import { rideOf } from "../ui/flavor";
import { berthApproach, harborLoop } from "./harbor";
import { parkedInfo, PARKED_FADE_MS } from "../parked";

const LANE = 1.3;
const TAU = Math.PI * 2;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

function phaseOf(id: string) {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  return (hash >>> 0) / 4294967296;
}

interface Waypoint extends Vec2 { distance: number; bend: boolean }

/** Round the corners of a polyline and mark distance along it. */
export function roundPath(points: Vec2[]) {
  const path: Waypoint[] = [];
  function add(x: number, z: number, bend = false) {
    const prev = path[path.length - 1];
    const step = prev ? Math.hypot(x - prev.x, z - prev.z) : 0;
    if (!prev || step > 0.001) path.push({ x, z, distance: (prev?.distance ?? 0) + step, bend });
  }
  add(points[0].x, points[0].z);
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i], a = points[i - 1], b = points[i + 1];
    const lenA = Math.hypot(a.x - p.x, a.z - p.z), lenB = Math.hypot(b.x - p.x, b.z - p.z);
    const radius = Math.min(2.7, lenA * 0.44, lenB * 0.44);
    if (radius < 0.01 || (p.x - a.x) * (b.x - p.x) + (p.z - a.z) * (b.z - p.z) > 0.999 * lenA * lenB) continue;
    const ax = radius * (a.x - p.x) / lenA, az = radius * (a.z - p.z) / lenA;
    const bx = radius * (b.x - p.x) / lenB, bz = radius * (b.z - p.z) / lenB;
    for (let j = 0; j <= 8; j++) {
      const t = j / 8, u = 1 - t;
      add(p.x + ax * u * u + bx * t * t, p.z + az * u * u + bz * t * t, true);
    }
  }
  const last = points[points.length - 1];
  add(last.x, last.z);
  return path;
}

function lanes(nodes: Vec2[], loop = false) {
  return nodes.map((node, i) => {
    const prev = nodes[i - 1] ?? (loop ? nodes[nodes.length - 1] : node);
    const next = nodes[i + 1] ?? (loop ? nodes[0] : node);
    return { x: node.x - Math.sign(next.z - prev.z) * LANE, z: node.z + Math.sign(next.x - prev.x) * LANE };
  });
}

function circuit(layout: CityLayout, house: Safehouse, seed: number) {
  const road = layout.streets, area = road.nodesOfTurf(house.gang), origin = road.nodes[house.accessNode];
  const east = area[area.length - 1].i, south = area[area.length - 1].j, north = Math.max(1, area[0].j);
  const i = origin.i + 1 + Math.floor((east - origin.i) * ((seed * 17) % 1));
  const j = origin.j < south && (seed < 0.5 || origin.j === north)
    ? origin.j + 1 + Math.floor((south - origin.j) * ((seed * 31) % 1))
    : origin.j - 1 - Math.floor((origin.j - north) * ((seed * 31) % 1));
  const corners = [origin, road.nodeAt(i, origin.j), road.nodeAt(i, j), road.nodeAt(origin.i, j)];
  const [a, b, c, d] = lanes(corners, true);
  const stop = { x: house.apron.x, z: a.z };
  return roundPath(seed * 100 % 1 < 0.5 ? [stop, b, c, d, a, stop] : [
    { x: stop.x, z: a.z - 2 * LANE },
    ...lanes([origin, corners[3], corners[2], corners[1]], true),
    { x: stop.x, z: a.z - 2 * LANE },
  ]);
}

function outside(layout: CityLayout, node: StreetNode): Vec2 {
  const { cols, rows } = layout.streets;
  const dx = node.i === 0 ? -1 : node.i === cols - 1 ? 1 : 0;
  const dz = dx ? 0 : node.j === rows - 1 ? 1 : 0;
  return { x: node.x + dx * 9, z: node.z + dz * 9 };
}

function landBorder(layout: CityLayout, node: StreetNode) {
  const road = layout.streets, border = road.nearestBorderNode(node);
  if (border.j !== 0) return border;
  const east = road.cols - 1 - node.i, south = road.rows - 1 - node.j;
  if (south < Math.min(node.i, east)) return road.nodeAt(node.i, road.rows - 1);
  return road.nodeAt(node.i < east ? 0 : road.cols - 1, node.j);
}

/** The final approach stays in the open apron south of a safehouse. */
export function driveway(slot: UnitSlot, home: Safehouse): Vec2[] {
  if (home.gang === "free") return [slot];
  const street = home.lot.z + 10;
  return [
    { x: slot.x - Math.sin(slot.heading) * 1.65, z: street },
    { x: slot.x - Math.sin(slot.heading) * 0.78, z: slot.z + 0.4 },
    slot,
  ];
}

function arrive(layout: CityLayout, home: Safehouse, slot: UnitSlot) {
  const road = layout.streets, door = road.nodes[home.accessNode], border = landBorder(layout, door);
  const nodes: Vec2[] = [outside(layout, border), ...road.route(border.id, door.id)];
  return roundPath([...lanes(nodes), ...driveway(slot, home)]);
}

interface YardLane { rx: number; rz: number; z: number; speed: number }

/** Reserve evenly spaced places around the yard, leaving the back rows free for parked cars. */
export function arrangeYard(drivers: Driver[], clock: number) {
  const free = drivers.filter(d => !d.boat && d.home.gang === "free" && !d.removed);
  if (!free.length) return;
  const count = free.length;
  const limit = count <= 40 ? 22 : count <= 48 ? 18 : count <= 60 ? 13 : 0;
  const roaming = free.filter(d => d.unit.state === "running").sort((a, b) => a.slot.index - b.slot.index);
  const n = Math.min(limit, roaming.length);
  const innerCount = count <= 48 ? Math.floor(n / 3) : 0;
  let north = -7;
  for (const d of free) if (d.unit.state !== "running") north = Math.max(north, d.slot.z + 4.5);
  for (let i = n; i < roaming.length; i++) north = Math.max(north, roaming[i].slot.z + 4.5);
  const z = (18 + north) / 2, rz = (18 - north) / 2;
  const outer = { rx: 22.5, rz, z, speed: 0.143 };
  const inner = { rx: 14.5, rz: Math.max(3.5, rz - 5.4), z, speed: -0.19 };
  for (let i = 0; i < roaming.length; i++) {
    const lane = i >= n || north > 13 ? undefined : i < innerCount ? inner : outer;
    const fraction = i < innerCount ? i / innerCount : (i - innerCount) / Math.max(1, n - innerCount);
    roaming[i].setYardLane(lane, fraction, clock);
  }
}

/** A unit's deterministic traffic simulation, independent of rendering and camera visibility. */
export class Driver {
  readonly position = new Vector3();
  readonly seed: number;
  tier: number;
  heading = 0;
  speed = 0;
  fade = 1;
  dust = 0;
  cold = false;
  action: "rival" | "victim" | "spin" | "skirmish" | null = null;
  cooldown = 0;
  private expires = 0;
  private fadeWindow = 0;
  private harbor: CityLayout["harbor"];
  private mooring: Waypoint[] = [];
  mode: "park" | "arrival" | "exit" | "cruise" | "pullout" | "yard" | "retire" = "park";
  private path: Waypoint[] = [];
  private loop: Waypoint[] = [];
  private progress = 0;
  private next = 1;
  private wait = 0;
  private lap = 0;
  private angle = 0;
  private yardLane?: YardLane;
  private joinedYard = false;

  constructor(public unit: Unit, public slot: UnitSlot, public home: Safehouse, layout: CityLayout, fresh: boolean, showcase: boolean) {
    this.unit = { ...unit };
    this.seed = phaseOf(unit.id);
    this.tier = rideOf(unit).tier;
    this.harbor = layout.harbor;
    this.reset(layout, fresh, showcase);
  }

  get removed() { return this.mode === "retire" || this.mode === "exit"; }
  get parked() { return this.mode === "park" || this.wait > 0; }
  get boat() { return this.slot.berth; }
  get onRoad() { return !this.boat && !this.action && (this.mode === "cruise" || this.mode === "arrival" || this.mode === "pullout" || this.mode === "exit"); }

  classify(minutes: number, now: number) {
    const info = parkedInfo(this.unit, minutes, now);
    this.cold = info?.kind === "parked";
    this.expires = now + (info?.leftMs ?? 0);
    this.fadeWindow = Math.min(PARKED_FADE_MS, minutes * 60_000);
    if (info && !this.action) this.fade = info.alpha;
  }

  age(now: number) {
    if (this.cold && !this.action && !this.removed) this.fade = clamp((this.expires - now) / this.fadeWindow, 0, 1);
  }

  relocated(slot: UnitSlot, home: Safehouse) {
    return slot.x !== this.slot.x || slot.z !== this.slot.z || slot.heading !== this.slot.heading || home.id !== this.home.id;
  }

  sync(unit: Unit, slot: UnitSlot, home: Safehouse, layout: CityLayout, showcase: boolean) {
    const moved = this.relocated(slot, home);
    const changed = unit.state !== this.unit.state;
    this.slot = slot;
    this.home = home;
    this.unit = { ...unit };
    this.tier = rideOf(unit).tier;
    if (this.action) return;
    if (moved || this.removed) this.reset(layout, false, showcase);
    else if (changed && !showcase) {
      if (unit.state === "running") {
        this.prepareLoop(layout);
        if (this.mode !== "arrival") this.pullOut();
      } else this.reset(layout, false, false);
    }
  }

  reset(layout: CityLayout, fresh: boolean, showcase: boolean) {
    this.harbor = layout.harbor;
    this.action = null;
    this.fade = 1;
    this.wait = this.dust = this.speed = 0;
    this.park(showcase);
    if (showcase) return;
    if (this.unit.state === "running") this.prepareLoop(layout);
    if (this.unit.state === "deploying" || (fresh && this.unit.state !== "stopped" && this.unit.state !== "stopping")) {
      const path = this.boat ? roundPath(berthApproach(this.harbor, this.slot)) : arrive(layout, this.home, this.slot);
      this.follow("arrival", path, fresh ? 0 : this.seed * 0.85);
      this.fade = fresh ? 0 : 1;
    } else if (this.unit.state === "running") {
      if (this.boat) this.follow("cruise", this.loop, (this.slot.index * 0.30901699 + 0.06) % 1);
      else if (this.home.gang === "free") this.roam(0);
      else this.follow("cruise", this.loop, this.seed);
    }
  }

  depart(layout: CityLayout) {
    if (this.unit.state === "stopped" || this.unit.state === "stopping") {
      this.mode = "retire";
      return;
    }
    if (this.boat) {
      const { x, z } = this.position;
      const path = this.mode === "park" ? berthApproach(this.harbor, this.slot).reverse() :
        [{ x, z }, { x, z: this.harbor.rect.z0 + 0.5 }];
      this.wait = 0;
      this.follow("exit", roundPath(path));
      return;
    }
    const road = layout.streets;
    let node = road.nodes[this.home.accessNode];
    const start = this.mode === "park" ? driveway(this.slot, this.home).reverse() : [this.position];
    if (this.mode !== "park") {
      const { x, z } = this.position;
      node = road.nodeAt(clamp(Math.round((x - layout.bounds.x0) / layout.pitch), 0, road.cols - 1),
        clamp(Math.round((z - layout.bounds.z0) / layout.pitch), 0, road.rows - 1));
    }
    const border = landBorder(layout, node);
    this.wait = 0;
    const path = roundPath([...start, ...lanes([...road.route(node.id, border.id), outside(layout, border)])]);
    this.follow("exit", path);
  }

  private prepareLoop(layout: CityLayout) {
    if (this.boat) {
      this.shippingLane(1);
    } else if (this.home.gang !== "free") this.loop = circuit(layout, this.home, this.seed);
  }

  shippingLane(ships: number, phase?: number) {
    this.loop = roundPath(harborLoop(this.harbor, this.slot, ships));
    this.mooring = roundPath(berthApproach(this.harbor, this.slot, this.loop[0]));
    if (phase !== undefined) this.follow("cruise", this.loop, phase);
  }

  private pullOut() {
    if (this.boat) this.follow("pullout", roundPath([...this.mooring].reverse()));
    else if (this.home.gang === "free") this.mode = "yard";
    else this.follow("pullout", roundPath([...driveway(this.slot, this.home).reverse(), this.loop[0]]));
  }

  stagger() {
    this.progress = (this.progress + 7.2) % this.loop[this.loop.length - 1].distance;
    this.next = 1;
    this.sample(1);
  }

  park(showcase = false) {
    this.wait = 0;
    this.mode = "park";
    this.position.set(this.slot.x, 0.8, this.slot.z);
    this.heading = this.slot.heading + (!this.boat && !showcase && this.unit.state === "error" ? (this.seed < 0.5 ? -0.23 : 0.23) : 0);
    this.speed = 0;
  }

  setYardLane(lane: YardLane | undefined, fraction: number, clock: number) {
    this.yardLane = lane;
    this.angle = lane ? fraction * TAU + clock * lane.speed : this.seed * TAU;
    if (!this.joinedYard && this.mode === "yard") this.roam(0);
    this.joinedYard = true;
  }

  private roam(dt: number) {
    const { slot, position, yardLane: lane } = this;
    this.mode = "yard";
    const angle = lane ? this.angle - 0.46 * (lane.rx - lane.rz) / (lane.rx + lane.rz) * Math.sin(2 * this.angle) : this.angle;
    const sx = Math.sin(angle), cz = Math.cos(angle);
    const x = lane ? this.home.apron.x + lane.rx * sx : slot.x + 0.32 * sx * Math.sin(slot.heading);
    const z = lane ? lane.z + lane.rz * cz : slot.z + 0.32 * sx * Math.cos(slot.heading);
    const dx = x - position.x, dz = z - position.z;
    const step = !dt ? 1 : Math.min(1, 4.5 * dt / Math.max(0.001, Math.hypot(dx, dz)));
    position.set(position.x + dx * step, 0.8, position.z + dz * step);
    const h = step < 1 ? Math.atan2(dx, dz) : lane ? Math.atan2(lane.speed * lane.rx * cz, -lane.speed * lane.rz * sx) : slot.heading;
    this.heading += Math.atan2(Math.sin(h - this.heading), Math.cos(h - this.heading)) * (!dt ? 1 : Math.min(1, dt * 5));
  }

  private follow(mode: Driver["mode"], path: Waypoint[], fraction = 0) {
    this.mode = mode;
    this.path = path;
    this.progress = fraction * path[path.length - 1].distance;
    this.next = 1;
    this.sample(mode === "pullout" || mode === "exit" ? 0 : 1);
  }

  private sample(steer: number) {
    while (this.next < this.path.length - 1 && this.path[this.next].distance < this.progress) this.next++;
    const a = this.path[this.next - 1], b = this.path[this.next];
    const dx = b.x - a.x, dz = b.z - a.z, t = (this.progress - a.distance) / (b.distance - a.distance);
    this.position.set(a.x + dx * t, 0.8, a.z + dz * t);
    const parking = this.mode === "arrival" && this.next === this.path.length - 1;
    const diff = (parking ? this.slot.heading : Math.atan2(dx, dz)) - this.heading;
    this.heading += Math.atan2(Math.sin(diff), Math.cos(diff)) * steer;
  }

  advance(dt: number, headway = 1) {
    if (this.action) return;
    this.angle += dt * (this.yardLane?.speed ?? 0.31);
    this.dust = Math.max(0, this.dust - dt * 1.3);
    if (this.mode === "retire") { this.fade = Math.max(0, this.fade - dt * 1.8); return; }
    if (this.mode === "yard") { if (dt > 0) this.roam(dt); return; }
    if (this.mode === "park") return;
    if (this.wait > 0) { this.wait = Math.max(0, this.wait - dt); return; }
    const end = this.path[this.path.length - 1].distance, remaining = end - this.progress;
    const toTurn = this.path[this.next].distance - this.progress;
    const turn = this.path[this.next].bend ? clamp((toTurn - 1) / 5, 0.43, 1) : 1;
    const braking = this.mode === "arrival" || (!this.boat && this.mode === "cruise" && this.lap % 3 === 0);
    const pace = this.boat ? (this.mode === "cruise" ? 4.3 : 7.5) : 6.4 + this.seed * 3.7;
    const target = pace * headway * Math.min(this.boat ? 1 : turn, braking ? clamp(remaining / 7, 0.19, 1) : 1);
    this.speed += (target - this.speed) * Math.min(1, dt * 4);
    this.progress = Math.min(end, this.progress + this.speed * dt);
    this.sample(1 - Math.exp(-dt * 14));
    if (this.mode === "exit") this.fade = Math.min(1, (end - this.progress) / 7);
    if (this.mode === "arrival") this.fade = Math.min(1, this.fade + dt * 2.2);
    if (this.progress < end || this.mode === "exit") return;
    if (this.mode === "arrival") {
      this.park(false);
      this.dust = 1;
      if (this.unit.state === "running") {
        this.pullOut();
        if (this.boat) this.wait = 4 + 3 * this.seed;
      }
    } else {
      if (this.boat && this.mode === "cruise") {
        if (++this.lap % 2 === 0) this.follow("arrival", this.mooring);
        else this.follow("cruise", this.loop);
        return;
      }
      if (this.mode === "cruise" && this.lap++ % 3 === 0) { this.wait = 2.5 + this.seed * 2; this.speed = 0; }
      this.follow("cruise", this.loop);
    }
  }
}
