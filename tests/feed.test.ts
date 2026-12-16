import { strict as assert } from "node:assert";
import { test } from "node:test";
import { FeedError, parseFeed } from "../src/fleet/feed";
import { DemoFleet } from "../src/fleet/demo";
import { dedupeFeeds, feedRef, loadUserFeeds, normalizeFeedUrl, paramFeeds, saveUserFeeds, seedFeeds } from "../src/fleet/feeds";
import { createFeedSource, mergeFeeds, type FeedStatus } from "../src/fleet/source";
import { GANG_IDS } from "../src/types";

const providers = (status = "ok") => GANG_IDS.map((id) => ({ id, status, live: 1, recent: 0, at: 29174400 }));
const doc = (over: Record<string, unknown> = {}) => ({
  format: "sandbox-activity-feed/v1", generatedAt: "2026-12-16T10:00:12Z", intervalSeconds: 30, recentMinutes: 30,
  providers: providers(), zones: ["production", "ci run", "unassigned", "zone-3fa2c1"],
  units: { n: 3, id: ["Qk3x0e-aB9Lm", "aaaaaaaaaaaa", "bbbbbbbbbbbb"], p: [1, 6, 0], s: [0, 4, 3], c: [4, 0, 2], m: [8, 0, 0.5], z: [0, 2, 3], k: [3, 0, 4], a: [29174350, 0, 29174000], e: [0, 29174390, 29174399] },
  ...over,
});

test("a valid v1 document becomes anonymous units", () => {
  const f = parseFeed(doc(), "t1");
  assert.equal(f.units.length, 3);
  assert.deepEqual(f.units.map((u) => [u.provider, u.state, u.vcpu, u.memGb, u.project, u.projectSource]), [
    ["munito", "running", 4, 8, "production", "env"], ["runcloud", "stopped", 0, 0, undefined, undefined], ["boat", "stopping", 2, 0.5, "zone-3fa2c1", "run"],
  ]);
  assert.equal(f.units[0].id, "munito:t1.Qk3x0e-aB9Lm");
  assert.equal(f.units[1].stoppedAt, new Date(29174390 * 60_000).toISOString());
  assert.equal(f.units[0].stoppedAt, undefined);
  assert.equal(f.units[0].createdAt, new Date(29174350 * 60_000).toISOString());
  assert.equal(f.units[1].createdAt, undefined);
  assert.equal(f.recentMinutes, 30);
  assert.deepEqual(Object.keys(f.units[0]).sort(), ["createdAt", "feed", "id", "memGb", "name", "project", "projectSource", "provider", "state", "stoppedAt", "vcpu"]);
});

test("feeds with the wrong shape are refused, never partly read", () => {
  const bad = (over: Record<string, unknown>) => assert.throws(() => parseFeed(doc(over), "t"), FeedError);
  bad({ format: "sandbox-activity-feed/v2" });
  bad({ generatedAt: "yesterday" });
  bad({ intervalSeconds: 0 });
  bad({ recentMinutes: 5000 });
  bad({ providers: [{ id: "nope", status: "ok", live: 0, recent: 0, at: 0 }] });
  bad({ providers: [{ id: "boat", status: "weird", live: 0, recent: 0, at: 0 }] });
  bad({ zones: [1] });
  bad({ units: { ...doc().units, n: 4 } });
  bad({ units: { ...doc().units, s: [0, 9, 0] } });
  bad({ units: { ...doc().units, p: [0, 99, 0] } });
  bad({ units: { ...doc().units, z: [0, 9, 0] } });
  bad({ units: { ...doc().units, id: ["../../etc", "a", "b"] } });
  bad({ units: { ...doc().units, c: [1, -1, 1] } });
  bad({ units: { ...doc().units, e: [0, "x", 0] } });
  bad({ units: { n: 1e9 } });
  assert.throws(() => parseFeed(null, "t"), FeedError);
  assert.throws(() => parseFeed([], "t"), FeedError);
});

test("zone labels are untrusted text: printable and at most 32 characters", () => {
  const f = parseFeed(doc({ zones: ["<img src=x onerror=alert(1)>\u0000\u202e".padEnd(80, "x"), "unassigned", "b", "c"] }), "t");
  assert.ok(f.units[0].project!.length <= 32);
  assert.ok(!/[^\x20-\x7e]/.test(f.units[0].project!));
});

test("unit ids from different feeds never collide", () => {
  assert.notEqual(parseFeed(doc(), "a").units[0].id, parseFeed(doc(), "b").units[0].id);
});

test("the built-in demo speaks the feed format and keeps only recent stops", () => {
  const demo = new DemoFleet(5);
  for (let i = 0; i < 40; i++) { const f = parseFeed(demo.tick(), "demo"); assert.ok(f.units.length > 100); }
  const f = parseFeed(demo.shutdown(), "demo");
  assert.ok(f.units.some((u) => u.state === "stopped" && u.stoppedAt && Date.now() - Date.parse(u.stoppedAt) < 120_000));
  for (const u of f.units) if (u.state === "stopped") assert.ok(u.stoppedAt && Date.now() - Date.parse(u.stoppedAt) <= 31 * 60_000);
});

