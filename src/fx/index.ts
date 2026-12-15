/** Night lighting, storm weather and an adaptive linear HDR post-processing pipeline. */
import { ACESFilmicToneMapping, Color, DirectionalLight, Fog, HemisphereLight } from "three";
import type { FxFactory } from "../contracts";
import { createPost } from "./post";
import { createRain } from "./rain";
import { createSky } from "./sky";

const resolution = [1.65, 1.25, .9, .72];

/** Install the night scene and take over the renderer until disposal. */
export const createFx: FxFactory = ({ renderer, scene, camera }) => {
  const { background, fog, environment, environmentIntensity } = scene;
  const { toneMapping, toneMappingExposure, autoClear } = renderer;
  const pixelRatio = renderer.getPixelRatio();
  const autoReset = renderer.info.autoReset;
  const haze = new Fog(0x322c61);
  const hemi = new HemisphereLight(0xb3cdff, 0x552036);
  const moon = new DirectionalLight(0xb8d7ff);
  // A low key keeps the direct specular hotspot off the wet streets through the full orbit.
  moon.position.set(-165, 56, 47);
  const sky = createSky(renderer, moon.position);
  const rain = createRain();
  const post = createPost(renderer);
  scene.background = new Color(0x0b0c20);
  scene.fog = haze;
  scene.environment = sky.environment.texture;
  scene.environmentIntensity = .8;
  scene.add(hemi, moon, sky.dome, rain.mesh);
  renderer.info.autoReset = false;
  renderer.autoClear = true;
  renderer.toneMapping = ACESFilmicToneMapping;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const quality = new URLSearchParams(location.search).get("quality");
  const pinned = quality === "low" ? 3 : quality === "medium" ? 1 : quality === "high" ? 0 : null;
  let level = pinned ?? 0;
  let width = 1, height = 1;
  let elapsed = 0, frames = 0, fastWindows = 0;
  let nextStrike = 20 + Math.random() * 20, strike = -10;

  function resize(w: number, h: number) {
    width = w;
    height = h;
    const ratio = Math.min(devicePixelRatio || 1, resolution[level]);
    renderer.setDrawingBufferSize(w, h, ratio);
    post.resize(Math.max(1, renderer.domElement.width), Math.max(1, renderer.domElement.height), level);
    rain.resize(w, h, level);
    elapsed = frames = fastWindows = 0;
  }

  function adapt(dt: number) {
    if (pinned !== null || dt <= 0 || document.hidden) return;
    elapsed += dt;
    frames++;
    if (elapsed < 2) return;
    const average = elapsed / frames;
    elapsed = frames = 0;
    fastWindows = average < .0176 ? fastWindows + 1 : 0;
    if (average > .0205 && level < 3) level++;
    else if (fastWindows >= 7 && level > 0) level--;
    else return;
    resize(width, height);
  }

  return {
    get level() { return level; },
    resize,
    render(dt, time) {
      adapt(dt);
      // Follow the ground focus rather than fogging the entire city when zooming out.
      const distance = camera.position.y / Math.max(.1, camera.matrixWorld.elements[9]);
      haze.near = .82 * distance;
      haze.far = 1.56 * distance + 80;
      if (time >= nextStrike) {
        strike = time;
        nextStrike = time + 20 + Math.random() * 20;
      }
      const age = time - strike;
      const flash = reducedMotion.matches || age > 1 ? 0 : Math.exp(-age * 6.5);
      moon.intensity = 1.7 + 3.2 * flash;
      hemi.intensity = 2.19 + 1.7 * flash;
      renderer.toneMappingExposure = .96 + .27 * flash;
      sky.dome.position.copy(camera.position);
      sky.uniforms.time.value = rain.time.value = time;
      sky.uniforms.flash.value = flash;
      rain.mesh.visible = !reducedMotion.matches && level < 3;
      renderer.info.reset();
      renderer.setRenderTarget(post.image);
      renderer.render(scene, camera);
      post.render(time);
    },
    dispose() {
      hemi.removeFromParent();
      moon.removeFromParent();
      sky.dispose();
      rain.dispose();
      post.dispose();
      Object.assign(scene, { background, fog, environment, environmentIntensity });
      renderer.info.autoReset = autoReset;
      renderer.autoClear = autoClear;
      renderer.setPixelRatio(pixelRatio);
      renderer.toneMapping = toneMapping;
      renderer.toneMappingExposure = toneMappingExposure;
    },
  };
};
