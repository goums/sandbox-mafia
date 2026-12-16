import { GANGS, logoHtml, logoInfo } from "../gangs";
import type { CameraRig } from "../camera";
import type { CityLayout } from "../layout";
import { GANG_IDS, type ProviderId } from "../types";

/** Map blips with the family's real logo over its HQ, shown only for providers whose logo cannot be used as a 3D texture (their server sends no CORS header and no local proxy is available), so the real logo still appears over the HQ. */
export function createBlips(root: HTMLElement, rig: CameraRig, onPick: (id: ProviderId) => void) {
  const els = new Map<ProviderId, HTMLElement>();
  let layout: CityLayout | undefined;
  let status: Partial<Record<ProviderId, string>> = {};
  let counts: Partial<Record<ProviderId, number>> = {};
  for (const id of GANG_IDS) {
    const g = GANGS[id];
    const el = document.createElement("button");
    el.className = "blip"; el.style.setProperty("--c", g.palette.neon);
    el.innerHTML = `<i>${logoHtml(id, 26)}</i><b>${g.provider}</b><small></small>`;
    el.addEventListener("click", () => onPick(id));
    root.appendChild(el); els.set(id, el);
  }
  return {
    set(l: CityLayout, gangStatus: Partial<Record<ProviderId, string>>, unitCounts: Partial<Record<ProviderId, number>>) { layout = l; status = gangStatus; counts = unitCounts; },
    update() {
      if (!layout) return;
      const dist = rig.camera.position.length();
      for (const [id, el] of els) {
        const hq = layout.turfOf(id).hq;
        const p = rig.project(hq.x, 16, hq.z + 4);
        const near = dist < 150;
        const board = p && p.x > innerWidth - 370 && p.y < 700;
        if (!p || p.x < -40 || p.y < -40 || board || logoInfo(id).canTexture) { el.style.display = "none"; continue; }
        el.style.display = "";
        el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
        el.classList.toggle("near", near);
        el.classList.toggle("dim", status[id] === "dormant" || status[id] === "error");
        const n = counts[id] ?? 0;
        el.querySelector("small")!.textContent = status[id] === "dormant" ? "no key" : `${n} on the job`;
      }
    },
  };
}
