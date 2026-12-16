/**
 * Shared contracts between the parallel work areas. Owned by the core (do not edit from a renderer module).
 *
 * World: x east, z south (towards the default camera), y up. 1 unit is about 1 metre. A car is ~4.2 long.
 * Heading h (radians): the forward vector is (sin h, cos h) in the (x, z) plane, so h = 0 faces +z (south, to the camera).
 */
import type { Camera, Raycaster, Scene, WebGLRenderer, Vector3 } from "three";
import type { ProviderId, Unit } from "./types";
import type { CityLayout } from "./layout/types";

export type { CityLayout };

export type GangStatus = "active" | "dormant" | "error";

/** Selection / hover is by Unit.id. */
export interface CityRenderer {
  /** Apply a (new) layout: (re)build static geometry. Called once at start and whenever the set of safehouses changes. Cheap diffs preferred. */
  setLayout(layout: CityLayout): void;
  /** Per frame. `time` in seconds since start. */
  update(dt: number, time: number): void;
  /** Highlight one turf (hover from the scoreboard); null clears. */
  setHighlightedTurf(id: ProviderId | "free" | null): void;
  /** Per gang: "active" normal; "dormant" (no key configured in local mode, show it dark and shuttered with a NO KEY sign); "error" (key rejected / API down: show a hazard-taped, flickering look). Absent gangs are "active". */
  setGangStatus(status: Partial<Record<ProviderId, GangStatus>>): void;
  dispose(): void;
}

export interface UnitLayerStats { drawn: number; byState: Record<string, number> }

export interface UnitLayer {
  /** Replace the displayed unit set. Diff by Unit.id: new -> arrive/spawn, gone -> leave/despawn, changed state -> transition. */
  setUnits(units: Unit[], layout: CityLayout): void;
  update(dt: number, time: number): void;
  /** Nearest unit under the ray, or null. */
  pick(ray: Raycaster): string | null;
  setSelected(id: string | null): void;
  setHovered(id: string | null): void;
  /** Current world position of a unit (for camera focus, billboards), or undefined. */
  positionOf(id: string): Vector3 | undefined;
  /**
   * Showcase mode (lineup renders): every unit stands still at its slot with engine and lights on, no wandering, no arrival animation, no Zzz.
   * Slots may then be anywhere (the lineup uses a synthetic layout), so do not assume a slot is inside its safehouse's lot.
   */
  setShowcase?(on: boolean): void;
  /** Update options (parked window, shootouts on/off). */
  setOptions?(o: UnitOptions): void;
  /** Optional lights pools etc. need the camera; set once. */
  setCamera?(camera: Camera): void;
  stats(): UnitLayerStats;
  dispose(): void;
}

export interface FxPipeline {
  /** Render one frame (replaces renderer.render). */
  render(dt: number, time: number): void;
  resize(width: number, height: number): void;
  /** Current quality level 0 (best) .. 3 (lowest); the pipeline degrades itself to hold ~60 fps. */
  readonly level: number;
  dispose(): void;
}

export interface RendererFactoryArgs { renderer: WebGLRenderer; scene: Scene; camera: Camera }
export interface CityFactoryArgs { scene: Scene; renderer: WebGLRenderer }
/** Sound effects the unit layer asks for (the core synthesises them with WebAudio and applies the mute/sound toggles). `at` lets the core pan/attenuate by distance. */
export type SfxName = "shot" | "bang" | "crash" | "screech" | "siren" | "blip" | "splash";
export interface UnitFactoryArgs { scene: Scene; renderer: WebGLRenderer; sfx?: (name: SfxName, at?: Vector3) => void }

export interface UnitOptions {
  /** Minutes a stopped unit stays visible as "parked" (default 30) before it fades out; see src/parked.ts */
  parkedMinutes: number;
  /** Play the shutdown shootout when a unit stops (default true) */
  shootouts: boolean;
  /** Random turf skirmishes between neighbouring gangs (no state change). */
  skirmishes: boolean;
}

/** The three factories each work area must export (see src/city/index.ts, src/units/index.ts, src/fx/index.ts). */
export type CityFactory = (args: CityFactoryArgs) => CityRenderer;
export type UnitFactory = (args: UnitFactoryArgs) => UnitLayer;
export type FxFactory = (args: RendererFactoryArgs) => FxPipeline;
