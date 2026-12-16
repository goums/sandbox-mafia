import { GANG_BASE } from "../gangs/defs";
import type { CityLayout } from "../layout";
import type { CameraRig } from "../camera";
import type { Unit } from "../types";

const STATE_COLOR: Record<string, string> = { running: "#ffffff", deploying: "#00e5ff", sleeping: "#8a86a8", error: "#ff2d4d", stopped: "#4a4660", stopping: "#8a86a8" };

/** GTA-style radar: turfs in gang colours, unit dots by state, the camera frustum. Click to fly. */
export function createRadar(canvas: HTMLCanvasElement, rig: CameraRig, flyTo: (x: number, z: number) => void) {
  const ctx = canvas.getContext("2d")!;
  let layout: CityLayout | undefined;
  let units: Unit[] = [];
  let pos: (id: string) => { x: number; z: number } | undefined = () => undefined;
  let acc = 0;
  const dpr = Math.min(2, devicePixelRatio || 1);
  const W = 300, H = 190;
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
  const toPx = (x: number, z: number) => { const b = layout!.bounds; return { x: 8 + ((x - b.x0) / (b.x1 - b.x0)) * (W - 16), y: 8 + ((z - b.z0) / (b.z1 - b.z0)) * (H - 16) }; };
  canvas.addEventListener("pointerdown", (e) => {
    if (!layout) return;
    const r = canvas.getBoundingClientRect(), b = layout.bounds;
    const x = b.x0 + ((e.clientX - r.left - 8) / (W - 16)) * (b.x1 - b.x0), z = b.z0 + ((e.clientY - r.top - 8) / (H - 16)) * (b.z1 - b.z0);
    flyTo(x, z);
  });
  function draw() {
    if (!layout) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (const t of layout.turfs) {
      const a = toPx(t.rect.x0, t.rect.z0), b = toPx(t.rect.x1, t.rect.z1);
      const civic = t.id === "plaza" || t.id === "park";
      const c = t.id === "free" ? "#8a86a8" : t.id === "plaza" ? "#ffd166" : t.id === "park" ? "#3dd68c" : GANG_BASE[t.id].palette.primary;
      ctx.fillStyle = c + (civic ? "22" : "55"); ctx.fillRect(a.x + 1, a.y + 1, b.x - a.x - 2, b.y - a.y - 2);
      ctx.strokeStyle = c + "cc"; ctx.lineWidth = 1; ctx.strokeRect(a.x + 1.5, a.y + 1.5, b.x - a.x - 3, b.y - a.y - 3);
      if (t.id !== "plaza" && t.id !== "park" && t.id !== "free") { ctx.fillStyle = "#fff"; ctx.font = "700 8px system-ui"; ctx.textAlign = "center"; ctx.fillText(GANG_BASE[t.id].tag, (a.x + b.x) / 2, a.y + 10); }
    }
    for (const u of units) {
      const p = pos(u.id); if (!p) continue;
      const q = toPx(p.x, p.z);
      ctx.fillStyle = STATE_COLOR[u.state] ?? "#fff";
      ctx.fillRect(q.x - 1, q.y - 1, 2, 2);
    }
    const v = rig.view();
    ctx.strokeStyle = "#00e5ff"; ctx.lineWidth = 1.5; ctx.beginPath();
    v.corners.forEach((c, i) => { const q = toPx(c.x, c.z); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
    ctx.closePath(); ctx.stroke();
  }
  return {
    set(l: CityLayout, list: Unit[], where: (id: string) => { x: number; z: number } | undefined) { layout = l; units = list; pos = where; draw(); },
    tick(dt: number) { acc += dt; if (acc > 0.12) { acc = 0; draw(); } },
  };
}
