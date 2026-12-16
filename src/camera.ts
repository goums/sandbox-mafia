import { PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from "three";
import type { CityLayout } from "./layout";

const PITCH = 56 * Math.PI / 180;
const FOV = 32;
const ground = new Plane(new Vector3(0, 1, 0), 0);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export interface CameraRig {
  camera: PerspectiveCamera;
  /** Per frame */
  update(dt: number): void;
  resize(width: number, height: number): void;
  /** Frame the whole city */
  overview(snap?: boolean): void;
  flyTo(x: number, z: number, distance?: number, snap?: boolean): void;
  setBounds(layout: CityLayout): void;
  /** Ray under a client position */
  rayAt(clientX: number, clientY: number): Raycaster;
  /** Project a world point to canvas CSS pixels, or null when behind the camera */
  project(x: number, y: number, z: number): { x: number; y: number } | null;
  /** Current look-at point and view corners on the ground, for the minimap */
  view(): { x: number; z: number; yaw: number; corners: Array<{ x: number; z: number }> };
  dispose(): void;
}

/** GTA-style chase-free top-down camera: fixed steep pitch, pan with WASD/arrows/drag, zoom with the wheel, Q/E rotate, pinch on touch. */
export function createCameraRig(canvas: HTMLCanvasElement, onClick: (ray: Raycaster, e: PointerEvent) => void, onHover: (ray: Raycaster | null) => void): CameraRig {
  const camera = new PerspectiveCamera(FOV, 1, 1, 3000);
  const ray = new Raycaster();
  const ndc = new Vector2();
  const tmp = new Vector3();
  let x = 0, z = 0, dist = 300, yaw = 0, tx = 0, tz = 0, td = 300, tyaw = 0;
  let isOverview = true;
  let width = 1, height = 1, minDist = 22, maxDist = 520;
  let bounds = { x0: -200, z0: -120, x1: 200, z1: 120 };
  let panBounds = bounds;
  const keys = new Set<string>();
  const pointers = new Map<number, { x: number; y: number }>();
  let dragging = false, downAt = { x: 0, y: 0 }, pinch = 0;
  const ac = new AbortController();
  const opts = { signal: ac.signal };

  function pose() {
    const flat = Math.cos(PITCH) * dist, up = Math.sin(PITCH) * dist;
    camera.position.set(x + Math.sin(yaw) * flat, up, z + Math.cos(yaw) * flat);
    camera.lookAt(x, 0, z);
    camera.updateMatrixWorld();
  }
  function rayAt(cx: number, cy: number) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(ndc.set(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2), camera);
    return ray;
  }
  function groundPoint(cx: number, cy: number) {
    const hit = rayAt(cx, cy).ray.intersectPlane(ground, tmp);
    return hit ? { x: hit.x, z: hit.z } : { x: x, z: z };
  }
  function fitDistance() {
    const w = bounds.x1 - bounds.x0, d = bounds.z1 - bounds.z0;
    const vfov = FOV * Math.PI / 180, hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
    const needH = (d * Math.sin(PITCH) + 20) / 2 / Math.tan(vfov / 2);
    const needW = (w + 20) / 2 / Math.tan(hfov / 2);
    return Math.max(needH, needW) * 1.12;
  }
  const rig: CameraRig = {
    camera,
    update(dt) {
      const pan = (dist * 0.9) * dt;
      const fwd = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0);
      const side = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
      if (fwd || side) {
        isOverview = false;
        tx += (Math.sin(yaw) * -fwd + Math.cos(yaw) * side) * pan;
        tz += (Math.cos(yaw) * -fwd - Math.sin(yaw) * side) * pan;
      }
      if (keys.has("q")) tyaw -= dt * 1.4;
      if (keys.has("e")) tyaw += dt * 1.4;
      tx = clamp(tx, panBounds.x0, panBounds.x1); tz = clamp(tz, panBounds.z0, panBounds.z1);
      const k = 1 - Math.exp(-dt * 7);
      x += (tx - x) * k; z += (tz - z) * k; dist += (td - dist) * k; yaw += (tyaw - yaw) * k;
      pose();
    },
    resize(w, h) { width = w; height = h; camera.aspect = w / h; camera.updateProjectionMatrix(); if (isOverview) { td = fitDistance(); maxDist = Math.max(maxDist, td * 1.15); } },
    overview(snap = false) {
      isOverview = true;
      tx = 0; tz = 0; tyaw = 0; td = fitDistance(); maxDist = Math.max(maxDist, td * 1.15);
      if (snap) { x = 0; z = 0; yaw = 0; dist = td; pose(); }
    },
    flyTo(px, pz, d = 60, snap = false) { isOverview = false; tx = px; tz = pz; td = clamp(d, minDist, maxDist); if (snap) { x = tx; z = tz; dist = td; pose(); } },
    setBounds(layout) { bounds = layout.bounds; panBounds = { ...layout.bounds, z0: Math.min(layout.bounds.z0, layout.harbor.rect.z0 + 20) }; maxDist = Math.max(520, fitDistance() * 1.15); if (isOverview) td = fitDistance(); },
    rayAt,
    project(px, py, pz) {
      tmp.set(px, py, pz).project(camera);
      if (tmp.z > 1) return null;
      return { x: (tmp.x * 0.5 + 0.5) * width, y: (-tmp.y * 0.5 + 0.5) * height };
    },
    view() {
      const corners = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => {
        ray.setFromCamera(ndc.set(a, b), camera);
        const hit = ray.ray.intersectPlane(ground, new Vector3());
        return hit ? { x: hit.x, z: hit.z } : { x, z };
      });
      return { x, z, yaw, corners };
    },
    dispose() { ac.abort(); },
  };

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const before = groundPoint(e.clientX, e.clientY);
    const next = clamp(td * Math.exp(clamp(e.deltaY * (e.deltaMode ? 0.04 : 0.0014), -0.5, 0.5)), minDist, maxDist);
    const f = 1 - next / td;
    tx += (before.x - tx) * f * 0.8; tz += (before.z - tz) * f * 0.8;
    td = next; isOverview = false;
  }, { ...opts, passive: false });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault(), opts);
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { downAt = { x: e.clientX, y: e.clientY }; dragging = false; }
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
  }, opts);
  canvas.addEventListener("pointermove", (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) { onHover(rayAt(e.clientX, e.clientY)); return; }
    if (pointers.size === 2) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      isOverview = false;
      if (pinch) td = clamp(td * pinch / d, minDist, maxDist);
      pinch = d; dragging = true; return;
    }
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    if (!dragging && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) dragging = true;
    if (dragging) {
      isOverview = false;
      if (e.buttons & 2 || e.shiftKey) tyaw -= dx * 0.006;
      else {
        const wpp = (2 * Math.tan(FOV * Math.PI / 360) * dist) / height;
        tx -= (Math.cos(yaw) * dx + Math.sin(yaw) * dy / Math.sin(PITCH)) * wpp;
        tz += (Math.sin(yaw) * dx - Math.cos(yaw) * dy / Math.sin(PITCH)) * wpp;
        x = tx; z = tz;
      }
      onHover(null);
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }, opts);
  const up = (e: PointerEvent) => {
    const had = pointers.delete(e.pointerId);
    if (had && !dragging && pointers.size === 0 && e.type === "pointerup") onClick(rayAt(e.clientX, e.clientY), e);
    if (pointers.size < 2) pinch = 0;
  };
  canvas.addEventListener("pointerup", up, opts);
  canvas.addEventListener("pointercancel", up, opts);
  canvas.addEventListener("pointerleave", () => onHover(null), opts);
  addEventListener("keydown", (e) => { if (!(e.target instanceof HTMLInputElement) && !e.metaKey && !e.ctrlKey) keys.add(e.key.toLowerCase()); }, opts);
  addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()), opts);
  addEventListener("blur", () => keys.clear(), opts);
  rig.overview(true);
  return rig;
}
