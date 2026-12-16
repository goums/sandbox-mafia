import { GANGS, logoHtml, logoInfo } from "../gangs";
import { crownPlate } from "../city/headquarters";
import type { CameraRig } from "../camera";
import type { CityLayout } from "../layout";
import { GANG_IDS, type ProviderId } from "../types";

/**
 * The family's real logo placed on its HQ sign, for providers whose logo cannot be used as a 3D texture (their server sends no CORS header and no local proxy is
 * available): the 3D sign keeps a plain monogram there and this overlay shows the real mark in its place. Logo only: no frame, no text.
 */
export function createBlips(root: HTMLElement, rig: CameraRig, onPick: (id: ProviderId) => void) {
  const els = new Map<ProviderId, HTMLElement>();
  let layout: CityLayout | undefined;
  let status: Partial<Record<ProviderId, string>> = {};
  for (const id of GANG_IDS) {
    const el = document.createElement("button");
    el.className = "blip"; el.title = GANGS[id].provider; el.setAttribute("aria-label", GANGS[id].provider);
    el.innerHTML = `<i>${logoHtml(id, 40)}</i>`;
    el.addEventListener("click", () => onPick(id));
    root.appendChild(el); els.set(id, el);
  }
  return {
    set(l: CityLayout, gangStatus: Partial<Record<ProviderId, string>>) { layout = l; status = gangStatus; },
    update() {
      if (!layout) return;
      const cam = rig.camera.position;
      for (const [id, el] of els) {
        if (logoInfo(id).canTexture) { el.style.display = "none"; continue; }
        const turf = layout.turfOf(id), hq = turf.hq;
        const plate = crownPlate(id, turf.tier, cam.y);
        const c = rig.project(hq.x, plate.y, hq.z);
        const e = rig.camera.matrixWorldInverse.elements;
        const depth = -(e[2] * hq.x + e[6] * plate.y + e[10] * hq.z + e[14]);
        const ppu = depth > 0 ? innerHeight * .5 * rig.camera.projectionMatrix.elements[5] / depth : 0;
        const size = plate.size * ppu;
        if (!c || size < 10 || c.x < -40 || c.y < -40 || c.x > innerWidth + 40 || c.y > innerHeight + 40) { el.style.display = "none"; continue; }
        const cx = c.x + plate.offset * ppu;
        el.style.display = "";
        el.style.width = el.style.height = `${size.toFixed(1)}px`;
        el.style.transform = `translate(${cx.toFixed(1)}px, ${c.y.toFixed(1)}px) translate(-50%, -50%)`;
        el.classList.toggle("dim", status[id] === "dormant" || status[id] === "error");
      }
    },
  };
}