test("feed URLs: https, or http for this machine; no credentials; /feed.json by default", () => {
  assert.deepEqual(normalizeFeedUrl("https://feed.example.com"), { url: "https://feed.example.com/feed.json" });
  assert.deepEqual(normalizeFeedUrl("feed.example.com/x/feed.json#frag"), { url: "https://feed.example.com/x/feed.json" });
  assert.deepEqual(normalizeFeedUrl("http://127.0.0.1:8787/feed.json"), { url: "http://127.0.0.1:8787/feed.json" });
  for (const bad of ["http://example.com/feed.json", "ftp://x/feed.json", "javascript:alert(1)", "https://u:p@x.com/feed.json", "", "   ", "https://" + "a".repeat(3000)]) assert.ok("error" in normalizeFeedUrl(bad), bad);
});

test("feed lists: seeds from the build, user feeds in storage, ?feed= for one visit, no duplicates", () => {
  assert.deepEqual(seedFeeds("https://a.example/feed.json, bad url ,http://evil.example/feed.json").map((f) => f.url), ["https://a.example/feed.json"]);
  assert.deepEqual(seedFeeds(undefined), []);
  const mem = new Map<string, string>();
  const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
  saveUserFeeds([feedRef("https://u.example/feed.json", "user"), feedRef("https://s.example/feed.json", "seed")], storage);
  assert.deepEqual(loadUserFeeds(storage).map((f) => f.url), ["https://u.example/feed.json"]);
  mem.set("mafia-feeds", "not json");
  assert.deepEqual(loadUserFeeds(storage), []);
  mem.set("mafia-feeds", JSON.stringify(["http://example.com/x", 5, "https://ok.example/feed.json"]));
  assert.deepEqual(loadUserFeeds(storage).map((f) => f.url), ["https://ok.example/feed.json"]);
  assert.deepEqual(paramFeeds(new URLSearchParams("feed=https://p.example/feed.json&feed=http://nope.example")).map((f) => f.origin), ["param"]);
  const a = feedRef("https://a.example/feed.json", "seed");
  assert.equal(dedupeFeeds([a, feedRef("https://a.example/feed.json", "user")]).length, 1);
});

test("the source merges feeds, keeps the last good snapshot on errors, and drops removed feeds", async () => {
  (globalThis as unknown as { window: unknown }).window = globalThis;
  const a = feedRef("https://a.example/feed.json", "user"), b = feedRef("https://b.example/feed.json", "user");
  let failB = false;
  const src = createFeedSource({ demo: async (ref) => parseFeed(doc(), ref.id) });
  const real = globalThis.fetch;
  globalThis.fetch = (async (url: RequestInfo | URL) => {
    if (String(url).includes("b.example") && failB) throw new Error("down");
    const second = String(url).includes("b.example");
    return new Response(JSON.stringify(doc({ providers: providers(second ? "auth" : "ok") })), { headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  try {
    const updates: FeedStatus[][] = [];
    src.start((u) => updates.push(u));
    src.setFeeds([a, b]);
    await new Promise((r) => setTimeout(r, 50));
    const last = () => mergeFeeds(updates[updates.length - 1]);
    assert.equal(last().units.length, 6);
    assert.equal(last().statuses.munito, "active");
    assert.ok(last().feeds.every((f) => f.state === "ok"));
    failB = true;
    src.setFeeds([a]);
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(last().units.length, 3);
    assert.equal(last().feeds.length, 1);
  } finally { src.stop(); globalThis.fetch = real; }
});

test("views: one feed at a time, or all merged with a feed prefix on the safehouses", () => {
  const ref = (id: string, short: string) => ({ id, label: `ci-router ${short}`, short, url: `https://${id}.example/feed.json`, origin: "seed" as const });
  const ok = (r: ReturnType<typeof ref>, p: string): FeedStatus => ({ ref: r, state: "ok", units: 3, at: 1, data: parseFeed(doc({ providers: providers(p) }), r.id) });
  const stg = ok(ref("stg", "STAGING"), "ok"), prod = ok(ref("prod", "PROD"), "auth");
  const all = mergeFeeds([stg, prod]);
  assert.equal(all.units.length, 6);
  assert.deepEqual([...new Set(all.units.filter((u) => u.project).map((u) => u.project))].sort(), ["PROD · production", "PROD · zone-3fa2c1", "STAGING · production", "STAGING · zone-3fa2c1"]);
  const only = mergeFeeds([stg, prod], "prod");
  assert.equal(only.units.length, 3);
  assert.ok(only.units.every((u) => u.feed === "prod" && !u.project?.includes("·")));
  assert.equal(only.statuses.munito, "error");
  assert.equal(all.statuses.munito, "active");
  const down: FeedStatus = { ref: ref("prod", "PROD"), state: "error", error: "no answer", units: 0 };
  const late = mergeFeeds([stg, down]);
  assert.equal(late.units.length, 3);
  assert.ok(late.units.some((u) => u.project?.startsWith("STAGING · ")), "prefix is decided by how many feeds are configured, not by which answered");
  assert.equal(mergeFeeds([stg, down], "prod").units.length, 0);
});

test("seed feeds accept a label, and the short tag is its last word", () => {
  const seeds = seedFeeds("ci-router staging=https://feed.stg.ci-router.com/feed.json, ci-router prod=https://feed.ci-router.com/feed.json,https://plain.example");
  assert.deepEqual(seeds.map((f) => [f.label, f.short, f.url]), [
    ["ci-router staging", "STAGING", "https://feed.stg.ci-router.com/feed.json"],
    ["ci-router prod", "PROD", "https://feed.ci-router.com/feed.json"],
    ["plain.example", "PLAIN", "https://plain.example/feed.json"],
  ]);
  assert.equal(new Set(seeds.map((f) => f.id)).size, 3);
});
