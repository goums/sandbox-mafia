import { ACESFilmicToneMapping, Color, DirectionalLight, HemisphereLight } from "three";
import type { FxFactory } from "../contracts";
import { createPost } from "./post";

const resolution = [1.65, 1.25, 1, 1];

/** Install the night scene and take over the renderer until disposal. */
export const createFx: FxFactory = ({ renderer, scene, camera }) => {
  const { background } = scene;
  const { toneMapping, toneMappingExposure, autoClear } = renderer;
  const pixelRatio = renderer.getPixelRatio();
  const autoReset = renderer.info.autoReset;
  const hemi = new HemisphereLight(0xc9d9ff, 0x8a637c, 2.15);
  const moon = new DirectionalLight(0xc0d5ff, 2.05);
  moon.position.set(-140, 92, 64);
  const post = createPost(renderer);
  scene.background = new Color(0x151c2c);
  scene.add(hemi, moon);
  renderer.info.autoReset = false;
  renderer.autoClear = true;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = .96;

  const quality = new URLSearchParams(location.search).get("quality");
  const pinned = quality === "low" ? 3 : quality === "medium" ? 1 : quality === "high" ? 0 : null;
  let level = pinned ?? 0;
  let width = 1, height = 1;
  let elapsed = 0, frames = 0, fastWindows = 0;

  function resize(w: number, h: number) {
    width = w;
    height = h;
    const ratio = Math.min(devicePixelRatio || 1, resolution[level]);
    renderer.setDrawingBufferSize(w, h, ratio);
    post.resize(Math.max(1, renderer.domElement.width), Math.max(1, renderer.domElement.height), level);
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
    render(dt) {
      adapt(dt);
      renderer.info.reset();
      renderer.setRenderTarget(post.image);
      renderer.render(scene, camera);
      post.render();
    },
    dispose() {
      hemi.removeFromParent();
      moon.removeFromParent();
      post.dispose();
      scene.background = background;
      renderer.info.autoReset = autoReset;
      renderer.autoClear = autoClear;
      renderer.setPixelRatio(pixelRatio);
      renderer.toneMapping = toneMapping;
      renderer.toneMappingExposure = toneMappingExposure;
    },
  };
};
