import { FEED_FORMAT, FEED_STATUSES, parseFeed } from "./feed";
import { GANG_IDS, UNIT_STATES, ZONE_KINDS, type ProviderId, type Unit, type UnitState, type ZoneKind } from "../types";

const ZONES = ["production", "staging", "ci run", "zone-3fa2c1", "zone-91be07", "preview", "agents", "batch"];
const SIZES: Array<[number, number]> = [[1, 2], [1, 2], [2, 4], [2, 4], [2, 8], [4, 8], [4, 16], [8, 16], [8, 32], [16, 64], [32, 128]];
/** How many units each fake gang starts with, so the scoreboard has a clear boss and a few small fry. */
const GANG_SIZE: Record<ProviderId, number> = {
  munito: 34, runcloud: 26, briq: 22, orble: 19, lizard: 17, depot: 15, boat: 13, luxor: 12, celesto: 10, agents37: 8, instabox: 7, superserve: 5, styne: 3, avrea: 6, archil: 9,
};
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

interface Sim { id: string; provider: ProviderId; state: UnitState; vcpu: number; memGb: number; zone?: string; kind: ZoneKind; started: number; stopped: number }

const minutes = (ms = Date.now()) => Math.floor(ms / 60_000);

/** The v1 document for a set of simulated units (what a real producer publishes, minus the keys). */
export function encodeFeed(units: Sim[], opts: { now?: number; recentMinutes?: number; intervalSeconds?: number } = {}) {
  const now = opts.now ?? Date.now();
  const zones = [...new Set(["unassigned", ...units.flatMap((u) => (u.zone ? [u.zone] : []))])];
  const col = <T>(f: (u: Sim) => T) => units.map(f);
  return {
    format: FEED_FORMAT,
    generatedAt: new Date(Math.floor(now / 1000) * 1000).toISOString().replace(".000Z", "Z"),
    intervalSeconds: opts.intervalSeconds ?? 30,
    recentMinutes: opts.recentMinutes ?? 30,
    providers: GANG_IDS.map((id) => ({
      id, status: FEED_STATUSES[0],
      live: units.filter((u) => u.provider === id && u.state !== "stopped").length,
      recent: units.filter((u) => u.provider === id && u.state === "stopped").length,
      at: minutes(now),
    })),
    zones,
    units: {
      n: units.length,
      id: col((u) => u.id),
      p: col((u) => GANG_IDS.indexOf(u.provider)),
      s: col((u) => UNIT_STATES.indexOf(u.state)),
      c: col((u) => u.vcpu), m: col((u) => u.memGb),
      z: col((u) => zones.indexOf(u.zone ?? "unassigned")),
      k: col((u) => ZONE_KINDS.indexOf(u.kind)),
      a: col((u) => u.started), e: col((u) => u.stopped),
    },
  };
}

/** Fake fleet for demo mode: 13 gangs, ~230 units, a few stopped, and churn so cars arrive, units fall asleep and the cops bust someone. It speaks the feed format, so the demo exercises the same path as a real feed. */
export class DemoFleet {
  private units = new Map<string, Sim>();
  private r: () => number;
  /** The first few stopped units of a fresh demo stopped minutes ago, so parked cars are visible at once. */
  private recentStops = 7;
  constructor(seed = 1931, scale = 1) {
    this.r = rng(seed);
    for (const p of GANG_IDS) for (let i = 0, n = Math.round(GANG_SIZE[p] * scale); i < n; i++) this.spawn(p, true);
  }
  private pick<T>(a: T[]) { return a[Math.floor(this.r() * a.length)]; }
  private opaqueId() { let id = ""; for (let i = 0; i < 12; i++) id += B64[Math.floor(this.r() * 64)]; return id; }
  private spawn(provider: ProviderId, initial = false): Sim {
    const r = this.r;
    const [vcpu, memGb] = this.pick(SIZES);
    const zone = r() < 0.14 ? undefined : ZONES[Math.floor(Math.pow(r(), 1.5) * (4 + (provider.length % 5) + 1))];
    const roll = r();
    const state: UnitState = initial ? (roll < 0.12 ? "stopped" : roll < 0.62 ? "running" : roll < 0.8 ? "sleeping" : roll < 0.9 ? "deploying" : "error") : "deploying";
    const ago = (m: number) => minutes(Date.now() - m * 60_000);
    const u: Sim = {
      id: this.opaqueId(), provider, state, vcpu, memGb, zone, kind: zone ? (zone === "production" || zone === "staging" ? "env" : zone === "ci run" ? "run" : "project") : "none",
      started: ago(Math.floor(r() * 36 * 60)), stopped: state === "stopped" ? ago(this.recentStops-- > 0 ? 1.5 + r() * 24 : 3 + r() * 25) : 0,
    };
    this.units.set(u.id, u);
    return u;
  }
  private stop(u: Sim) { u.state = "stopped"; u.stopped = minutes(); }
  /** A running unit gets shut down right now (demo mode triggers one every ~20 s so the shootout can be seen without real shutdowns). */
  shutdown(id?: string) {
    const running = [...this.units.values()].filter((u) => u.state === "running" || u.state === "sleeping");
    const target = id ? this.units.get(id) : running.length ? this.pick(running) : undefined;
    if (target) this.stop(target);
    return this.document();
  }
  /** One random event per call. */
  tick() {
    const all = [...this.units.values()];
    const roll = this.r();
    if (roll < 0.2 || all.length < 120) this.spawn(this.pick(GANG_IDS));
    else if (roll < 0.3) { const u = this.pick(all); this.units.delete(u.id); }
    else {
      const u = this.pick(all);
      const to = (state: UnitState) => { u.state = state; u.stopped = state === "stopped" ? minutes() : 0; };
      if (u.state === "deploying") to("running");
      else if (u.state === "running") { if (this.r() < 0.4) to("sleeping"); else if (this.r() < 0.06) to("error"); }
      else if (u.state === "sleeping") to("running");
      else if (u.state === "error") to("stopped");
      else if (u.state === "stopped" && this.r() < 0.3 && minutes() - u.stopped > 30) this.units.delete(u.id);
    }
    return this.document();
  }
  /** The current fleet as units, read back through the feed parser. */
  snapshot(): Unit[] { return parseFeed(this.document(), "demo").units; }
  /** A feed only carries recent stops: older ones are dropped, like a real producer does. */
  document() {
    for (const [id, u] of this.units) if (u.state === "stopped" && minutes() - u.stopped > 30) this.units.delete(id);
    return encodeFeed([...this.units.values()]);
  }
}
