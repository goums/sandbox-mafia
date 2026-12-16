import { Vector3 } from "three";
import type { UnitFactoryArgs } from "../contracts";
import type { CityLayout, Vec2 } from "../layout";
import type { UnitState } from "../types";
import { berthApproach } from "./harbor";
import { Driver, driveway, roundPath } from "./motion";

type Sound = UnitFactoryArgs["sfx"];
type Track = ReturnType<typeof roundPath>;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Only live-to-shutdown edges count; a second polling result must not replay the event. */
export function isShutdown(before: UnitState, after: UnitState) {
  return before !== "stopped" && before !== "stopping" && (after === "stopping" || after === "stopped");
}

function nearest(layout: CityLayout, p: Vec2) {
  const { bounds, streets, pitch } = layout;
  return streets.nodeAt(
    Math.min(streets.cols - 1, Math.max(0, Math.round((p.x - bounds.x0) / pitch))),
    Math.min(streets.rows - 1, Math.max(0, Math.round((p.z - bounds.z0) / pitch))),
  );
}

function streetTrack(layout: CityLayout, start: Vec2, end: Vec2, yard: boolean) {
  const a = nearest(layout, start), b = nearest(layout, end);
  if (yard || (Math.abs(start.x - end.x) < 2.9 && Math.abs(start.x - a.x) <= 3) ||
    (Math.abs(start.z - end.z) < 2.9 && Math.abs(start.z - a.z) <= 3)) return [start, end];
  return [start, ...layout.streets.route(a.id, b.id), end];
}

function move(d: Driver, track: Track, fraction: number, reverse = false) {
  if (track.length < 2) return;
  const distance = fraction * track[track.length - 1].distance;
  let k = 1;
  while (k < track.length - 1 && distance > track[k].distance) k++;
  const a = track[k - 1], b = track[k], t = (distance - a.distance) / (b.distance - a.distance);
  const dx = b.x - a.x, dz = b.z - a.z;
  d.position.set(a.x + dx * t, .8, a.z + dz * t);
  d.heading = Math.atan2(dx, dz) + (reverse ? Math.PI : 0);
}

function rivalOf(victim: Driver, fleet: Driver[], clock: number) {
  let rival: Driver | undefined, best = Infinity;
  for (const d of fleet) {
    if (d === victim || d.boat || d.unit.state !== "running" || d.removed || d.action || d.cooldown > clock || d.fade < .5) continue;
    const dist = d.position.distanceToSquared(victim.position);
    if (dist > 3600) continue;
    const score = dist + (d.unit.provider === victim.unit.provider ? 3601 : 0);
    if (score < best) { best = score; rival = d; }
  }
  return rival;
}

/** One brief visual vignette. The real drivers pause their routes, then rejoin them in place. */
export class Shutdown {
  elapsed = 0;
  private volley = -1;
  private readonly approach: Track;
  private readonly retreat: Track;
  private readonly rivalHeading: number;
  private readonly initialHeading: number;
  readonly origin: Vector3;
  readonly responder?: { position: Vector3; heading: number; alpha: number };
  readonly duration: number;

  constructor(readonly victim: Driver, readonly rival: Driver | undefined, layout: CityLayout, rescue: boolean) {
    const { slot, position, home } = victim;
    this.origin = position.clone();
    this.initialHeading = victim.heading;
    this.rivalHeading = rival?.heading ?? 0;
    this.duration = victim.boat ? 3.4 : 4.8;
    this.approach = [];
    this.retreat = [];
    const yard = home.gang === "free", parked = victim.mode === "park";
    if (victim.boat) {
      if (!parked) this.retreat = roundPath(berthApproach(layout.harbor, slot, position));
    } else if (rival) {
      const road = nearest(layout, position);
      const horizontal = Math.abs(position.z - road.z) <= 3;
      const sign = rival.position.x < position.x ? -1 : 1;
      const target = parked && !yard
        ? { x: slot.x + sign * 3.5, z: home.lot.z + 9.75 }
        : horizontal || yard
          ? { x: position.x + sign * 6.6, z: yard ? position.z + 3.3 : road.z + (position.z < road.z ? 1.3 : -1.3) }
          : { x: road.x + (position.x < road.x ? 1.3 : -1.3), z: position.z + (rival.position.z < position.z ? -6.6 : 6.6) };
      this.approach = roundPath(streetTrack(layout, rival.position, target, yard && rival.home.gang === "free"));
      if (!parked) {
        const [entry, ...apron] = driveway(slot, home);
        this.retreat = roundPath([...streetTrack(layout, position, entry, yard), ...apron]);
      }
      if (rescue) {
        const row = parked && !yard ? home.lot.z + layout.pitch * .5 : road.z;
        this.responder = { position: new Vector3(position.x - 34, .06, row + 1.3), heading: Math.PI / 2, alpha: 0 };
      }
      rival.action = "rival";
    }
    victim.action = "victim";
    victim.fade = 1;
  }

