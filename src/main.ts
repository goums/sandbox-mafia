import "./style.css";
import { createGame, type Game } from "./game";
import { createFeedSource, demoLoader, mergeFeeds, type FeedStatus, type FleetSource, type FleetUpdate, type Statuses } from "./fleet/source";
import { DEMO_FEED, dedupeFeeds, feedRef, loadUserFeeds, LOCAL_PRODUCER_URL, MAX_USER_FEEDS, normalizeFeedUrl, paramFeeds, saveUserFeeds, seedFeeds, type FeedRef } from "./fleet/feeds";
import { parseFeed } from "./fleet/feed";
import { createBoard } from "./ui/board";
import { renderRap } from "./ui/rap";
import { createRadar } from "./ui/radar";
import { GANGS, installLogoFallback, setLogoBase } from "./gangs";
import { createAudio } from "./audio";
import { createBlips } from "./ui/blips";
import { DEFAULT_PARKED_MINUTES, parkedInfo, visibleUnits } from "./parked";
import { speak, isMuted, setMuted } from "./voice";
import { GANG_IDS, type ProviderId, type Unit } from "./types";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const params = new URLSearchParams(location.search);
const PRODUCER_ONE_LINER = "npx github:goums/starbox feed";

let all: Unit[] = [];
let shown: Unit[] = [];
let showRetired = false;
let retiredCount = 0;
let selectedId: string | null = null;
const stored = (k: string) => localStorage.getItem(k);
let update: FleetUpdate = { units: [], statuses: {}, stoppedTotal: 0, families: { ok: 0, configured: 0 }, feeds: [] };
let feedStates: FeedStatus[] = [];
let view = stored("mafia-view") ?? "all";
let statuses: Statuses = {};
let parkedMinutes = Number(stored("mafia-parked-min")) || 0;
let serverParked = DEFAULT_PARKED_MINUTES;
let shootouts = stored("mafia-shootouts") !== "0";
const effectiveParked = () => parkedMinutes || serverParked;
installLogoFallback(document);
const audio = createAudio();
audio.setMuted(isMuted());

const game: Game = createGame({
  container: $("stage"),
  audio,
  onPick: (id) => select(id),
  onHover: () => {},
});

const board = createBoard({ el: $("board"), onHover: (id) => game.highlightTurf(id), onPick: (id) => game.focusTurf(id) });
const blips = createBlips($("hud"), game.rig, (id) => game.focusTurf(id));
const radar = createRadar($("radar") as HTMLCanvasElement, game.rig, (x, z) => game.rig.flyTo(x, z, 90));
game.onFrame((dt) => { radar.tick(dt); blips.update(); placeSubtitle(); });

function toast(msg: string) {
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
  $("toasts").appendChild(t); setTimeout(() => t.remove(), 6000);
}

let subTimer: number | undefined, subUnit: string | null = null;
function say(u: Unit) {
  const g = GANGS[u.provider];
  const { text } = speak(u);
  const el = $("subtitle");
  el.hidden = false; el.style.setProperty("--c", g.palette.neon);
  el.innerHTML = `<small>${g.member} · ${g.provider}</small>“${text.replace(/[<>&]/g, "")}”`;
  subUnit = u.id; placeSubtitle();
  clearTimeout(subTimer); subTimer = window.setTimeout(() => { el.hidden = true; subUnit = null; }, 3200);
}
function placeSubtitle() {
  if (!subUnit) return;
  const p = game.positionOf(subUnit); if (!p) return;
  const s = game.rig.project(p.x, p.y + 4, p.z); if (!s) return;
  const el = $("subtitle");
  el.style.left = `${Math.max(120, Math.min(innerWidth - 120, s.x))}px`; el.style.top = `${Math.max(90, s.y - 20)}px`;
}

const feedLabelOf = (u: Unit) => (feedStates.length > 1 ? feedStates.find((f) => f.ref.id === u.feed)?.ref.label : undefined);

function select(id: string | null) {
  selectedId = id; game.select(id);
  const rap = $("rap");
  const u = id ? shown.find((x) => x.id === id) : undefined;
  if (!u) { rap.hidden = true; return; }
  renderRap(rap, u, () => select(null), () => game.focusUnit(u.id), effectiveParked(), feedLabelOf(u));
  say(u);
}

