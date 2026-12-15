import {
  AdditiveBlending, HalfFloatType, ShaderMaterial, Vector2, WebGLRenderTarget,
  type WebGLRenderer,
} from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`;

const filterShader = `
  uniform sampler2D source;
  uniform vec2 stepUV;
  uniform bool extract;
  varying vec2 vUv;

  vec3 tap(vec2 delta) {
    vec3 c = texture2D(source, vUv + delta).rgb;
    if (!extract) return c;
    float peak = max(c.r, max(c.g, c.b));
    float chroma = (peak - min(c.r, min(c.g, c.b))) / max(.001, peak);
    return c * smoothstep(.34, 1.06, peak) * (6. / (6. + peak)) * mix(.62, 1., chroma);
  }

  void main() {
    vec2 diagonal = vec2(stepUV.x, -stepUV.y);
    vec3 glow = tap(stepUV) + tap(-stepUV) + tap(diagonal) + tap(-diagonal);
    gl_FragColor = vec4(glow * .25, 1.);
  }
`;

const gradeShader = `
  uniform sampler2D image, bloom;
  uniform vec2 pixel;
  uniform float time, bloomStrength;
  uniform bool lens;
  varying vec2 vUv;

  void main() {
    vec2 radial = 2. * vUv - 1.;
    float r2 = dot(radial, radial);
    vec3 c = texture2D(image, vUv).rgb;
    if (lens) {
      vec2 shift = radial * pixel * (.42 * r2);
      c.r = texture2D(image, vUv + shift).r;
      c.b = texture2D(image, vUv - shift).b;
    }
    c += bloomStrength * texture2D(bloom, vUv).rgb;
    float light = dot(c, vec3(.2126, .7152, .0722));
    vec3 tint = mix(vec3(.94, 1.04, 1.06), vec3(1.075, .97, 1.025), smoothstep(.02, .95, light));
    c = mix(vec3(light), c, 1.07) * tint;
    c = max(c - .0012, 0.) * (1. - .26 * smoothstep(.22, 1.86, r2));
    if (lens) {
      vec2 seed = gl_FragCoord.xy + fract(time) * vec2(61., 97.);
      float grain = fract(52.982 * fract(dot(seed, vec2(.06711056, .00583715)))) - .5;
      c += grain * (.0034 + .017 * min(light, .6));
    }
    gl_FragColor = vec4(max(c, 0.), 1.);
  }
`;

/** A linear HDR scene, soft-knee bloom pyramid, lens grade and filmic display transform. */
export function createPost(renderer: WebGLRenderer) {
  const image = new WebGLRenderTarget(1, 1, { type: HalfFloatType, resolveDepthBuffer: false });
  const target = () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const pyramid = [target(), target(), target(), target()];
  const graded = target();
  const quad = new FullScreenQuad();
  const output = new OutputPass();
  output.renderToScreen = true;
  const filter = {
    source: { value: image.texture }, stepUV: { value: new Vector2() }, extract: { value: true },
  };
  const down = new ShaderMaterial({
    uniforms: filter, vertexShader, fragmentShader: filterShader, depthTest: false, depthWrite: false,
  });
  const up = new ShaderMaterial({
    uniforms: filter, vertexShader, fragmentShader: filterShader, depthTest: false, depthWrite: false,
    transparent: true, blending: AdditiveBlending,
  });
  const grade = {
    image: { value: image.texture }, bloom: { value: pyramid[0].texture }, pixel: { value: new Vector2() },
    time: { value: 0 }, bloomStrength: { value: 0 }, lens: { value: true },
  };
  const composite = new ShaderMaterial({
    uniforms: grade, vertexShader, fragmentShader: gradeShader, depthTest: false, depthWrite: false,
  });
  let steps = 4;

  function filterInto(src: WebGLRenderTarget, dest: WebGLRenderTarget, radius: number) {
    filter.source.value = src.texture;
    filter.stepUV.value.set(radius / src.width, radius / src.height);
    renderer.setRenderTarget(dest);
    quad.render(renderer);
  }

  return {
    image,
    resize(width: number, height: number, level: number) {
      const samples = level === 0 && width * height <= 2250000 ? 4 : 0;
      if (image.samples !== samples) image.dispose();
      image.samples = samples;
      image.setSize(width, height);
      graded.setSize(width, height);
      grade.pixel.value.set(1 / width, 1 / height);
      grade.lens.value = level < 2;
      steps = level < 2 ? 4 : 3;
      grade.bloomStrength.value = .46 / steps;
      let divisor = Math.max(2, level + 1);
      for (let i = 0; i < pyramid.length; i++) {
        pyramid[i].setSize(Math.max(1, Math.round(width / divisor)), Math.max(1, Math.round(height / divisor)));
        divisor *= 2;
      }
    },
    render(time: number) {
      quad.material = down;
      filter.extract.value = true;
      filterInto(image, pyramid[0], .25 * image.width / pyramid[0].width);
      filter.extract.value = false;
      for (let i = 1; i < steps; i++) filterInto(pyramid[i - 1], pyramid[i], .85);

      // Accumulate the broad halos onto the finer levels without ping-pong targets.
      renderer.autoClear = false;
      quad.material = up;
      for (let i = steps - 1; i > 0; i--) filterInto(pyramid[i], pyramid[i - 1], .78);
      renderer.autoClear = true;

      grade.time.value = time;
      quad.material = composite;
      renderer.setRenderTarget(graded);
      quad.render(renderer);
      output.render(renderer, image, graded, 0, false);
    },
    dispose() {
      for (const t of pyramid) t.dispose();
      image.dispose();
      graded.dispose();
      down.dispose();
      up.dispose();
      composite.dispose();
      quad.dispose();
      output.dispose();
    },
  };
}
