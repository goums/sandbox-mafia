import {
  BoxGeometry, Color, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry,
} from "three";
import type { CityLayout, Harbor } from "../layout";
import { Batch, type CityArt, Effect } from "./batch";
import { marina } from "./marina";
import { backdropMargin } from "./streets";
import { random } from "./textures";

const girder = "#42495f", dark = "#171b32", gold = "#ffc574";

function bay(art: CityArt, layout: CityLayout) {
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
      vec2 cell = p*vec2(1.36,6.53) + vec2(t*.45 + wave*.51,wave*.55);
      float chop = mix(sparkle(floor(cell)), sparkle(floor(cell) + vec2(1.,0.)),smoothstep(0.,1.,fract(cell.x)));
      float band = abs(sin(p.x * .179 + wave*.085 + .21*chop + .58*sin(p.x*.18) + .78*cos(p.x*.065)));
      float shine = pow(1.-band,3.7) * (.07 + .84 * pow(chop,3.)) * (.57 + .43*sin(p.y*.08 + p.x*1.52));
      vec3 light = mix(vec3(.07,.48,.98), vec3(.98,.24,.07), .5+.5*sin(p.x*.055+1.6));
      float wake = smoothstep(.77,.99,sin(wave*.78 + p.y*2.7 + sin(p.x*.27 + t)));
      diffuseColor.rgb = vec3(.003,.016,.052) + shine*light + vec3(.009,.025,.048)*chop*(1.+.49*wave)
        + vec3(.013,.037,.055) * wake * chop;
    `);
  };
  const width = layout.bounds.x1 - layout.bounds.x0 + 2 * backdropMargin;
  const mesh = new Mesh(new PlaneGeometry(width, backdropMargin), material);
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(0, 0, layout.harbor.shoreZ - backdropMargin / 2);
  return mesh;
}

function docks(b: Batch, harbor: Harbor, halfWidth: number) {
  const r = random(943);
  const { rect, shoreZ } = harbor, shore = shoreZ - 10;
  const end = halfWidth + 12.5, outer = end + 143;
  for (const s of [-1, 1]) {
    const edge = s < 0 ? rect.x0 : rect.x1;
    const w = outer - s * edge, cx = edge + s * w / 2;
    b.box(cx, -.39, shore + .57, w, 1.25, 1.19, girder);
    b.box(cx, -.13, shore + 5, w, .34, 10.03, "#283144");
    b.box(cx, -.32, shore - 135, w, 1.5, 170, dark);
    b.box(cx, .47, shore - 50.5, w, .46, 1.13, girder);
    b.box(edge + s * .61, .55, shore - 135, .95, .63, 170, girder);
    for (let k = 0; k < 14; k++) b.box(edge + s * .81, 1.02, shore - 52 - 12 * k, .43, .42, .43, gold, 1.5);
    b.box(s * (end + outer) / 2, -.32, shore - 25, outer - end, 1.28, 50.1, dark);
  }
  const lights = Math.floor(end / 17.55);
  for (let i = -lights; i <= lights; i++) {
    const x = i * 17.55;
    if (x > rect.x0 - 9 && x < rect.x1 + 9) continue;
    b.box(x + 5, .98, shore - 50.69, 1.08, .62, .72, gold, 1.2);
    b.box(x, .54, shore + .62, .55, 1.22, .55, girder);
    b.box(x, 1.21, shore + .62, .56, .31, .51, gold, 2.2);
    if (Math.abs(i) % 3 !== 1 || Math.abs(x) + 9 > end) continue;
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
      b.pool(cx + 2.8, .09, z, 3, 14, gold, .45, "wet");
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
      if (across && s < 0 && cx + w / 2 > layout.harbor.rect.x0 && cx - w / 2 < layout.harbor.rect.x1) continue;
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

function viaduct(b: Batch, x: number, z: number, harbor: Harbor) {
  for (const s of [-1, 1]) for (const across of [true, false]) {
    const length = 2 * (across ? x : z);
    function block(u: number, y: number, v: number, w: number, h: number, d: number, color: string, power = 0) {
      if (across && s < 0) {
        const { x0, x1 } = harbor.rect;
        const left = u - w / 2, right = u + w / 2;
        if (right > x0 && left < x1) {
          if (left < x0) b.box((left + x0) / 2, y, z * s + v, x0 - left, h, d, color, power);
          if (right > x1) b.box((right + x1) / 2, y, z * s + v, right - x1, h, d, color, power);
          return;
        }
      }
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
  for (const s of [-1, 1]) {
    const end = s < 0 ? harbor.rect.x0 : harbor.rect.x1, base = end + s * 3.02;
    b.box(base, 2.75, -z, 5.86, 5.55, 10.57, girder);
    b.box(base, 6.15, -z, 5.91, .27, 10.68, "#374864");
    for (const edge of [-1, 1]) {
      const cz = -z + edge * 4.78;
      b.box(base, 9.51, cz, 1.36, 16.12, 1.63, "#41516d");
      b.box(base - s * .76, 13.09, cz, .21, 8.33, .36, "#71b6ff", 1.37);
      b.box(base, 17.66, cz, 1.51, .36, 1.74, gold, 1.64);
      b.solid("gem", base, 18.19, cz, .64, .77, .64, "#ff3f2d", 3.35, Effect.Beacon);
      b.beam(base, 16.97, cz, base + s * 13, 6.49, cz, .16, girder);
      b.beam(base, 16.97, cz, end - s * 2.49, 14.02, cz, .16, girder);
    }
    b.box(base, 16.21, -z, 1.15, 1.21, 9.69, girder);
    for (let i = -4; i <= 4; i++) {
      const cz = -z + i * .91;
      b.beam(end + s * .82, 6.19, cz, end - s * 2.49, 14.02, cz, .92, "#35435e");
      b.box(end - s * 2.49, 14.07, cz, .99, .68, .91, i % 2 ? "#ffad48" : dark, i % 2 ? .79 : 0);
    }
    b.pool(base, .066, -z + 3.21, 7, 21, "#6093d9", .53, "wet");
  }
}

function traffic(art: CityArt, x: number, z: number, harbor: Harbor) {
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
        float cx = mod(start+shift+limit,2.*limit)-limit;
        if (instanceMatrix[3].z < 0. && cx > ${harbor.rect.x0.toFixed(2)} && cx < ${harbor.rect.x1.toFixed(2)}) transformed = vec3(0.);
        transformed.x += (cx-start)/instanceMatrix[0][0];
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
  const { x1, z1 } = layout.bounds;
  docks(b, layout.harbor, x1);
  marina(b, layout);
  skyline(b, layout);
  viaduct(b, x1 + 16, z1 + 16, layout.harbor);
  const water = bay(b.art, layout), cars = traffic(b.art, x1 + 16, z1 + 16, layout.harbor);
  b.group.add(water, cars);
  return () => {
    cars.dispose(); cars.geometry.dispose(); cars.material.dispose();
    water.geometry.dispose(); water.material.dispose();
  };
}
