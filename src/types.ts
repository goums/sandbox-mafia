/** The 15 ci-router providers, in the feed's canonical order. Each one is a gang. */
const PROVIDERS = [
  "boat", "munito", "briq", "instabox", "luxor", "agents37", "runcloud",
  "lizard", "celesto", "superserve", "orble", "depot", "styne", "avrea", "archil",
] as const;
export type ProviderId = (typeof PROVIDERS)[number];
export const GANG_IDS: ProviderId[] = [...PROVIDERS];

export const UNIT_STATES = ["running", "deploying", "sleeping", "stopping", "stopped", "error"] as const;
export type UnitState = (typeof UNIT_STATES)[number];

/** Which kind of provider field produced a unit's zone (feed `k`). */
export const ZONE_KINDS = ["none", "project", "repo", "env", "run", "stack", "template", "fleet", "workspace", "org", "prefix", "other"] as const;
export type ZoneKind = (typeof ZONE_KINDS)[number];

/**
 * A sandbox as a feed describes it: anonymous. `id` is opaque, `name` is a short label made from it, `project` is the feed's zone label (the safehouse).
 * `stoppedAt` (ISO) is when it stopped; it drives the "parked" window.
 */
export interface Unit {
  id: string;
  provider: ProviderId;
  name: string;
  state: UnitState;
  /** 0 = unknown in the feed; the game treats it as a small ride */
  vcpu: number;
  memGb: number;
  project?: string;
  projectSource?: ZoneKind;
  createdAt?: string;
  stoppedAt?: string;
  /** Id of the feed this unit came from */
  feed?: string;
}

export type FeedProviderStatus = "ok" | "auth" | "error" | "disabled";
