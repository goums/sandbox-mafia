import { strict as assert } from "node:assert";
import { test } from "node:test";
import { CELL_MAP, computeCityLayout, createPlanner, MAX_PER_HOUSE, PITCH } from "../src/layout";
import { DemoFleet } from "../src/fleet/demo";
import { GANG_IDS, type Unit } from "../src/types";

const unit = (id: string, provider: Unit["provider"], project?: string, state: Unit["state"] = "running"): Unit => ({ id, provider, providerId: id, name: id, state, project });

test("every gang owns exactly one turf, in a 5x3 grid with a centre no-man's-land and a plaza", () => {
  const layout = computeCityLayout([]);
  assert.equal(layout.turfs.length, 15);
  for (const id of GANG_IDS) assert.ok(layout.turfOf(id), id);
  assert.equal(CELL_MAP[1][2], "free");
  assert.equal(new Set(CELL_MAP.flat()).size, 15);
  assert.equal(layout.lots.length, 135);
  assert.equal(layout.streets.nodes.length, 16 * 10);
});

test("projects become safehouses inside their gang's turf; unassigned units go to the yard", () => {
  const units = [unit("a", "boat", "api"), unit("b", "boat", "api"), unit("c", "boat", "web"), unit("d", "lizard", "api"), unit("e", "briq")];
  const layout = computeCityLayout(units);
  const boat = layout.turfOf("boat");
  assert.deepEqual(boat.houses.map((h) => h.project).sort(), ["api", "web"]);
  assert.equal(layout.turfOf("lizard").houses.length, 1);
  assert.notEqual(layout.houseOf("a")!.id, layout.houseOf("d")!.id);
  assert.equal(layout.houseOf("e")!.gang, "free");
  const slot = layout.slotOf("a")!;
  const lot = layout.houseOf("a")!.lot;
  assert.ok(Math.abs(slot.x - lot.x) <= 8 && slot.z > lot.z);
  for (const h of boat.houses) assert.ok(h.lot.x >= boat.rect.x0 && h.lot.x <= boat.rect.x1 && h.lot.z >= boat.rect.z0 && h.lot.z <= boat.rect.z1);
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