function apply() {
  const now = Date.now();
  const minutes = effectiveParked();
  shown = visibleUnits(all, minutes, now, showRetired);
  const parkedCount = shown.filter((u) => parkedInfo(u, minutes, now)?.kind === "parked").length;
  const stoppedTotal = update.stoppedTotal;
  retiredCount = Math.max(0, stoppedTotal - parkedCount);
  if (selectedId && !shown.some((u) => u.id === selectedId)) select(null);
  game.setOptions({ parkedMinutes: minutes, shootouts });
  game.setUnits(shown);
  game.setGangStatus(statuses);
  const live = shown.filter((u) => u.state !== "stopped");
  board.update(live, statuses);
  const counts: Partial<Record<ProviderId, number>> = {};
  for (const u of live) if (u.state === "running") counts[u.provider] = (counts[u.provider] ?? 0) + 1;
  blips.set(game.layout, statuses, counts);
  radar.set(game.layout, shown, (id) => { const p = game.positionOf(id); return p && { x: p.x, z: p.z }; });
  renderBar();
  const u = selectedId ? shown.find((x) => x.id === selectedId) : undefined;
  if (u && !$("rap").hidden) renderRap($("rap"), u, () => select(null), () => game.focusUnit(u.id), minutes, feedLabelOf(u));
}

function renderBar() {
  const bar = $("bar");
  bar.innerHTML = `<button id="b-over" title="Show the whole city (Home)">CITY</button>
    <button id="b-ret" class="${showRetired ? "on" : ""}" ${retiredCount || showRetired ? "" : "disabled"} title="Parked cars and boats stay for ${effectiveParked()} minutes after they stop; older retired sandboxes are hidden by default">${showRetired ? "HIDE" : "+" + retiredCount} RETIRED</button>
    <button id="b-mute" class="${isMuted() ? "" : "on"}" title="Mob voice lines and street sounds">${isMuted() ? "SOUND OFF" : "SOUND ON"}</button>
    <button id="b-set" class="${$("settings").hidden ? "" : "on"}" title="Parked window, shootouts">SETTINGS</button>
    <a href="https://github.com/goums/sandbox-mafia" target="_blank" rel="noopener">SOURCE</a>`;
  $("b-over").onclick = () => game.overview();
  $("b-ret").onclick = () => { showRetired = !showRetired; apply(); };
  $("b-mute").onclick = () => { setMuted(!isMuted()); audio.setMuted(isMuted()); renderBar(); };
  $("b-set").onclick = () => { $("settings").hidden = !$("settings").hidden; renderSettings(); renderBar(); };
}

const feedDot = (f: FeedStatus) => (f.state === "ok" ? "ok" : f.state === "error" ? "bad" : "wait");
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function renderSettings() {
  const el = $("settings");
  if (el.hidden) return;
  const typing = el.querySelector<HTMLInputElement>("#s-url");
  const typed = typing?.value ?? "", focused = !!typing && document.activeElement === typing;
  const cap = update.recentMinutes;
  const opts = [5, 15, 30, 60, 120, 240].filter((m) => !cap || m <= cap || m === effectiveParked()).map((m) => `<option value="${m}" ${m === effectiveParked() ? "selected" : ""}>${m < 60 ? `${m} min` : `${m / 60} h`}</option>`).join("");
  const rows = update.feeds.map((f) => `<li class="${feedDot(f)}" title="${esc(f.error ?? f.ref.url)}"><i></i><span>${esc(f.ref.origin === "demo" ? "Demo feed (fake)" : f.ref.label)}</span><small>${f.state === "error" ? esc(f.error ?? "error") : `${f.units} units`}</small>${f.ref.origin === "user" ? `<button data-rm="${esc(f.ref.id)}" aria-label="Remove feed">×</button>` : ""}</li>`).join("");
  el.innerHTML = `<h4>SETTINGS</h4>
    <label>Parked stays for <select id="s-park">${opts}</select></label>
    <p>A sandbox that stopped recently stays as a dimmed parked car or a tied-up boat for this long, then fades out.${cap ? ` Feeds only carry stops from the last ${cap} minutes.` : ""}</p>
    <label>Shutdown shootouts <input id="s-shoot" type="checkbox" ${shootouts ? "checked" : ""}></label>
    <p>When a sandbox stops, a rival pulls up for a short cartoon shootout before it parks. Sound follows the SOUND button.</p>
    <h4>FEEDS</h4>
    <ul class="feeds">${rows || "<li><span>No feeds</span></li>"}</ul>
    <form id="s-add"><input id="s-url" type="text" placeholder="https://…/feed.json" spellcheck="false" autocomplete="off"><button>ADD</button></form>
    <p id="s-err" class="err" hidden></p>
    <label>Demo feed (fake gangs) <input id="s-demo" type="checkbox" ${demoEnabled ? "checked" : ""}></label>
    <p>A feed is an anonymous, read-only snapshot a producer publishes: no names, no keys. Run your own with <code>${PRODUCER_ONE_LINER}</code>, then <a href="#" id="s-local" title="${LOCAL_PRODUCER_URL}">add the local producer</a>.</p>`;
  if (typed) $<HTMLInputElement>("s-url").value = typed;
  if (focused) $<HTMLInputElement>("s-url").focus();
  $<HTMLSelectElement>("s-park").onchange = (e) => { parkedMinutes = Number((e.target as HTMLSelectElement).value); localStorage.setItem("mafia-parked-min", String(parkedMinutes)); apply(); };
  $<HTMLInputElement>("s-shoot").onchange = (e) => { shootouts = (e.target as HTMLInputElement).checked; localStorage.setItem("mafia-shootouts", shootouts ? "1" : "0"); apply(); };
  $<HTMLInputElement>("s-demo").onchange = (e) => { demoEnabled = (e.target as HTMLInputElement).checked; localStorage.setItem("mafia-demo", demoEnabled ? "1" : "0"); syncFeeds(); };
  const add = (text: string) => {
    const r = normalizeFeedUrl(text), err = $("s-err");
    if ("error" in r) { err.hidden = false; err.textContent = r.error; return; }
    if (userFeeds.length >= MAX_USER_FEEDS) { err.hidden = false; err.textContent = `At most ${MAX_USER_FEEDS} feeds.`; return; }
    err.hidden = true;
    if (!userFeeds.some((f) => f.url === r.url)) { userFeeds = [...userFeeds, feedRef(r.url, "user")]; saveUserFeeds(userFeeds); if (stored("mafia-demo") === null) demoEnabled = false; syncFeeds(); }
  };
  $<HTMLFormElement>("s-add").onsubmit = (e) => { e.preventDefault(); add($<HTMLInputElement>("s-url").value); };
  $("s-local").onclick = (e) => { e.preventDefault(); add(LOCAL_PRODUCER_URL); };
  for (const b of el.querySelectorAll<HTMLButtonElement>("button[data-rm]")) b.onclick = () => { userFeeds = userFeeds.filter((f) => f.id !== b.dataset.rm); saveUserFeeds(userFeeds); syncFeeds(); };
}
addEventListener("keydown", (e) => { if (e.key === "Home") game.overview(); if (e.key === "Escape") { select(null); $("settings").hidden = true; renderBar(); } });

