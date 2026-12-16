import { strict as assert } from "node:assert";
import { test } from "node:test";
import { computeGangScores } from "../src/score";
import { DemoFleet } from "../src/fleet/demo";
import { GANG_IDS, type Unit } from "../src/types";

const u = (id: string, provider: Unit["provider"], state: Unit["state"], vcpu?: number): Unit => ({ id, provider, name: id, state, vcpu: vcpu ?? 0, memGb: 0 });

test("every gang is ranked, even with no units, and ranks are 1..13", () => {
  const s = computeGangScores([]);
  assert.equal(s.length, 13);
  assert.deepEqual(s.map((x) => x.rank), Array.from({ length: 13 }, (_, i) => i + 1));
  assert.deepEqual(new Set(s.map((x) => x.gang)), new Set(GANG_IDS));
});

test("ranks by running units, then running vCPU; other states are counted but do not score", () => {
  const s = computeGangScores([
    u("1", "boat", "running", 2), u("2", "boat", "running", 2), u("3", "boat", "sleeping", 64),
    u("4", "lizard", "running", 32), u("5", "lizard", "error", 8), u("6", "lizard", "stopped", 8),
    u("7", "briq", "running", 2), u("8", "briq", "running", 2),
  ]);
  assert.deepEqual(s.slice(0, 3).map((x) => x.gang), ["boat", "briq", "lizard"]);
  assert.equal(s[0].vcpu, 4);
  const lizard = s.find((x) => x.gang === "lizard")!;
  assert.deepEqual({ running: lizard.running, error: lizard.error, stopped: lizard.stopped, total: lizard.total, vcpu: lizard.vcpu }, { running: 1, error: 1, stopped: 1, total: 3, vcpu: 32 });
});

test("by vcpu: the heavier gang wins; units with unknown size count as 1 vCPU", () => {
  const fleet = [u("1", "boat", "running", 2), u("2", "boat", "running", 2), u("3", "lizard", "running", 32), u("4", "briq", "running"), u("5", "briq", "running")];
  assert.equal(computeGangScores(fleet, "units")[0].gang, "boat");
  assert.equal(computeGangScores(fleet, "vcpu")[0].gang, "lizard");
  assert.equal(computeGangScores(fleet).find((x) => x.gang === "briq")!.vcpu, 2);
});

test("pure and deterministic: same input, same output, input untouched; accepts a fleet object", () => {
  const units = new DemoFleet(3).snapshot();
  const copy = JSON.stringify(units);
  const a = computeGangScores({ units });
  const b = computeGangScores(units);
  assert.deepEqual(a, b);
  assert.equal(JSON.stringify(units), copy);
  assert.ok(a[0].running >= a[12].running);
});
