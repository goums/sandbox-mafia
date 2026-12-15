import {
  AdditiveBlending, CanvasTexture, Color, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute,
  InstancedBufferGeometry, Mesh, NormalBlending, PlaneGeometry, ShaderMaterial, type Scene,
} from "three";
import type { Driver } from "./motion";
import { rides } from "./models";
import { neon } from "./paint";

const enum Mark { Shadow, Glow, Head, Tail, Ring, Flare, Beam, Sleep, Busted, Smoke }
const white = new Color(1, 1, 1), black = new Color(0.001, 0.002, 0.008);
const lamp = new Color(1, 0.88, 0.68), tail = new Color(1, 0.008, 0.026), blue = new Color(0.014, 0.2, 1);
const dust = new Color(0.4, 0.37, 0.38), smoke = new Color(0.16, 0.19, 0.27);

function signs() {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.lineJoin = "round";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const glyph = (char: string, x: number, y: number, size: number) => {
    ctx.font = `italic 1000 ${size}px sans-serif`;
    ctx.lineWidth = 15;
    ctx.strokeStyle = "#081028";
    ctx.strokeText(char, x, y);
    ctx.fillStyle = "white";
    ctx.fillText(char, x, y);
  };
  glyph("Z", 64, 155, 128);
  glyph("z", 139, 101, 112);
  glyph("z", 200, 56, 81);
  glyph("!", 375, 145, 216);
  return new CanvasTexture(canvas);
}

const vertexShader = `
  attribute vec4 centerYaw, sizeType, tintAlpha;
  varying vec4 tint;
  varying vec2 p;
  varying vec2 kind;
  void main(){
    p = position.xy * 2.;
    vec2 offset = position.xy * sizeType.xy;
    kind = sizeType.zw;
    tint = tintAlpha;
    vec4 view;
    if (kind.x < ${Mark.Flare}.) {
      float c = cos(centerYaw.w), s = sin(centerYaw.w);
      vec3 delta = vec3(offset.x * c + offset.y * s, 0., -offset.x * s + offset.y * c);
      view = viewMatrix * vec4(centerYaw.xyz + delta, 1.);
    } else {
      view = viewMatrix * vec4(centerYaw.xyz, 1.);
      view.xy += offset;
    }
    gl_Position = projectionMatrix * view;
  }`;

