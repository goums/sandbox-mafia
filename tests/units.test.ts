import { strict as assert } from "node:assert";
import { test } from "node:test";
import { BufferGeometry, Color, Scene, ShaderMaterial } from "three";
import { emblemAtlas } from "../src/gangs/emblemTexture";
import { computeCityLayout, type CityLayout } from "../src/layout";
import { GANG_IDS, type Unit, type UnitState } from "../src/types";
import { arrangeYard, Driver } from "../src/units/motion";
import { ModelBatch } from "../src/units/paint";
import { isShutdown, Shutdowns } from "../src/units/shutdown";

const unit = (id: string, state: UnitState, project: string | undefined = "project"): Unit => ({
  id, state, project, provider: "agents37", name: id, vcpu: 4, memGb: 8,
});

function spawn(u: Unit, layout: CityLayout, fresh = false, showcase = false) {
  return new Driver(u, layout.slotOf(u.id)!, layout.houseOf(u.id)!, layout, fresh, showcase);
}

function advance(d: Driver, seconds: number) {
  for (let i = 0; i < seconds * 20; i++) d.advance(0.05);
}

function atSlot(d: Driver) {
  assert.equal(d.position.x, d.slot.x);
  assert.equal(d.position.z, d.slot.z);
}

test("every gang gets distinct body and trim colours and its own decal in a shared batch", () => {
  const fleet = GANG_IDS.map(provider => ({ ...unit(provider, "running"), provider }));
  const layout = computeCityLayout(fleet);
  const geometry = new BufferGeometry(), material = new ShaderMaterial();
  const batch = new ModelBatch(new Scene(), geometry, material, fleet.length);
  const color = (name: string, i: number) => new Color().fromBufferAttribute(geometry.getAttribute(name), i).getHexString();
  const decals = geometry.getAttribute("decal").array;
  const pairs = new Set<string>();
  for (const [i, u] of fleet.entries()) {
    batch.put(spawn(u, layout), 0, 0, 0, 0, true, 0);
    const pair = `${color("primary", i)}:${color("secondary", i)}`;
    assert.ok(!pairs.has(pair), u.provider);
    pairs.add(pair);
    assert.deepEqual(Array.from(decals.slice(i * 4, i * 4 + 4)), emblemAtlas().uv(u.provider));
  }
  batch.dispose();
  material.dispose();
});

test("patrol loops stay in their own turf's street lanes, including corner lots", () => {
  const fleet = GANG_IDS.filter(id => id !== "boat").flatMap(provider => Array.from({ length: 8 }, (_, n) => ({
    ...unit(`${provider}:${n}`, "running", `project-${n}`), provider,
  })));
  const layout = computeCityLayout(fleet);
  for (const u of fleet) {
    const d = spawn(u, layout), { rect } = layout.turfOf(u.provider);
    const { pitch, streetWidth } = layout;
    const delta = (coord: number) => coord - Math.round(coord / pitch) * pitch;
    let turns = 0;
    for (let i = 0; i < 1200; i++) {
      const { x, z } = d.position;
      assert.ok(z > layout.harbor.shoreZ, `${u.id} drove off the quay`);
      const dx = delta(x - rect.x0), dz = delta(z - rect.z0);
      assert.ok(Math.min(Math.abs(dx), Math.abs(dz)) <= streetWidth / 2, `${u.id} left the street`);
      if (Math.abs(dx) > 5) assert.ok(dz * Math.sin(d.heading) > 0, `${u.id} in wrong east/west lane`);
      if (Math.abs(dz) > 5) assert.ok(dx * Math.cos(d.heading) < 0, `${u.id} in wrong north/south lane`);
      assert.ok(x >= rect.x0 - 2 && x <= rect.x1 + 2 && z >= rect.z0 - 2 && z <= rect.z1 + 2);
      const heading = d.heading;
      d.advance(0.05);
      if (Math.abs(d.heading - heading) > 0.1) turns++;
    }
    assert.ok(turns > 0);
  }
});

test("arrival starts outside town, parks exactly once, then a wake-up joins traffic", () => {
  const u = unit("a", "deploying"), layout = computeCityLayout([u]), d = spawn(u, layout, true);
  assert.ok(d.position.x < layout.bounds.x0 || d.position.z < layout.bounds.z0);
  assert.equal(d.mode, "arrival");
  advance(d, 30);
  assert.equal(d.mode, "park");
  atSlot(d);
  d.sync({ ...u, state: "running" }, d.slot, d.home, layout, false);
  advance(d, 5);
  assert.equal(d.mode, "cruise");
  d.depart(layout);
  advance(d, 35);
  assert.equal(d.fade, 0);
  assert.ok(d.position.x < layout.bounds.x0 || d.position.z < layout.bounds.z0);
});

