import type { ProviderId, Unit } from "../types";
import type { CityLayout, Harbor, Lot, Safehouse, StreetGraph, StreetNode, Turf, TurfId, UnitSlot, Vec2 } from "./types";
export * from "./types";

export const LOT = 16;
export const STREET = 6;
export const PITCH = LOT + STREET;
export const CELL_COLS = 6;
export const CELL_ROWS = 3;
export const LOT_COLS = CELL_COLS * 3;
export const LOT_ROWS = CELL_ROWS * 3;
/** Max parked units drawn per safehouse (3 per row, 4 rows; the last rows spill onto the street in front). */
export const MAX_PER_HOUSE = 12;
/** The freelancer yard is one big open lot: it draws up to this many units. */
export const MAX_FREELANCERS = 96;

/** Which turf lives in each grid cell (row-major, 6 x 3): 15 gangs, the plaza, the freelancers' no-man's-land and a park. Neighbours are chosen so similar brand colours rarely touch. */
export const CELL_MAP: TurfId[][] = [
  ["briq", "boat", "plaza", "luxor", "instabox", "avrea"],
  ["agents37", "celesto", "free", "park", "runcloud", "munito"],
  ["lizard", "styne", "depot", "orble", "superserve", "archil"],
];

/** Turf size tiers 0..4 by number of machines. Tier 0 is a small empty storefront (the HQ lot only). */
export const TIER_MIN_UNITS = [0, 1, 3, 8, 16];
/** Safehouse lots a tier owns (the HQ is extra). 0, 2, 4, 6 or 8. */
export const TIER_HOUSES = [0, 2, 4, 6, 8];
/** Lots (0..8, row-major in the 3x3 cell) in the order a turf claims them: a cross that grows to the full block. */
const LAND_ORDER = [7, 1, 3, 5, 6, 8, 0, 2];
/** Boat's harbour turf claims the waterfront row first and grows inland. Its HQ is the top-centre lot. */
const BOAT_ORDER = [0, 2, 4, 3, 5, 7, 6, 8];
const HQ_SLOT = 4, BOAT_HQ_SLOT = 1;
/** Boat berths: 5 per row, rows going north into the water. */
export const BERTH_COLS = 5;
export const BERTH_ROWS = 8;
export const MAX_BOATS = BERTH_COLS * BERTH_ROWS;
const BERTH_PITCH_X = 11, BERTH_PITCH_Z = 14, BERTH_FIRST_Z = 12;
const UNASSIGNED = "Unassigned";

const x0 = -(LOT_COLS * PITCH) / 2;
const z0 = -(LOT_ROWS * PITCH) / 2;
const lotCenterX = (col: number) => x0 + col * PITCH + PITCH / 2;
const lotCenterZ = (row: number) => z0 + row * PITCH + PITCH / 2;
const nodeX = (i: number) => x0 + i * PITCH;
const nodeZ = (j: number) => z0 + j * PITCH;

