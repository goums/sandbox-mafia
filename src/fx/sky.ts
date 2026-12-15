import {
  BackSide, BoxGeometry, DataTexture, LinearFilter, Mesh, PMREMGenerator, RedFormat,
  RepeatWrapping, Scene, ShaderMaterial, type Vector3, type WebGLRenderer,
} from "three";

function cloudNoise() {
  const pixels = new Uint8Array(128 * 128);
  let seed = 1931;
  for (let i = 0; i < pixels.length; i++) {
    seed = Math.imul(seed, 1664525) + 1013904223;
    pixels[i] = seed >>> 24;
  }
  const texture = new DataTexture(pixels, 128, 128, RedFormat);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

const vertexShader = `
  varying vec3 direction;
  void main() {
    direction = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position.z = gl_Position.w;
  }
`;

const fragmentShader = `
  varying vec3 direction;
  uniform sampler2D noiseMap;
  uniform vec3 moonDirection;
  uniform float time, flash;
  uniform bool baking;

  float hash(vec3 p) {
    p = fract(p * vec3(.1031, .1030, .0973));
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float clouds(vec2 p) {
    return .54 * texture2D(noiseMap, p).r
         + .28 * texture2D(noiseMap, p * 2.07).r
         + .13 * texture2D(noiseMap, p * 4.29).r
         + .05 * texture2D(noiseMap, p * 9.13).r;
  }

  vec3 marquees(vec3 ray) {
    float strip = atan(ray.x, ray.z) * 5.092958 + 16.;
    float id = floor(strip);
    float x = abs(fract(strip) - .5);
    float seed = hash(vec3(id, 4., 8.));
    float height = .22 + .75 * hash(vec3(id, 0., 1.));
    float y = (ray.y + .15) / (height + .15);
    vec3 neon = seed < .4 ? vec3(.04, .64, 1.) :
               (seed < .76 ? vec3(1., .03, .42) : vec3(1., .38, .055));
    float vertical = 1. - smoothstep(.042, .065, abs(x - .31));
    float crossbar = 1. - smoothstep(.015, .033, abs(y - .87));
    float windows = step(.72, fract(y * 14.)) * step(.5, fract(x * 9.));
    float sign = max(vertical, crossbar) + .11 * windows;
    return neon * sign * step(x, .38) * step(0., y) * step(y, 1.) * (1.8 + seed * 3.);
  }

  void main() {
    vec3 ray = normalize(direction);
    float haze = exp(-abs(ray.y) * 6.);
    vec3 sky = mix(vec3(.009, .014, .048), vec3(.27, .038, .19), haze);
    sky += vec3(.028, .095, .19) * haze * max(0., ray.x);
    if (ray.y > 0.) {
      vec3 horizon = sky;
      vec3 grid = ray * 180.;
      float star = smoothstep(.978, 1., hash(floor(grid)));
      sky += vec3(.61, .82, 1.) * star * (1. - smoothstep(.015, .23, length(fract(grid) - .5)));
      float moon = distance(ray, moonDirection);
      sky += vec3(1.2, 1.5, 2.) * (1. - smoothstep(.091, .096, moon));
      sky += vec3(.32, .47, .85) * exp(-moon * 10.);
      vec2 p = .042 * ray.xz / (ray.y + .095);
      float low = clouds(p + vec2(.0017, .0004) * time);
      float high = clouds(1.83 * p + vec2(.0006, -.0003) * time);
      float cover = smoothstep(.38, .7, .7 * low + .3 * high);
      vec3 storm = mix(vec3(.017, .016, .065), vec3(.31, .048, .17), haze);
      sky = mix(sky, storm * (1.55 - low), cover);
      sky += flash * vec3(.36, .52, .9) * (1. - .6 * cover);
      sky = mix(horizon, sky, smoothstep(0., .085, ray.y));
    }
    if (baking) sky += marquees(ray);
    gl_FragColor = vec4(sky, 1.);
  }
`;

/** Camera-centred sky, also captured once with a ring of HDR signs for glossy surfaces. */
export function createSky(renderer: WebGLRenderer, moonPosition: Vector3) {
  const noise = cloudNoise();
  const uniforms = {
    noiseMap: { value: noise }, moonDirection: { value: moonPosition.clone().normalize() },
    time: { value: 0 }, flash: { value: 0 }, baking: { value: true },
  };
  const material = new ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: BackSide, depthWrite: false });
  const dome = new Mesh(new BoxGeometry(20, 20, 20), material);
  dome.frustumCulled = false;
  dome.renderOrder = 10000;
  const panorama = new Scene();
  panorama.add(dome);
  const generator = new PMREMGenerator(renderer);
  const environment = generator.fromScene(panorama);
  generator.dispose();
  uniforms.baking.value = false;

  return {
    dome, uniforms, environment,
    dispose() {
      dome.removeFromParent();
      dome.geometry.dispose();
      material.dispose();
      noise.dispose();
      environment.dispose();
    },
  };
}
