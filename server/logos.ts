import { LOGO_SOURCES } from "../src/gangs/logoSources";

const MAX_BYTES = 1_200_000;
const TTL_MS = 24 * 3600_000;
const MISS_MS = 5 * 60_000;
const ACCEPT = /^(image\/|application\/octet-stream)/i;

interface Entry { body: Buffer; type: string; at: number }
const cache = new Map<string, Entry>();
const misses = new Map<string, number>();

/**
 * Fetches a provider's logo from the provider's own domain, server-side, so the browser can use it same-origin (WebGL textures need that; the providers send no CORS headers).
 * Only the fixed URLs in LOGO_SOURCES are ever requested (no user-supplied URL, so no SSRF), no credentials are sent, results are cached for a day.
 */
export async function fetchLogo(id: string, fetcher: typeof fetch = fetch): Promise<Entry | null> {
  const source = (LOGO_SOURCES as Record<string, (typeof LOGO_SOURCES)[keyof typeof LOGO_SOURCES] | undefined>)[id];
  if (!source || source.vendored) return null;
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < TTL_MS) return hit;
  const missAt = misses.get(id);
  if (missAt && Date.now() - missAt < MISS_MS) return null;
  for (const url of source.urls) {
    try {
      const res = await fetcher(url, { redirect: "follow", signal: AbortSignal.timeout(8000), headers: { "user-agent": "sandbox-mafia-local-logo-proxy (+https://github.com/goums/sandbox-mafia)", accept: "image/svg+xml,image/*;q=0.9" } });
      if (!res.ok) continue;
      const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
      if (!ACCEPT.test(type) && !/svg|icon/.test(type)) continue;
      const body = Buffer.from(await res.arrayBuffer());
      if (!body.length || body.length > MAX_BYTES) continue;
      const entry = { body, type: type === "application/octet-stream" ? (url.endsWith(".svg") ? "image/svg+xml" : "image/png") : type, at: Date.now() };
      cache.set(id, entry);
      return entry;
    } catch { /* try the next candidate */ }
  }
  misses.set(id, Date.now());
  return null;
}

export function clearLogoCache() { cache.clear(); misses.clear(); }