function buildStreets(): StreetGraph {
  const cols = LOT_COLS + 1, rows = LOT_ROWS + 1;
  const turfOfCell = (cx: number, cy: number): TurfId | undefined => (cx < 0 || cy < 0 || cx >= CELL_COLS || cy >= CELL_ROWS ? undefined : CELL_MAP[cy][cx]);
  const nodes: StreetNode[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const turfs = new Set<TurfId>();
    for (const di of [-1, 0]) for (const dj of [-1, 0]) {
      const t = turfOfCell(Math.floor((i + di) / 3), Math.floor((j + dj) / 3));
      if (t && (i + di) >= 0 && (j + dj) >= 0 && (i + di) < LOT_COLS && (j + dj) < LOT_ROWS) turfs.add(t);
    }
    nodes.push({ id: j * cols + i, i, j, x: nodeX(i), z: nodeZ(j), edges: [], turfs: [...turfs], border: i === 0 || j === 0 || i === cols - 1 || j === rows - 1 });
  }
  const at = (i: number, j: number) => nodes[j * cols + i];
  /** The streets inside the park are its lawn paths: cars use the ring of streets around it, never the grass. */
  const inPark = (i: number, j: number) => {
    const cx = Math.floor((i - 1) / 3), cy = Math.floor((j - 1) / 3);
    return CELL_MAP[cy]?.[cx] === "park" && i - cx * 3 >= 1 && i - cx * 3 <= 2 && j - cy * 3 >= 1 && j - cy * 3 <= 2;
  };
  for (const n of nodes) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const ni = n.i + di, nj = n.j + dj;
    if (ni >= 0 && nj >= 0 && ni < cols && nj < rows && !inPark(n.i, n.j) && !inPark(ni, nj)) n.edges.push(at(ni, nj).id);
  }
  const turfNodes = new Map<TurfId, StreetNode[]>();
  for (let cy = 0; cy < CELL_ROWS; cy++) for (let cx = 0; cx < CELL_COLS; cx++) {
    const list: StreetNode[] = [];
    for (let dj = 0; dj <= 3; dj++) for (let di = 0; di <= 3; di++) list.push(at(cx * 3 + di, cy * 3 + dj));
    turfNodes.set(CELL_MAP[cy][cx], list);
  }
  return {
    cols, rows, nodes,
    nodeAt: at,
    nodesOfTurf: (id) => turfNodes.get(id) ?? [],
    nearestBorderNode(p) {
      const i = Math.max(0, Math.min(cols - 1, Math.round((p.x - x0) / PITCH)));
      const j = Math.max(0, Math.min(rows - 1, Math.round((p.z - z0) / PITCH)));
      const toLeft = i, toRight = cols - 1 - i, toTop = j, toBottom = rows - 1 - j;
      const m = Math.min(toLeft, toRight, toTop, toBottom);
      if (m === toLeft) return at(0, j);
      if (m === toRight) return at(cols - 1, j);
      if (m === toTop) return at(i, 0);
      return at(i, rows - 1);
    },
    route(from, to) {
      const a = nodes[from], b = nodes[to];
      const lRoute = (horizontalFirst: boolean) => {
        const out: StreetNode[] = [a];
        let i = a.i, j = a.j;
        const stepI = () => { while (i !== b.i) { i += Math.sign(b.i - i); out.push(at(i, j)); } };
        const stepJ = () => { while (j !== b.j) { j += Math.sign(b.j - j); out.push(at(i, j)); } };
        if (horizontalFirst) { stepI(); stepJ(); } else { stepJ(); stepI(); }
        return out;
      };
      const clear = (r: StreetNode[]) => r.every((n) => !inPark(n.i, n.j));
      const first = (a.i + a.j) % 2 === 0;
      const preferred = lRoute(first);
      if (clear(preferred)) return preferred;
      const other = lRoute(!first);
      if (clear(other)) return other;
      const prev = new Map<number, number>([[a.id, -1]]);
      const queue = [a.id];
      for (let q = 0; q < queue.length && !prev.has(b.id); q++) for (const e of nodes[queue[q]].edges) if (!prev.has(e)) { prev.set(e, queue[q]); queue.push(e); }
      const path: StreetNode[] = [];
      for (let id = b.id; id !== -1 && prev.has(id); id = prev.get(id)!) path.unshift(nodes[id]);
      return path.length && path[0] === a ? path : preferred;
    },
  };
}

const STREETS = buildStreets();

export interface PlannerMemory {
  /** `${turf}:${project}` -> index in the turf's claim order */
  houseLot: Map<string, number>;
  /** house id -> (unit id -> slot index) */
  unitSlot: Map<string, Map<string, number>>;
  /** turf -> current size tier (grows at once, shrinks with hysteresis so the city does not flap) */
  tier: Map<TurfId, number>;
  /** Boat unit id -> berth index */
  berth: Map<string, number>;
}

export const newPlannerMemory = (): PlannerMemory => ({ houseLot: new Map(), unitSlot: new Map(), tier: new Map(), berth: new Map() });

/** The size tier a turf wants for a number of machines and projects. */
export function targetTier(units: number, projects: number): number {
  let t = 0;
  for (let i = 0; i < TIER_MIN_UNITS.length; i++) if (units >= TIER_MIN_UNITS[i]) t = i;
  while (t < TIER_HOUSES.length - 1 && TIER_HOUSES[t] < projects) t++;
  return t;
}

