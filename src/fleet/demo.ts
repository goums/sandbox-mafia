import { GANG_IDS, type ProviderId, type Unit, type UnitState } from "../types";

const PROJECTS = ["api-gateway", "web-frontend", "ml-training", "data-pipeline", "mobile-app", "docs-site", "nightly-ci", "billing-core", "search-index", "auth-service"];
const COMMANDS = ["npm test", "pnpm build", "pytest -x", "cargo build --release", "docker compose up", "python train.py --epochs 40", "bun run dev", "go test ./...", "terraform plan", "vite build", "playwright test", "make -j8", "uv run migrate", "node worker.js"];
const REGIONS = ["us-east", "us-west", "eu-west", "eu-central", "ap-south", "ap-northeast"];
const SIZES: Array<[number, number]> = [[1, 2], [1, 2], [2, 4], [2, 4], [2, 8], [4, 8], [4, 16], [8, 16], [8, 32], [16, 64], [32, 128]];
/** How many units each fake gang starts with, so the scoreboard has a clear boss and a few small fry. */
const GANG_SIZE: Record<ProviderId, number> = {
  munito: 34, runcloud: 26, briq: 22, orble: 19, lizard: 17, depot: 15, boat: 13, luxor: 12, celesto: 10, agents37: 8, instabox: 7, superserve: 5, styne: 3,
};

const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** Fake fleet for demo mode: 13 gangs, ~230 units, a few stopped, and churn so cars arrive, units fall asleep and the cops bust someone. */
export class DemoFleet {
  private units = new Map<string, Unit>();
  private r: () => number;
  private counter = 0;
  /** The first few stopped units of a fresh demo stopped minutes ago, so parked cars are visible at once. */
  private recentStops = 7;
  constructor(seed = 1931, scale = 1) {
    this.r = rng(seed);
    for (const p of GANG_IDS) for (let i = 0, n = Math.round(GANG_SIZE[p] * scale); i < n; i++) this.spawn(p, true);
  }
  private pick<T>(a: T[]) { return a[Math.floor(this.r() * a.length)]; }
  private spawn(provider: ProviderId, initial = false): Unit {
    const r = this.r;
    const [vcpu, memGb] = this.pick(SIZES);
    const project = r() < 0.14 ? undefined : PROJECTS[Math.floor(Math.pow(r(), 1.5) * (4 + (provider.length % 5) + 1))];
    const roll = r();
    const state: UnitState = initial ? (roll < 0.12 ? "stopped" : roll < 0.62 ? "running" : roll < 0.8 ? "sleeping" : roll < 0.9 ? "deploying" : "error") : "deploying";
    const idn = (++this.counter).toString(36).padStart(3, "0");
    const providerId = `${provider.slice(0, 3)}_${Math.floor(r() * 1e6).toString(36)}${idn}`;
    const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
    const u: Unit = {
      id: `${provider}:${providerId}`, provider, providerId,
      name: project ? `${project}-${this.pick(["worker", "build", "dev", "preview", "agent", "runner"])}-${idn}` : `sbx-${idn}`,
      state, rawState: state, vcpu, memGb, diskGb: memGb * 8, region: this.pick(REGIONS),
      createdAt: new Date(Date.now() - Math.floor(r() * 36 * 3600e3)).toISOString(),
      command: state === "running" && r() < 0.75 ? this.pick(COMMANDS) : undefined,
      stoppedAt: state === "stopped" ? ago(this.recentStops-- > 0 ? 1.5 + r() * 24 : 40 + r() * 600) : undefined,
      project, projectSource: project ? "label:project" : undefined,
      metadata: project ? { project, owner: this.pick(["ana", "kofi", "li", "sam", "noor"]), ref: this.pick(["main", "feat/heist", "fix/leak", "release"]) } : { note: "no labels" },
    };
    this.units.set(u.id, u);
    return u;
  }
  /** A running unit gets shut down right now (demo mode triggers one every ~20 s so the shootout can be seen without real shutdowns). */
  shutdown(): Unit[] {
    const running = [...this.units.values()].filter((u) => u.state === "running" || u.state === "sleeping");
    if (running.length) { const u = this.pick(running); u.state = "stopped"; u.rawState = "stopped"; u.command = undefined; u.stoppedAt = new Date().toISOString(); }
    return this.snapshot();
  }
  snapshot(): Unit[] { return [...this.units.values()].map((u) => ({ ...u, metadata: { ...u.metadata } })); }
  /** One random event per call. Pass `now` to keep tests deterministic about elapsed time (unused for state). */
  tick(): Unit[] {
    const all = [...this.units.values()];
    const roll = this.r();
    if (roll < 0.2 || all.length < 120) this.spawn(this.pick(GANG_IDS));
    else if (roll < 0.3) { const u = this.pick(all); this.units.delete(u.id); }
    else {
      const u = this.pick(all);
      const to = (state: UnitState, command?: string) => { u.state = state; u.rawState = state; u.command = command; u.stoppedAt = state === "stopped" ? new Date().toISOString() : undefined; };
      if (u.state === "deploying") to("running", this.pick(COMMANDS));
      else if (u.state === "running") { if (this.r() < 0.4) to("sleeping"); else if (this.r() < 0.06) to("error"); else u.command = this.pick(COMMANDS); }
      else if (u.state === "sleeping") to("running", this.pick(COMMANDS));
      else if (u.state === "error") to("stopped");
      else if (u.state === "stopped" && this.r() < 0.3 && !(Date.now() - Date.parse(u.stoppedAt ?? "") < 35 * 60_000)) this.units.delete(u.id);
    }
    return this.snapshot();
  }
}