const fragmentShader = `
  varying vec2 p;
  varying vec4 tint;
  varying vec2 kind;
  uniform sampler2D lettering;
  void main(){
    vec3 c = tint.rgb;
    float a = 1.;
    float d = dot(p,p), v = (p.y + 1.) * .5;
    int f = int(kind.x + .5);
    if (f == ${Mark.Shadow}) a = 1. - smoothstep(.56,1.,max(abs(p.x),abs(p.y)) + d * .08);
    if (f == ${Mark.Glow}) a = max(0.,exp(-d * 3.8) - .023);
    if (f == ${Mark.Head} || f == ${Mark.Tail}) {
      float width = .13 + v * .72;
      float u = abs(p.x) - kind.y * (1. + v * .32);
      float spot = exp(-2.1 * u * u / (width * width));
      float spill = exp(-4.8 * p.x * p.x) * .31;
      a = (spot + spill) * (1. - smoothstep(.0,1.,v)) * smoothstep(0.,.08,v) * (1. - v * .58);
    }
    if (f == ${Mark.Ring}) {
      float r = abs(sqrt(d) - .8);
      float angle = atan(p.y,p.x);
      a = (1. - smoothstep(kind.y,kind.y + .016,r)) * 1.55 + .35 * exp(-25. * r);
      if (kind.y > .02 && cos(4. * angle) > .93) a += 1. - smoothstep(.017,.03,abs(sqrt(d) - .91));
    }
    if (f == ${Mark.Flare}) a = exp(-6. * d) + .6 * exp(-35. * abs(p.y) - 3. * abs(p.x));
    if (f == ${Mark.Beam}) {
      float x = abs(p.x);
      a = (1. - v) * (1. - v) * (.3 * (1. - smoothstep(.1,.98,x)) + .86 * exp(-56. * x));
    }
    if (f == ${Mark.Sleep} || f == ${Mark.Busted}) {
      vec2 uv = vec2(p.x * .25 + (f == ${Mark.Sleep} ? .25 : .75), v);
      vec4 glyph = texture2D(lettering, uv);
      c *= glyph.rgb;
      a = glyph.a;
    }
    if (f == ${Mark.Smoke}) {
      float billow = .8 + .13 * sin(p.x * 11. + kind.y) * sin(p.y * 9.);
      a = max(0.,1. - d * billow * 1.5);
      a *= a;
    }
    gl_FragColor = vec4(c,a * tint.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

class Stamps {
  private readonly center: InstancedBufferAttribute;
  private readonly size: InstancedBufferAttribute;
  private readonly tint: InstancedBufferAttribute;
  private readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  count = 0;

  constructor(scene: Scene, capacity: number, lettering: CanvasTexture, additive: boolean) {
    const plane = new PlaneGeometry(1, 1), geometry = new InstancedBufferGeometry();
    geometry.setAttribute("position", plane.getAttribute("position"));
    geometry.setIndex(plane.index);
    const attribute = (name: string) => {
      const a = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(DynamicDrawUsage);
      geometry.setAttribute(name, a);
      return a;
    };
    this.center = attribute("centerYaw");
    this.size = attribute("sizeType");
    this.tint = attribute("tintAlpha");
    const mat = new ShaderMaterial({
      uniforms: { lettering: { value: lettering } }, vertexShader, fragmentShader,
      transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true,
      blending: additive ? AdditiveBlending : NormalBlending,
    });
    this.mesh = new Mesh(geometry, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = additive ? 5 : 3;
    geometry.instanceCount = 0;
    scene.add(this.mesh);
  }

  put(f: Mark, x: number, y: number, z: number, yaw: number, w: number, h: number, color: Color, alpha: number, extra = 0) {
    const i = this.count++;
    this.center.setXYZW(i, x, y, z, yaw);
    this.size.setXYZW(i, w, h, f, extra);
    this.tint.setXYZW(i, color.r, color.g, color.b, alpha);
  }

  flush() {
    this.mesh.geometry.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
    if (this.count) this.center.needsUpdate = this.size.needsUpdate = this.tint.needsUpdate = true;
    this.count = 0;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Light pools, signals, smoke and selection, in two instanced draws. */
export function createEffects(scene: Scene, capacity: number) {
  const lettering = signs();
  const over = new Stamps(scene, capacity * 6, lettering, false);
  const add = new Stamps(scene, capacity * 8, lettering, true);
  return {
    draw(d: Driver, time: number, lights: boolean, selected: boolean, hovered: boolean, showcase: boolean, flash: number, far: number) {
      const { x, z } = d.position, { length, width, roof } = rides[d.tier];
      const { heading: h, fade, seed } = d, s = Math.sin(h), c = Math.cos(h);
      const tint = neon(d.unit.provider);
      const ground = 0.168;
      over.put(Mark.Shadow, x + 0.07, ground, z + 0.12, h, width * 1.6, length * 1.35, black, fade * 0.94);
      if (lights) {
        const scooter = d.tier === 0, front = length / 2 - 0.26;
        const beam = scooter ? 4.3 : 6.4, spread = scooter ? 0 : (width / 2 - 0.38) / 2.5;
        const tip = front + beam / 2, rear = front + 1.3;
        add.put(Mark.Glow, x, ground, z, h, width * 2.6, length * 1.68, tint, fade * 0.43);
        add.put(Mark.Head, x + s * tip, ground, z + c * tip, h, scooter ? 3.4 : 5, beam, lamp, fade * 0.62, spread);
        add.put(Mark.Tail, x - s * rear, ground, z - c * rear, h + Math.PI, 4, 2.6, tail, fade * 0.72, spread * 1.25);
        const y = scooter ? 1.2 : d.tier === 5 ? 1.1 : 0.83;
        for (let side = scooter ? 0 : -1; side <= 1; side += 2) {
          const axis = side * (width / 2 - 0.38);
          add.put(Mark.Flare, x + s * (front + 0.27) + c * axis, y, z + c * (front + 0.27) - s * axis, 0, 1.6, 1.2, lamp, fade * 0.91);
        }
      }
      if (!showcase && d.unit.state === "sleeping" && d.parked) {
        const cycle = time * 1.7 + seed * 12, size = 1.32 + 1.58 * far;
        over.put(Mark.Sleep, x + 0.31 * Math.cos(cycle), roof + 1.09 + 0.21 * Math.sin(cycle), z, 0, size, size, white, fade * 0.96);
      }
      const busted = !showcase && d.unit.state === "error" && d.parked;
      if (busted) {
        const hue = flash ? tail : blue;
        add.put(Mark.Glow, x, ground, z, h, 7, 7, hue, 1.27);
        add.put(Mark.Flare, x, roof + 0.36, z, 0, 3.7, 2.4, hue, 1.56);
        const size = 1.58 + far * 1.64;
        over.put(Mark.Busted, x, roof + 1.53 + 0.14 * Math.cos(time * 4 + seed), z, 0, size, size, white, 1);
      }
      if (busted || d.dust > 0) {
        for (let i = 0; i < 3; i++) {
          const t = busted ? (time * 0.51 + i / 3 + seed) % 1 : 1 - d.dust;
          const r = (busted ? 0.74 : -0.8) * length / 2;
          const size = 0.63 + t * 1.76;
          over.put(Mark.Smoke, x + s * r + t * (0.66 + 0.48 * Math.sin(time + i)), (busted ? 0.85 + t * 2.5 : 0.16 + t * 0.7),
            z + c * r + t * Math.sin(i * 4) * 0.72, 0, size, size, busted ? smoke : dust, (1 - t) * 0.77, seed + i);
        }
      }
      if (selected || hovered) {
        const size = Math.max(5.25, length * 1.48) + far * 2.2;
        add.put(Mark.Ring, x, ground + 0.06, z, time * 0.56, size, size, tint, selected ? 2.4 : 1.4, selected ? 0.036 : 0.016);
        if (selected) {
          const height = 10 + 14 * far;
          add.put(Mark.Beam, x, height / 2 + 0.36, z, 0, size * 0.8, height, tint, 1.2);
        }
      }
    },
    flush() { over.flush(); add.flush(); },
    dispose() { over.dispose(); add.dispose(); lettering.dispose(); },
  };
}
