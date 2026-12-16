import type { Unit } from "./types";

export const DEFAULT_PARKED_MINUTES = 30;
/** The last stretch of the parked window over which a parked unit fades out. */
export const PARKED_FADE_MS = 60_000;

export type ParkedKind = "parked" | "retired";
export interface ParkedInfo { kind: ParkedKind; /** ms since it stopped, when known */ ageMs?: number; /** 1 fully visible .. 0 gone; only parked units fade */ alpha: number; /** ms left before the parked window ends */ leftMs?: number }

/**
 * Classifies a stopped unit. "parked": stopped within the window (stoppedAt known): shown dimmed with a PARKED tag, fading out over the last minute.
 * "retired": stopped, older than the window or of unknown age: only shown when the user reveals retired units. Non-stopped units return null.
 * Pure: pass `now`.
 */
export function parkedInfo(u: Unit, minutes: number, now: number): ParkedInfo | null {
  if (u.state !== "stopped") return null;
  const t = u.stoppedAt ? Date.parse(u.stoppedAt) : NaN;
  if (!Number.isFinite(t)) return { kind: "retired", alpha: 1 };
  const ageMs = Math.max(0, now - t), windowMs = minutes * 60_000;
  if (ageMs >= windowMs) return { kind: "retired", ageMs, alpha: 1 };
  const leftMs = windowMs - ageMs;
  return { kind: "parked", ageMs, leftMs, alpha: Math.min(1, Math.max(0, leftMs / Math.min(PARKED_FADE_MS, windowMs))) };
}

/** Which units the city shows: everything not stopped, parked units inside the window, and (when asked) all retired ones. */
export function visibleUnits(units: Unit[], minutes: number, now: number, showRetired: boolean): Unit[] {
  return units.filter((u) => {
    const p = parkedInfo(u, minutes, now);
    return !p || p.kind === "parked" || showRetired;
  });
}
