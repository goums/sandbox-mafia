import { strict as assert } from "node:assert";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { request } from "node:http";
import { after, before, test } from "node:test";
import { createApp, type App } from "../server/app";

const dir = mkdtempSync(join(tmpdir(), "mafia-"));
mkdirSync(join(dir, "assets"));
writeFileSync(join(dir, "index.html"), "<!doctype html><title>Sandbox Mafia</title>");
writeFileSync(join(dir, "assets", "a.js"), "console.log(1)");
writeFileSync(join(dir, "..", "mafia-secret.txt"), "nope");

let app: App, port = 0;
const realFetch = globalThis.fetch;
const base = () => `http://127.0.0.1:${port}`;
const get = (path: string, headers: Record<string, string> = {}) => realFetch(base() + path, { headers });
const raw = (path: string, headers: Record<string, string>) => new Promise<{ status: number; headers: Record<string, unknown> }>((ok, fail) => {
  const req = request({ host: "127.0.0.1", port, path, headers }, (res) => { res.resume(); ok({ status: res.statusCode ?? 0, headers: res.headers }); });
  req.on("error", fail); req.end();
});

before(async () => {
  const logoFetch = (async (input: RequestInfo | URL) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.startsWith("https://boat.dev/")) return new Response("<svg xmlns='http://www.w3.org/2000/svg'/>", { headers: { "content-type": "image/svg+xml" } });
    if (url.includes("lizard.build")) return new Response("<html>nope</html>", { headers: { "content-type": "text/html" } });
    return new Response("missing", { status: 404 });
  }) as typeof fetch;
  app = createApp({ staticDir: dir, fetcher: logoFetch });
  port = await app.listen(0);
});
after(() => app.close());

test("serves the frontend on loopback and has no data routes (no /api, no keys)", async () => {
  const html = await get("/");
  assert.equal(html.status, 200);
  assert.match(await html.text(), /Sandbox Mafia/);
  assert.equal((await get("/assets/a.js")).status, 200);
  for (const path of ["/api/fleet", "/api/refresh", "/feed.json", "/api/other"]) assert.equal((await get(path)).status, 404, path);
  assert.equal((await realFetch(base() + "/api/refresh", { method: "POST" })).status, 404);
});

test("rejects foreign Host and Origin headers and sends no CORS headers", async () => {
  assert.equal((await raw("/", { host: "evil.example.com" })).status, 403);
  assert.equal((await raw("/", { host: `127.0.0.1:${port}`, origin: "https://evil.example.com" })).status, 403);
  const ok = await raw("/", { host: `127.0.0.1:${port}`, origin: base() });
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
  assert.equal((await realFetch(base() + "/", { method: "DELETE" })).status, 405);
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
