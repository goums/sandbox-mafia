import { strict as assert } from "node:assert";
import { test } from "node:test";
import { CELL_MAP, computeCityLayout, createPlanner, MAX_PER_HOUSE, PITCH, settleTier, targetTier, TIER_HOUSES } from "../src/layout";
import { DemoFleet } from "../src/fleet/demo";
import { GANG_IDS, type Unit } from "../src/types";

const unit = (id: string, provider: Unit["provider"], project?: string, state: Unit["state"] = "running"): Unit => ({ id, provider, name: id, state, project, vcpu: 2, memGb: 4 });

test("every gang owns exactly one turf, in a 6x3 grid with a central no-man's-land, a plaza and a park", () => {
  const layout = computeCityLayout([]);
  assert.equal(GANG_IDS.length, 15);
  assert.equal(layout.turfs.length, 18);
  for (const id of GANG_IDS) assert.ok(layout.turfOf(id), id);
  assert.equal(CELL_MAP[1][2], "free");
  assert.equal(CELL_MAP[1][3], "park");
  assert.equal(new Set(CELL_MAP.flat()).size, 18);
  assert.equal(layout.lots.length, 162);
  assert.equal(layout.streets.nodes.length, 19 * 10);
  assert.deepEqual(layout.turfOf("park").houses, []);
  assert.ok(layout.turfOf("park").lots.every((l) => l.kind === "plaza" && l.owned));
});

test("projects become safehouses inside their gang's turf; unassigned units go to the yard", () => {
  const units = [unit("a", "lizard", "api"), unit("b", "lizard", "api"), unit("c", "lizard", "web"), unit("d", "depot", "api"), unit("e", "briq")];
  const layout = computeCityLayout(units);
  const lizard = layout.turfOf("lizard");
  assert.deepEqual(lizard.houses.map((h) => h.project).sort(), ["api", "web"]);
  assert.equal(layout.turfOf("depot").houses.length, 1);
  assert.notEqual(layout.houseOf("a")!.id, layout.houseOf("d")!.id);
  assert.equal(layout.houseOf("e")!.gang, "free");
  const slot = layout.slotOf("a")!;
  const lot = layout.houseOf("a")!.lot;
  assert.ok(Math.abs(slot.x - lot.x) <= 8 && slot.z > lot.z && !slot.berth);
  for (const h of lizard.houses) assert.ok(h.lot.x >= lizard.rect.x0 && h.lot.x <= lizard.rect.x1 && h.lot.z >= lizard.rect.z0 && h.lot.z <= lizard.rect.z1);
});

test("turfs grow with machine count: tier, owned lots and the empty storefront", () => {
  const empty = computeCityLayout([]);
  for (const t of empty.turfs.filter((x) => x.id !== "plaza" && x.id !== "park" && x.id !== "free")) {
    assert.equal(t.tier, 0);
    assert.equal(t.lots.filter((l) => l.owned).length, 1);
    assert.equal(t.hq.kind, "hq");
  }
  const many = (n: number, p: string) => Array.from({ length: n }, (_, i) => unit(`m${n}-${i}`, "depot", `${p}${i % 2}`));
  const sizes = [1, 3, 8, 16].map((n) => computeCityLayout(many(n, "p"))).map((l) => l.turfOf("depot"));
  assert.deepEqual(sizes.map((t) => t.tier), [1, 2, 3, 4]);
  assert.deepEqual(sizes.map((t) => t.lots.filter((l) => l.owned).length), [3, 5, 7, 9]);
  assert.ok(sizes.every((t) => t.lots.filter((l) => l.kind === "filler").length === 9 - t.lots.filter((l) => l.owned).length));
  assert.equal(targetTier(0, 0), 0);
  assert.equal(targetTier(1, 5), 3);
  assert.ok(TIER_HOUSES[targetTier(2, 8)] >= 8);
});

test("tiers grow at once but shrink with hysteresis", () => {
  assert.equal(settleTier(undefined, 9, 1), 3);
  assert.equal(settleTier(3, 7, 1), 3);
  assert.equal(settleTier(3, 5, 1), 3);
  assert.equal(settleTier(3, 4, 1), 2);
  assert.equal(settleTier(3, 0, 0), 0);
  const planner = createPlanner();
  const mk = (n: number) => Array.from({ length: n }, (_, i) => unit(`z${i}`, "briq", `p${i % 3}`));
  assert.equal(planner.plan(mk(9)).turfOf("briq").tier, 3);
  assert.equal(planner.plan(mk(7)).turfOf("briq").tier, 3);
  assert.equal(planner.plan(mk(3)).turfOf("briq").tier, 2);
});

test("growing a turf never moves existing houses or parked units", () => {
  const planner = createPlanner();
  const base = Array.from({ length: 4 }, (_, i) => unit(`g${i}`, "styne", `p${i}`));
  const a = planner.plan(base);
  const more = [...base, ...Array.from({ length: 8 }, (_, i) => unit(`h${i}`, "styne", `q${i}`))];
  const b = planner.plan(more);
  for (const h of a.turfOf("styne").houses) assert.equal(b.houseById(h.id)!.lot.id, h.lot.id);
  for (const u of base) assert.deepEqual(b.slotOf(u.id), a.slotOf(u.id));
  assert.ok(b.turfOf("styne").tier > a.turfOf("styne").tier);
});

