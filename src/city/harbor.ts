import {
  BoxGeometry, Color, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry,
} from "three";
import type { CityLayout } from "../layout";
import { Batch, type CityArt, Effect } from "./batch";
import { random } from "./textures";

const girder = "#42495f", dark = "#171b32", gold = "#ffc574";

function bay(art: CityArt, shore: number) {
  const material = new MeshBasicMaterial({ color: 0xffffff });
  material.onBeforeCompile = shader => {
    shader.uniforms.cityTime = art.time;
    shader.vertexShader = `varying vec2 bayPos;\n` + shader.vertexShader.replace(
      "#include <begin_vertex>", `#include <begin_vertex>
      bayPos = position.xy;`,
    );
    shader.fragmentShader = `varying vec2 bayPos;
      uniform float cityTime;
      float sparkle(vec2 p) { return fract(sin(dot(p,vec2(38.21,11.17))) * 17924.51); }
    ` + shader.fragmentShader.replace("#include <color_fragment>", `
      vec2 p = bayPos;
      float t = cityTime;
      float wave = sin(p.x*.68 + t*.82 + sin(p.y*1.24)) + cos(p.y*2.51-t);
      float chop = sparkle(floor(p*vec2(.87,5.32) + vec2(t*.45,wave*.55)));
      float band = abs(sin(p.x * .179 + wave*.085 + .21*chop + .58*sin(p.x*.18) + .78*cos(p.x*.065)));
      float shine = pow(1.-band,3.7) * (.07 + .84 * pow(chop,3.)) * (.57 + .43*sin(p.y*.08 + p.x*1.52));
      vec3 light = mix(vec3(.07,.48,.98), vec3(.98,.24,.07), .5+.5*sin(p.x*.055+1.6));
      diffuseColor.rgb = vec3(.005,.014,.041) + shine*light + vec3(.009,.022,.042)*chop*(1.+.49*wave);
    `);
  };
  const mesh = new Mesh(new PlaneGeometry(900, 400), material);
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(0, -.72, shore - 200);
  return mesh;
}

function docks(b: Batch, shore: number) {
  const r = random(943);
  b.box(0, -.39, shore + .57, 500, 1.25, 1.19, girder);
  b.box(0, -.32, shore - 135, 565, 1.5, 170, dark);
  b.box(0, .47, shore - 50.5, 565, .46, 1.13, girder);
  for (const s of [-1, 1]) b.box(s * 237, -.32, shore - 25, 119, 1.28, 50.1, dark);
  for (let i = -11; i <= 11; i++) {
    const x = i * 17.55;
    b.box(x + 5, .98, shore - 50.69, 1.08, .62, .72, gold, 1.2);
    b.box(x, .54, shore + .62, .55, 1.22, .55, girder);
    b.box(x, 1.21, shore + .62, .56, .31, .51, gold, 2.2);
    if (Math.abs(i) % 3 !== 1 || Math.abs(i) >= 10) continue;
    const length = 21 + r() * 13;
    b.box(x, .17, shore - length / 2, 5.3, .63, length, "#62464c");
    for (let k = 0; k < length; k += 2) b.box(x, .5, shore - k, 5.3, .056, .16, girder);
    for (const s of [-1, 1]) {
      b.box(x + s * 2.35, .29, shore - length, .52, 2.3, .51, girder);
      b.box(x + s * 2.35, 1.53, shore - length, .35, .33, .35, "#8feaff", 2);
      if (r() < .23) continue;
      const cx = x + s * 6.37, z = shore - length + 2.9 + r() * 3;
      b.box(cx, .05, z, 4.35, 1.43, 11.62, dark);
      b.box(cx, .86, z, 4.04, .22, 11.12, "#8c929d");
      b.box(cx, .15, z - 5.75, 3.11, 1.41, 3.11, dark, 0, Math.PI / 4);
      b.box(cx, .86, z - 5.41, 2.84, .22, 2.84, "#8c929d", 0, Math.PI / 4);
      b.box(cx, 1.13, z - 3.79, 2.61, .46, 2.31, "#394863");
      b.box(cx, 1.84, z + 1.2, 3.5, 1.93, 5.36, "#586374");
      b.box(cx, 2.29, z + 1.2, 3.56, .54, 5.46, gold, .68);
      b.box(cx, 3.12, z + 1.2, 3.83, .35, 5.61, "#8190a3");
      b.box(cx, 4.44, z + 1.9, .15, 3.28, .19, girder);
      b.box(cx, 6.19, z + 1.9, .24, .26, .24, "#ff4238", 3, 0, Effect.Beacon);
      b.beam(cx, 6.1, z + 1.9, cx, 1.32, z - 6.32, .041, girder);
      for (const edge of [-1, 1]) {
        b.box(cx + edge * 2, 1.12, z, .108, .26, 10.64, "#704752");
        b.box(cx + edge * 1.92, 1.33, z - 4.81, .28, .27, .26, edge > 0 ? "#8eff97" : "#ff6561", 1.8);
      }
      b.pool(cx + 2.8, -.5, z, 3, 14, gold, .45, "wet");
    }
  }
}

