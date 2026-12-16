/** Procedural waterfront city. Lot layers and animated ownership share a permanent instanced scene. */
import { Group } from "three";
import type { CityFactory } from "../contracts";
import { GANG_IDS } from "../types";
import { Batch, CityArt, district } from "./batch";
import { blocks, hideouts } from "./buildings";
import { harbor } from "./harbor";
import { landmarks } from "./landmarks";
import { streets } from "./streets";

/** Attach the city to a scene; the caller owns lighting, weather, units and the camera. */
export const createCity: CityFactory = ({ scene }) => {
  const art = new CityArt(), world = new Batch(art), root = new Group();
  root.name = "Waterfront";
  scene.add(root);
  let ready = false;
  return {
    setLayout(layout) {
      if (!ready) {
        streets(world, layout);
        blocks(world, layout);
        landmarks(world, layout);
        harbor(world, layout);
        root.add(world.build());
        ready = true;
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
      world.dispose(); art.dispose();
    },
  };
};