/** Grow immediately; shrink only when machines fall well below the current tier's threshold (or reach 0). */
export function settleTier(current: number | undefined, units: number, projects: number): number {
  const target = targetTier(units, projects);
  if (current === undefined || target > current) return target;
  if (target === current) return current;
  const need = Math.max(target, targetTier(0, projects));
  return units === 0 || units < Math.floor(TIER_MIN_UNITS[current] * 0.7) ? need : current;
}

/** Slot position inside a house: cars park side-on, 3 per row, rows moving south from the building front (z + 1.6) onto the street. */
export function apronSlot(lot: Lot, index: number): { x: number; z: number; heading: number } {
  const col = index % 3, row = Math.floor(index / 3);
  return { x: lot.x + (col - 1) * 5.0, z: lot.z + 3.4 + row * 2.6, heading: (row % 2 === 0 ? 1 : -1) * Math.PI / 2 };
}

/** Freelancer yard: an open field across the whole centre cell. */
function yardSlot(center: Vec2, index: number): { x: number; z: number; heading: number } {
  const cols = 12, col = index % cols, row = Math.floor(index / cols);
  const hash = Math.sin(index * 12.9898) * 43758.5453;
  const frac = hash - Math.floor(hash);
  return { x: center.x + (col - (cols - 1) / 2) * 4.7 + (frac - .5) * 1.2, z: center.z - 19 + row * 5.4, heading: (frac - .5) * 2.4 };
}

/** World position and heading of harbour berth `i`: 5 per row, rows going north from the shore; bow to the sea with a little deterministic yaw. */
export function berthPoint(centerX: number, i: number): { x: number; z: number; heading: number } {
  const col = i % BERTH_COLS, row = Math.floor(i / BERTH_COLS);
  const frac = (Math.sin(i * 78.233) * 43758.5453) % 1;
  return { x: centerX + (col - (BERTH_COLS - 1) / 2) * BERTH_PITCH_X, z: z0 - BERTH_FIRST_Z - row * BERTH_PITCH_Z, heading: Math.PI + (frac - 0.5) * 0.18 };
}

/**
 * Pure layout planner. Every provider always owns its turf (even with no units). Projects become safehouses in the gang's turf, first come first served;
 * the same memory keeps houses and parking slots stable while the fleet churns. Unassigned units live in the central no-man's-land.
 * `computeCityLayout(units)` with no memory is the pure one-shot form.
 */
