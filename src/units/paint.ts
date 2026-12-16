import {
  CanvasTexture, Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4,
  ShaderMaterial, SRGBColorSpace, type BufferGeometry, type Scene,
} from "three";
import { GANG_BASE } from "../gangs/defs";
import { emblemAtlas } from "../gangs/emblemTexture";
import { GANG_IDS, type ProviderId } from "../types";
import { Finish } from "./models";
import type { Driver } from "./motion";

const atlas = emblemAtlas(128);
const liveries = new Map(GANG_IDS.map((id) => {
  const { primary, secondary, neon, dark } = GANG_BASE[id].palette;
  const glow = new Color(neon);
  const body = new Color(id === "archil" ? dark : primary);
  const trim = new Color(id === "archil" ? primary : secondary);
  const accent = id === "avrea" ? body.clone().offsetHSL(.022, -.375, .162) :
    id === "archil" ? trim.clone().multiplyScalar(.24) : glow;
  return [id, { body, trim, glow, accent, rect: atlas.uv(id) }];
}));

/** Scene-linear tint for light pools and selection highlights. */
export function neon(id: ProviderId) { return liveries.get(id)!.glow; }

const pinstripes: Record<ProviderId, string> = {
  avrea: "M8 38Q23 3 38 38Q23 27 8 38ZM62 38Q77 3 92 38Q77 27 62 38ZM0 40Q50 91 100 40V57Q50 114 0 57Z",
  archil: "M4 96L50 4H73L27 96ZM68 32L83 4L96 96H74L71 73H47L57 53H69Z",
  boat: "M0 15L50 66L100 15V37L50 88L0 37Z",
  munito: "M13 0H29V100H13ZM57 37H80V72H57Z",
  briq: "M18 6H46V42H18ZM51 6H79V42H51ZM32 52H62V92H32Z",
  instabox: "M49 1H74L54 41H70L34 99L44 56H31Z",
  luxor: "M25 0L50 87L75 0H63L50 47L37 0Z",
  agents37: "M42 0H57V100H42ZM19 0H27V100H19ZM72 0H80V100H72Z",
  runcloud: "M13 0H31V45H13ZM41 28H59V76H41ZM69 54H87V100H69Z",
  lizard: "M17 0H31L19 62L10 76ZM45 0H59L45 86L35 99ZM72 0H86L75 62L65 76Z",
  celesto: "M20 25L40 50L20 75L29 86L57 50L29 14ZM56 70H86V86H56Z",
  superserve: "M48 94Q11 56 13 14Q56 26 48 94ZM52 75Q53 10 91 0Q88 54 52 75Z",
  orble: "M20 0H35V100H20ZM65 0H80V100H65ZM40 35H60V64H40Z",
  depot: "M12 0H32L73 100H53ZM67 0H87L65 52L55 28Z",
  styne: "M20 0H26V100H20ZM38 0H44V100H38ZM56 0H62V100H56ZM74 0H80V100H74Z",
};

function hoodAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = atlas.texture.image.width;
  canvas.height = atlas.texture.image.height;
  const ctx = canvas.getContext("2d")!;
  for (const id of GANG_IDS) {
    const { rect: [u, , right, v], accent } = liveries.get(id)!;
    const scale = ((right - u) * canvas.width - 4) / 100;
    ctx.setTransform(scale, 0, 0, scale, u * canvas.width + 2, (1 - v) * canvas.height + 2);
    const colors = GANG_BASE[id].palette;
    ctx.fillStyle = id === "avrea" ? accent.getStyle() : colors.dark;
    ctx.fillRect(0, 0, 100, 100);
    ctx.fillStyle = id === "instabox" || id === "runcloud" || id === "superserve" ? colors.neon : colors.secondary;
    ctx.fill(new Path2D(pinstripes[id]));
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Shared glossy paint and glass, with recessed crests, headlamps and flashers. */
export function paintMaterial() {
  return new ShaderMaterial({
    uniforms: { crests: { value: atlas.texture }, hoods: { value: hoodAtlas() } },
    vertexShader: `
      attribute float finish;
      attribute vec3 primary, secondary, neon;
      attribute vec4 decal, status;
      varying vec3 color;
      varying vec2 tile, faceUV;
      varying vec4 flags;
      void main() {
        vec4 p = instanceMatrix * vec4(position, 1.);
        vec3 n = normalize(mat3(instanceMatrix) * normal);
        vec3 eye = normalize(cameraPosition - p.xyz);
        vec3 reflection = reflect(-eye, n);
        float key = max(0., dot(n, vec3(-.55,.76,.34)));
        float gloss = pow(max(0., dot(reflection, vec3(-.35,.89,.28))), 22.);
        float rim = pow(1. - max(0., dot(n, eye)), 3.);
        vec3 light = vec3(.027,.047,.094) * (.2 + key) + vec3(.29,.44,.64) * gloss;
        vec3 ink = primary * .092 + light * .43 + neon * rim * .24;
        vec3 lacquer = primary * (.48 + .67 * key) + neon * (.14 + rim * .4) + light * .45;
        int f = int(finish);
        color = vec3(.006,.008,.014) * (.65 + key);
        if (f == ${Finish.Body}) color = ink;
        if (f == ${Finish.Paint}) color = lacquer;
        if (f == ${Finish.Edge}) color = neon * 1.24;
        if (f == ${Finish.Chrome}) color = vec3(.1,.15,.23) * (.4 + key) + light + neon * rim * .48;
        if (f == ${Finish.Glass}) color = vec3(.006,.012,.028) + light * .46 + vec3(.07,.15,.23) * pow(max(0.,reflection.y),3.) + neon * .05 * rim;
        if (f == ${Finish.Stripe}) color = secondary * .84 + neon * .37;
        if (f == ${Finish.Head}) color = mix(vec3(.16,.19,.23), vec3(4.6,4.2,3.2), status.x);
        if (f == ${Finish.Tail}) color = vec3(.2,.004,.012) + vec3(3.7,.02,.045) * status.x;
        if (f == ${Finish.Badge}) color = lacquer;
        if (f == ${Finish.Hood}) color = lacquer;
        if (f == ${Finish.Skin}) color = mix(vec3(.43,.19,.1), vec3(.82,.45,.27), status.w) * (.55 + key);
        if (f == ${Finish.Shirt}) color = vec3(.87,.91,1.) * (.41 + key);
        if (f == ${Finish.Coat}) color = ink * .42 + vec3(.014,.019,.035);
        if (f == ${Finish.Red}) color = vec3(1.,.01,.027) * (.27 + status.w * 6.);
        if (f == ${Finish.Blue}) color = vec3(.012,.24,1.) * (.27 + (1.-status.w) * 6.);
        if (f == ${Finish.Hub}) color = vec3(.13,.18,.24) + neon * .21;
        if (f == ${Finish.Amber}) color = vec3(1.,.27,.012) * (.15 + status.x * 2.3);
        if (f == ${Finish.Port}) color = vec3(1.,.004,.012) * (.2 + status.x * 3.7);
        if (f == ${Finish.Starboard}) color = vec3(.004,1.,.39) * (.2 + status.x * 3.7);
        if (f == ${Finish.Timber}) color = vec3(.32,.155,.076) * (.38 + key);
        if (f == ${Finish.Ivory}) color = vec3(.61,.74,.96) * (.37 + key * .65) + light;
        if (f == ${Finish.Rescue}) color = vec3(.85,.025,.026) * (.4 + key);
        if (f == ${Finish.Beacon}) color = vec3(1.,.01,.027) * (.21 + status.w * 6.);
        tile = mix(decal.xy, decal.zw, uv);
        faceUV = uv;
        flags = vec4(finish, status.y, status.z, normal.z > .23 ? status.x : 0.);
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      uniform sampler2D crests, hoods;
      varying vec3 color;
      varying vec2 tile, faceUV;
      varying vec4 flags;
      void main() {
        if (flags.z < 1. && fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))) > flags.z) discard;
        vec3 c = color;
        int finish = int(flags.x + .5);
        if (finish == ${Finish.Badge}) {
          vec4 stamp = texture2D(crests, tile);
          c *= mix(.44, 1., smoothstep(.26,.51,length(faceUV - .5)));
          c = mix(c, stamp.rgb, stamp.a);
        }
        if (finish == ${Finish.Hood}) {
          vec4 stripe = texture2D(hoods, tile);
          c = mix(c, stripe.rgb, stripe.a * .93);
        }
        if (finish == ${Finish.Glass}) {
          if (flags.w > .5) {
            vec2 head = abs(faceUV - vec2(.73,.39));
            float hat = max(max(head.x - .086, head.y - .24), head.x + head.y * .32 - .147);
            float brim = max(head.x - .155, abs(faceUV.y - .47) - .046);
            c *= .42 + .58 * smoothstep(-.005, .015, min(hat, brim));
          }
          float streak = faceUV.x + .44 * faceUV.y;
          c += vec3(.073,.11,.17) * (1. - smoothstep(.034,.06,abs(streak-.42)));
        }
        if (flags.y > 1.5) c = mix(c,vec3(.64,.85,1.) * dot(c,vec3(.22,.7,.08)),.55) * .48 + vec3(.008,.016,.033);
        else if (flags.y > .5) c = vec3(.037,.043,.057) + dot(c, vec3(.12,.24,.04));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Reuse the transform and palette buffers for a whole class, regardless of gang or state. */
export class ModelBatch {
  readonly mesh: InstancedMesh;
  private readonly transform = new Matrix4();
  private readonly primary: InstancedBufferAttribute;
  private readonly secondary: InstancedBufferAttribute;
  private readonly neon: InstancedBufferAttribute;
  private readonly decal: InstancedBufferAttribute;
  private readonly status: InstancedBufferAttribute;
  private readonly buffers: InstancedBufferAttribute[];

  constructor(scene: Scene, geometry: BufferGeometry, material: ShaderMaterial, capacity: number) {
    const attr = (name: string, size: number) => {
      const buffer = new InstancedBufferAttribute(new Float32Array(capacity * size), size).setUsage(DynamicDrawUsage);
      geometry.setAttribute(name, buffer);
      return buffer;
    };
    this.primary = attr("primary", 3);
    this.secondary = attr("secondary", 3);
    this.neon = attr("neon", 3);
    this.decal = attr("decal", 4);
    this.status = attr("status", 4);
    const mesh = this.mesh = new InstancedMesh(geometry, material, capacity);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.buffers = [mesh.instanceMatrix, this.primary, this.secondary, this.neon, this.decal, this.status];
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
  }

  put(d: Driver, x: number, y: number, z: number, h: number, lights: boolean, phase: number, scale = 1, roll = 0, alpha = d.fade) {
    const i = this.mesh.count++, c = Math.cos(h) * scale, s = Math.sin(h) * scale;
    const u = Math.cos(roll), v = Math.sin(roll);
    this.transform.set(c*u,-c*v,s,x, scale*v,scale*u,0,y, -s*u,s*v,c,z, 0,0,0,1);
    this.mesh.setMatrixAt(i, this.transform);
    const { body, trim, accent, rect } = liveries.get(d.unit.provider)!;
    this.primary.setXYZ(i, body.r, body.g, body.b);
    this.secondary.setXYZ(i, trim.r, trim.g, trim.b);
    this.neon.setXYZ(i, accent.r, accent.g, accent.b);
    if (d.boat && d.parked && c < 0) this.decal.setXYZW(i, rect[2], rect[3], rect[0], rect[1]);
    else this.decal.setXYZW(i, rect[0], rect[1], rect[2], rect[3]);
    const stopped = !lights && d.unit.state === "stopped" && !d.action;
    this.status.setXYZW(i, +lights, stopped ? (d.cold ? 2 : 1) : 0, alpha, phase);
  }

  flush() {
    this.mesh.visible = this.mesh.count > 0;
    if (this.mesh.visible) for (const buffer of this.buffers) buffer.needsUpdate = true;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }
}