test("Boat is the waterfront family: its units are boats on harbour berths in the water, houses face north", () => {
  const boats = [unit("b1", "boat", "api"), unit("b2", "boat", "api"), unit("b3", "boat", "web"), unit("b4", "boat")];
  const layout = computeCityLayout(boats);
  const turf = layout.turfOf("boat");
  assert.equal(turf.cell.cy, 0, "boat sits on the top row, next to the water");
  assert.ok(turf.houses.every((h) => h.facing === "north"));
  assert.equal(turf.hq.slot, 1);
  const berths = new Set<string>();
  for (const u of boats) {
    const s = layout.slotOf(u.id)!;
    assert.ok(s.berth && s.z < layout.bounds.z0 && s.x >= layout.harbor.rect.x0 && s.x <= layout.harbor.rect.x1, u.id);
    berths.add(`${s.x.toFixed(1)},${s.z.toFixed(1)}`);
  }
  assert.equal(berths.size, boats.length);
  assert.equal(layout.houseOf("b4")!.gang, "free");
  assert.ok(layout.harbor.rect.z0 < layout.bounds.z0 - 100);
});

test("slots never collide and overflow is counted, not drawn", () => {
  const units = Array.from({ length: MAX_PER_HOUSE + 5 }, (_, i) => unit(`u${i}`, "depot", "big"));
  const layout = computeCityLayout(units);
  const h = layout.houseOf("u0")!;
  assert.equal(h.overflow, 5);
  assert.equal(layout.placed, MAX_PER_HOUSE);
  const seen = new Set(units.map((u) => layout.slotOf(u.id)).filter(Boolean).map((s) => `${s!.x.toFixed(2)},${s!.z.toFixed(2)}`));
  assert.equal(seen.size, MAX_PER_HOUSE);
});

test("more projects than lots merge into one '+N hideouts' safehouse", () => {
  const units = Array.from({ length: 12 }, (_, i) => unit(`p${i}`, "styne", `proj-${String(i).padStart(2, "0")}`));
  const layout = computeCityLayout(units);
  const houses = layout.turfOf("styne").houses;
  assert.equal(houses.length, 8);
  const merged = houses.find((x) => x.mergedProjects);
  assert.ok(merged && merged.label.startsWith("+"));
  assert.equal(units.every((u) => layout.houseOf(u.id)), true);
});

test("the planner keeps houses and slots stable while the fleet churns", () => {
  const demo = new DemoFleet(7);
  const planner = createPlanner();
  const a = planner.plan(demo.snapshot());
  const before = new Map(a.houses.map((h) => [h.id, h.lot.id]));
  const slots = new Map(demo.snapshot().map((u) => [u.id, a.slotOf(u.id)] as const));
  for (let i = 0; i < 5; i++) demo.tick();
  const b = planner.plan(demo.snapshot());
  for (const h of b.houses) if (before.has(h.id)) assert.equal(h.lot.id, before.get(h.id), h.id);
  let same = 0, total = 0;
  for (const u of demo.snapshot()) { const s0 = slots.get(u.id); if (!s0) continue; total++; const s1 = b.slotOf(u.id); if (s1 && s1.x === s0.x && s1.z === s0.z) same++; }
  assert.ok(total > 100 && same / total > 0.95, `${same}/${total}`);
});

test("street graph: lattice routes are connected and stay on the grid", () => {
  const { streets } = computeCityLayout([]);
  const route = streets.route(streets.nodeAt(0, 0).id, streets.nodeAt(15, 9).id);
  assert.equal(route.length, 16 + 9);
  for (let i = 1; i < route.length; i++) assert.ok(route[i - 1].edges.includes(route[i].id));
  assert.equal(streets.nodesOfTurf("boat").length, 16);
  const b = streets.nearestBorderNode({ x: 0, z: 0 });
  assert.ok(b.border);
  const house = computeCityLayout([unit("x", "boat", "api")]).houses[0];
  const node = streets.nodeAt(0, 0);
  assert.ok(Math.abs(streets.nodes[house.accessNode].x - house.lot.x) <= PITCH);
  void node;
});

test("streets never cross the park lawn: routes go around it", () => {
  const layout = computeCityLayout([]);
  const park = layout.turfOf("park").rect;
  const inside = (n: { x: number; z: number }) => n.x > park.x0 + 1 && n.x < park.x1 - 1 && n.z > park.z0 + 1 && n.z < park.z1 - 1;
  const s = layout.streets;
  for (const n of s.nodes) assert.ok(!inside(n) || n.edges.length === 0, `node ${n.i},${n.j}`);
  for (const [a, b] of [[s.nodeAt(10, 0), s.nodeAt(10, 9)], [s.nodeAt(9, 3), s.nodeAt(12, 6)], [s.nodeAt(11, 9), s.nodeAt(11, 0)], [s.nodeAt(0, 4), s.nodeAt(18, 4)]]) {
    const route = s.route(a.id, b.id);
    assert.equal(route[0].id, a.id); assert.equal(route[route.length - 1].id, b.id);
    for (const n of route) assert.ok(!inside(n), `route ${a.i},${a.j} -> ${b.i},${b.j} crosses the park at ${n.i},${n.j}`);
    for (let k = 1; k < route.length; k++) assert.ok(Math.abs(route[k].i - route[k - 1].i) + Math.abs(route[k].j - route[k - 1].j) === 1);
  }
});