test("a new running unit finishes arriving, and polling preserves its current route", () => {
  const u = unit("b", "running"), layout = computeCityLayout([u]), d = spawn(u, layout, true);
  assert.equal(d.mode, "arrival");
  advance(d, 8);
  const prior = d.position.clone();
  d.sync({ ...u, name: "updated", memGb: 32 }, d.slot, d.home, layout, false);
  assert.ok(d.position.equals(prior));
  assert.equal(d.tier, 3);
  advance(d, 30);
  assert.equal(d.mode, "cruise");
  d.sync({ ...u, state: "sleeping" }, d.slot, d.home, layout, false);
  advance(d, 2);
  atSlot(d);
});

test("a deployment that becomes active on the way in still completes its arrival", () => {
  const u = unit("active", "deploying"), layout = computeCityLayout([u]);
  const d = spawn(u, layout, true);
  advance(d, 0.5);
  const before = d.position.clone();
  d.sync({ ...u, state: "running" }, d.slot, d.home, layout, false);
  assert.ok(d.position.equals(before));
  assert.equal(d.mode, "arrival");
  advance(d, 40);
  assert.equal(d.mode, "cruise");
});

test("showcase is fixed to arbitrary slots, including deploying and normally crooked cars", () => {
  for (const state of ["running", "deploying", "error", "sleeping", "stopped"] as const) {
    const u = unit("c", state), layout = computeCityLayout([u]);
    const slot = { ...layout.slotOf(u.id)!, x: -2, z: 7, heading: 1.4 };
    const d = new Driver(u, slot, layout.houseOf(u.id)!, layout, true, true);
    advance(d, 5);
    atSlot(d);
    assert.equal(d.heading, slot.heading);
  }
});

test("freelancers roam in the open yard; stopped units fade in place", () => {
  const u = { ...unit("d", "running"), project: undefined }, layout = computeCityLayout([u]);
  const d = spawn(u, layout);
  arrangeYard([d], 0);
  assert.equal(d.mode, "yard");
  const center = layout.turfOf("free").center;
  const start = d.position.clone();
  let span = 0;
  for (let i = 0; i < 80; i++) {
    assert.ok(Math.abs(d.position.x - center.x) < 23 && Math.abs(d.position.z - center.z) <= 18);
    span = Math.max(span, d.position.distanceTo(start));
    advance(d, 0.5);
  }
  assert.ok(span > 15);
  d.sync({ ...u, state: "stopped" }, d.slot, d.home, layout, false);
  d.depart(layout);
  advance(d, 1);
  atSlot(d);
  assert.equal(d.fade, 0);
});

test("freelancers stay near their assigned space when the yard fills", () => {
  const fleet = Array.from({ length: 96 }, (_, i) => ({ ...unit(`${i}`, "running"), project: undefined }));
  const layout = computeCityLayout(fleet);
  for (const u of fleet) {
    const d = spawn(u, layout);
    for (let i = 0; i < 80; i++) {
      assert.ok(Math.hypot(d.position.x - d.slot.x, d.position.z - d.slot.z) < 2);
      advance(d, 0.5);
    }
  }
});

test("a busy open yard staggers both circuits, including after a repeated poll", () => {
  const fleet = Array.from({ length: 22 }, (_, i) => ({ ...unit(`freelancer:${i}`, "running"), project: undefined }));
  const layout = computeCityLayout(fleet);
  const drivers = fleet.map(u => spawn(u, layout));
  for (let frame = 0; frame < 1000; frame++) {
    if (frame % 100 === 0) arrangeYard(drivers, frame / 20);
    for (const d of drivers) d.advance(0.05);
    for (let i = 0; i < drivers.length; i++) for (let j = 0; j < i; j++) {
      assert.ok(drivers[i].position.distanceToSquared(drivers[j].position) > 4.9 ** 2);
    }
  }
});

const boat = (id: string, state: UnitState): Unit => ({ ...unit(id, state), provider: "boat" });

