import { strict as assert } from "node:assert";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { request } from "node:http";
import { after, before, test } from "node:test";
import { createApp, pickKeys, type App } from "../server/app";
import { parseEnv } from "../server/env";

const SECRET = "sk-test-super-secret-key-1234567890";
const dir = mkdtempSync(join(tmpdir(), "mafia-"));
mkdirSync(join(dir, "assets"));
writeFileSync(join(dir, "index.html"), "<!doctype html><title>Sandbox Mafia</title>");
writeFileSync(join(dir, "assets", "a.js"), "console.log(1)");
writeFileSync(join(dir, "..", "mafia-secret.txt"), "nope");

let app: App, port = 0, quiet: App, quietPort = 0;
const realFetch = globalThis.fetch;
const base = () => `http://127.0.0.1:${port}`;
const get = (path: string, headers: Record<string, string> = {}) => realFetch(base() + path, { headers });
const raw = (path: string, headers: Record<string, string>) => new Promise<{ status: number; headers: Record<string, unknown> }>((ok, fail) => {
  const req = request({ host: "127.0.0.1", port, path, headers }, (res) => { res.resume(); ok({ status: res.statusCode ?? 0, headers: res.headers }); });
  req.on("error", fail); req.end();
});

before(async () => {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.startsWith("http://127.0.0.1")) return realFetch(input, init);
    throw new Error(`provider unreachable, key was ${SECRET}`);
  }) as typeof fetch;
  const logoFetch = (async (input: RequestInfo | URL) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.startsWith("https://boat.dev/")) return new Response("<svg xmlns='http://www.w3.org/2000/svg'/>", { headers: { "content-type": "image/svg+xml" } });
    if (url.includes("lizard.build")) return new Response("<html>nope</html>", { headers: { "content-type": "text/html" } });
    return new Response("missing", { status: 404 });
  }) as typeof fetch;
  app = createApp({ env: { BOAT_API_KEY: SECRET, PATH: "/usr/bin", HOME: "/root", SOMETHING_ELSE: "x" }, staticDir: dir, pollSeconds: 5, parkedMinutes: 45, fetcher: logoFetch });
  port = await app.listen(0);
  quiet = createApp({ env: {}, staticDir: dir });
  quietPort = await quiet.listen(0);
});
after(() => { globalThis.fetch = realFetch; app.close(); quiet.close(); });

test("serves the frontend and the fleet JSON on loopback", async () => {
  const html = await get("/");
  assert.equal(html.status, 200);
  assert.match(await html.text(), /Sandbox Mafia/);
  assert.equal((await get("/assets/a.js")).status, 200);
  const res = await get("/api/fleet");
  assert.equal(res.status, 200);
  const fleet = await res.json() as { simbox: number; providers: Array<{ id: string; state: string; configured: boolean; message?: string }>; units: unknown[] };
  assert.equal(fleet.simbox, 1);
  assert.equal(fleet.providers.length, 13);
  assert.equal(fleet.providers.filter((p) => p.configured).length, 1);
  assert.equal(fleet.providers.filter((p) => p.state === "not-configured").length, 12);
});

test("keys never reach the browser: not in the JSON, not in error messages, not in headers", async () => {
  await get("/api/fleet");
  await new Promise((r) => setTimeout(r, 200));
  const res = await get("/api/fleet");
  const text = await res.text();
  assert.ok(!text.includes(SECRET), "secret leaked in body");
  for (const [k, v] of res.headers) assert.ok(!v.includes(SECRET), k);
  const boat = (JSON.parse(text) as { providers: Array<{ id: string; message?: string }> }).providers.find((p) => p.id === "boat")!;
  assert.ok(!boat.message || boat.message.includes("***") || !boat.message.includes(SECRET));
});

test("only provider variables are passed to the data layer", () => {
  const keys = pickKeys({ BOAT_API_KEY: "a", DEPOT_TOKEN: "t", LIZARD_PROJECT_ID: "p", PATH: "/bin", AWS_SECRET_ACCESS_KEY: "zzz", MUNITO_API_KEY: "  " });
  assert.deepEqual(Object.keys(keys).sort(), ["BOAT_API_KEY", "DEPOT_TOKEN", "LIZARD_PROJECT_ID"]);
});

test("rejects foreign Host and Origin headers and sends no CORS headers", async () => {
  assert.equal((await raw("/api/fleet", { host: "evil.example.com" })).status, 403);
  assert.equal((await raw("/api/fleet", { host: `127.0.0.1:${port}`, origin: "https://evil.example.com" })).status, 403);
  const ok = await raw("/api/fleet", { host: `127.0.0.1:${port}`, origin: base() });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers["access-control-allow-origin"], undefined);
  assert.equal((await get("/")).headers.get("access-control-allow-origin"), null);
});

test("binds loopback only", () => {
  const addr = app.server.address() as { address: string };
  assert.equal(addr.address, "127.0.0.1");
});

test("static serving blocks path traversal and unknown routes", async () => {
  assert.equal((await get("/../mafia-secret.txt")).status, 404);
  assert.ok([403, 404].includes((await get("/..%2fmafia-secret.txt")).status));
  assert.ok([403, 404].includes((await get("/%2e%2e/mafia-secret.txt")).status));
  assert.equal((await get("/nope.js")).status, 404);
  assert.equal((await get("/api/other")).status, 404);
  assert.equal((await realFetch(base() + "/api/fleet", { method: "DELETE" })).status, 404);
});

test("with no keys every family is 'not configured' and the unit list is empty", async () => {
  const fleet = await (await realFetch(`http://127.0.0.1:${quietPort}/api/fleet`)).json() as { providers: Array<{ state: string }>; units: unknown[] };
  assert.equal(fleet.units.length, 0);
  assert.ok(fleet.providers.every((p) => p.state === "not-configured"));
});

test(".env parser handles quotes, comments, export and blanks", () => {
  assert.deepEqual(parseEnv(`# c\nBOAT_API_KEY="abc def"\nexport BRIQ_API_KEY=xyz # trailing\n\nMUNITO_API_KEY='q'\nBAD LINE\nEMPTY=`), { BOAT_API_KEY: "abc def", BRIQ_API_KEY: "xyz", MUNITO_API_KEY: "q", EMPTY: "" });
});

test("the snapshot carries the parked window and honours ?recent=", async () => {
  const a = await (await get("/api/fleet")).json() as { parkedMinutes: number };
  assert.equal(a.parkedMinutes, 45);
  const b = await (await get("/api/fleet?recent=10")).json() as { parkedMinutes: number };
  assert.equal(b.parkedMinutes, 10);
  const c = await (await get("/api/fleet?recent=99999")).json() as { parkedMinutes: number };
  assert.equal(c.parkedMinutes, 45);
  const q = await (await realFetch(`http://127.0.0.1:${quietPort}/api/fleet`)).json() as { parkedMinutes: number };
  assert.equal(q.parkedMinutes, 30);
});

test("logo proxy: fixed provider URLs only, images only, never the vendored one, sandboxed headers", async () => {
  const ok = await get("/logo/boat");
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("content-type"), "image/svg+xml");
  assert.match(ok.headers.get("content-security-policy") ?? "", /sandbox/);
  assert.equal((await get("/logo/lizard")).status, 404);
  assert.equal((await get("/logo/orble")).status, 404);
  assert.equal((await get("/logo/nope")).status, 404);
  assert.equal((await get("/logo/boat/../../etc")).status, 404);
  assert.equal((await realFetch(base() + "/logo/boat", { method: "POST" })).status, 405);
});
