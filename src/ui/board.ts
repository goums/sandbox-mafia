import { GANGS, logoHtml } from "../gangs";
import { computeGangScores, type GangScore, type ScoreBy } from "../score";
import type { ProviderId, Unit } from "../types";

export interface BoardOptions {
  el: HTMLElement;
  onHover(id: ProviderId | null): void;
  onPick(id: ProviderId): void;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** "Biggest gang" scoreboard HUD. Renders computeGangScores(fleet); nothing else is computed here. */
export function createBoard(o: BoardOptions) {
  let by: ScoreBy = (localStorage.getItem("mafia-score-by") as ScoreBy) === "vcpu" ? "vcpu" : "units";
  let last: Unit[] = [];
  let status: Partial<Record<ProviderId, string>> = {};
  o.el.innerHTML = `<h2><button class="fold" title="Show or hide the scoreboard" aria-label="Fold scoreboard">▾</button><span>BIGGEST GANG</span><div class="seg" role="group" aria-label="Rank by"><button data-by="units">UNITS</button><button data-by="vcpu">vCPU</button></div></h2><ol></ol><div class="sum"></div>`;
  const stored = localStorage.getItem("mafia-board-folded");
  const fold = (on: boolean) => { o.el.classList.toggle("folded", on); localStorage.setItem("mafia-board-folded", on ? "1" : "0"); };
  o.el.classList.toggle("folded", stored === null ? innerWidth < 1700 : stored === "1");
  o.el.querySelector<HTMLButtonElement>(".fold")!.addEventListener("click", () => fold(!o.el.classList.contains("folded")));
  const list = o.el.querySelector("ol")!, sum = o.el.querySelector(".sum")!;
  o.el.querySelectorAll<HTMLButtonElement>("[data-by]").forEach((b) => b.addEventListener("click", () => { by = b.dataset.by as ScoreBy; localStorage.setItem("mafia-score-by", by); render(); }));
  list.addEventListener("pointerover", (e) => { const li = (e.target as HTMLElement).closest<HTMLElement>("li[data-gang]"); o.onHover((li?.dataset.gang as ProviderId) ?? null); });
  list.addEventListener("pointerleave", () => o.onHover(null));
  list.addEventListener("click", (e) => { const li = (e.target as HTMLElement).closest<HTMLElement>("li[data-gang]"); if (li) o.onPick(li.dataset.gang as ProviderId); });

  function row(s: GangScore, max: number) {
    const g = GANGS[s.gang];
    const value = by === "units" ? s.running : s.vcpu;
    const pct = max > 0 ? Math.max(value > 0 ? 6 : 0, Math.round((value / max) * 100)) : 0;
    const st = status[s.gang];
    const note = st === "dormant" ? `<span class="note">NO KEY</span>` : st === "error" ? `<span class="note err">LOCKED OUT</span>` : "";
    return `<li data-gang="${s.gang}" style="--c:${g.palette.primary};--n:${g.palette.neon}" class="${s.running ? "" : "idle"}" title="${esc(g.provider)} — ${esc(g.name)} · boss ${esc(g.boss)}">
      <b class="rk">${s.rank}</b><i class="em">${logoHtml(s.gang, 30)}</i>
      <span class="nm"><strong>${esc(g.provider)}</strong><small class="epi">${esc(g.name)}</small>${note}<em class="bar"><u style="width:${pct}%"></u></em></span>
      <span class="nu"><b>${s.running}</b><small>run</small></span><span class="nu v"><b>${s.vcpu}</b><small>vCPU</small></span></li>`;
  }
  function render() {
    const scores = computeGangScores(last, by);
    const max = by === "units" ? scores[0]?.running ?? 0 : scores[0]?.vcpu ?? 0;
    o.el.querySelectorAll<HTMLButtonElement>("[data-by]").forEach((b) => b.classList.toggle("on", b.dataset.by === by));
    list.innerHTML = scores.map((s) => row(s, max)).join("");
    const running = scores.reduce((n, s) => n + s.running, 0), vcpu = scores.reduce((n, s) => n + s.vcpu, 0);
    sum.textContent = `${running} on the job · ${vcpu} vCPU across ${scores.filter((s) => s.running).length} families`;
  }
  render();
  return {
    update(units: Unit[], gangStatus: Partial<Record<ProviderId, string>> = {}) { last = units; status = gangStatus; render(); },
  };
}
