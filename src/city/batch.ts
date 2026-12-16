import {
  AdditiveBlending, BoxGeometry, Color, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry,
  InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, MeshLambertMaterial,
  Object3D, PlaneGeometry, TorusGeometry, Vector3,
  type BufferGeometry, type Material, type Texture,
} from "three";
import { emblemAtlas } from "../gangs/emblemTexture";
import { GANG_IDS, type ProviderId } from "../types";
import type { Lot } from "../layout";
import { halo, paint, Sheet, type Tile } from "./textures";
import { DISTRICT_COUNT, Growth, growVertex, Layer, PARCEL_COUNT, parcel } from "./growth";
export { district } from "./growth";

/** All city animation controls live in these shared uniforms. */
export class CityArt {
  readonly shops = new Sheet(5, 21);
  readonly projects = new Sheet(6, Math.ceil(GANG_IDS.length * 8 / 6));
  readonly growth = new Growth();
  readonly glow = halo(false);
  readonly wet = halo(true);
  readonly beam = paint(64, 64, c => {
    const g = c.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, "#ffffff00"); g.addColorStop(.19, "#ffffffaa");
    g.addColorStop(.5, "#ffffffee"); g.addColorStop(.81, "#ffffffaa"); g.addColorStop(1, "#ffffff00");
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  });
  readonly time = { value: 0 };
  readonly status = { value: new Float32Array(DISTRICT_COUNT) };
  readonly selected = { value: -1 };

  dispose() {
    this.shops.map.dispose(); this.projects.map.dispose(); this.glow.dispose(); this.wet.dispose(); this.beam.dispose();
  }
}

/** City vertex effects, independent of the renderer's post-processing quality. */
export const enum Effect {
  None, Edge, Flicker, Fire, Smoke, Beacon, NoKey, Caution, Highlight, Marquee, Lighthouse, Logo, MarqueeName, Project,
}

const controls = `
attribute vec2 cityData;
attribute vec4 parcelData;
attribute vec4 cityTile;
uniform vec4 plots[${PARCEL_COUNT}];
uniform float cityTime;
uniform float cityStatus[${DISTRICT_COUNT}];
uniform float citySelected;
`;

const animation = `
float block = cityData.x;
float mode = cityStatus[int(block)];
float fx = cityData.y;
float t = cityTime;
float seed = dot(instanceMatrix[3].xz, vec2(3.17, 5.41));
bool picked = block == citySelected;
float beat = 0.5 + 0.5 * cos(t * 4.2);
float buzz = fract(sin(floor(t * 13.0) + seed) * 489.335);
if (mode == 1.0 && fx != ${Effect.Highlight}.0) vColor.rgb *= 0.085;
if (mode == 2.0 && fx != ${Effect.Highlight}.0) vColor.rgb *= buzz < .14 ? .13 : .77;
if (fx == ${Effect.Edge}.0 && picked) vColor.rgb *= 2.4 + 3.0 * beat;
if (fx == ${Effect.Flicker}.0 && buzz < .045) vColor.rgb *= .14;
if (fx == ${Effect.Fire}.0) {
  vColor.rgb *= .65 + .85 * buzz;
  transformed.y += .16 * buzz;
}
if (fx == ${Effect.Smoke}.0) {
  float rise = fract(t * .36 + seed);
  transformed *= .48 + rise * 1.4;
  transformed.y += rise * 1.3;
  transformed.x += rise * (.23 + .17 * sin(t + seed));
  vColor.rgb *= sin(rise * 3.14159);
}
if (fx == ${Effect.Beacon}.0) vColor.rgb *= step(.81, sin(t * 3.0 + seed)) + .09;
if (fx == ${Effect.Marquee}.0) vColor.rgb *= .42 + 1.23 * step(.13, sin(t * 8.0 + seed));
if (fx == ${Effect.NoKey}.0 || fx == ${Effect.Caution}.0) {
  if ((fx == ${Effect.NoKey}.0 && mode != 1.0) || (fx == ${Effect.Caution}.0 && mode != 2.0)) transformed = vec3(0.);
  vColor.rgb = vec3(1.7);
}
if (fx == ${Effect.Highlight}.0) {
  if (!picked) transformed = vec3(0.);
  vColor.rgb *= .6 + beat;
}
#ifdef USE_MAP
  vMapUv = cityTile.xy + cityTile.zw * uv;
  if (fx == ${Effect.MarqueeName}.0) vMapUv.y = cityTile.y + cityTile.w * .5 * (uv.y + step(217., cameraPosition.y));
#endif
`;

