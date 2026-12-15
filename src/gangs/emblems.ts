import type { ProviderId } from "../types";
import { GANG_BASE } from "./defs";

/**
 * Original emblem for each gang as an SVG string (viewBox 0 0 64 64, uses the gang's colours explicitly, transparent background).
 * Owned by the gangs work area: replace with the full set of 13 hand-built emblems.
 */
export function emblemSvg(id: ProviderId): string {
  const p = GANG_BASE[id].palette;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="${p.dark}" stroke="${p.primary}" stroke-width="4"/><text x="32" y="40" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="22" fill="${p.neon}">${GANG_BASE[id].tag.slice(0, 2)}</text></svg>`;
}
