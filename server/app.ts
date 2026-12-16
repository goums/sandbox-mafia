import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fetchLogo } from "./logos";

const MIME: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".map": "application/json", ".woff2": "font/woff2" };

export interface AppOptions {
  /** Built frontend directory */
  staticDir?: string;
  /** Fetch used by the logo proxy (tests) */
  fetcher?: typeof fetch;
}

export interface App { server: Server; listen(port: number, host?: string): Promise<number>; close(): void }

/**
 * Keyless local server: the built page plus a same-origin /logo/<id> proxy (WebGL textures need same-origin images). It holds no keys and has no data routes: the city reads anonymous activity feeds (see FEED.md).
 * Loopback only: the Host header must be this server on 127.0.0.1/localhost and a browser Origin must match it, which stops DNS rebinding. No CORS headers are ever sent.
 */
export function createApp(opts: AppOptions): App {
  const staticDir = opts.staticDir ? resolve(opts.staticDir) : undefined;
  let port = 0;
  const hostAllowed = (host: string) => host === `127.0.0.1:${port}` || host === `localhost:${port}` || host === `[::1]:${port}`;

  const send = (res: ServerResponse, code: number, body: string | Buffer, type = "text/plain; charset=utf-8") => {
    res.writeHead(code, { "content-type": type, "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" });
    res.end(body);
  };

  async function serveStatic(req: IncomingMessage, res: ServerResponse, pathname: string) {
    if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method not allowed");
    if (!staticDir) return send(res, 404, "No frontend build found. Run: npm run build");
    let rel: string;
    try { rel = normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, ""); } catch { return send(res, 400, "Bad request"); }
    if (rel === "" || rel.endsWith(sep)) rel = join(rel, "index.html");
    const file = resolve(staticDir, rel);
    if (file !== staticDir && !file.startsWith(staticDir + sep)) return send(res, 403, "Forbidden");
    try {
      if (!(await stat(file)).isFile()) throw new Error("not a file");
      send(res, 200, await readFile(file), MIME[extname(file)] ?? "application/octet-stream");
    } catch { send(res, 404, "Not found"); }
  }

  const server = createServer((req, res) => {
    const host = (req.headers.host ?? "").toLowerCase();
    if (!hostAllowed(host)) return send(res, 403, "Forbidden host");
    const origin = req.headers.origin;
    if (origin && origin.toLowerCase() !== `http://${host}`) return send(res, 403, "Forbidden origin");
    const url = new URL(req.url ?? "/", `http://${host}`);
    const logo = /^\/logo\/([a-z0-9]+)$/.exec(url.pathname);
    if (logo && (req.method === "GET" || req.method === "HEAD")) {
      void fetchLogo(logo[1], opts.fetcher).then((e) => {
        if (!e) return send(res, 404, "No logo");
        res.writeHead(200, { "content-type": e.type, "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox" });
        res.end(req.method === "HEAD" ? undefined : e.body);
      });
      return;
    }
    if (url.pathname.startsWith("/api/")) return send(res, 404, "Not found");
    void serveStatic(req, res, url.pathname);
  });

  return {
    server,
    listen: (p, host = "127.0.0.1") => new Promise((ok, fail) => {
      server.once("error", fail);
      server.listen(p, host, () => { server.off("error", fail); port = (server.address() as { port: number }).port; ok(port); });
    }),
    close() { server.close(); },
  };
}
