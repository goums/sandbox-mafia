import { PerspectiveCamera, Scene, WebGLRenderer } from "three";
import { createCameraRig, type CameraRig } from "./camera";
import type { CityRenderer, FxPipeline, GangStatus, UnitLayer, UnitOptions } from "./contracts";
import type { Audio } from "./audio";
import { createCity } from "./city";
import { createFx } from "./fx";
import { createUnitLayer } from "./units";
import { createPlanner, type CityLayout, type TurfId } from "./layout";
import type { ProviderId, Unit } from "./types";

export interface GameOptions {
  container: HTMLElement;
  onPick(unitId: string | null, ev: PointerEvent): void;
  onHover(unitId: string | null): void;
  audio?: Audio;
}

export interface Game {
  rig: CameraRig;
  layout: CityLayout;
  setUnits(units: Unit[]): void;
  setGangStatus(status: Partial<Record<ProviderId, GangStatus>>): void;
  setOptions(o: UnitOptions): void;
  select(id: string | null): void;
  highlightTurf(id: TurfId | null): void;
  focusUnit(id: string): void;
  focusTurf(id: TurfId): void;
  overview(): void;
  /** Lineup render mode: park one unit per entry in two rows on the freelancers' yard, frozen in showcase pose. Pass null to leave. Returns each unit's slot position. */
  setLineup(list: Unit[] | null): Array<{ id: string; x: number; z: number }>;
  positionOf(id: string): { x: number; y: number; z: number } | undefined;
  /** Frame callback with the camera rig, after the scene updated */
  onFrame(fn: (dt: number) => void): void;
  stats(): { fps: number; updateMs: number; submitMs: number; level: number; drawn: number; calls: number; triangles: number; byState: Record<string, number> };
  dispose(): void;
}

export function createGame(opts: GameOptions): Game {
  const canvas = document.createElement("canvas");
  canvas.className = "stage-canvas";
  opts.container.appendChild(canvas);
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new Scene();

  let city!: CityRenderer, units!: UnitLayer, fx!: FxPipeline;
  let hovered: string | null = null;
  const pickAt = (ray: import("three").Raycaster) => units.pick(ray);
  const rig = createCameraRig(
    canvas,
    (ray, e) => opts.onPick(pickAt(ray), e),
    (ray) => { const id = ray ? pickAt(ray) : null; if (id !== hovered) { hovered = id; units.setHovered(id); opts.onHover(id); canvas.style.cursor = id ? "pointer" : ""; } },
  );
  const camera: PerspectiveCamera = rig.camera;
  city = createCity({ scene, renderer });
  units = createUnitLayer({ scene, renderer, sfx: (name, at) => opts.audio?.play(name, at) });
  units.setCamera?.(camera);
  fx = createFx({ renderer, scene, camera });

  const planner = createPlanner();
  let layout = planner.plan([]);
  let houseKey = "";
  let latest: Unit[] = [];
  city.setLayout(layout);
  rig.setBounds(layout);
  rig.overview(true);

  const frameFns: Array<(dt: number) => void> = [];
  const resize = () => {
    const r = opts.container.getBoundingClientRect();
    const w = Math.max(1, Math.floor(r.width)), h = Math.max(1, Math.floor(r.height));
    rig.resize(w, h); fx.resize(w, h);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(opts.container);
  resize();
  rig.overview(true);

  let updateMs = 0, submitMs = 0;
  let raf = 0, last = performance.now(), t0 = last, frames = 0, fps = 60, acc = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const raw = (now - last) / 1000;
    const dt = Math.min(0.1, raw);
    last = now; acc += raw; frames++;
    if (acc >= 0.5) { fps = frames / acc; frames = 0; acc = 0; }
    const time = (now - t0) / 1000;
    const c0 = performance.now();
    rig.update(dt);
    if (opts.audio) opts.audio.setListener(rig.camera.position.x, rig.camera.position.z, rig.camera.position.y);
    city.update(dt, time);
    units.update(dt, time);
    for (const f of frameFns) f(dt);
    const c1 = performance.now();
    fx.render(dt, time);
    const c2 = performance.now();
    updateMs += (c1 - c0 - updateMs) * 0.05; submitMs += (c2 - c1 - submitMs) * 0.05;
  };
  raf = requestAnimationFrame(loop);

  const game: Game = {
    rig,
    get layout() { return layout; },
    setUnits(list) {
      latest = list;
      layout = planner.plan(list);
      const key = layout.turfs.map((t) => t.tier).join("") + "|" + layout.houses.map((h) => `${h.id}:${h.label}:${h.lot.id}:${h.overflow}`).join("|");
      if (key !== houseKey) { houseKey = key; city.setLayout(layout); rig.setBounds(layout); }
      units.setUnits(list, layout);
    },
    setGangStatus: (s) => city.setGangStatus(s),
    setOptions: (o) => units.setOptions?.(o),
    select: (id) => units.setSelected(id),
    highlightTurf: (id) => city.setHighlightedTurf(id as ProviderId | "free" | null),
    focusUnit(id) { const p = units.positionOf(id); if (p) rig.flyTo(p.x, p.z, 48); },
    focusTurf(id) { const t = layout.turfOf(id); rig.flyTo(t.center.x, t.center.z, 130); },
    overview: () => rig.overview(),
    setLineup(list) {
      if (!list) { units.setShowcase?.(false); units.setUnits(latest, layout); return []; }
      const yard = layout.turfOf("free").center, perRow = Math.ceil(list.length / 2), spacing = 6.9, rowGap = 13;
      const placed = list.map((u, i) => { const row = i < perRow ? 0 : 1, k = row ? i - perRow : i, n = row ? list.length - perRow : perRow; return { id: u.id, x: yard.x + (k - (n - 1) / 2) * spacing, z: yard.z - 9 + row * rowGap }; });
      const bySlot = new Map(placed.map((p) => [p.id, { unitId: p.id, houseId: "lineup", x: p.x, z: p.z, heading: 0.55, index: 0, berth: p.id.startsWith("boat:") }] as const));
      const lineupLayout: CityLayout = { ...layout, slotOf: (id) => bySlot.get(id), houseOf: () => undefined };
      units.setShowcase?.(true);
      units.setUnits(list, lineupLayout);
      rig.flyTo(yard.x, yard.z, 60, true);
      return placed;
    },
    positionOf: (id) => { const p = units.positionOf(id); return p && { x: p.x, y: p.y, z: p.z }; },
    onFrame: (fn) => { frameFns.push(fn); },
    stats() {
      const s = units.stats();
      return { fps, updateMs, submitMs, level: fx.level, drawn: s.drawn, byState: s.byState, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); rig.dispose(); units.dispose(); city.dispose(); fx.dispose(); renderer.dispose(); canvas.remove(); void latest; },
  };
  return game;
}
