import {
  AdditiveBlending, CanvasTexture, Color, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute,
  InstancedBufferGeometry, Mesh, NormalBlending, PlaneGeometry, ShaderMaterial, Vector3, type Camera, type Scene,
} from "three";
import type { Driver } from "./motion";
import { rides } from "./models";
import { neon } from "./paint";
import { displayScale, vessels } from "./vessels";
import type { Shutdown } from "./shutdown";

const enum Mark { Shadow, Glow, Head, Tail, Ring, Wake, Pad, Line, Flare, Beam, Sleep, Busted, Smoke, Parking, Bang, Pow }
const white = new Color(1, 1, 1), black = new Color(0.001, 0.002, 0.008);
const lamp = new Color(1, 0.88, 0.68), tail = new Color(1, 0.008, 0.026), blue = new Color(0.014, 0.2, 1);
const dust = new Color(0.4, 0.37, 0.38), smoke = new Color(0.16, 0.19, 0.27);
const mint = new Color(0.01, 1, 0.46), foam = new Color(0.37, 0.78, 1);
const rope = new Color(0.36, 0.29, 0.22), gold = new Color(1, 0.51, 0.057);

function signs() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024; canvas.height = 512;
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
  ctx.fillStyle = "#050a1a";
  ctx.strokeStyle = "#a9cbe2";
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.roundRect(521, 43, 494, 170, 38); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#c2deff";
  ctx.font = "900 99px sans-serif";
  ctx.fillText("PARKED", 768, 133, 443);
  for (let i = 0; i < 2; i++) {
    ctx.save();
    ctx.translate(256 + i * 512, 384);
    ctx.rotate(i ? 0.09 : -0.11);
    ctx.beginPath();
    for (let k = 0; k < 26; k++) {
      const r = k % 2 ? 0.61 : 1, a = k * Math.PI / 13;
      ctx.lineTo(Math.cos(a) * 237 * r, Math.sin(a) * 107 * r);
    }
    ctx.closePath(); ctx.lineWidth = 12; ctx.strokeStyle = "#0c071b";
    ctx.stroke(); ctx.fillStyle = i ? "#ff3979" : "#ffac1b"; ctx.fill();
    glyph(i ? "POW!" : "BANG!", -8, 4, 105);
    ctx.restore();
  }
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
    if (f == ${Mark.Wake}) {
      float phase = p.y*33. + sin(p.x*18.)*3. - kind.y;
      float chop = sin(phase) * cos(p.x*59. + p.y*29. + kind.y*.68);
      float line = abs(abs(p.x) - (.22 + .59*v + .041*chop));
      float core = exp(-26.*p.x*p.x) * (.61 + .41 * chop) * (1.-v);
      float arms = exp(-line*line*109.) * (.63 + .37*chop + .2*sin(phase));
      a = (arms + core) * (1.-v) * smoothstep(.0,.09,v);
    }
    if (f == ${Mark.Pad}) {
      float rim = dot(p*p,p*p) + .021*sin(40.*p.y + sin(p.x*27.));
      float ripple = sin(67.*p.y + sin(14.*p.x)*2.) * sin(17.*p.x - 11.*p.y);
      c = mix(vec3(.008,.036,.103),vec3(.022,.153,.37),.45+.5*ripple);
      c += vec3(.14,.49,.72) * exp(-19.*abs(rim-.62));
      a = 1. - smoothstep(.65,.95,rim);
    }
    if (f == ${Mark.Line}) a = 1. - smoothstep(.56,1.,abs(p.x));
    if (f == ${Mark.Sleep} || f == ${Mark.Busted} || f >= ${Mark.Parking}) {
      vec2 uv = vec2(p.x * .125 + (f == ${Mark.Sleep} ? .125 : .375), .5 + v*.5);
      if (f == ${Mark.Parking}) uv = vec2(.75 + p.x*.25,.5 + v*.5);
      if (f == ${Mark.Bang} || f == ${Mark.Pow}) uv = vec2((f == ${Mark.Bang} ? .25 : .75) + p.x*.25,v*.5);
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

  constructor(scene: Scene, capacity: number, lettering: CanvasTexture, additive: boolean, order = additive ? 5 : 3) {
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
    this.mesh.renderOrder = order;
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

/** Three draws keep lettering above the wash from glows and smoke. */
export function createEffects(scene: Scene, capacity: number) {
  const lettering = signs();
  const over = new Stamps(scene, capacity * 6 + 128, lettering, false);
  const labels = new Stamps(scene, capacity + 8, lettering, false, 6);
  const add = new Stamps(scene, capacity * 8 + 128, lettering, true);
  const tags = new Float32Array(capacity * 3), point = new Vector3();
  let tagCount = 0, camera: Camera | undefined, labelAlpha = 1;

  function reserveTag(x: number, y: number, z: number, width: number) {
    if (!camera) return true;
    point.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
    const scale = -1 / point.z;
    const u = point.x * scale, v = point.y * scale, radius = width * scale * .48;
    for (let i = 0; i < tagCount; i += 3) {
      const span = radius + tags[i + 2];
      if (Math.abs(u - tags[i]) < span && Math.abs(v - tags[i + 1]) < span * .35) return false;
    }
    tags[tagCount++] = u;
    tags[tagCount++] = v;
    tags[tagCount++] = radius;
    return true;
  }

  function nautical(d: Driver, time: number, lights: boolean, showcase: boolean, flash: number) {
    const { x, z } = d.position, hull = vessels[d.tier];
    const scale = showcase ? displayScale(d.tier) : 1;
    const w = hull.width*scale, l = hull.length*scale, deck = hull.deck*scale, roof = hull.roof*scale;
    const { heading: h, fade } = d, s = Math.sin(h), c = Math.cos(h);
    if (showcase) over.put(Mark.Pad, x, .18, z, h, w + 1.3, l + 1.2, blue, 1);
    if (d.parked && !showcase) {
      const side = d.slot.index % 5 === 4 ? -1 : 1;
      for (let sign = -1; sign <= 1; sign += 2) {
        const ax = x - c * side * w * .38 + s * sign * l * .22, az = z + s * side * w * .38 + c * sign * l * .22;
        const bx = x + side * 5.5, bz = z - sign * 4.86;
        over.put(Mark.Line, (ax+bx)*.5, .47, (az+bz)*.5, Math.atan2(bx-ax,bz-az), .079, Math.hypot(bx-ax,bz-az), rope, fade);
      }
    }
    if (lights) {
      const tip = l * 0.48 + 4;
      add.put(Mark.Head, x + s * tip, .17, z + c * tip, h, 6.8, 8.5, lamp, .67 * fade);
      add.put(Mark.Flare, x + s*l*.43, deck + .36, z + c*l*.43, 0, 2.33, 1.63, white, 1.82 * fade);
      for (let side = -1; side <= 1; side += 2) {
        const a = w * .46 * side;
        add.put(Mark.Flare, x + a*c + s*l*.156, deck + .38, z - a*s + c*l*.156, 0, 2.12, 2.12, side === 1 ? tail : mint, 1.68 * fade);
      }
      if (!showcase && d.speed > .2) {
        const size = 3.8 + l * .74, distance = size / 2 + l * .27;
        add.put(Mark.Wake, x - s*distance, .16, z - c*distance, h + Math.PI, w * 2.65, size, foam, Math.min(1,d.speed * .18) * fade, time * 9);
      }
    } else if (d.unit.state === "sleeping") {
      add.put(Mark.Flare, x - s*l*.24, roof + .98, z - c*l*.24, 0, 1.14, 1.15, lamp, 1.46 * fade);
    }
    if (!showcase && (d.unit.state === "error" || d.action)) {
      add.put(Mark.Glow, x, .2, z, h, w*3.6, l*1.5, tail, .36 + flash * .91);
      add.put(Mark.Flare, x, roof + .42, z, 0, 3.8, 3.9, tail, .75 + flash * 2.2);
    }
  }
  function volley(first: Driver, second: Driver, beat: number, far: number) {
    const fromFirst = Math.floor(beat) % 2 === 0, f = beat % 1;
    const a = fromFirst ? first.position : second.position, b = fromFirst ? second.position : first.position;
    const dx = b.x - a.x, dz = b.z - a.z, h = Math.atan2(dx, dz);
    const size = 1 + far * 1.5, pulse = .21 + Math.max(0, 1 - f * 2.7);
    const glow = fromFirst ? gold : lamp;
    const y = 1.38 + Math.sin(beat * 6.28) * .22;
    add.put(Mark.Flare, a.x + dx*.2, y, a.z + dz*.2, 0, 3.9*size, 3.4*size, glow, 3.6*pulse);
    add.put(Mark.Glow, a.x, .2, a.z, 0, 7, 7, glow, pulse);
    add.put(Mark.Line, a.x + dx*.5, y, a.z + dz*.5, h, .096 * size, Math.hypot(dx, dz) * .69, glow, 4.3*(1-f));
    for (let j = 0; j < 6; j++) {
      const angle = j * 2.39 + Math.floor(beat), radius = .48 + f*1.51;
      add.put(Mark.Line, b.x - dx*.16 + Math.sin(angle)*radius, y+.4, b.z - dz*.16 + Math.cos(angle)*radius,
        angle, .095*size, .62*size, gold, (1-f)*3.85);
    }
    if (labelAlpha > 0) {
      const textSize = (3.9 + 6*far) * (1 + .22*Math.sin(Math.PI*f));
      labels.put(fromFirst ? Mark.Bang : Mark.Pow, a.x, 4.45 + f + far*2, a.z, 0, textSize, .5 * textSize, white, .98 * labelAlpha);
    }
  }

  return {
    begin(value?: Camera) {
      camera = value;
      const f = clamp01((120 - (camera?.position.y ?? 0)) / 50);
      labelAlpha = f * f * (3 - 2 * f);
    },
    volley,
    shutdown(scene: Shutdown, time: number, far: number) {
      const { victim, rival, elapsed: t, responder } = scene;
      if (responder && !scene.active) {
        const { x, z } = responder.position, hue = Math.sin(time * 18) > 0 ? blue : tail;
        add.put(Mark.Flare, x + 1.54, 2.51, z, 0, 4.6, 3.8, hue, 2.4 * responder.alpha);
        add.put(Mark.Glow, x, .18, z, 0, 8.8, 8, hue, 1.36 * responder.alpha);
        add.put(Mark.Head, x + 5, .19, z, Math.PI / 2, 5, 6, lamp, .6 * responder.alpha, .25);
        return;
      }
      const { x, z } = victim.position;
      if (victim.boat) {
        const f = clamp01((t - .71) / 1.1);
        if (f > 0 && f < 1) {
          const size = vessels[victim.tier].width + f * 12;
          add.put(Mark.Ring, x, .23, z, 0, size, size, foam, 1 - f, .02);
          for (let j = 0; j < 10; j++) {
            const a = j * 2.4, r = size * (.31 + (j % 3) * .055);
            over.put(Mark.Smoke, x + r*Math.sin(a), .24 + Math.sin(f * Math.PI) * (1.6 + j % 3), z + r*Math.cos(a), 0, 1.3, 2.5, foam, 1 - f, j);
          }
        }
      } else if (rival && t >= 1.1 && t < 2.95) {
        volley(rival, victim, (t - 1.1) / .31, far);
      }
      if (victim.action === "spin") {
        for (let i = 0; i < 4; i++) {
          const age = (t*1.35 + i*.25) % 1, size = 1.78 + 1.7 * age;
          over.put(Mark.Smoke, x + Math.sin(i*1.74) * 1.15, .78 + age*2.9, z + Math.cos(i*1.67), 0, size, size, smoke, .94 - age*.9, i);
        }
      }
    },
    draw(d: Driver, time: number, lights: boolean, selected: boolean, hovered: boolean, showcase: boolean, flash: number, far: number) {
      const { x, z } = d.position, { length, width, roof } = (d.boat ? vessels : rides)[d.tier];
      const { heading: h, fade, seed } = d, s = Math.sin(h), c = Math.cos(h);
      const tint = neon(d.unit.provider);
      const ground = 0.168;
      if (d.boat) nautical(d, time, lights, showcase, flash);
      else over.put(Mark.Shadow, x + 0.07, ground, z + 0.12, h, width * 1.6, length * 1.35, black, fade * 0.94);
      if (lights && !d.boat) {
        const scooter = d.tier === 0, front = length / 2 - 0.26;
        const beam = scooter ? 4.3 : 6.4, spread = scooter ? 0 : (width / 2 - 0.38) / 2.5;
        const tip = front + beam / 2, rear = front + 1.3;
        const headlights = d.action === "skirmish" ? .24 : .62 - .16 * far;
        add.put(Mark.Glow, x, ground, z, h, width * 2.6, length * 1.68, tint, fade * (.43 + .12 * far));
        add.put(Mark.Head, x + s * tip, ground, z + c * tip, h, scooter ? 3.4 : 5, beam, lamp, fade * headlights, spread);
        add.put(Mark.Tail, x - s * rear, ground, z - c * rear, h + Math.PI, 4, 2.6, tail, fade * (.72 - .16 * far), spread * 1.25);
        const y = scooter ? 1.2 : d.tier === 5 ? 1.1 : 0.83;
        for (let side = scooter ? 0 : -1; side <= 1; side += 2) {
          const axis = side * (width / 2 - 0.38);
          add.put(Mark.Flare, x + s * (front + 0.27) + c * axis, y, z + c * (front + 0.27) - s * axis, 0, 1.6, 1.2, lamp, fade * 0.91);
        }
      }
      if (labelAlpha > 0 && !showcase && d.cold && !d.action && fade > .01) {
        const w = 2.64 + 6.7 * far, y = roof + 1.57 + 1.1 * far;
        if (reserveTag(x, y, z, w) || selected || hovered) labels.put(Mark.Parking, x, y, z, 0, w, w * .44, white, fade * labelAlpha);
      }
      if (labelAlpha > 0 && !showcase && d.unit.state === "sleeping" && d.parked && !d.action) {
        const cycle = time * 1.7 + seed * 12, size = 1.32 + 1.58 * far;
        labels.put(Mark.Sleep, x + 0.31 * Math.cos(cycle), roof + 1.09 + 0.21 * Math.sin(cycle), d.boat ? z - length*.34 : z, 0, size, size, white, fade * 0.96 * labelAlpha);
      }
      const busted = !showcase && d.unit.state === "error" && d.parked && !d.action;
      if (busted) {
        const hue = flash || d.boat ? tail : blue;
        add.put(Mark.Glow, x, ground, z, h, 7, 7, hue, 1.27);
        add.put(Mark.Flare, x, roof + 0.36, z, 0, 3.7, 2.4, hue, 1.56);
        const size = 1.58 + far * 1.64;
        if (labelAlpha > 0) labels.put(Mark.Busted, x, roof + 1.53 + 0.14 * Math.cos(time * 4 + seed), z, 0, size, size, white, labelAlpha);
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
        const size = Math.max(5.25, length * 1.48 * (d.boat && showcase ? displayScale(d.tier) : 1)) + far * 2.2;
        add.put(Mark.Ring, x, ground + 0.06, z, time * 0.56, size, size, tint, selected ? 2.4 : 1.4, selected ? 0.036 : 0.016);
        if (selected) {
          const height = 10 + 14 * far;
          add.put(Mark.Beam, x, height / 2 + 0.36, z, 0, size * 0.8, height, tint, 1.2);
        }
      }
    },
    flush() { over.flush(); add.flush(); labels.flush(); tagCount = 0; },
    dispose() { over.dispose(); add.dispose(); labels.dispose(); lettering.dispose(); },
  };
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
