import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app";

const HELP = `Sandbox Mafia: your sandboxes as a night-city crime game.

  npx github:goums/sandbox-mafia [options]

Options
  --port <n>     port to listen on (default 1931; the next free one if busy)
  --no-open      do not open the browser
  -h, --help     this help

This serves the page and the provider logos on 127.0.0.1 only. It holds no keys: the city reads anonymous activity feeds.
To see your own sandboxes run a feed producer next to it:  npx github:goums/starbox feed   (http://127.0.0.1:8787/feed.json, found automatically)`;

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(n);
const value = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };

if (flag("-h") || flag("--help")) { console.log(HELP); process.exit(0); }
if (Number(process.versions.node.split(".")[0]) < 20) { console.error(`Sandbox Mafia needs Node 20+ (you have ${process.versions.node}).`); process.exit(1); }

const env = process.env;
const here = dirname(fileURLToPath(import.meta.url));
const staticDir = join(here, "..", "dist");
if (!existsSync(join(staticDir, "index.html"))) { console.error("The frontend is not built yet. Run: npm run build"); process.exit(1); }

const app = createApp({ staticDir });
const wanted = Number(value("--port") ?? env.SANDBOXMAFIA_PORT) || 1931;
let port = 0;
for (let p = wanted; p < wanted + 20 && !port; p++) {
  try { port = await app.listen(p); } catch (e) { if ((e as NodeJS.ErrnoException).code !== "EADDRINUSE") throw e; }
}
if (!port) { console.error(`No free port from ${wanted} to ${wanted + 19}.`); process.exit(1); }

const url = `http://127.0.0.1:${port}/`;
console.log(`\n  SANDBOX MAFIA is open for business: ${url}`);
console.log("  Reads anonymous activity feeds only. No keys here: run a producer for your own sandboxes (npx github:goums/starbox feed).\n");
if (!flag("--no-open") && env.SANDBOXMAFIA_OPEN !== "0") {
  const cmd = process.platform === "darwin" ? ["open", [url]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]];
  try { spawn(cmd[0] as string, cmd[1] as string[], { stdio: "ignore", detached: true }).on("error", () => {}).unref(); } catch { /* no browser available */ }
}
const stop = () => { app.close(); process.exit(0); };
process.on("SIGINT", stop); process.on("SIGTERM", stop);
