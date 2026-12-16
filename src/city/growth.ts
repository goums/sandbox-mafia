import type { CityLayout, Lot, TurfId } from "../layout";
import { GANG_IDS, type ProviderId } from "../types";

/** Zero is unowned scenery. */
const districts: TurfId[] = [...GANG_IDS, "free", "plaza", "park"];
export const DISTRICT_COUNT = districts.length + 1;
export const district = (id: TurfId) => 1 + districts.indexOf(id);
export const isGang = (id: TurfId): id is ProviderId => id !== "free" && id !== "plaza" && id !== "park";

/** One GPU state vector per gang plot: ownership, warehouse, project and HQ tier. */
export const parcel = (lot: Lot) => (district(lot.turf) - 1) * 9 + lot.slot + 1;
export const PARCEL_COUNT = 1 + GANG_IDS.length * 9;

/** Building layers that share one parcel. The shell, crown and lights grow at successive tiers. */
export const enum Layer {
  Static, Neutral, Claimed, Project, Kerb, Boundary, Gateway, Storefront, Tower, Wings, Crown, Spotlight,
}

/** A new target can interrupt a tween without resetting its current visible size. */
export class Growth {
  readonly values = { value: new Float32Array(PARCEL_COUNT * 4) };
  private start = new Float32Array(PARCEL_COUNT * 4);
  private end = new Float32Array(PARCEL_COUNT * 4);
  private since = new Float64Array(PARCEL_COUNT);
  private active = new Uint8Array(PARCEL_COUNT);
  private changing = 0;
  private now = 0;
  private started = false;

  set(layout: CityLayout) {
    for (const turf of layout.turfs) {
      if (!isGang(turf.id)) continue;
      for (const lot of turf.lots) {
        const id = parcel(lot), i = 4 * id;
        const claimed = Number(lot.kind === "claimed"), house = Number(lot.kind === "safehouse");
        const tier = lot.kind === "hq" ? turf.tier : 0;
        if (this.end[i] === +lot.owned && this.end[i + 1] === claimed && this.end[i + 2] === house && this.end[i + 3] === tier) continue;
        this.end[i] = +lot.owned;
        this.end[i + 1] = claimed;
        this.end[i + 2] = house;
        this.end[i + 3] = tier;
        if (!this.started) continue;
        for (let j = i; j < i + 4; j++) this.start[j] = this.values.value[j];
        this.since[id] = this.now;
        if (!this.active[id]) this.changing++;
        this.active[id] = 1;
      }
    }
    if (!this.started) this.values.value.set(this.end);
  }

  tick(time: number) {
    this.started = true; this.now = time;
    if (!this.changing) return;
    for (let id = 1; id < PARCEL_COUNT; id++) {
      if (!this.active[id]) continue;
      const hq = this.start[4 * id + 3] || this.end[4 * id + 3];
      const delay = hq ? 0 : ((id * 7) % 9) * .05;
      const t = Math.min(1, Math.max(0, (time - this.since[id] - delay) / (hq ? 1.5 : 1.1)));
      const k = t * t * (3 - 2 * t);
      for (let j = 4 * id; j < 4 * id + 4; j++) {
        this.values.value[j] = this.start[j] + (this.end[j] - this.start[j]) * k;
      }
      if (t === 1) { this.active[id] = 0; this.changing--; }
    }
  }
}

/** Work in world space after instancing, preserving each parcel's ground anchor. */
export const growVertex = `
float layer = parcelData.w;
float strength = 1.;
if (layer > 0.) {
  vec4 lot = plots[int(parcelData.z)];
  float tier = lot.w;
  float height = 1.;
  float width = 1.;
  if (layer == ${Layer.Neutral}.0) {
    strength = 1. - lot.x;
    vColor.rgb *= .63;
  }
  if (layer == ${Layer.Claimed}.0) strength = lot.y;
  if (layer == ${Layer.Project}.0) strength = lot.z;
  if (layer == ${Layer.Kerb}.0) strength = lot.x;
  if (layer == ${Layer.Boundary}.0) strength = max(0., lot.x - plots[int(cityData.z)].x);
  if (layer == ${Layer.Gateway}.0) strength = min(lot.x, plots[int(cityData.z)].x);
  if (layer == ${Layer.Storefront}.0) strength = 1. - min(tier, 1.);
  if (layer >= ${Layer.Tower}.0) {
    strength = clamp(tier - (layer - ${Layer.Tower}.0), 0., 1.);
    width = .52 + .12 * tier;
    height = .29 + .1775 * tier;
    if (layer == ${Layer.Tower}.0) {
      strength = smoothstep(.47, 1., strength);
      height *= strength;
    }
  } else if (layer <= ${Layer.Project}.0 || layer == ${Layer.Storefront}.0) {
    strength = smoothstep(.47, 1., strength);
    height = strength;
    width = .82 + .18 * strength;
  } else if (layer == ${Layer.Gateway}.0) height = strength;
  if (strength <= .0001) mvPosition.xyz = vec3(0., -1000., 0.);
  else {
    mvPosition.xz = parcelData.xy + (mvPosition.xz - parcelData.xy) * width;
    if (keepAspect) mvPosition.y = instanceMatrix[3].y * height + (mvPosition.y - instanceMatrix[3].y) * width;
    else mvPosition.y *= height;
    if (layer > ${Layer.Tower}.0) mvPosition.y -= (1. - strength) * 3.8;
    vColor.rgb *= strength;
  }
}
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;
`;
