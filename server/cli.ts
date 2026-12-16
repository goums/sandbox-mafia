import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ENV_SPECS } from "simbox/server";
import { createApp } from "./app";
import { loadEnvFile } from "./env";

const HELP = `Sandbox Mafia: your sandboxes as a night-city crime game.

  npx github:goums/sandbox-mafia [options]

Options
  --env <file>   .env file with the provider keys (default: ./.env)
  --port <n>     port to listen on (default 1931; the next free one if busy)
  --no-open      do not open the browser
  --parked <n>   minutes a stopped sandbox stays visible as parked (default 30, or SANDBOXMAFIA_PARKED_MINUTES)
  -h, --help     this help

Keys are read from the .env file and the environment (BOAT_API_KEY, MUNITO_API_KEY, ... see .env.example).
They stay in this process: the server listens on 127.0.0.1 only and the browser never receives a key.`;

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(n);
const value = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };

if (flag("-h") || flag("--help")) { console.log(HELP); process.exit(0); }
if (Number(process.versions.node.split(".")[0]) < 20) { console.error(`Sandbox Mafia needs Node 20+ (you have ${process.versions.node}).`); process.exit(1); }

const envPath = resolve(value("--env") ?? ".env");
const fileEnv = loadEnvFile(envPath);
const env: Record<string, string | undefined> = { ...process.env, ...fileEnv };
const here = dirname(fileURLToPath(import.meta.url));
const staticDir = join(here, "..", "dist");
if (!existsSync(join(staticDir, "index.html"))) { console.error("The frontend is not built yet. Run: npm run build"); process.exit(1); }

const app = createApp({ env, staticDir, pollSeconds: Number(env.SANDBOXMAFIA_POLL_SECONDS) || 15, fullPollSeconds: Number(env.SANDBOXMAFIA_FULL_POLL_SECONDS) || 300, version: "sandboxmafia", parkedMinutes: Number(value("--parked") ?? env.SANDBOXMAFIA_PARKED_MINUTES) || 30 });
const wanted = Number(value("--port") ?? env.SANDBOXMAFIA_PORT) || 1931;
let port = 0;
for (let p = wanted; p < wanted + 20 && !port; p++) {
  try { port = await app.listen(p); } catch (e) { if ((e as NodeJS.ErrnoException).code !== "EADDRINUSE") throw e; }
}
if (!port) { console.error(`No free port from ${wanted} to ${wanted + 19}.`); process.exit(1); }

const url = `http://127.0.0.1:${port}/`;
console.log(`\n  SANDBOX MAFIA is open for business: ${url}`);
const families = Object.values(ENV_SPECS).filter((spec) => [spec.key, ...(spec.aliases ?? [])].some((k) => env[k]?.trim())).length;
console.log(`  ${families} of ${Object.keys(ENV_SPECS).length} families have a key.`);
console.log(`  keys: ${existsSync(envPath) ? envPath : "no .env found (copy .env.example to .env)"} · listening on 127.0.0.1 only\n`);
if (!flag("--no-open") && env.SANDBOXMAFIA_OPEN !== "0") {
  const cmd = process.platform === "darwin" ? ["open", [url]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]];
  try { spawn(cmd[0] as string, cmd[1] as string[], { stdio: "ignore", detached: true }).on("error", () => {}).unref(); } catch { /* no browser available */ }
}
const stop = () => { app.close(); process.exit(0); };
process.on("SIGINT", stop); process.on("SIGTERM", stop);
