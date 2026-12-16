import { GANG_IDS, type ProviderId, type Unit } from "./types";

/** A fleet is whatever the data layer returns: at least the units. */
export interface Fleet { units: Unit[] }

export interface GangScore {
  gang: ProviderId;
  rank: number;
  /** Units in the "running" state (out on the job) */
  running: number;
  sleeping: number;
  deploying: number;
  error: number;
  stopped: number;
  /** All units counted, any state */
  total: number;
  /** vCPU of running units (units without a known size count as 1) */
  vcpu: number;
  /** RAM in GB of running units (unknown counts as 0) */
  memGb: number;
}

export type ScoreBy = "units" | "vcpu";

export const unitVcpu = (u: Unit) => (u.vcpu && u.vcpu > 0 ? u.vcpu : 1);

/**
 * "Biggest gang" ranking. Pure: no DOM, no clock, no I/O, so a public leaderboard can later call it on any fleet it is allowed to see.
 * Every gang appears, even with 0 units. Ranked by running units then running vCPU (by "units", the default) or the other way round (by "vcpu");
 * ties fall back to total units and then the gang's position in GANG_IDS, so the order is fully deterministic (ranks are always 1..13).
 */
export function computeGangScores(fleet: Fleet | Unit[], by: ScoreBy = "units"): GangScore[] {
  const units = Array.isArray(fleet) ? fleet : fleet.units;
  const rows = new Map<ProviderId, GangScore>(GANG_IDS.map((gang) => [gang, { gang, rank: 0, running: 0, sleeping: 0, deploying: 0, error: 0, stopped: 0, total: 0, vcpu: 0, memGb: 0 }]));
  for (const u of units) {
    const row = rows.get(u.provider);
    if (!row) continue;
    row.total++;
    if (u.state === "running") { row.running++; row.vcpu += unitVcpu(u); row.memGb += u.memGb ?? 0; }
    else if (u.state === "sleeping") row.sleeping++;
    else if (u.state === "deploying") row.deploying++;
    else if (u.state === "error") row.error++;
    else row.stopped++;
  }
  const order = (a: GangScore, b: GangScore) => {
    const primary = by === "units" ? b.running - a.running || b.vcpu - a.vcpu : b.vcpu - a.vcpu || b.running - a.running;
    return primary || b.total - a.total || GANG_IDS.indexOf(a.gang) - GANG_IDS.indexOf(b.gang);
  };
  const sorted = [...rows.values()].sort(order);
  sorted.forEach((row, i) => { row.rank = i + 1; });
  return sorted;
}