const projection = `
vec4 mvPosition = instanceMatrix * vec4(transformed, 1.);
if (fx == ${Effect.Lighthouse}.0) {
  float a = t*.51;
  vec2 dir = vec2(cos(a),sin(a));
  float spread = (uv.x - .5) * (.28 + uv.y * 11.);
  mvPosition.xz = instanceMatrix[3].xz + dir * uv.y * 37. + vec2(-dir.y,dir.x)*spread;
  mvPosition.y = instanceMatrix[3].y - uv.y * 4.;
  vColor.rgb *= (1. - uv.y) * .09;
}
${growVertex}
float raise = 0.;
if (fx == ${Effect.MarqueeName}.0 || fx == ${Effect.Logo}.0) {
  float tier = plots[int(parcelData.z)].w;
  float farView = smoothstep(125., 365., cameraPosition.y);
  float y = 2.9 + 3. * farView + mix(5.3, instanceMatrix[3].y * (.40 + .15 * tier) + 2.1, min(1., tier));
  mvPosition = modelViewMatrix * vec4(parcelData.x, y, parcelData.y, 1.);
  float scale = min(1., cameraPosition.y / 70.) + .46 * farView;
  vec2 dimensions = vec2(instanceMatrix[0].x, instanceMatrix[1].y);
  mvPosition.xy += (position.xy * dimensions + vec2(instanceMatrix[3].x - parcelData.x, 0.)) * scale;
  raise = fx == ${Effect.Logo}.0 ? 9.1 : 9.;
} else if (fx == ${Effect.Project}.0 && strength > .0001) {
  mvPosition = modelViewMatrix * vec4(instanceMatrix[3].x, instanceMatrix[3].y * strength, instanceMatrix[3].z, 1.);
  mvPosition.xy += position.xy * vec2(instanceMatrix[0].x, instanceMatrix[1].y) * min(1., cameraPosition.y / 70.);
  raise = 5.;
}
gl_Position = projectionMatrix * mvPosition;
if (raise > 0.) {
  mvPosition.z += min(raise, -.5 * mvPosition.z);
  vec4 front = projectionMatrix * mvPosition;
  gl_Position.z = front.z / front.w * gl_Position.w;
}
`;

type Shape = "box" | "strut" | "disc" | "cone" | "gem" | "ring" | "plane";
type Finish = "matte" | "lit" | "shops" | "projects" | "glow" | "wet" | "shade" | "emblems" | "beam";
type Pigment = string | Color;
type Piece = { matrix: Matrix4; color: Color; area: number; effect: Effect; tile: Tile; plot: Tile };
type Pack = { shape: Shape; finish: Finish; parts: Piece[] };
const full: Tile = [0, 0, 1, 1];
const up = new Vector3(0, 1, 0);

function omitUnderside(geo: BoxGeometry | CylinderGeometry) {
  const normal = geo.getAttribute("normal");
  const indices = Array.from(geo.index!.array).filter(i => normal.getY(i) > -.999);
  geo.clearGroups();
  geo.setIndex(indices);
  return geo;
}

function geometry(shape: Shape): BufferGeometry {
  switch (shape) {
    case "box": return omitUnderside(new BoxGeometry());
    case "strut": return new BoxGeometry();
    case "disc": return omitUnderside(new CylinderGeometry(.5, .5, 1, 10));
    case "cone": return omitUnderside(new CylinderGeometry(.04, .5, 1, 8));
    case "gem": return new IcosahedronGeometry(.5);
    case "ring": return new TorusGeometry(.48, .02, 5, 32);
    case "plane": return new PlaneGeometry();
  }
}

function material(art: CityArt, finish: Finish): Material {
  const additive = finish === "glow" || finish === "wet" || finish === "beam";
  const shaded = finish === "shade";
  let map: Texture | null = null;
  if (finish === "shops" || finish === "projects") map = art[finish].map;
  else if (finish === "glow" || shaded) map = art.glow;
  else if (finish === "wet" || finish === "beam") map = art[finish];
  else if (finish === "emblems") map = emblemAtlas(256).texture;
  const m = finish === "matte" ? new MeshLambertMaterial({ flatShading: true }) : new MeshBasicMaterial({ map });
  if (map) m.side = DoubleSide;
  if (additive || shaded || finish === "projects") {
    m.transparent = true; m.depthWrite = false; m.forceSinglePass = true;
    if (additive) m.blending = AdditiveBlending;
  } else if (map) m.alphaTest = .24;
  m.onBeforeCompile = shader => {
    shader.uniforms.cityTime = art.time;
    shader.uniforms.cityStatus = art.status;
    shader.uniforms.citySelected = art.selected;
    shader.uniforms.plots = art.growth.values;
    if (finish === "projects") {
      shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        diffuseColor.a *= 1. - smoothstep(82., 120., cameraPosition.y);`);
    }
    shader.vertexShader = controls + shader.vertexShader
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${animation}`)
      .replace("#include <project_vertex>", projection);
  };
  m.customProgramCacheKey = () => finish === "projects" ? "city-project" : "city";
  return m;
}

