# Sandbox Mafia

Every sandbox you run, as a night-city crime game. A sibling of [Starbox](https://github.com/goums/starbox).

Each of the 15 cloud providers (Boat, Munito, briq, InstaBox, Luxor, Agent37, run.cloud, Lizard, Celesto, Superserve, Orble, Depot, Styne, Avrea, Archil) is a **gang**, named after the provider (with a mob epithet), showing its real logo on its turf sign, car decals and scoreboard. A turf **grows with its machine count** (more blocks, a taller HQ, a wider district); a provider with no machines is a small empty storefront. Boat's units are **real boats** moored in a harbour with berths, cranes and a lighthouse. Each project is a **safehouse** in the gang's turf. Each sandbox is a **crew member with a ride**, sized by vCPU and RAM. Sandboxes with no project are **freelancers** in the no-man's-land block at the centre of town.

| Sandbox state | In the city |
|---|---|
| running | out on the job, cruising the streets |
| deploying | pulling up to the safehouse, headlights on |
| sleeping | lying low in the yard, Zzz |
| error | busted: flashing police lights, hands up |
| stopped, recently | **parked**: lights off, dimmed, PARKED tag (boats are tied up), then fades out. Window: the feed's recent window (30 min by default), or shorter in SETTINGS |
| stopped, older | retired. Hidden by default; the **+N retired** button shows them |
| shutting down | **shutdown shootout**: a rival pulls up, cartoon shots are traded, the unit spins out and parks, sometimes an ambulance or police car drives by. Stylised, no gore, at most 2 at once. Toggle in SETTINGS; sound follows SOUND. The demo triggers one about every 20 s |

Click a car for a short mob-style line in the gang's voice (Web Speech API, so it speaks in your browser) and its rap sheet. The **Biggest gang** scoreboard ranks your gangs by sandboxes running and vCPU.

**Demo with fake gangs:** https://goums.github.io/sandbox-mafia/ (everything runs in your browser; no keys).

## Feeds (your own sandboxes)

Sandbox Mafia holds **no keys and calls no provider**. It reads **anonymous activity feeds** (`sandbox-activity-feed/v1`, spec in [FEED.md](https://github.com/goums/starbox/blob/main/FEED.md)): one JSON snapshot per producer, with only provider, state, vCPU, memory, a zone label, start/stop times rounded to the minute and an opaque unit id. No names, hosts, IPs, account ids or keys are in a feed, and a feed is public by design (CORS `*`).

```bash
# 1. A producer holds the keys and publishes the feed (read-only list calls only)
MUNITO_API_KEY=... BRIQ_API_KEY=... npx github:goums/starbox feed      # http://127.0.0.1:8787/feed.json

# 2. The city reads it. Either open the hosted page and add the feed in SETTINGS,
#    or run the page locally, which finds a producer on 127.0.0.1:8787 by itself:
npx github:goums/sandbox-mafia
```

- **Add feeds:** SETTINGS -> FEEDS takes an https URL (or `http://127.0.0.1…` for a producer on your machine). Feeds are saved in your browser (localStorage) and merged into one city. `?feed=URL` (repeatable) adds a feed for one visit.
- **Several feeds:** with two or more feeds a row of view buttons appears under the badge: **ALL** merges them (safehouses get the feed's short name as a prefix, e.g. `PROD · production`, so each feed keeps its own districts) and one button per feed shows only that feed, scoreboard and radar included. A feed that does not answer yet (for example the production feed before it ships) shows as OFFLINE with a calm "coming soon" card, and is retried with backoff.
- **Seed feeds:** build with `VITE_MAFIA_FEEDS="ci-router staging=https://a.example/feed.json,ci-router prod=https://b.example/feed.json"` (the label is optional; its last word is the short tag) to ship a default list (the hosted Pages build ships the ci-router staging and production feeds, `https://feed.stg.ci-router.com/feed.json` and `https://feed.ci-router.com/feed.json`; the demo stays one checkbox away in SETTINGS). Without any feed the page shows the built-in **demo feed** (fake gangs, same format and same parser).
- **Zones:** a feed's zone label becomes the safehouse (turf block); units with no zone are freelancers.
- **Polling:** each feed is fetched no faster than its `intervalSeconds` (never under 10 s), revalidated with its ETag, backs off on errors and keeps its last good snapshot (dropped after 10 min of silence). A document that fails strict validation is refused.
- Stopped units arrive only inside the feed's `recentMinutes` window (30 by default); that is what the parked cars and boats are made of.

`npx github:goums/sandbox-mafia` only serves the page and the provider logos on `127.0.0.1` (Host/Origin checked, no CORS headers, no keys, no data routes). Options: `--port <n>`, `--no-open`. Node 20+. Or clone it: `npm i && npm start`.

### Logos

Real provider logos are used as turf signs, car decals and scoreboard icons, unmodified (scaled on a neutral plate, never recoloured). Only Orble's logo is vendored (its brand page allows it); the rest are loaded at runtime from each provider's own domain. Locally the server fetches them through a same-origin `/logo/<id>` proxy limited to a fixed list of URLs; on the hosted demo providers whose servers block cross-origin use show a monogram on 3D surfaces and the real logo in the page UI. If a logo cannot load, a plain initial is shown instead. Sources, terms and notes per provider: [LOGOS.md](LOGOS.md). Not affiliated with any provider; logos are trademarks of their owners.

### Keys never reach this app

Provider keys live only in the producer's environment. The page and its local server never see one, and a feed cannot carry one (producer-side schema, no free-text fields). Treat feed content as untrusted anyway: documents are validated strictly (format, array lengths, enums, ranges), labels are plain printable text of at most 32 characters and are only ever rendered as text.

## Controls

WASD or arrows or drag: move. Wheel or pinch: zoom. Q/E or right-drag: rotate. Home: whole city. Click a car: voice and rap sheet. Click the radar to fly there; click a gang in the scoreboard to fly to its turf. URL options: `?demo=1` (force the demo), `?feed=URL` (add a feed), `?shutdowns=0` (no demo shutdowns), `?lineup=1` (all 13 gangs side by side), `?scale=1.5` (more fake units), `?quality=low|medium|high`.

## The score

`computeGangScores(fleet, by)` in [src/score.ts](src/score.ts) is a pure function (no DOM, no clock, no I/O) that returns every gang ranked by running units, then running vCPU (or the reverse with `by: "vcpu"`). The scoreboard only renders its output, so a future public leaderboard can call the same function on any fleet it is allowed to see. There is no backend and nothing is uploaded.

## Develop

```bash
npm i
npm run dev        # http://localhost:5173/?demo=1
npm test           # layout, score, gangs, units, server
npm run build      # typecheck + frontend (dist/) + local server (dist-server/)
```

How it fits together: `src/layout` is a deterministic city plan (6x3 districts on a street lattice: 15 gangs, a casino plaza, the freelancers' no-man's-land and a park; the same fleet always gives the same city and parked slots stay stable while the fleet changes), `src/city` draws it, `src/units` drives the cars and crew, `src/fx` does the lighting and post-processing, `src/gangs` holds the 13 gangs' names, palettes (each provider's real brand colour), emblems and voice lines, `src/contracts.ts` is the interface between them.

## Originality

Inspired by top-down crime games, but everything here is original: code, procedural art, names, gang emblems and voice lines. It uses no assets, logos, fonts, names or audio from any commercial game. Provider colours come from each provider's public brand.
