export type FeedOrigin = "demo" | "seed" | "user" | "param" | "local";

export interface FeedRef { id: string; label: string; url: string; origin: FeedOrigin; /** Poll faster than the feed's own interval (the built-in demo only) */ pollSeconds?: number }

export const DEMO_FEED: FeedRef = { id: "demo", label: "Demo feed", url: "demo:", origin: "demo", pollSeconds: 3.5 };
export const LOCAL_PRODUCER_URL = "http://127.0.0.1:8787/feed.json";
export const MAX_USER_FEEDS = 8;
const STORE_KEY = "mafia-feeds";

const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const isLoopback = (host: string) => host === "localhost" || host === "127.0.0.1" || host === "[::1]";

/** A feed is public by design, so it must be https. Plain http is only for a producer running on this machine. */
export function normalizeFeedUrl(input: string): { url: string } | { error: string } {
  const text = input.trim();
  if (!text || text.length > 2048) return { error: "Enter a feed URL." };
  let u: URL;
  try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`); } catch { return { error: "That is not a URL." }; }
  if (u.username || u.password) return { error: "Feed URLs cannot carry credentials." };
  if (u.protocol === "http:" ? !isLoopback(u.hostname) : u.protocol !== "https:") return { error: "Use https (http only for 127.0.0.1 or localhost)." };
  u.hash = "";
  if (u.pathname === "/" || u.pathname === "") u.pathname = "/feed.json";
  return { url: u.toString() };
}

export function feedRef(url: string, origin: FeedOrigin): FeedRef {
  const u = new URL(url);
  return { id: `${origin}-${hash(url)}`, label: u.host, url, origin };
}

/** Feeds baked in at build time: VITE_MAFIA_FEEDS="https://a.example/feed.json,https://b.example/feed.json". */
export function seedFeeds(raw: string | undefined = import.meta.env?.VITE_MAFIA_FEEDS as string | undefined): FeedRef[] {
  return (raw ?? "").split(",").map((x) => normalizeFeedUrl(x)).flatMap((r) => ("url" in r ? [feedRef(r.url, "seed")] : []));
}

export function loadUserFeeds(storage: Pick<Storage, "getItem"> = localStorage): FeedRef[] {
  try {
    const list = JSON.parse(storage.getItem(STORE_KEY) ?? "[]") as unknown;
    if (!Array.isArray(list)) return [];
    return list.slice(0, MAX_USER_FEEDS).flatMap((x) => { const r = typeof x === "string" ? normalizeFeedUrl(x) : { error: "" }; return "url" in r ? [feedRef(r.url, "user")] : []; });
  } catch { return []; }
}

export function saveUserFeeds(feeds: FeedRef[], storage: Pick<Storage, "setItem"> = localStorage) {
  storage.setItem(STORE_KEY, JSON.stringify(feeds.filter((f) => f.origin === "user").map((f) => f.url)));
}

/** `?feed=URL` (repeatable) adds feeds for this visit only. */
export function paramFeeds(params: URLSearchParams): FeedRef[] {
  return params.getAll("feed").slice(0, MAX_USER_FEEDS).flatMap((x) => { const r = normalizeFeedUrl(x); return "url" in r ? [feedRef(r.url, "param")] : []; });
}

export function dedupeFeeds(feeds: FeedRef[]): FeedRef[] {
  const seen = new Set<string>();
  return feeds.filter((f) => !seen.has(f.url) && seen.add(f.url));
}
