# Sandbox Mafia · Vibe City

[Watch the live city](https://goums.github.io/sandbox-mafia/) · [Play the demo](https://goums.github.io/sandbox-mafia/?demo=1) · [Motor Pool](https://goums.github.io/sandbox-mafia/motor-pool.html) · [300-unit stress test](https://goums.github.io/sandbox-mafia/?demo=1&size=300)

An isometric, read-only RTS view of anonymous cloud sandbox activity. Fifteen families split Vibe City. Each marked car or launch is one sandbox; CPU and RAM set its size. Running units grow the family’s territory and headquarters. Boat operates on the water at Pier 9. Unmarked taxis, delivery trucks, emergency vehicles and people are ambient characters, never feed units.

## Play

- Drag or use the arrow keys to pan. Scroll, pinch, or use `+` / `-` to zoom. The closest view still fits a block and its streets. Click a crest or quarter on the minimap to fly to that HQ, the title to return downtown, or the overview button for the whole city.
- Select a ride for its rap sheet and a spoken line. A family sign opens its roster, including vehicles behind buildings. **Biggest family** opens by default at widths of 1200 px and above. It ranks families by running units or their combined vCPU. `Esc` closes a panel.
- Counting only running units, a quarter goes from a quiet storefront (0) to a lit clubhouse (1–2), full HQ (3–6) or empire (7+). The construction sweep reveals the next stage. Parked cars on private lots are scenery, not units.
- A chevron means **on the job**; a down arrow means **arriving**; Z means **lying low**; an up arrow means **leaving**; ! means **busted**. A stop seen during play triggers a rival hit. A crossed-out wreck stays until the producer drops that recent stop. Old wrecks don’t replay their deaths on page load. Skirmishes are theatrical and don't change sandbox state. Click a street alert to watch.
- **Demo** is a local v1 producer. Use **Start a turf war** on a family roster or **Force stop** on a ride’s rap sheet. The demo never controls or contacts providers’ APIs. Web Speech availability and voices depend on the OS/browser; lines also appear as text.
- The side feed shows up to five recent events, newest first. Click one to visit a family, find a ride or follow the action. Select Boat’s **Start a turf war** to watch a launch confront a car along the quay. Police respond to skirmishes and ambulances to hits. Only the feed determines a sandbox’s status.
- Click or tap to start the original Web Audio score. Synthesized effects vary between plays, with different family gun tones, ricochets, engine profiles and police radio chatter. The speaker button mutes speech, ambient sound and events together.

## Run locally

With Node 20 or newer, no configuration or keys:

```sh
npx github:goums/sandbox-mafia
```

Open `http://127.0.0.1:4173/` (override with `PORT`). The npm command serves the same static ES modules as Pages directly from the package, without dependencies or a build step.

To watch your own local [Starbox feed producer](https://github.com/goums/starbox/blob/main/FEED.md), run `npx github:goums/starbox feed` separately, then open `http://127.0.0.1:4173/?local=1`. That switch is only honored when the game is served on localhost. Keep any credentials with Starbox, never in this app.

## Data and deployment

The two default feeds are `https://feed.ci-router.com/feed.json` and `https://feed.stg.ci-router.com/feed.json`. The browser combines their anonymous v1 documents into one world. IDs are scoped to their producer internally, providers are resolved by string ID, and no feed identity is shown. Zone labels and source kinds come from the feed. Each endpoint has its own poll timer and last good snapshot. The browser's HTTP cache handles conditional ETag revalidation (`cache: 'no-cache'`); unchanged representations skip decoding. Missing or stale snapshots raise a warning, not fabricated activity.

`npm test` checks the feed and simulation. `npm start` serves the game. `npm run build` writes `dist/`, optionally overriding the defaults with a whitespace-separated `ACTIVITY_FEEDS` list of HTTPS URLs. Pushes to `main` run tests and deploy that static directory via GitHub Actions. The prior version is preserved on `v1-archive`.

## Art and rendering

Vibe City uses original Blender models rendered by Cycles for the game's fixed isometric view. The city, headquarters and vehicle views are baked separately. The browser composites the resulting WebP layers in depth order with live traffic, lights and combat effects. It doesn't require WebGL, a GPU or Blender to play. See the [studio](studio/README.md) for editable scene sources and baking instructions.

Open `motor-pool.html` to compare all 15 families' compact, signature and touring models. Click a vehicle to see the reverse angle. Boat's cars appear only in the showroom; its units are launches on the water in the game.

The HUD, iconography and synthesized effects are original. Provider marks are loaded at runtime; see [LOGOS.md](LOGOS.md).

Not affiliated with any provider; logos are trademarks of their owners.
