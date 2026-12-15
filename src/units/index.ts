import { BoxGeometry, Color, InstancedMesh, MeshStandardMaterial, Object3D, type Raycaster, Vector3 } from "three";
import type { UnitFactory, UnitLayer } from "../contracts";
import type { CityLayout } from "../layout";
import type { Unit } from "../types";
import { GANG_BASE } from "../gangs/defs";

/** STUB: replaced by the vehicles/crew work area. One box per unit parked at its slot. */
export const createUnitLayer: UnitFactory = ({ scene }) => {
  const cap = 1500;
  const mesh = new InstancedMesh(new BoxGeometry(4.2, 1.4, 1.9), new MeshStandardMaterial({ roughness: 0.5 }), cap);
  mesh.count = 0;
  scene.add(mesh);
  let ids: string[] = [];
  const pos = new Map<string, Vector3>();
  const dummy = new Object3D();
  let selected: string | null = null;
  const layer: UnitLayer = {
    setUnits(units: Unit[], layout: CityLayout) {
      ids = []; pos.clear();
      let i = 0;
      for (const u of units) {
        const s = layout.slotOf(u.id);
        if (!s || i >= cap) continue;
        dummy.position.set(s.x, 0.9, s.z); dummy.rotation.set(0, s.heading + Math.PI / 2, 0);
        dummy.scale.setScalar(u.state === "sleeping" ? 0.8 : 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, new Color(GANG_BASE[u.provider].palette.primary));
        ids.push(u.id); pos.set(u.id, new Vector3(s.x, 0.9, s.z));
        i++;
      }
      mesh.count = i;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    update() {},
    pick(ray: Raycaster) {
      let best: string | null = null, bestD = 3;
      const tmp = new Vector3();
      for (const [id, p] of pos) { const d = ray.ray.distanceToPoint(p); if (d < bestD) { bestD = d; best = id; } void tmp; }
      return best;
    },
    setSelected(id) { selected = id; void selected; },
    setHovered() {},
    positionOf: (id) => pos.get(id),
    stats: () => ({ drawn: ids.length, byState: {} }),
    dispose() { mesh.removeFromParent(); },
  };
  return layer;
};