export function computeCityLayout(units: Unit[], memory: PlannerMemory = newPlannerMemory()): CityLayout {
  const lots: Lot[] = [];
  const turfs: Turf[] = [];
  const houses: Safehouse[] = [];
  const slots = new Map<string, UnitSlot>();
  const houseOfUnit = new Map<string, Safehouse>();
  let placed = 0, overflow = 0;

  const byTurf = new Map<TurfId, Unit[]>();
  for (const u of units) {
    const t: TurfId = u.project?.trim() ? u.provider : "free";
    (byTurf.get(t) ?? byTurf.set(t, []).get(t)!).push(u);
  }
  const boatBerths: Array<{ unit: Unit; house: Safehouse }> = [];
  let boatTurf: Turf | undefined;

  for (let cy = 0; cy < CELL_ROWS; cy++) for (let cx = 0; cx < CELL_COLS; cx++) {
    const id = CELL_MAP[cy][cx];
    const isBoat = id === "boat";
    const hqSlot = isBoat ? BOAT_HQ_SLOT : HQ_SLOT;
    const turfLots: Lot[] = [];
    for (let k = 0; k < 9; k++) {
      const col = cx * 3 + (k % 3), row = cy * 3 + Math.floor(k / 3);
      const owned = id === "plaza" || id === "park" || id === "free" || k === hqSlot;
      turfLots.push({ id: `lot-${col}-${row}`, col, row, x: lotCenterX(col), z: lotCenterZ(row), w: LOT, d: LOT, turf: id, slot: k, owned, kind: id === "plaza" || id === "park" ? "plaza" : id === "free" ? "yard" : k === hqSlot ? "hq" : "filler" });
    }
    lots.push(...turfLots);
    const rect = { x0: nodeX(cx * 3), z0: nodeZ(cy * 3), x1: nodeX(cx * 3 + 3), z1: nodeZ(cy * 3 + 3) };
    const center = { x: (rect.x0 + rect.x1) / 2, z: (rect.z0 + rect.z1) / 2 };
    const turf: Turf = { id, cell: { cx, cy }, rect, center, lots: turfLots, houses: [], unitCount: 0, tier: 0, hq: turfLots[hqSlot] };
    turfs.push(turf);

    const own = byTurf.get(id) ?? [];
    turf.unitCount = own.length;
    if (id === "plaza" || id === "park") continue;

    if (id === "free") {
      const lot = turfLots[4];
      const house: Safehouse = { id: "house:free", gang: "free", project: UNASSIGNED, label: "No-man's-land", lot, facing: "south", door: { x: lot.x, z: lot.z }, apron: { x: center.x, z: center.z }, accessNode: STREETS.nodeAt(7, 4).id, unitIds: [], overflow: 0 };
      const mem = memory.unitSlot.get(house.id) ?? memory.unitSlot.set(house.id, new Map()).get(house.id)!;
      const boats = own.filter((u) => u.provider === "boat");
      const landers = own.filter((u) => u.provider !== "boat");
      assignSlots(landers, house, mem, MAX_FREELANCERS, (i) => yardSlot(center, i));
      for (const u of boats) { house.unitIds.push(u.id); houseOfUnit.set(u.id, house); boatBerths.push({ unit: u, house }); }
      turf.houses.push(house); houses.push(house);
      lot.houseId = house.id;
      continue;
    }

    const projects = new Map<string, Unit[]>();
    for (const u of own) { const p = u.project!.trim(); (projects.get(p) ?? projects.set(p, []).get(p)!).push(u); }
    const names = [...projects.keys()].sort((a, b) => projects.get(b)!.length - projects.get(a)!.length || a.localeCompare(b));
    const tier = settleTier(memory.tier.get(id), own.length, names.length);
    memory.tier.set(id, tier);
    turf.tier = tier;
    const order = isBoat ? BOAT_ORDER : LAND_ORDER;
    const capacity = TIER_HOUSES[tier];
    for (let c = 0; c < capacity; c++) { const l = turfLots[order[c]]; l.owned = true; l.kind = "claimed"; }

    const used = new Set<number>();
    for (const n of names) { const k = memory.houseLot.get(`${id}:${n}`); if (k !== undefined && k < capacity) used.add(k); }
    const placedProjects: Array<{ project: string; k: number }> = [];
    const overflowProjects: string[] = [];
    for (const n of names) {
      const key = `${id}:${n}`;
      let k = memory.houseLot.get(key);
      if (k === undefined || k >= capacity || placedProjects.some((p) => p.k === k)) {
        k = undefined;
        for (let c = 0; c < capacity; c++) if (!used.has(c) && !placedProjects.some((p) => p.k === c)) { k = c; break; }
        if (k !== undefined) { memory.houseLot.set(key, k); used.add(k); }
      }
      if (k === undefined) overflowProjects.push(n); else placedProjects.push({ project: n, k });
    }
    if (overflowProjects.length) {
      const lastFree = capacity - 1;
      const idx = placedProjects.findIndex((p) => p.k === lastFree);
      if (idx >= 0) overflowProjects.unshift(placedProjects.splice(idx, 1)[0].project);
      placedProjects.push({ project: `+${overflowProjects.length} hideouts`, k: lastFree });
    }
    for (const { project, k } of placedProjects) {
      const lot = turfLots[order[k]];
      const merged = project.startsWith("+") && overflowProjects.length ? overflowProjects : undefined;
      const unitsHere = merged ? merged.flatMap((n) => projects.get(n) ?? []) : projects.get(project) ?? [];
      const north = isBoat;
      const door = { x: lot.x, z: north ? lot.z - 1.6 : lot.z + 1.6 };
      const node = STREETS.nodeAt(Math.round((lot.x - x0 - PITCH / 2) / PITCH), Math.round((lot.z - z0 + (north ? -PITCH / 2 : PITCH / 2)) / PITCH));
      const house: Safehouse = { id: `house:${id}:${project}`, gang: id as ProviderId, project, label: project, lot, facing: north ? "north" : "south", door, apron: { x: lot.x, z: lot.z + (north ? -6 : 6) }, accessNode: node.id, unitIds: [], overflow: 0, mergedProjects: merged };
      if (isBoat) {
        for (const u of [...unitsHere].sort((a, b) => a.id.localeCompare(b.id))) { house.unitIds.push(u.id); houseOfUnit.set(u.id, house); boatBerths.push({ unit: u, house }); }
      } else {
        const mem = memory.unitSlot.get(house.id) ?? memory.unitSlot.set(house.id, new Map()).get(house.id)!;
        assignSlots(unitsHere, house, mem, MAX_PER_HOUSE, (i) => apronSlot(lot, i));
      }
      lot.kind = "safehouse"; lot.houseId = house.id;
      turf.houses.push(house); houses.push(house);
    }
    if (isBoat) boatTurf = turf;
  }

  const bTurf = boatTurf ?? turfs.find((t) => t.id === "boat")!;
  const harbor: Harbor = {
    turf: "boat", cols: BERTH_COLS, rows: BERTH_ROWS,
    shoreZ: z0,
    rect: { x0: bTurf.rect.x0 - 24, x1: bTurf.rect.x1 + 24, z0: z0 - BERTH_FIRST_Z - BERTH_PITCH_Z * BERTH_ROWS - 24, z1: z0 },
    berth: (i) => berthPoint(bTurf.center.x, i),
  };
  {
    const live = new Set(boatBerths.map((b) => b.unit.id));
    for (const k of [...memory.berth.keys()]) if (!live.has(k)) memory.berth.delete(k);
    const taken = new Set(memory.berth.values());
    for (const { unit, house } of [...boatBerths].sort((a, b) => a.unit.id.localeCompare(b.unit.id))) {
      let idx = memory.berth.get(unit.id);
      if (idx === undefined) { idx = 0; while (taken.has(idx)) idx++; memory.berth.set(unit.id, idx); taken.add(idx); }
      if (idx >= MAX_BOATS) { house.overflow++; overflow++; continue; }
      const p = harbor.berth(idx);
      slots.set(unit.id, { unitId: unit.id, houseId: house.id, x: p.x, z: p.z, heading: p.heading, index: idx, berth: true });
      placed++;
    }
  }

  function assignSlots(list: Unit[], house: Safehouse, mem: Map<string, number>, max: number, at: (i: number) => { x: number; z: number; heading: number }) {
    const live = new Set(list.map((u) => u.id));
    for (const k of [...mem.keys()]) if (!live.has(k)) mem.delete(k);
    const taken = new Set(mem.values());
    const sorted = [...list].sort((a, b) => a.id.localeCompare(b.id));
    for (const u of sorted) {
      let idx = mem.get(u.id);
      if (idx === undefined) { idx = 0; while (taken.has(idx)) idx++; mem.set(u.id, idx); taken.add(idx); }
      house.unitIds.push(u.id);
      if (idx >= max) { house.overflow++; overflow++; continue; }
      const p = at(idx);
      slots.set(u.id, { unitId: u.id, houseId: house.id, x: p.x, z: p.z, heading: p.heading, index: idx, berth: false });
      placed++;
    }
    for (const u of list) houseOfUnit.set(u.id, house);
  }

  const turfById = new Map(turfs.map((t) => [t.id, t] as const));
  const houseById = new Map(houses.map((h) => [h.id, h] as const));
  return {
    lotSize: LOT, streetWidth: STREET, pitch: PITCH,
    bounds: { x0, z0, x1: x0 + LOT_COLS * PITCH, z1: z0 + LOT_ROWS * PITCH },
    cols: LOT_COLS, rows: LOT_ROWS,
    turfs, turfOf: (id) => turfById.get(id)!, lots, houses,
    houseById: (id) => houseById.get(id),
    streets: STREETS, harbor,
    slotOf: (id) => slots.get(id),
    houseOf: (id) => houseOfUnit.get(id),
    placed, overflow,
  };
}

/** A stateful planner for live fleets: keeps houses and slots stable between polls. */
export function createPlanner() {
  const memory = newPlannerMemory();
  return { plan: (units: Unit[]) => computeCityLayout(units, memory) };
}