function setBadge() {
  const el = $("mode");
  const real = update.feeds.filter((f) => f.ref.origin !== "demo");
  if (!real.length) { el.className = "badge demo"; el.textContent = "DEMO · FAKE GANGS"; return; }
  const up = real.filter((f) => f.state === "ok").length;
  el.className = "badge live"; el.textContent = `LIVE · ${up}/${real.length} FEED${real.length === 1 ? "" : "S"} · ${update.families.ok}/${update.families.configured} FAMILIES IN TOWN`;
}

function gate(show: boolean) {
  const el = $("gate");
  el.hidden = !show;
  if (!show) return;
  el.innerHTML = `<b>Demo with fake gangs.</b> To see real sandboxes, add an anonymous activity feed in SETTINGS, or run a feed producer on your machine (keys stay there):<code>${PRODUCER_ONE_LINER}</code><button>Copy</button><a href="https://github.com/goums/sandbox-mafia#feeds-your-own-sandboxes" target="_blank" rel="noopener">How feeds work</a>`;
  el.querySelector("button")!.addEventListener("click", (e) => { void navigator.clipboard?.writeText(PRODUCER_ONE_LINER); (e.target as HTMLElement).textContent = "Copied"; });
}

function receive(feeds: FeedStatus[]) {
  feedStates = feeds;
  if (view !== "all" && !feeds.some((f) => f.ref.id === view)) view = "all";
  rebuild();
}

/** Re-merge the feeds for the selected view and redraw everything that depends on it. */
function rebuild() {
  update = mergeFeeds(feedStates, view);
  all = update.units; statuses = update.statuses; serverParked = update.recentMinutes ?? serverParked;
  setBadge(); renderViews(); apply(); renderSettings();
}

const offlineOf = (f: FeedStatus) => !f.data && f.state !== "loading";

