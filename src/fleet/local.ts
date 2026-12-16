import type { FleetSnapshot } from "../types";

/** The local server (npx github:goums/sandbox-mafia) serves /api/fleet next to the page; on GitHub Pages there is none. */
export async function fetchLocal(stopped: boolean, recentMinutes?: number, signal?: AbortSignal): Promise<FleetSnapshot | null> {
  try {
    const q = new URLSearchParams(); if (stopped) q.set("stopped", "1"); if (recentMinutes) q.set("recent", String(recentMinutes));
    const res = await fetch(`./api/fleet${q.size ? `?${q}` : ""}`, { cache: "no-store", signal });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "";
    if (!type.includes("json")) return null;
    const body = (await res.json()) as FleetSnapshot;
    return body && body.simbox === 1 && Array.isArray(body.units) ? body : null;
  } catch { return null; }
}

export async function refreshLocal(stopped: boolean, recentMinutes?: number): Promise<FleetSnapshot | null> {
  try {
    const q = new URLSearchParams(); if (stopped) q.set("stopped", "1"); if (recentMinutes) q.set("recent", String(recentMinutes));
    const res = await fetch(`./api/refresh${q.size ? `?${q}` : ""}`, { method: "POST", cache: "no-store" });
    return res.ok ? ((await res.json()) as FleetSnapshot) : null;
  } catch { return null; }
}
