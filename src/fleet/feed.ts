import { GANG_IDS, UNIT_STATES, ZONE_KINDS, type FeedProviderStatus, type ProviderId, type Unit, type ZoneKind } from "../types";

export const FEED_FORMAT = "sandbox-activity-feed/v1";
export const FEED_STATUSES: FeedProviderStatus[] = ["ok", "auth", "error", "disabled"];
export const MAX_FEED_UNITS = 50_000;
export const MAX_FEED_BYTES = 16 * 1024 * 1024;

export interface FeedProviderInfo { id: ProviderId; status: FeedProviderStatus; live: number; recent: number; at: number }

/** One validated feed document, already turned into units. Unit ids are the feed's opaque ids prefixed with the provider. */
export interface ParsedFeed {
  generatedAt: number;
  intervalSeconds: number;
  recentMinutes: number;
  providers: FeedProviderInfo[];
  units: Unit[];
}

export class FeedError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const int = (v: unknown, min: number, max: number, what: string): number => {
  if (typeof v !== "number" || !Number.isInteger(v) || v < min || v > max) throw new FeedError(`bad ${what}`);
  return v;
};
const num = (v: unknown, min: number, max: number, what: string): number => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) throw new FeedError(`bad ${what}`);
  return v;
};
const minuteIso = (m: number) => new Date(m * 60_000).toISOString();

/** Zone labels are untrusted text: keep printable ASCII, 32 characters at most (they are only ever rendered as text). */
export function cleanLabel(raw: unknown): string {
  return String(raw).replace(/[^\x20-\x7e]/g, "").trim().slice(0, 32) || "unassigned";
}

/**
 * Validates a document against sandbox-activity-feed/v1 (columnar arrays, enums, ranges) and turns it into units.
 * Anything off throws a FeedError, and the caller keeps the previous good snapshot. `tag` keeps the ids of different feeds apart.
 */
export function parseFeed(raw: unknown, tag: string): ParsedFeed {
  if (!isObj(raw)) throw new FeedError("not a feed document");
  if (raw.format !== FEED_FORMAT) throw new FeedError("not a sandbox-activity-feed/v1 document");
  const generatedAt = typeof raw.generatedAt === "string" ? Date.parse(raw.generatedAt) : NaN;
  if (!Number.isFinite(generatedAt)) throw new FeedError("bad generatedAt");
  const intervalSeconds = int(raw.intervalSeconds, 1, 86_400, "intervalSeconds");
  const recentMinutes = int(raw.recentMinutes, 0, 1440, "recentMinutes");

  if (!Array.isArray(raw.providers) || raw.providers.length > GANG_IDS.length) throw new FeedError("bad providers");
  const providers = raw.providers.map((p): FeedProviderInfo => {
    if (!isObj(p) || typeof p.id !== "string" || !(GANG_IDS as string[]).includes(p.id)) throw new FeedError("bad provider id");
    if (typeof p.status !== "string" || !(FEED_STATUSES as string[]).includes(p.status)) throw new FeedError("bad provider status");
    return { id: p.id as ProviderId, status: p.status as FeedProviderStatus, live: int(p.live, 0, MAX_FEED_UNITS, "live"), recent: int(p.recent, 0, MAX_FEED_UNITS, "recent"), at: int(p.at, 0, 1e9, "at") };
  });

  if (!Array.isArray(raw.zones) || raw.zones.length > 100_000 || raw.zones.some((z) => typeof z !== "string")) throw new FeedError("bad zones");
  const zones = (raw.zones as string[]).map(cleanLabel);

  const u = raw.units;
  if (!isObj(u)) throw new FeedError("bad units");
  const n = int(u.n, 0, MAX_FEED_UNITS, "n");
  const col = (k: string): unknown[] => {
    const a = u[k];
    if (!Array.isArray(a) || a.length !== n) throw new FeedError(`units.${k} must have ${n} entries`);
    return a;
  };
  const [id, p, s, c, m, z, k, a, e] = ["id", "p", "s", "c", "m", "z", "k", "a", "e"].map(col);
  const units: Unit[] = [];
  for (let i = 0; i < n; i++) {
    const rawId = id[i];
    if (typeof rawId !== "string" || !/^[A-Za-z0-9_-]{1,32}$/.test(rawId)) throw new FeedError("bad unit id");
    const provider = providers[int(p[i], 0, providers.length - 1, "unit provider")]?.id;
    if (!provider) throw new FeedError("bad unit provider");
    const state = UNIT_STATES[int(s[i], 0, UNIT_STATES.length - 1, "unit state")];
    const zone = zones[int(z[i], 0, zones.length - 1, "unit zone")];
    const kind: ZoneKind = ZONE_KINDS[int(k[i], 0, ZONE_KINDS.length - 1, "unit zone kind")];
    const started = int(a[i], 0, 1e9, "unit started"), stopped = int(e[i], 0, 1e9, "unit stopped");
    units.push({
      id: `${provider}:${tag}.${rawId}`, provider, feed: tag, name: `sbx-${rawId.slice(0, 5)}`, state,
      vcpu: int(c[i], 0, 100_000, "unit vcpu"), memGb: num(m[i], 0, 1e6, "unit memory"),
      project: zone === "unassigned" ? undefined : zone, projectSource: zone === "unassigned" ? undefined : kind,
      createdAt: started ? minuteIso(started) : undefined,
      stoppedAt: stopped && (state === "stopped" || state === "stopping") ? minuteIso(stopped) : undefined,
    });
  }
  return { generatedAt, intervalSeconds, recentMinutes, providers, units };
}

/** Reads a response body with a size cap, then parses and validates it. */
export async function readFeed(res: Response, tag: string): Promise<ParsedFeed> {
  if (!res.ok) throw new FeedError(res.status === 503 ? "feed not ready yet" : `HTTP ${res.status}`);
  const length = Number(res.headers.get("content-length"));
  if (Number.isFinite(length) && length > MAX_FEED_BYTES) throw new FeedError("feed too large");
  const text = await res.text();
  if (text.length > MAX_FEED_BYTES) throw new FeedError("feed too large");
  let doc: unknown;
  try { doc = JSON.parse(text); } catch { throw new FeedError("not JSON"); }
  return parseFeed(doc, tag);
}
