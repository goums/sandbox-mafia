import { Color, FogExp2, HemisphereLight, DirectionalLight } from "three";
import type { FxFactory } from "../contracts";

/** STUB: replaced by the lighting/postfx work area. Plain render with a night-blue sky and two lights. */
export const createFx: FxFactory = ({ renderer, scene, camera }) => {
  scene.background = new Color(0x070914);
  scene.fog = new FogExp2(0x070914, 0.0016);
  const hemi = new HemisphereLight(0x6677bb, 0x120a1c, 1.1);
  const moon = new DirectionalLight(0x99aaff, 1.2);
  moon.position.set(-120, 200, 60);
  scene.add(hemi, moon);
  return {
    render() { renderer.render(scene, camera); },
    resize(w, h) { renderer.setSize(w, h, false); },
    level: 0,
    dispose() { hemi.removeFromParent(); moon.removeFromParent(); },
  };
};