test("assigned and freelance boats sail in the bay, not in car traffic or other slips", () => {
  const fleet = Array.from({ length: 40 }, (_, i) => ({ ...boat(`ship-${i}`, "running"), project: i % 2 ? "dock" : undefined }));
  const layout = computeCityLayout(fleet), { rect, berth } = layout.harbor;
  const drivers = fleet.map(u => spawn(u, layout));
  arrangeYard(drivers, 0);
  for (const d of drivers) {
    assert.ok(d.boat && !d.onRoad);
    let cameHome = false, wentOut = false;
    for (let k = 0; k < 3700; k++) {
      const { x, z } = d.position;
      assert.ok(x > rect.x0 && x < rect.x1 && z > rect.z0 && z < rect.z1);
      if (d.mode === "cruise") assert.ok(x < berth(0).x - 5 || x > berth(4).x + 5);
      if (d.parked) { cameHome = true; atSlot(d); }
      if (cameHome && d.mode === "cruise") wentOut = true;
      d.advance(.1);
    }
    assert.ok(wentOut, d.unit.id);
  }
});

test("ships arrive from the north edge, moor, then head back to open sea", () => {
  const u = boat("arriving", "deploying"), layout = computeCityLayout([u]), d = spawn(u, layout, true);
  const { rect } = layout.harbor;
  assert.ok(d.position.z <= rect.z0 + 2);
  assert.equal(d.mode, "arrival");
  advance(d, 35);
  atSlot(d);
  assert.equal(d.heading, d.slot.heading);
  d.depart(layout);
  advance(d, 35);
  assert.equal(d.fade, 0);
  assert.ok(d.position.z <= rect.z0 + 2);
});

test("a parked stop fades over the last minute; retired and unknown-age stops are ghosts", () => {
  const now = Date.UTC(2026, 10, 4, 13, 0);
  const u = { ...unit("nap", "stopped"), stoppedAt: new Date(now).toISOString() };
  const layout = computeCityLayout([u]), d = spawn(u, layout);
  d.classify(30, now + 29 * 60_000);
  assert.equal(d.cold, true);
  assert.equal(d.fade, 1);
  d.age(now + 29.5 * 60_000);
  assert.equal(d.fade, .5);
  d.age(now + 30 * 60_000);
  assert.equal(d.fade, 0);
  d.classify(30, now + 30 * 60_000);
  assert.equal(d.cold, false);
  assert.equal(d.fade, 1);
  d.unit = { ...u, stoppedAt: undefined };
  d.classify(30, now);
  assert.equal(d.cold, false);
});

test("shutdown only runs once per edge and requires an available nearby car", () => {
  for (const state of ["running","sleeping","deploying","error"] as const) {
    assert.ok(isShutdown(state, "stopped"));
    assert.ok(isShutdown(state, "stopping"));
  }
  assert.ok(!isShutdown("stopping", "stopped"));
  assert.ok(!isShutdown("stopped", "stopped"));
  assert.ok(!isShutdown("sleeping", "running"));
  const fleet = [unit("victim", "running"), unit("friend", "running"), { ...unit("rival", "running"), provider: "briq" as const }];
  const layout = computeCityLayout(fleet);
  const [d, friendly, rival] = fleet.map(u => spawn(u, layout));
  const events = new Shutdowns();
  rival.position.set(100, .8, 0);
  assert.ok(!events.start(d, [d, rival], layout));
  friendly.position.copy(d.position).addScalar(1);
  rival.position.copy(d.position); rival.position.x += 36;
  const saved = rival.position.clone();
  assert.ok(events.start(d, [d, friendly, rival], layout, true));
  assert.equal(events.scenes[0].rival, rival);
  assert.ok(!events.start(d, [d, friendly, rival], layout));
  const sounds: string[] = [];
  for (let i = 0; i < 180; i++) events.advance(.05, name => sounds.push(name));
  assert.equal(events.scenes.length, 0);
  assert.ok(rival.position.equals(saved));
  assert.equal(rival.action, null);
  atSlot(d);
  assert.deepEqual(sounds, ["screech", "shot", "shot", "shot", "shot", "shot", "bang", "crash", "siren"]);
  assert.ok(!events.start(d, [d, friendly], layout));
});

test("shutdown concurrency is bounded; boats have a separate splash without a rival", () => {
  const fleet = [boat("a", "running"), boat("b", "error"), boat("c", "sleeping")];
  const layout = computeCityLayout(fleet);
  const drivers = fleet.map(u => spawn(u, layout)), events = new Shutdowns();
  assert.ok(events.start(drivers[0], drivers, layout));
  assert.ok(events.start(drivers[1], drivers, layout));
  assert.ok(!events.start(drivers[2], drivers, layout));
  const sounds: string[] = [];
  for (let i = 0; i < 80; i++) events.advance(.05, name => sounds.push(name));
  assert.deepEqual(sounds, ["blip", "blip", "splash", "splash"]);
  assert.equal(events.scenes.length, 0);
  for (const d of drivers) atSlot(d);
});
