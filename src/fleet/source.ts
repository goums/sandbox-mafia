import type { GangStatus } from "../contracts";
import type { FeedProviderStatus, ProviderId, Unit } from "../types";
import { DemoFleet } from "./demo";
import { parseFeed, readFeed, type ParsedFeed } from "./feed";
import type { FeedRef } from "./feeds";

export type Statuses = Partial<Record<ProviderId, GangStatus>>;

export interface FeedStatus {
  ref: FeedRef;
  state: "loading" | "ok" | "error";
  error?: string;
  units: number;
  /** When the feed last answered with a good document (ms) */
  at?: number;
  /** The feed's last good snapshot (kept while it errors) */
  data?: ParsedFeed;
}

/** What the city shows for one view of the feeds. */
export interface FleetUpdate {
  units: Unit[];
  statuses: Statuses;
  /** The longest "recent" window any feed publishes: stopped units older than that are not in the feeds at all */
  recentMinutes?: number;
  /** Stopped units the feeds sent */
  stoppedTotal: number;
  /** Families answering vs configured, for the status badge */
  families: { ok: number; configured: number };
  feeds: FeedStatus[];
}

const GANG_OF: Record<FeedProviderStatus, GangStatus | undefined> = { ok: "active", disabled: "dormant", auth: "error", error: "error" };

/**
 * One view of the feeds: `view` is a feed id, or "all" to merge them. When several feeds are merged the safehouses are prefixed with the feed's short name,
 * so two feeds that both have a "production" zone get two districts instead of one (decided by how many feeds are configured, not by which have answered, so the city does not reshuffle when a late feed comes online).
 */
export function mergeFeeds(feeds: FeedStatus[], view = "all"): FleetUpdate {
  const picked = feeds.filter((f) => f.data && (view === "all" || f.ref.id === view));
  const prefix = view === "all" && feeds.length > 1;
  const units: Unit[] = [];
  const by = new Map<ProviderId, FeedProviderStatus[]>();
  let recent = 0, stoppedTotal = 0;
  for (const f of picked) {
    const d = f.data!;
    for (const u of d.units) units.push(prefix && u.project ? { ...u, project: `${f.ref.short} · ${u.project}`.slice(0, 40) } : u);
    recent = Math.max(recent, d.recentMinutes);
    for (const p of d.providers) { by.set(p.id, [...(by.get(p.id) ?? []), p.status]); stoppedTotal += p.recent; }
  }
  const statuses: Statuses = {};
  let ok = 0, configured = 0;
  for (const [id, list] of by) {
    const best: FeedProviderStatus = list.includes("ok") ? "ok" : list.includes("auth") ? "auth" : list.includes("error") ? "error" : "disabled";
    statuses[id] = GANG_OF[best];
    if (best !== "disabled") configured++;
    if (best === "ok") ok++;
  }
  return { units, statuses, recentMinutes: recent || undefined, stoppedTotal, families: { ok, configured }, feeds };
}

/** Where the city's units come from. main.ts only talks to this, so a data layer can be swapped without touching the game. */
export interface FleetSource {
  start(push: (feeds: FeedStatus[]) => void): void;
  /** Replace the set of feeds being polled (a feed that stays keeps its last good snapshot and its timer). */
  setFeeds(feeds: FeedRef[]): void;
  stop(): void;
}

export interface DemoOptions { seed?: number; scale?: number; churn?: boolean; shutdowns?: boolean; shutdownSeconds?: number }

export type FeedLoader = (ref: FeedRef, signal: AbortSignal) => Promise<ParsedFeed>;

/** Real feeds: a plain GET (the browser's HTTP cache revalidates with the ETag), no credentials, no referrer. */
export const fetchFeed: FeedLoader = async (ref, signal) => {
  const res = await fetch(ref.url, { signal, credentials: "omit", referrerPolicy: "no-referrer", redirect: "error", headers: { accept: "application/json" } });
  return readFeed(res, ref.id);
};

/** The built-in demo feed: an in-memory fake producer that publishes real v1 documents, so it goes through the same parser as a live feed. */
export function demoLoader(opts: DemoOptions = {}): FeedLoader {
  const demo = new DemoFleet(opts.seed ?? 1931, opts.scale ?? 1);
  const every = Math.max(1, Math.round((opts.shutdownSeconds ?? 20) / 3.5));
  let calls = 0;
  return async (ref) => {
    calls++;
    const doc = calls === 1 || opts.churn === false ? demo.document() : opts.shutdowns !== false && calls % every === 0 ? demo.shutdown() : demo.tick();
    return parseFeed(doc, ref.id);
  };
}

const MIN_INTERVAL = 10, MAX_BACKOFF = 300, STALE_AFTER_MS = 10 * 60_000, TIMEOUT_MS = 15_000;
interface Slot { ref: FeedRef; status: FeedStatus; last?: ParsedFeed; timer?: number; abort?: AbortController; failures: number }

export function createFeedSource(loaders: { demo?: FeedLoader } = {}): FleetSource {
  const load = (ref: FeedRef): FeedLoader => (ref.origin === "demo" ? loaders.demo ?? (async () => { throw new Error("no demo feed"); }) : fetchFeed);
  const slots = new Map<string, Slot>();
  let push: ((feeds: FeedStatus[]) => void) | undefined, stopped = false;

  const emit = () => { if (!stopped) push?.([...slots.values()].map((s) => ({ ...s.status }))); };

  const poll = async (slot: Slot) => {
    slot.abort?.abort();
    const abort = slot.abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), TIMEOUT_MS);
    try {
      const parsed = await load(slot.ref)(slot.ref, abort.signal);
      if (slots.get(slot.ref.id) !== slot) return;
      slot.last = parsed; slot.failures = 0;
      slot.status = { ref: slot.ref, state: "ok", units: parsed.units.length, at: Date.now(), data: parsed };
    } catch (e) {
      if (slots.get(slot.ref.id) !== slot) return;
      slot.failures++;
      const stale = slot.status.at !== undefined && Date.now() - slot.status.at > STALE_AFTER_MS;
      if (stale) slot.last = undefined;
      slot.status = { ref: slot.ref, state: "error", error: e instanceof Error && e.name !== "AbortError" ? e.message : "no answer", units: slot.last?.units.length ?? 0, at: slot.status.at, data: slot.last };
    } finally { clearTimeout(timeout); }
    if (stopped || slots.get(slot.ref.id) !== slot) return;
    emit();
    const interval = slot.ref.pollSeconds ?? Math.max(MIN_INTERVAL, slot.last?.intervalSeconds ?? 30);
    const wait = slot.failures ? Math.min(MAX_BACKOFF, 15 * 2 ** (slot.failures - 1)) : interval;
    slot.timer = window.setTimeout(() => void poll(slot), wait * 1000 * (1 + Math.random() * 0.1));
  };

  return {
    start(p) { push = p; stopped = false; },
    setFeeds(refs) {
      for (const [id, slot] of slots) if (!refs.some((r) => r.id === id)) { clearTimeout(slot.timer); slot.abort?.abort(); slots.delete(id); }
      for (const ref of refs) {
        if (slots.has(ref.id)) continue;
        const slot: Slot = { ref, status: { ref, state: "loading", units: 0 }, failures: 0 };
        slots.set(ref.id, slot);
        void poll(slot);
      }
      emit();
    },
    stop() { stopped = true; for (const s of slots.values()) { clearTimeout(s.timer); s.abort?.abort(); } slots.clear(); },
  };
}