function renderViews() {
  const el = $("views"), offline = $("offline");
  const feeds = feedStates;
  el.hidden = feeds.length < 2;
  if (feeds.length >= 2) {
    el.innerHTML = [`<button data-view="all" class="${view === "all" ? "on" : ""}">ALL</button>`, ...feeds.map((f) => `<button data-view="${esc(f.ref.id)}" class="${view === f.ref.id ? "on" : ""} ${f.data ? (f.state === "error" ? "stale" : "up") : offlineOf(f) ? "down" : "wait"}" title="${esc(f.ref.label)}"><i></i>${esc(f.ref.short)}${offlineOf(f) ? " · OFFLINE" : ""}</button>`)].join("");
    for (const b of el.querySelectorAll<HTMLButtonElement>("button")) b.onclick = () => { view = b.dataset.view!; localStorage.setItem("mafia-view", view); rebuild(); };
  }
  const f = view === "all" ? undefined : feeds.find((x) => x.ref.id === view);
  offline.hidden = !(f && offlineOf(f));
  if (f && offlineOf(f)) offline.innerHTML = `<b>${esc(f.ref.label)}</b><span>isn't answering yet. It is probably not live: coming soon.</span><small>${esc(f.ref.url)} · checking again shortly${f.error ? ` (${esc(f.error)})` : ""}</small>`;
}

let userFeeds: FeedRef[] = loadUserFeeds();
const forceDemo = params.get("demo") === "1";
let fixedFeeds: FeedRef[] = [...seedFeeds(), ...paramFeeds(params)];
let demoEnabled = false;
const source: FleetSource = createFeedSource({ demo: demoLoader({ seed: Number(params.get("seed")) || 1931, scale: Number(params.get("scale")) || 1, churn: params.get("churn") !== "0", shutdowns: params.get("shutdowns") !== "0", shutdownSeconds: Number(params.get("shutdown")) || 20 }) });

/** The feeds the city reads right now: configured feeds, plus the demo when it is switched on (by default only while there is no real feed). */
function syncFeeds() {
  const feeds = forceDemo ? fixedFeeds.filter((f) => f.origin === "param") : dedupeFeeds([...fixedFeeds, ...userFeeds]);
  source.setFeeds(demoEnabled || !feeds.length ? [...feeds, DEMO_FEED] : feeds);
  gate(!feeds.length);
  renderSettings();
}

/** Running from this app's own local server (not Vite, not Pages): its /logo proxy gives WebGL same-origin logos, and a producer on 127.0.0.1:8787 is probably meant for it. */
async function probeLocal(): Promise<FeedRef | undefined> {
  if (!["127.0.0.1", "localhost"].includes(location.hostname)) return;
  try {
    const logo = await fetch("./logo/boat", { method: "HEAD", signal: AbortSignal.timeout(1500) });
    if (logo.ok && (logo.headers.get("content-type") ?? "").startsWith("image/")) setLogoBase("./logo");
  } catch { /* no proxy: logos load straight from the providers */ }
  try {
    const res = await fetch(LOCAL_PRODUCER_URL, { signal: AbortSignal.timeout(1500), credentials: "omit", referrerPolicy: "no-referrer" });
    if (res.ok) { parseFeed(await res.json(), "probe"); return feedRef(LOCAL_PRODUCER_URL, "local"); }
  } catch { /* nothing running there */ }
}

function startLineup() {
  setBadge();
  if (params.get("logos") === "local") setLogoBase("./logo");
  const fleet: Unit[] = GANG_IDS.map((g, i) => ({ id: `${g}:lineup`, provider: g, name: `${GANGS[g].member} #${i + 1}`, state: "running", vcpu: 4, memGb: 8, project: "lineup", createdAt: new Date(Date.now() - 3.6e6).toISOString() }));
  all = fleet; shown = fleet;
  board.update(shown); radar.set(game.layout, shown, () => undefined);
  const placed = game.setLineup(fleet);
  const labels = placed.map((p) => { const el = document.createElement("div"); el.className = "lineup-label"; const g = GANGS[p.id.split(":")[0] as ProviderId]; el.style.setProperty("--c", g.palette.neon); el.innerHTML = `<b>${g.provider}</b><small>${g.name}</small>`; $("hud").appendChild(el); return { el, p }; });
  game.onFrame(() => { for (const { el, p } of labels) { const s = game.rig.project(p.x, 0.2, p.z + 5.4); if (s) { el.style.left = `${s.x}px`; el.style.top = `${s.y}px`; } } });
  $("gate").hidden = true; $("rap").hidden = true; document.body.classList.add("lineup");
  (window as unknown as { __mafia: unknown }).__mafia = { game, select, get units() { return shown; }, stats: () => game.stats() };
}

async function boot() {
  if (params.get("lineup") === "1") { startLineup(); return; }
  source.start(receive);
  const local = await probeLocal();
  if (local) fixedFeeds = dedupeFeeds([...fixedFeeds, local]);
  const choice = stored("mafia-demo");
  demoEnabled = forceDemo || choice === "1";
  syncFeeds();
  game.rig.overview(true);
  (window as unknown as { __mafia: unknown }).__mafia = { game, select, get units() { return shown; }, stats: () => game.stats() };
}
void boot();