function skyline(b: Batch, layout: CityLayout) {
  const r = random(2247);
  const { x1, z1 } = layout.bounds;
  const windows = ["#5f91e9", "#a482d9", "#fd9d54", "#5ac5d6"].map((color, i) => b.art.shops.windows(43 + i, color, 13, true));
  for (let row = 0; row < 4; row++) for (const s of [-1, 1]) for (const across of [false, true]) {
    const offset = 31 + row * 19 + (s === -1 && across ? 44 : 0);
    const length = (across ? x1 : z1) + 23 + row * 20;
    for (let i = -length; i < length; i += 15 + r() * 6) {
      const cx = across ? i : s * (x1 + offset + r() * 6);
      const cz = across ? s * (z1 + offset + r() * 6) : i;
      const w = 8 + r() * 10, d = 10 + r() * 8, h = 8 + r() * (16 + row * 13);
      const color = ["#181c36", "#252a47", "#1d203f", "#222d4b"][Math.floor(r() * 4)];
      b.box(cx, h / 2 - 1, cz, w, h + 2, d, color);
      b.box(cx, h + 1, cz, w * .65, 2.21, d * .55, color);
      const map = windows[Math.floor(r() * 4)];
      for (const sign of [-1, 1]) {
        b.face(cx + sign * (w / 2 + .03), h * .52, cz, d * .87, h * .89, map, .31, 0, Math.PI / 2);
        b.face(cx, h * .52, cz + sign * (d / 2 + .03), w * .87, h * .89, map, .31);
      }
      if (r() < .46) {
        b.box(cx, h + 4.19, cz, .22, 5.42, .22, girder);
        b.box(cx, h + 7, cz, .45, .42, .45, "#ff243a", 4.8, 0, Effect.Beacon);
      }
    }
  }
}

function viaduct(b: Batch, x: number, z: number) {
  for (const s of [-1, 1]) for (const across of [true, false]) {
    const length = 2 * (across ? x : z);
    function block(u: number, y: number, v: number, w: number, h: number, d: number, color: string, power = 0) {
      if (across) b.box(u, y, z * s + v, w, h, d, color, power);
      else b.box(x * s + v, y, u, d, h, w, color, power);
    }
    block(0, 5.45, 0, length + (across ? 8 : -8), 1.2, 8, girder);
    block(0, 6.08, 0, length + (across ? 8 : -8), .15, 7.6, "#23283b");
    for (const edge of [-1, 1]) {
      block(0, 6.37, edge * 3.87, length - 7.66, .72, .31, "#5c647b");
      block(0, 6.4, edge * 4.04, length - 7.66, .13, .11, "#ff9343", .94);
    }
    for (let i = -length / 2 + 8; i < length / 2; i += 16) {
      block(i, 2.12, 0, 1.62, 5.81, 4.46, girder);
      block(i, 6.17, 0, 5.94, .033, .13, "#9eabc2", .38);
      block(i, 7.4, 3.87, .11, 2.72, .11, girder);
      block(i, 8.84, 3.87, .54, .24, .43, gold, 2.41);
    }
  }
}

function traffic(art: CityArt, x: number, z: number) {
  const material = new MeshBasicMaterial();
  material.onBeforeCompile = shader => {
    shader.uniforms.cityTime = art.time;
    shader.vertexShader = `uniform float cityTime;\n` + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      float limit = instanceMatrix[0][0] > 1. ? ${x.toFixed(2)} : ${z.toFixed(2)};
      float lane = mod(float(gl_InstanceID), 2.) * 2. - 1.;
      float shift = mod(cityTime * (13. + mod(float(gl_InstanceID), 7.)) * lane, limit*2.);
      if (instanceMatrix[0][0] > 1.) {
        float start = instanceMatrix[3].x;
        transformed.x += (mod(start+shift+limit,2.*limit)-limit-start)/instanceMatrix[0][0];
      } else {
        float start = instanceMatrix[3].z;
        transformed.z += (mod(start+shift+limit,2.*limit)-limit-start)/instanceMatrix[2][2];
      }
    `);
  };
  const mesh = new InstancedMesh(new BoxGeometry(), material, 152);
  const obj = new Object3D(), r = random(437);
  for (let i = 0; i < mesh.count; i++) {
    const across = i % 8 < 4, side = i % 4 < 2 ? -1 : 1, lane = i % 2 ? 1 : -1, length = 1.77 + r() * 5;
    obj.position.set(across ? x * (2 * r() - 1) : x * side + lane * 1.91, 6.6, across ? z * side + lane * 1.91 : z * (2 * r() - 1));
    obj.scale.set(across ? length : .29, .15, across ? .29 : length); obj.updateMatrix();
    mesh.setMatrixAt(i, obj.matrix); mesh.setColorAt(i, new Color(lane > 0 ? "#ff4347" : "#ffdfae").multiplyScalar(2.61));
  }
  return mesh;
}

/** Water, ferry basin, elevated ring road and a layered skyline beyond the playable blocks. */
export function harbor(b: Batch, layout: CityLayout) {
  const { x1, z1, z0 } = layout.bounds;
  docks(b, z0 - 10);
  skyline(b, layout);
  viaduct(b, x1 + 16, z1 + 16);
  const water = bay(b.art, z0 - 10), cars = traffic(b.art, x1 + 16, z1 + 16);
  b.group.add(water, cars);
  return () => {
    cars.dispose(); cars.geometry.dispose(); cars.material.dispose();
    water.geometry.dispose(); water.material.dispose();
  };
}
