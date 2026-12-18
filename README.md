# Sandbox Mafia · Vibe City

[Watch the live city](https://goums.github.io/sandbox-mafia/) · [Motor Pool](https://goums.github.io/sandbox-mafia/motor-pool.html)

An isometric, read-only view of anonymous cloud sandbox activity. Fifteen families split Vibe City. Each marked car or launch is one sandbox; CPU and RAM set its size. Running units grow the family’s territory and headquarters. Boat operates on the water at Pier 9. Groundbox runs The Relay in East Bay. Providers without a district are excluded from the map, totals and events. Unmarked taxis, delivery trucks, emergency vehicles and people are ambient characters, never feed units.

## Play

- Drag or use the arrow keys to pan. Scroll, pinch, or use `+` / `-` to zoom. The closest view still fits a block and its streets. Click a crest or quarter on the minimap to fly to that HQ. Click the title or recenter button, or press Space, to return to the opening view. For the whole city, choose **City overview** in the field guide.
- Select a ride for its rap sheet and a spoken line. Voices depend on the OS and browser; the quote also appears as text. A family sign opens its roster, including vehicles behind buildings. **Biggest family** starts closed on every screen. Use the trophy button to rank families by running units or their combined vCPU. `Esc` closes a panel. On narrow screens, tap the map to dismiss the ranking. Overview and zoom stay beside the minimap at bottom left.
- Counting only running units, a quarter goes from a quiet storefront (0) to a lit clubhouse (1–2), full HQ (3–6) or empire (7+). The construction sweep reveals the next stage. Parked cars on private lots are scenery, not units.
- A chevron means **on the job**; a down arrow means **arriving**; Z means **lying low**; an up arrow means **leaving**; ! means **busted**. A stop seen during play triggers a rival hit. A crossed-out wreck stays until the producer drops that recent stop. Old wrecks don’t replay their deaths on page load. Skirmishes are theatrical and don't change sandbox state. Click a street alert to watch.
- The side feed shows up to five recent events, newest first. Click one to visit a family, find a ride or follow the action. Police respond to skirmishes and ambulances to hits. Only the feed determines a sandbox’s status.
- Boat runs alongside the seawall and into the slips at Pier 9. A newly stopped launch leaves a wreck at the quay, where police and rescue boats meet the road crews. The unmarked emergency boats are scenery, not extra units.
- When both live reports arrive and no sandboxes are running, Vibe City has a quiet night. Parked cars, street traffic and pedestrians remain. A missing or stale feed is shown separately.
- Click, tap or press a key to start the promo’s original 32-beat jazz loop. Web Audio synthesizes it on demand without downloading a recording. Synthesized effects vary between plays, with different family gun tones, ricochets, engine profiles and police radio chatter. The speaker button mutes music, speech, ambient sound and events together and remembers your choice on this device.

## Run locally

With Node 24 recommended (20.19+ on Node 20, or 22.12+), no configuration or keys:

```sh
npx github:goums/sandbox-mafia
```

Open `http://127.0.0.1:4173/` (override with `PORT`). The first GitHub install builds the producer. The game itself serves the same static ES modules as Pages without runtime dependencies.

### Publish your own feed

The v2 producer, provider adapters, allowlist guard, tests, Dockerfile and [feed reference](FEED.md) are vendored unchanged from [goums/starbox at `8efbb1a084b60dc8477e45e1f39d300d88ab7719`](https://github.com/goums/starbox/tree/8efbb1a084b60dc8477e45e1f39d300d88ab7719). Upstream help and examples still say `starbox feed`; this repo runs the producer directly:

```sh
npx github:goums/sandbox-mafia feed --hosts
npx github:goums/sandbox-mafia feed
```

Run the second command in a separate terminal with at least one read-only provider key in its environment, or pass `--env /path/to/private.env`. For Groundbox, use `GROUNDBOX_API_KEY` with only `sandboxes:read` (HTTPS to `api.groundbox.dev`). Keep keys out of the browser, command line and repository. Keep the default privacy delay for public feeds.

The producer serves `/feed.json` and `/healthz` on `127.0.0.1:8787`. Open `http://127.0.0.1:4173/?local=1` to watch it instead of the public feeds. Only a locally served game honors this option.

Or build the non-root producer image from this checkout and pass the configured key by name:

```sh
docker build -t sandbox-mafia-feed .
docker run --rm --read-only --cap-drop ALL -p 127.0.0.1:8787:8787 -e GROUNDBOX_API_KEY sandbox-mafia-feed
```

## Data and deployment

The two default feeds are `https://feed.ci-router.com/feed.json` and `https://feed.stg.ci-router.com/feed.json`. The browser combines their snapshots into one world. The bundled producer publishes only `sandbox-activity-feed/v2`. It deliberately delays changes by 0–300 seconds by default and rotates opaque IDs at least daily. Rap sheets show a memory class and approximate age or time since stopping, never a zone or exact unit timestamp. During migration the browser also reads v1, discarding zone data and converting minute timestamps to buckets at decode time.

IDs are scoped to their producer internally, providers are matched by string ID, and no feed identity is shown. A unit changing from no stopped bucket to a nonzero one triggers one hit. An existing wreck stays parked as its bucket advances. An ID disappearing or changing does not trigger a hit. Each endpoint has its own poll timer and last good snapshot. The browser's HTTP cache handles conditional ETag revalidation (`cache: 'no-cache'`); unchanged representations skip decoding. Missing or stale snapshots raise a warning, not fabricated activity.

From a checkout, `npm ci` installs the development tools and builds the producer in `dist-server/`. `npm run typecheck` and `npm test` check the producer and game. `npm start` serves the game. `npm run build` writes only the game to `dist/`, optionally overriding the defaults with a whitespace-separated `ACTIVITY_FEEDS` list of HTTPS URLs. Pushes to `main` run tests and deploy that static directory via GitHub Actions. The prior version is preserved on `v1-archive`.

## Art and rendering

Vibe City uses original Blender models rendered by Cycles for the game's fixed isometric view. The city, headquarters and vehicle views are baked separately. The browser composites the resulting WebP layers in depth order with live traffic, lights and combat effects. It doesn't require WebGL, a GPU or Blender to play. See the [studio](studio/README.md) for editable scene sources and baking instructions.

Open `motor-pool.html` to compare all 15 families' compact, signature and touring models. Click a vehicle to see the reverse angle. Boat's cars appear only in the showroom; its units are launches on the water in the game.

The HUD, iconography and synthesized effects are original. Provider marks are loaded at runtime; see [LOGOS.md](LOGOS.md).

Not affiliated with any provider; logos are trademarks of their owners.
