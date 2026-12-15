import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from "three";
import type { CityFactory } from "../contracts";
import type { CityLayout } from "../layout";
import { GANG_BASE } from "../gangs/defs";

/** STUB: replaced by the city work area. Flat asphalt with one tinted box per lot. */
export const createCity: CityFactory = ({ scene }) => {
  const root = new Group();
  scene.add(root);
  let built: Group | undefined;
  return {
    setLayout(layout: CityLayout) {
      built?.removeFromParent();
      built = new Group();
      const b = layout.bounds;
      const ground = new Mesh(new PlaneGeometry(b.x1 - b.x0 + 60, b.z1 - b.z0 + 60), new MeshStandardMaterial({ color: 0x15171d, roughness: 0.4 }));
      ground.rotation.x = -Math.PI / 2;
      built.add(ground);
      for (const lot of layout.lots) {
        const base = lot.turf === "free" || lot.turf === "plaza" ? "#555a66" : GANG_BASE[lot.turf].palette.primary;
        const h = lot.kind === "safehouse" ? 5 : lot.kind === "hq" ? 9 : 2.5;
        const m = new Mesh(new BoxGeometry(14, h, 14), new MeshStandardMaterial({ color: new Color(base).multiplyScalar(lot.kind === "filler" ? 0.35 : 0.7), roughness: 0.8 }));
        m.position.set(lot.x, h / 2, lot.z - 2);
        built.add(m);
      }
      root.add(built);
    },
    update() {},
    setHighlightedTurf() {},
    setGangStatus() {},
    dispose() { root.removeFromParent(); },
  };
};
