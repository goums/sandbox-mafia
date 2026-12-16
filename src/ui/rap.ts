import { GANGS, logoHtml } from "../gangs";
import type { Unit } from "../types";
import { heatOf, rideOf, sinceOf, STATE_LABEL } from "./flavor";
import { parkedInfo } from "../parked";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** The selection "rap sheet": a police-file card for one sandbox. */
export function renderRap(el: HTMLElement, u: Unit, onClose: () => void, onFocus: () => void, parkedMinutes = 30) {
  const g = GANGS[u.provider];
  const ride = u.provider === "boat" ? { ...rideOf(u), name: (["Dinghy", "Speedboat", "Cabin cruiser", "Workboat", "Motor yacht", "Superyacht"])[rideOf(u).tier] } : rideOf(u);
  const heat = heatOf(u);
  const parked = parkedInfo(u, parkedMinutes, Date.now());
  const stars = Array.from({ length: 5 }, (_, i) => `<span class="${i < heat ? "on" : ""}">★</span>`).join("");
  const charges = u.command ? `Caught red-handed running <code>${esc(u.command)}</code>` : u.state === "sleeping" ? "Suspected of loitering. Asleep at the wheel." : u.state === "error" ? "Resisting a build. Currently in custody." : u.state === "deploying" ? "Entering the city without a permit." : u.state === "stopped" ? (parked?.kind === "parked" ? `Taken out ${sinceOf(u.stoppedAt)} ago. Parked until the heat dies down.` : "Retired. Case closed.") : "No priors on file.";
  const meta = Object.entries(u.metadata ?? {}).slice(0, 6).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(String(v))}</dd>`).join("");
  el.hidden = false;
  el.style.setProperty("--c", g.palette.primary); el.style.setProperty("--n", g.palette.neon);
  el.className = `state-${u.state}`;
  el.innerHTML = `
    <button class="x" aria-label="Close">×</button>
    <div class="head"><i class="em">${logoHtml(u.provider, 54)}</i><div><small>RAP SHEET · ${esc(g.provider.toUpperCase())}</small><h3>${esc(u.name)}</h3><p>${esc(g.member)} of <b>${esc(g.provider)}</b> — ${esc(g.name)}</p></div></div>
    <div class="stat"><span class="pill">${parked?.kind === "parked" ? "Parked" : STATE_LABEL[u.state]}</span><span class="heat" title="Heat: bigger rides draw more attention">${stars}</span></div>
    <p class="charge">${charges}</p>
    <dl>
      <dt>Safehouse</dt><dd>${esc(u.project?.trim() || "Freelancer (no turf)")}</dd>
      <dt>${u.provider === "boat" ? "Boat" : "Ride"}</dt><dd>${ride.name} · ${u.vcpu ?? "?"} vCPU · ${u.memGb ?? "?"} GB</dd>
      <dt>On the streets</dt><dd>${sinceOf(u.createdAt)}</dd>
      <dt>Last seen</dt><dd>${esc(u.region ?? "unknown")}</dd>
      <dt>Boss</dt><dd>${esc(g.boss)}</dd>
      <dt>Alias</dt><dd class="mono">${esc(u.providerId)}</dd>
      <dt>Provider state</dt><dd class="mono">${esc(u.rawState ?? u.state)}</dd>
      ${meta}
    </dl>
    <div class="acts"><button class="go">Follow</button></div>`;
  el.querySelector(".x")!.addEventListener("click", onClose);
  el.querySelector(".go")!.addEventListener("click", onFocus);
}
