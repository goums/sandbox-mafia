# Sandbox Mafia

Every sandbox you run, as a night-city crime game. A sibling of [Simbox](https://github.com/goums/simbox).

Each of the 13 cloud providers is a **gang**, named after the provider (with a mob epithet), showing its real logo on its turf sign, car decals and scoreboard. A turf **grows with its machine count** (more blocks, a taller HQ, a wider district); a provider with no machines is a small empty storefront. Boat's units are **real boats** moored in a harbour with berths, cranes and a lighthouse. Each project is a **safehouse** in the gang's turf. Each sandbox is a **crew member with a ride**, sized by vCPU and RAM. Sandboxes with no project are **freelancers** in the no-man's-land block at the centre of town.

| Sandbox state | In the city |
|---|---|
| running | out on the job, cruising the streets |
| deploying | pulling up to the safehouse, headlights on |
| sleeping | lying low in the yard, Zzz |
| error | busted: flashing police lights, hands up |
| stopped, recently | **parked**: lights off, dimmed, PARKED tag (boats are tied up), then fades out. Window: 30 min by default (`SANDBOXMAFIA_PARKED_MINUTES`, `--parked`, or the SETTINGS panel) |
| stopped, older | retired. Hidden by default; the **+N retired** button shows them |
| shutting down | **shutdown shootout**: a rival pulls up, cartoon shots are traded, the unit spins out and parks, sometimes an ambulance or police car drives by. Stylised, no gore, at most 2 at once. Toggle in SETTINGS; sound follows SOUND. The demo triggers one about every 20 s |

Click a car for a short mob-style line in the gang's voice (Web Speech API, so it speaks in your browser) and its rap sheet. The **Biggest gang** scoreboard ranks your gangs by sandboxes running and vCPU.

**Demo with fake gangs:** https://goums.github.io/sandbox-mafia/ (everything runs in your browser; no keys).

## Quick start (your own sandboxes)

```bash
# 1. Put your read-only provider keys in a .env file (see .env.example for every variable)
echo 'BRIQ_API_KEY=...' >> .env

# 2. One command
npx github:goums/sandbox-mafia
```

It reads `.env` (and the environment), opens http://127.0.0.1:1931/, and shows the running sandboxes of every provider you gave a key for. The other gangs' turfs stay dark with a NO KEY sign. Node 20+.

Options: `--env <file>`, `--port <n>`, `--no-open`. Or clone it: `npm i && npm start`.

### Logos

Real provider logos are used as turf signs, car decals and scoreboard icons, unmodified (scaled on a neutral plate, never recoloured). Only Orble's logo is vendored (its brand page allows it); the rest are loaded at runtime from each provider's own domain. Locally the server fetches them through a same-origin `/logo/<id>` proxy limited to a fixed list of URLs; on the hosted demo providers whose servers block cross-origin use show a monogram on 3D surfaces and the real logo in the page UI. If a logo cannot load, a plain initial is shown instead. Sources, terms and notes per provider: [LOGOS.md](LOGOS.md). Not affiliated with any provider; logos are trademarks of their owners.

### Keys stay on your machine

- A small Node server reads your keys and calls each provider's list API itself. **The browser only receives the normalised fleet JSON, never a key.**
- It listens on `127.0.0.1` only, refuses any other `Host` or `Origin` (DNS rebinding, other websites) and sends no CORS headers.
- Error messages are redacted. Use read-only or least-privilege keys: only "list sandboxes" is ever called.
- The hosted page is a static demo and has no keys or backend.

### Data layer

The 13 provider adapters, `.env` handling, running-only filtering and caps come from [Simbox](https://github.com/goums/simbox), used as a dependency pinned to a commit (`simbox/server`: `createNodeHandler`, `getFleet`, ...). This repo adds the game frontend and a thin local server.

## Controls

WASD or arrows or drag: move. Wheel or pinch: zoom. Q/E or right-drag: rotate. Home: whole city. Click a car: voice and rap sheet. Click the radar to fly there; click a gang in the scoreboard to fly to its turf. URL options: `?demo=1` (force the demo), `?shutdowns=0` (no demo shutdowns), `?recent=MIN` (parked window), `?lineup=1` (all 13 gangs side by side), `?scale=1.5` (more fake units), `?quality=low|medium|high`.

## The score

`computeGangScores(fleet, by)` in [src/score.ts](src/score.ts) is a pure function (no DOM, no clock, no I/O) that returns every gang ranked by running units, then running vCPU (or the reverse with `by: "vcpu"`). The scoreboard only renders its output, so a future public leaderboard can call the same function on any fleet it is allowed to see. There is no backend and nothing is uploaded.

## Develop

```bash
npm i
npm run dev        # http://localhost:5173/?demo=1
npm test           # layout, score, gangs, units, server
npm run build      # typecheck + frontend (dist/) + local server (dist-server/)
```

How it fits together: `src/layout` is a deterministic city plan (5x3 districts on a street lattice; the same fleet always gives the same city and parked slots stay stable while the fleet changes), `src/city` draws it, `src/units` drives the cars and crew, `src/fx` does the lighting and post-processing, `src/gangs` holds the 13 gangs' names, palettes (each provider's real brand colour), emblems and voice lines, `src/contracts.ts` is the interface between them.

## Originality

Inspired by top-down crime games, but everything here is original: code, procedural art, names, gang emblems and voice lines. It uses no assets, logos, fonts, names or audio from any commercial game. Provider colours come from each provider's public brand.
