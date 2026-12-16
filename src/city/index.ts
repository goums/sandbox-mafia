/** Procedural waterfront city. Lot layers and animated ownership share a permanent instanced scene. */
import { Group } from "three";
import type { CityFactory } from "../contracts";
import { GANG_IDS } from "../types";
import { Batch, CityArt, district } from "./batch";
import { blocks, hideouts } from "./buildings";
import { harbor } from "./harbor";
import { landmarks } from "./landmarks";
import { roadway, streets } from "./streets";

/** Attach the city to a scene; the caller owns lighting, weather, units and the camera. */
export const createCity: CityFactory = ({ scene }) => {
  const art = new CityArt(), world = new Batch(art), root = new Group();
  root.name = "Waterfront";
  scene.add(root);
  let road: ReturnType<typeof roadway> | undefined;
  let disposeHarbor: (() => void) | undefined;
  return {
    setLayout(layout) {
      if (!road) {
        road = roadway(layout);
        streets(world, layout);
        blocks(world, layout);
        landmarks(world, layout);
        disposeHarbor = harbor(world, layout);
        root.add(road.mesh, world.build());
      }
      art.growth.set(layout);
      hideouts(world, layout);
    },
    update(_dt, time) {
      art.time.value = time;
      art.growth.tick(time);
    },
    setHighlightedTurf(id) { art.selected.value = id === null ? -1 : district(id); },
    setGangStatus(statuses) {
      for (const id of GANG_IDS) {
        const s = statuses[id];
        art.status.value[district(id)] = s === "dormant" ? 1 : s === "error" ? 2 : 0;
      }
    },
    dispose() {
      root.removeFromParent();
      road?.dispose(); disposeHarbor?.();
      world.dispose(); art.dispose();
    },
  };
};