  get active() { return this.elapsed < this.duration; }
  get finished() { return this.elapsed >= this.duration + (this.responder ? 3.8 : 0); }

  finish() {
    if (this.victim.action) {
      this.victim.action = null;
      this.victim.park();
      this.victim.dust = 1;
    }
    if (this.rival?.action === "rival") {
      move(this.rival, this.approach, 0);
      this.rival.heading = this.rivalHeading;
      this.rival.action = null;
    }
    this.elapsed = this.duration;
  }

  advance(dt: number, sfx?: Sound) {
    const wasActive = this.active;
    const t = this.elapsed += dt;
    const { victim, rival, responder } = this;
    if (t >= this.duration) {
      if (wasActive) {
        this.finish();
        if (responder) sfx?.("siren", this.origin);
      }
      if (responder) {
        const f = clamp((t - this.duration) / 3.8);
        responder.position.x = this.origin.x + (f - .5) * 68;
        responder.alpha = Math.min(1, Math.min(f, 1 - f) * 7);
      }
      return;
    }
    if (victim.boat) {
      if (this.volley < 0) { this.volley = 0; sfx?.("blip", victim.position); }
      if (t > .71 && this.volley === 0) {
        this.volley = 1;
        victim.action = "spin";
        sfx?.("splash", victim.position);
      }
    } else if (rival) {
      if (t < 1.1) {
        move(rival, this.approach, smooth(clamp(t / 1.1)));
      } else if (t < 2.95) {
        move(rival, this.approach, 1);
        const beat = Math.floor((t - 1.1) / .31);
        if (beat !== this.volley) {
          this.volley = beat;
          if (beat === 0) sfx?.("screech", rival.position);
          sfx?.(beat === 5 ? "bang" : "shot", beat % 2 ? victim.position : rival.position);
        }
      } else {
        if (victim.action !== "spin") {
          victim.action = "spin";
          sfx?.("crash", victim.position);
        }
        move(rival, this.approach, 1 - smooth(clamp((t - 2.95) / 1.85)), true);
      }
    }
    if (victim.action === "spin") {
      const start = victim.boat ? .71 : 2.95;
      const progress = clamp((t - start) / (this.duration - start));
      move(victim, this.retreat, smooth(progress));
      const h = victim.slot.heading - this.initialHeading;
      const spin = victim.boat ? -.5 * Math.sin(progress * Math.PI) : Math.PI * 2 * smooth(clamp(progress * 1.6));
      victim.heading = this.initialHeading + Math.atan2(Math.sin(h), Math.cos(h)) * smooth(progress) + spin;
    }
  }
}

/** Bound the number of simultaneous scenes and suppress duplicate shutdown notifications. */
export class Shutdowns {
  readonly scenes: Shutdown[] = [];
  private clock = 0;

  start(d: Driver, fleet: Driver[], layout: CityLayout, force = false) {
    if (d.action || d.removed || (!force && d.cooldown > this.clock) || this.scenes.filter(s => s.active).length >= 2) return false;
    const rival = d.boat ? undefined : rivalOf(d, fleet, this.clock);
    if (!d.boat && !rival) return false;
    d.cooldown = this.clock + 15;
    if (rival) rival.cooldown = this.clock + 8;
    this.scenes.push(new Shutdown(d, rival, layout, force || Math.random() < .5));
    return true;
  }

  cancel(d?: Driver) {
    for (let i = this.scenes.length - 1; i >= 0; i--) {
      const scene = this.scenes[i];
      if (d && scene.victim !== d && scene.rival !== d) continue;
      if (scene.active) scene.finish();
      this.scenes.splice(i, 1);
    }
  }

  advance(dt: number, sfx?: Sound) {
    this.clock += dt;
    for (let i = this.scenes.length - 1; i >= 0; i--) {
      const scene = this.scenes[i];
      scene.advance(dt, sfx);
      if (scene.finished) this.scenes.splice(i, 1);
    }
  }
}