/** A small number of instanced draws, grouped by primitive and finish, not building. */
export class Batch {
  readonly group = new Group();
  private packs = new Map<string, Pack>();
  private obj = new Object3D();
  private axis = new Vector3();
  private meshes: InstancedMesh<BufferGeometry, Material>[] = [];
  area = 0;
  private plot: Tile = [0, 0, 0, 0];

  constructor(readonly art: CityArt) {}

  layer(lot?: Lot, layer = Layer.Static) {
    this.plot = lot ? [lot.x, lot.z, parcel(lot), layer] : [0, 0, 0, 0];
  }

  private add(shape: Shape, finish: Finish, color: Pigment, power: number, effect: Effect, tile: Tile = full) {
    const key = `${shape}:${finish}`;
    let pack = this.packs.get(key);
    if (!pack) this.packs.set(key, pack = { shape, finish, parts: [] });
    this.obj.updateMatrix();
    pack.parts.push({
      matrix: this.obj.matrix.clone(), color: new Color(color).multiplyScalar(power), area: this.area, effect, tile, plot: this.plot,
    });
  }

  private place(x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, pitch = 0) {
    this.obj.position.set(x, y, z); this.obj.scale.set(w, h, d);
    this.obj.rotation.set(pitch, yaw, 0, "YXZ");
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: Pigment, power = 0, yaw = 0, effect = Effect.None) {
    this.place(x, y, z, w, h, d, yaw);
    this.add("box", power ? "lit" : "matte", color, power || 1, effect);
  }

  solid(shape: Shape, x: number, y: number, z: number, w: number, h: number, d: number, color: Pigment, power = 0, effect = Effect.None, pitch = 0, yaw = 0) {
    this.place(x, y, z, w, h, d, yaw, pitch);
    this.add(shape, power ? "lit" : "matte", color, power || 1, effect);
  }

  beam(x: number, y: number, z: number, x2: number, y2: number, z2: number, size: number, color: Pigment, power = 0) {
    this.axis.set(x2 - x, y2 - y, z2 - z);
    this.place((x + x2) / 2, (y + y2) / 2, (z + z2) / 2, size, this.axis.length(), size, 0);
    this.obj.quaternion.setFromUnitVectors(up, this.axis.normalize());
    this.add("strut", power ? "lit" : "matte", color, power || 1, Effect.None);
  }

  face(x: number, y: number, z: number, w: number, h: number, tile: Tile | undefined, power = 1, pitch = 0, yaw = 0, effect = Effect.None, finish: Finish = "shops", color: Pigment = "#ffffff") {
    this.place(x, y, z, w, h, 1, yaw, pitch);
    this.add("plane", finish, color, power, effect, tile);
  }

  emblem(id: ProviderId, x: number, y: number, z: number, size: number, pitch: number) {
    const [u, v, right, top] = emblemAtlas(256).uv(id);
    this.face(x, y, z, size, size, [u, v, right - u, top - v], 1, pitch, 0, Effect.Logo, "emblems");
  }

  pad(x: number, y: number, z: number, w: number, d: number, color: Pigment, power = 1, yaw = 0, effect = Effect.None) {
    this.face(x, y, z, w, d, undefined, power, -Math.PI / 2, yaw, effect, "lit", color);
  }

  pool(x: number, y: number, z: number, w: number, d: number, color: Pigment, power: number, finish: "glow" | "shade" | "wet" = "glow", effect = Effect.None) {
    this.face(x, y, z, w, d, undefined, power, -Math.PI / 2, 0, effect, finish, color);
  }

  build() {
    for (const { shape, finish, parts } of this.packs.values()) {
      const geo = geometry(shape), m = material(this.art, finish);
      const mesh = new InstancedMesh(geo, m, parts.length);
      mesh.name = `city:${shape}:${finish}`;
      if (finish === "shade") mesh.renderOrder = -1;
      const data = new Float32Array(parts.length * 2), tiles = new Float32Array(parts.length * 4), plots = new Float32Array(parts.length * 4);
      parts.forEach((p, i) => {
        mesh.setMatrixAt(i, p.matrix); mesh.setColorAt(i, p.color);
        data[i * 2] = p.area; data[i * 2 + 1] = p.effect;
        tiles.set(p.tile, i * 4); plots.set(p.plot, i * 4);
      });
      geo.setAttribute("cityData", new InstancedBufferAttribute(data, 2));
      geo.setAttribute("parcelData", new InstancedBufferAttribute(plots, 4));
      geo.setAttribute("cityTile", new InstancedBufferAttribute(tiles, 4));
      mesh.computeBoundingSphere();
      if (finish === "beam" && mesh.boundingSphere) mesh.boundingSphere.radius += 40;
      this.group.add(mesh); this.meshes.push(mesh);
    }
    this.packs.clear();
    return this.group;
  }

  dispose() {
    this.group.removeFromParent();
    for (const m of this.meshes) {
      m.dispose(); m.geometry.dispose(); m.material.dispose();
    }
  }
}
