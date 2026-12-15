import type { Unit, UnitState } from "../types";
import type { VoiceMood } from "../gangs/voices";

export const STATE_LABEL: Record<UnitState, string> = {
  running: "Out on the job", deploying: "Pulling up", sleeping: "Lying low", stopping: "Winding down", stopped: "Retired", error: "Busted",
};

export function moodOf(state: UnitState): VoiceMood {
  return state === "running" ? "working" : state === "deploying" ? "deploying" : state === "sleeping" ? "sleeping" : state === "error" ? "busted" : state === "stopped" ? "retired" : "ready";
}

/** vCPU/RAM -> the ride (matches the vehicle classes of the units renderer). */
export function rideOf(u: Unit): { tier: number; name: string } {
  const v = u.vcpu ?? 2, m = u.memGb ?? v * 2;
  const s = Math.max(v, m / 4);
  if (s <= 1) return { tier: 0, name: "Scooter" };
  if (s <= 2) return { tier: 1, name: "Sedan" };
  if (s <= 4) return { tier: 2, name: "Muscle car" };
  if (s <= 8) return { tier: 3, name: "Van" };
  if (s <= 16) return { tier: 4, name: "Limo" };
  return { tier: 5, name: "Armoured truck" };
}

/** Heat (wanted stars) from the unit's size: bigger hitters draw more attention. */
export const heatOf = (u: Unit) => Math.min(5, rideOf(u).tier + (u.state === "error" ? 1 : 0)) || 1;

export function sinceOf(iso?: string, now = Date.now()): string {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return "unknown";
  const s = Math.max(0, (now - t) / 1000);
  if (s < 90) return `${Math.round(s)}s`;
  if (s < 5400) return `${Math.round(s / 60)} min`;
  if (s < 172800) return `${(s / 3600).toFixed(1)} h`;
  return `${Math.round(s / 86400)} d`;
}
