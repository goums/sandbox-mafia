import {
  AdditiveBlending, HalfFloatType, ShaderMaterial, Vector2, WebGLRenderTarget,
  type WebGLRenderer,
} from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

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
    return c * smoothstep(.67, 1.24, peak) * (6. / (6. + peak)) * mix(.31, 1., chroma);
  }

  void main() {
    vec2 diagonal = vec2(stepUV.x, -stepUV.y);
    vec3 glow = tap(stepUV) + tap(-stepUV) + tap(diagonal) + tap(-diagonal);
    gl_FragColor = vec4(glow * .25, 1.);
  }
`;

const compositeShader = `
  uniform sampler2D image, bloom;
  uniform float bloomStrength;
  varying vec2 vUv;

  void main() {
    vec3 c = texture2D(image, vUv).rgb;
    c += bloomStrength * texture2D(bloom, vUv).rgb;
    vec2 edge = abs(2. * vUv - 1.);
    c *= 1. - .16 * smoothstep(.75, 1.82, dot(edge, edge));
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Only the isolated neon highlights are downsampled. */
export function createPost(renderer: WebGLRenderer) {
  const image = new WebGLRenderTarget(1, 1, { type: HalfFloatType, resolveDepthBuffer: false });
  const target = () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const pyramid = [target(), target(), target()];
  const quad = new FullScreenQuad();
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
    image: { value: image.texture }, bloom: { value: pyramid[0].texture }, bloomStrength: { value: 0 },
  };
  const composite = new ShaderMaterial({
    uniforms: grade, vertexShader, fragmentShader: compositeShader, depthTest: false, depthWrite: false,
  });
  let steps = 3;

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
      steps = level < 2 ? 3 : 2;
      grade.bloomStrength.value = .12 / steps;
      let divisor = Math.max(2, level + 1);
      for (let i = 0; i < pyramid.length; i++) {
        pyramid[i].setSize(Math.max(1, Math.round(width / divisor)), Math.max(1, Math.round(height / divisor)));
        divisor *= 2;
      }
    },
    render() {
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

      quad.material = composite;
      renderer.setRenderTarget(null);
      quad.render(renderer);
    },
    dispose() {
      for (const t of pyramid) t.dispose();
      image.dispose();
      down.dispose();
      up.dispose();
      composite.dispose();
      quad.dispose();
    },
  };
}
