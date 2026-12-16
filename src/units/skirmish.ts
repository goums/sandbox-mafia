import type { UnitFactoryArgs } from "../contracts";
import type { CityLayout, Turf, Vec2 } from "../layout";
import type { ProviderId } from "../types";
import type { Driver } from "./motion";

const APPROACH = 1.3, BEAT = .32, VOLLEYS = 6;
const LEAVE = APPROACH + BEAT * VOLLEYS, DURATION = LEAVE + APPROACH;
const ease = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

export function neighbours(a: Turf, b: Turf) {
  return Math.abs(a.cell.cx - b.cell.cx) + Math.abs(a.cell.cy - b.cell.cy) === 1;
}

interface Meeting {
  a: Driver;
  b: Driver;
  crossing: Vec2;
  dx: number;
  dz: number;
}

function closest(cars: Driver[], crossing: Vec2, layout: CityLayout) {
  let best: Driver | undefined, distance = layout.pitch + layout.streetWidth / 2;
  for (const d of cars) {
    const x = Math.abs(d.position.x - crossing.x), z = Math.abs(d.position.z - crossing.z);
    if (Math.min(x, z) > layout.streetWidth / 2 || x + z > distance) continue;
    best = d;
    distance = x + z;
  }
  return best;
}

function meeting(layout: CityLayout, left: Driver[], right: Driver[]) {
  const a = layout.turfOf(left[0].unit.provider), b = layout.turfOf(right[0].unit.provider);
  if (!neighbours(a, b)) return;
  const dx = b.cell.cx - a.cell.cx, dz = b.cell.cy - a.cell.cy;
  let best: Meeting | undefined, score = Infinity;
  for (const crossing of layout.streets.nodesOfTurf(a.id)) {
    if (!crossing.turfs.includes(b.id) || crossing.z <= layout.harbor.shoreZ) continue;
    const first = closest(left, crossing, layout), second = closest(right, crossing, layout);
    if (!first || !second) continue;
    const cost = Math.hypot(first.position.x - crossing.x, first.position.z - crossing.z) +
      Math.hypot(second.position.x - crossing.x, second.position.z - crossing.z);
    if (cost < score) {
      best = { a: first, b: second, crossing, dx, dz };
      score = cost;
    }
  }
  return best;
}

class PullUp {
  private readonly origin;
  private readonly heading;
  private readonly turn;
  private readonly alongBorder;

  constructor(readonly driver: Driver, private readonly crossing: Vec2, private readonly dx: number, private readonly dz: number) {
    this.origin = driver.position.clone();
    this.heading = driver.heading;
    const diff = Math.atan2(dx, dz) - driver.heading;
    this.turn = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.alongBorder = Math.abs((this.origin.x - crossing.x) * dz - (this.origin.z - crossing.z) * dx) > 3;
    driver.action = "skirmish";
  }

  pose(t: number) {
    const { driver, origin, crossing, dx, dz } = this;
    const forward = this.alongBorder ? ease((t - .55) / .45) : ease(t);
    const across = this.alongBorder ? ease(t / .8) : ease(t);
    const x = crossing.x - dx * 5.5 - dz * .65, z = crossing.z - dz * 5.5 + dx * .65;
    driver.position.x = origin.x + (x - origin.x) * (dx ? forward : across);
    driver.position.z = origin.z + (z - origin.z) * (dz ? forward : across);
    driver.heading = this.heading + this.turn * forward + .22 * Math.sin(Math.PI * forward);
  }

  finish() {
    this.driver.position.copy(this.origin);
    this.driver.heading = this.heading;
    this.driver.action = null;
  }
}

class Skirmish {
  private elapsed = 0;
  private beat = -1;
  private readonly first: PullUp;
  private readonly second: PullUp;

  constructor(readonly match: Meeting) {
    const { a, b, crossing, dx, dz } = match;
    this.first = new PullUp(a, crossing, dx, dz);
    this.second = new PullUp(b, crossing, -dx, -dz);
  }

  get volley() { return (this.elapsed - APPROACH) / BEAT; }
  get firing() { return this.elapsed >= APPROACH && this.elapsed < LEAVE; }

  advance(dt: number, sfx?: UnitFactoryArgs["sfx"]) {
    const t = this.elapsed += dt;
    if (t >= DURATION) return false;
    if (this.beat < 0) {
      const f = Math.min(1, t / APPROACH);
      this.first.pose(f);
      this.second.pose(f);
    }
    if (this.firing) {
      const beat = Math.floor(this.volley);
      if (beat !== this.beat) {
        if (this.beat < 0) sfx?.("screech", this.match.a.position);
        this.beat = beat;
        sfx?.(beat === VOLLEYS - 1 ? "bang" : "shot", (beat % 2 ? this.match.b : this.match.a).position);
      }
    } else if (t >= LEAVE) {
      const f = (DURATION - t) / APPROACH;
      this.first.pose(f);
      this.second.pose(f);
    }
    return true;
  }

  finish() {
    this.first.finish();
    this.second.finish();
  }
}

export class Skirmishes {
  readonly scenes: Skirmish[] = [];
  private enabled = true;
  private next: number;

  constructor(private readonly clock: () => number, private readonly random = Math.random) {
    this.next = this.schedule();
  }

  private schedule() { return this.clock() + 20 + this.random() * 20; }

  setEnabled(enabled: boolean) {
    if (enabled === this.enabled) return;
    this.enabled = enabled;
    if (enabled) this.next = this.schedule();
    else this.cancel();
  }

  start(fleet: Driver[], layout: CityLayout, gangA?: ProviderId, gangB?: ProviderId) {
    if (!this.enabled || this.scenes.length >= 2) return;
    const now = this.clock(), groups = new Map<ProviderId, Driver[]>();
    for (const d of fleet) {
      const id = d.unit.provider;
      if (gangA && id !== gangA && id !== gangB) continue;
      if (d.unit.state !== "running" || d.home.gang !== id || d.boat || d.mode !== "cruise" ||
        d.parked || d.action || d.cooldown > now || d.fade < .5) continue;
      const group = groups.get(id);
      if (group) group.push(d);
      else groups.set(id, [d]);
    }
    const crews = [...groups.values()], choices: Meeting[] = [];
    for (let i = 0; i < crews.length; i++) for (let j = i + 1; j < crews.length; j++) {
      const match = meeting(layout, crews[i], crews[j]);
      if (match) choices.push(match);
    }
    if (!choices.length) return;
    const match = choices[Math.floor(this.random() * choices.length)];
    this.scenes.push(new Skirmish(match));
    return match;
  }

  cancel(d?: Driver) {
    for (let i = this.scenes.length - 1; i >= 0; i--) {
      const scene = this.scenes[i];
      if (d && scene.match.a !== d && scene.match.b !== d) continue;
      scene.finish();
      this.scenes.splice(i, 1);
    }
  }

  advance(dt: number, fleet: Driver[], layout: CityLayout, sfx?: UnitFactoryArgs["sfx"]) {
    if (!this.enabled) return;
    for (let i = this.scenes.length - 1; i >= 0; i--) {
      const scene = this.scenes[i];
      if (!scene.advance(dt, sfx)) {
        scene.finish();
        this.scenes.splice(i, 1);
      }
    }
    if (this.clock() >= this.next) {
      this.start(fleet, layout);
      this.next = this.schedule();
    }
  }
}
