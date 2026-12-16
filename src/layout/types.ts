import type { ProviderId, Unit } from "../types";

/** A turf id: one of the 15 gangs, the freelancers' no-man's-land, the neutral plaza, or the park. */
export type TurfId = ProviderId | "free" | "plaza" | "park";

export interface Vec2 { x: number; z: number }

/** One rectangular lot (building plot) on the lattice. Axis aligned. */
export interface Lot {
  id: string;
  col: number; row: number;
  /** Centre */
  x: number; z: number;
  /** Full width (x) and depth (z) */
  w: number; d: number;
  turf: TurfId;
  /** Index 0..8 inside the turf, row-major. Index 4 is the HQ / centre. */
  slot: number;
  /**
   * hq: the gang's headquarters (a small empty storefront at turf tier 0); safehouse: a project hideout; claimed: a lot the gang owns at its current size
   * with no project yet (gang-tinted, quiet building); filler: ordinary neutral city (not the gang's yet); plaza / yard: the neutral landmark and the no-man's-land.
   */
  kind: "hq" | "safehouse" | "claimed" | "filler" | "plaza" | "yard";
  /** True for hq, safehouse and claimed lots, plaza and yard: lots that carry the turf's identity. Filler lots must look neutral, so the district visibly grows as the family gets more machines. */
  owned: boolean;
  /** Safehouse id when kind === "safehouse" */
  houseId?: string;
}

/** Where a unit parks / spawns / sleeps. */
export interface UnitSlot {
  unitId: string;
  houseId: string;
  x: number; z: number;
  /** Heading in radians (forward = (sin h, cos h)); cars park side-on in the yard apron. */
  heading: number;
  /** Index among the house's units (stable while the unit exists) */
  index: number;
  /** True for boats: x/z is a berth in the harbour water north of the city, not a parking spot on land */
  berth: boolean;
}

/** A project hideout inside a gang's turf (or the freelancer yard). */
export interface Safehouse {
  id: string;
  gang: ProviderId | "free";
  project: string;
  /** Label to show on the sign */
  label: string;
  lot: Lot;
  /** Which way the building fronts: "south" (toward the camera) for land gangs, "north" (toward the water) for the Boat harbour. */
  facing: "south" | "north";
  /** Front door: the middle of the front (south) edge of the building. The building body occupies z from lot.z - 7.5 to lot.z + 1.6, x within lot.x ± 7. */
  door: Vec2;
  /** Parking apron centre, in front of the building */
  apron: Vec2;
  /** Street intersection node nearest to the front door (units leave and arrive through it) */
  accessNode: number;
  unitIds: string[];
  /** Units that do not fit in the drawable slots (hidden, only counted) */
  overflow: number;
  /** For an overflow lot that merges several projects */
  mergedProjects?: string[];
}

export interface Turf {
  id: TurfId;
  /** Grid cell position (0..4, 0..2) */
  cell: { cx: number; cy: number };
  /** World rectangle (x0 < x1, z0 < z1) including the surrounding half-street */
  rect: { x0: number; z0: number; x1: number; z1: number };
  center: Vec2;
  lots: Lot[];
  houses: Safehouse[];
  /** Total units whose home is in this turf */
  unitCount: number;
  /**
   * Size tier 0..4 by machine count (TIER_MIN_UNITS in layout/index.ts: 0 / 1 / 3 / 8 / 16). Tier 0 = only the HQ lot, drawn as a small empty storefront; each tier claims more
   * lots (lot.owned) and the HQ should look bigger and grander with the tier. Changes only grow immediately and shrink with hysteresis.
   */
  tier: number;
  /** The headquarters lot (also the storefront at tier 0) */
  hq: Lot;
}

export interface StreetNode {
  id: number;
  /** Lattice index */
  i: number; j: number;
  x: number; z: number;
  /** Neighbour node ids (4-connected) */
  edges: number[];
  /** Turfs whose block this intersection touches (1, 2 or 4) */
  turfs: TurfId[];
  /** True when on the outer boundary of the city (cars can enter/leave here) */
  border: boolean;
}

export interface StreetGraph {
  cols: number; rows: number;
  nodes: StreetNode[];
  nodeAt(i: number, j: number): StreetNode;
  /** The 16 intersections around a turf's 3x3 lots (a loop to cruise) */
  nodesOfTurf(id: TurfId): StreetNode[];
  /** Nearest node of the outer boundary to a point (where cars arrive from / leave to) */
  nearestBorderNode(p: Vec2): StreetNode;
  /** Shortest lattice route (inclusive of both ends), Manhattan, deterministic. */
  route(from: number, to: number): StreetNode[];
}

/** The Boat family's harbour: water north of the city, in front of Boat's turf. Boats berth here and running boats cruise inside `rect`. */
export interface Harbor {
  turf: "boat";
  /** z of the shoreline (the city's north edge) */
  shoreZ: number;
  /** Water area the harbour needs: the city art must have navigable water everywhere inside it */
  rect: { x0: number; x1: number; z0: number; z1: number };
  cols: number; rows: number;
  /** Berth i: position and heading (bow to the north). */
  berth(i: number): { x: number; z: number; heading: number };
}

export interface CityLayout {
  /** Lot pitch constants */
  readonly lotSize: number;
  readonly streetWidth: number;
  readonly pitch: number;
  /** World bounds of the whole city (outer edge of the outer streets) */
  bounds: { x0: number; z0: number; x1: number; z1: number };
  cols: number; rows: number;
  turfs: Turf[];
  turfOf(id: TurfId): Turf;
  lots: Lot[];
  houses: Safehouse[];
  houseById(id: string): Safehouse | undefined;
  streets: StreetGraph;
  harbor: Harbor;
  /** Slot of a unit, or undefined if the unit overflowed or is unknown */
  slotOf(unitId: string): UnitSlot | undefined;
  /** The house a unit lives in */
  houseOf(unitId: string): Safehouse | undefined;
  /** Units placed, per drawable total */
  placed: number;
  overflow: number;
}

export type { Unit };
