import type { GangStatus } from "../contracts";
import type { FleetSnapshot, ProviderId, Unit } from "../types";
import { DemoFleet } from "./demo";
import { fetchLocal } from "./local";

export type Statuses = Partial<Record<ProviderId, GangStatus>>;

export interface FleetUpdate {
  units: Unit[];
  statuses: Statuses;
  /** The producer's own parked window, when it has one */
  parkedMinutes?: number;
  /** Stopped units the source knows about, including the ones it did not send */
  stoppedTotal?: number;
  /** Families answering vs configured, for the status badge */
  families?: { ok: number; configured: number };
}

export interface SourceQuery { retired: boolean; parkedMinutes: number }

/** Where the city's units come from. main.ts only talks to this, so a data layer can be swapped without touching the game. */
export interface FleetSource {
  kind: "demo" | "live";
  /** Emit units now and whenever they change. */
  start(push: (update: FleetUpdate) => void): void;
  /** The person changed a setting that alters what the source should send. */
  refresh(query: SourceQuery): void;
  stop(): void;
}

function statusesFrom(s: FleetSnapshot): Statuses {
  const out: Statuses = {};
  for (const p of s.providers) out[p.id] = p.state === "not-configured" ? "dormant" : p.state === "ok" || p.state === "loading" ? "active" : "error";
  return out;
}

export function updateFromSnapshot(s: FleetSnapshot): FleetUpdate {
  return {
    units: s.units, statuses: statusesFrom(s), parkedMinutes: s.parkedMinutes,
    stoppedTotal: s.providers.reduce((n, p) => n + p.stopped, 0),
    families: { ok: s.providers.filter((p) => p.state === "ok").length, configured: s.providers.filter((p) => p.configured).length },
  };
}

export interface DemoOptions { seed?: number; scale?: number; churn?: boolean; shutdowns?: boolean; shutdownSeconds?: number }

export function createDemoSource(opts: DemoOptions = {}): FleetSource {
  const timers: number[] = [];
  return {
    kind: "demo",
    start(push) {
      const demo = new DemoFleet(opts.seed ?? 1931, opts.scale ?? 1);
      const emit = (units: Unit[]) => push({ units, statuses: {} });
      emit(demo.snapshot());
      if (opts.churn === false) return;
      timers.push(window.setInterval(() => emit(demo.tick()), 3500));
      if (opts.shutdowns !== false) timers.push(window.setInterval(() => emit(demo.shutdown()), (opts.shutdownSeconds ?? 20) * 1000));
    },
    refresh() {},
    stop() { for (const t of timers.splice(0)) clearInterval(t); },
  };
}

/** Units from the local server (npx github:goums/sandbox-mafia). `probe` answers null when there is none, as on GitHub Pages. */
export async function probeLocalSource(query: SourceQuery, pollSeconds = 5): Promise<{ source: FleetSource; first: FleetUpdate } | null> {
  const first = await fetchLocal(false, query.parkedMinutes);
  if (!first) return null;
  let timer: number | undefined, last = query, push: ((u: FleetUpdate) => void) | undefined;
  const poll = async () => {
    const s = await fetchLocal(last.retired, last.parkedMinutes);
    if (s && push) push(updateFromSnapshot(s));
  };
  const source: FleetSource = {
    kind: "live",
    start(p) { push = p; p(updateFromSnapshot(first)); timer = window.setInterval(() => void poll(), pollSeconds * 1000); },
    refresh(q) { last = q; void poll(); },
    stop() { clearInterval(timer); },
  };
  return { source, first: updateFromSnapshot(first) };
}
