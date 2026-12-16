# Sandbox Mafia

Every sandbox you run, as a night-city crime game. A sibling of [Simbox](https://github.com/goums/simbox).

Each of the 13 cloud providers is a **gang** with its own turf, colours and emblem. Each project is a **safehouse** in the gang's turf. Each sandbox is a **crew member with a ride**, sized by vCPU and RAM. Sandboxes with no project are **freelancers** in the no-man's-land block at the centre of town.

| Sandbox state | In the city |
|---|---|
| running | out on the job, cruising the streets |
| deploying | pulling up to the safehouse, headlights on |
| sleeping | lying low in the yard, Zzz |
| error | busted: flashing police lights, hands up |
| stopped | retired. Hidden by default; the **+N retired** button shows them |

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

### Keys stay on your machine

- A small Node server reads your keys and calls each provider's list API itself. **The browser only receives the normalised fleet JSON, never a key.**
- It listens on `127.0.0.1` only, refuses any other `Host` or `Origin` (DNS rebinding, other websites) and sends no CORS headers.
- Error messages are redacted. Use read-only or least-privilege keys: only "list sandboxes" is ever called.
- The hosted page is a static demo and has no keys or backend.

### Data layer

The 13 provider adapters, `.env` handling, running-only filtering and caps come from [Simbox](https://github.com/goums/simbox), used as a dependency pinned to a commit (`simbox/server`: `createNodeHandler`, `getFleet`, ...). This repo adds the game frontend and a thin local server.

## Controls

WASD or arrows or drag: move. Wheel or pinch: zoom. Q/E or right-drag: rotate. Home: whole city. Click a car: voice and rap sheet. Click the radar to fly there; click a gang in the scoreboard to fly to its turf. URL options: `?demo=1` (force the demo), `?lineup=1` (all 13 gangs side by side), `?scale=1.5` (more fake units), `?quality=low|medium|high`.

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
