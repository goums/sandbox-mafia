import "./style.css";
import { createGame, type Game } from "./game";
import { createDemoSource, probeLocalSource, type FleetSource, type FleetUpdate, type Statuses } from "./fleet/source";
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
const ONE_LINER = "npx github:goums/sandbox-mafia";

let all: Unit[] = [];
let shown: Unit[] = [];
let showRetired = false;
let retiredCount = 0;
let selectedId: string | null = null;
let mode: "demo" | "live" = "demo";
let update: FleetUpdate = { units: [], statuses: {} };
let statuses: Statuses = {};
let source: FleetSource | undefined;
const stored = (k: string) => localStorage.getItem(k);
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

function select(id: string | null) {
  selectedId = id; game.select(id);
  const rap = $("rap");
  const u = id ? shown.find((x) => x.id === id) : undefined;
  if (!u) { rap.hidden = true; return; }
  renderRap(rap, u, () => select(null), () => game.focusUnit(u.id), effectiveParked());
  say(u);
}

function apply() {
  const now = Date.now();
  const minutes = effectiveParked();
  shown = visibleUnits(all, minutes, now, showRetired);
  const parkedCount = shown.filter((u) => parkedInfo(u, minutes, now)?.kind === "parked").length;
  const stoppedTotal = update.stoppedTotal ?? all.filter((u) => u.state === "stopped").length;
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
  if (u && !$("rap").hidden) renderRap($("rap"), u, () => select(null), () => game.focusUnit(u.id), minutes);
}

function renderBar() {
  const bar = $("bar");
  bar.innerHTML = `<button id="b-over" title="Show the whole city (Home)">CITY</button>
    <button id="b-ret" class="${showRetired ? "on" : ""}" ${retiredCount || showRetired ? "" : "disabled"} title="Parked cars and boats stay for ${effectiveParked()} minutes after they stop; older retired sandboxes are hidden by default">${showRetired ? "HIDE" : "+" + retiredCount} RETIRED</button>
    <button id="b-mute" class="${isMuted() ? "" : "on"}" title="Mob voice lines and street sounds">${isMuted() ? "SOUND OFF" : "SOUND ON"}</button>
    <button id="b-set" class="${$("settings").hidden ? "" : "on"}" title="Parked window, shootouts">SETTINGS</button>
    <a href="https://github.com/goums/sandbox-mafia" target="_blank" rel="noopener">SOURCE</a>`;
  $("b-over").onclick = () => game.overview();
  $("b-ret").onclick = () => { showRetired = !showRetired; apply(); refreshSource(); };
  $("b-mute").onclick = () => { setMuted(!isMuted()); audio.setMuted(isMuted()); renderBar(); };
  $("b-set").onclick = () => { $("settings").hidden = !$("settings").hidden; renderSettings(); renderBar(); };
}

function renderSettings() {
  const el = $("settings");
  if (el.hidden) return;
  const opts = [5, 15, 30, 60, 120, 240].map((m) => `<option value="${m}" ${m === effectiveParked() ? "selected" : ""}>${m < 60 ? `${m} min` : `${m / 60} h`}</option>`).join("");
  el.innerHTML = `<h4>SETTINGS</h4>
    <label>Parked stays for <select id="s-park">${opts}</select></label>
    <p>A sandbox that stopped recently stays as a dimmed parked car or a tied-up boat for this long, then fades out. Older ones are under "+N retired". Server default: SANDBOXMAFIA_PARKED_MINUTES.</p>
    <label>Shutdown shootouts <input id="s-shoot" type="checkbox" ${shootouts ? "checked" : ""}></label>
    <p>When a sandbox stops, a rival pulls up for a short cartoon shootout before it parks. Sound follows the SOUND button.</p>`;
  $<HTMLSelectElement>("s-park").onchange = (e) => { parkedMinutes = Number((e.target as HTMLSelectElement).value); localStorage.setItem("mafia-parked-min", String(parkedMinutes)); apply(); refreshSource(); };
  $<HTMLInputElement>("s-shoot").onchange = (e) => { shootouts = (e.target as HTMLInputElement).checked; localStorage.setItem("mafia-shootouts", shootouts ? "1" : "0"); apply(); };
}
addEventListener("keydown", (e) => { if (e.key === "Home") game.overview(); if (e.key === "Escape") { select(null); $("settings").hidden = true; renderBar(); } });

function setBadge() {
  const el = $("mode");
  if (mode === "demo") { el.className = "badge demo"; el.textContent = "DEMO · FAKE GANGS"; }
  else {
    const ok = update.families?.ok ?? 0, conf = update.families?.configured ?? 0;
    el.className = "badge live"; el.textContent = `LIVE · LOCAL · ${ok}/${conf} FAMILIES IN TOWN`;
  }
}

function gate(show: boolean) {
  const el = $("gate");
  el.hidden = !show;
  if (!show) return;
  el.innerHTML = `<b>Hosted demo with fake gangs.</b> To see your own sandboxes, run it on your machine (keys stay local):<code>${ONE_LINER}</code><button>Copy</button><a href="https://github.com/goums/sandbox-mafia#quick-start" target="_blank" rel="noopener">How</a>`;
  el.querySelector("button")!.addEventListener("click", (e) => { void navigator.clipboard?.writeText(ONE_LINER); (e.target as HTMLElement).textContent = "Copied"; });
}

function receive(next: FleetUpdate) {
  update = next; all = next.units; statuses = next.statuses; serverParked = next.parkedMinutes ?? serverParked;
  setBadge(); apply();
}

const refreshSource = () => source?.refresh({ retired: showRetired, parkedMinutes: effectiveParked() });

function useSource(next: FleetSource) {
  source?.stop(); source = next; mode = next.kind;
  next.start(receive);
}

function startLineup() {
  mode = "demo"; setBadge();
  if (params.get("logos") === "local") setLogoBase("./logo");
  const fleet: Unit[] = GANG_IDS.map((g, i) => ({ id: `${g}:lineup`, provider: g, providerId: `lineup-${i}`, name: `${GANGS[g].member} #${i + 1}`, state: "running", vcpu: 4, memGb: 8, project: "lineup", createdAt: new Date(Date.now() - 3.6e6).toISOString() }));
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
  const forceDemo = params.get("demo") === "1";
  const local = forceDemo ? null : await probeLocalSource({ retired: false, parkedMinutes });
  if (local) {
    setLogoBase("./logo"); useSource(local.source); gate(false);
    if (!local.first.units.length) toast("The city is quiet. No sandboxes are running right now.");
  } else {
    useSource(createDemoSource({ seed: Number(params.get("seed")) || 1931, scale: Number(params.get("scale")) || 1, churn: params.get("churn") !== "0", shutdowns: params.get("shutdowns") !== "0", shutdownSeconds: Number(params.get("shutdown")) || 20 }));
    gate(!forceDemo || params.get("gate") === "1");
  }
  game.rig.overview(true);
  (window as unknown as { __mafia: unknown }).__mafia = { game, select, get units() { return shown; }, stats: () => game.stats() };
}
void boot();
