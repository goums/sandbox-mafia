import {
  AdditiveBlending, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector2,
} from "three";

const vertexShader = `
  uniform vec2 viewport;
  uniform float time;
  varying float strength;
  varying vec2 coord;

  float random(float x) {
    vec3 p = fract(vec3(x) * vec3(.1031, .1030, .0973));
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  void main() {
    float id = float(gl_InstanceID) + 1.;
    float depth = random(id);
    float phase = time * (.66 + depth) + random(id + 730.);
    float wind = .23 * viewMatrix[0].x + .12 * viewMatrix[2].x;
    float x = random(id + floor(phase) * 139. + 1590.);
    float y = (1. - fract(phase)) * (viewport.y + 48.) - 24.;
    vec2 center = vec2(mod(x * viewport.x - wind * y, viewport.x), y);
    vec2 offset = position.xy * vec2(1.1 + depth, 5. + 18. * depth * depth);
    offset.x -= wind * offset.y;
    gl_Position = vec4((center + offset) / viewport * 2. - 1., 0., 1.);
    strength = .012 + depth * depth * .067;
    coord = uv;
  }
`;

const fragmentShader = `
  varying vec2 coord;
  varying float strength;
  void main() {
    float taper = (1. - abs(coord.x * 2. - 1.)) * (1. - coord.y);
    gl_FragColor = vec4(.47, .72, 1., strength * taper);
  }
`;

/** Thin wind-driven drops near the lens, with screen-space lengths in CSS pixels. */
export function createRain() {
  const uniforms = { viewport: { value: new Vector2() }, time: { value: 0 } };
  const plane = new PlaneGeometry();
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(plane.index);
  geometry.setAttribute("position", plane.attributes.position);
  geometry.setAttribute("uv", plane.attributes.uv);
  const material = new ShaderMaterial({
    uniforms, vertexShader, fragmentShader, transparent: true, blending: AdditiveBlending,
    depthTest: false, depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 20000;
  return {
    mesh, time: uniforms.time,
    resize(width: number, height: number, level: number) {
      uniforms.viewport.value.set(width, height);
      geometry.instanceCount = Math.min(650, Math.ceil(width * height / 4800 / (1 + level)));
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
