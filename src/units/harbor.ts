import type { Harbor, UnitSlot, Vec2 } from "../layout";

function fairway(harbor: Harbor, slot: UnitSlot, ships: number) {
  const { x0, x1, z0, z1 } = harbor.rect;
  const side = slot.index % 2 ? 1 : -1;
  const center = (side === 1 ? x1 : x0) - side * 17.5;
  const south = z1 - 11, north = Math.max(z0 + 9, z1 - Math.max(63, ships * 7.2));
  return { side, center, south, north };
}

/** Two racetrack-shaped shipping lanes flank the berth grid. */
export function harborLoop(harbor: Harbor, slot: UnitSlot, ships = 1): Vec2[] {
  const { center, side, south, north } = fairway(harbor, slot, ships);
  const points: Vec2[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI * i / 12;
    points.push({
      x: center - side * 10.5 * Math.cos(a),
      z: (a < Math.PI ? south - 10 : north + 10) + Math.sin(a) * 10,
    });
    if (i === 11) points.push({ x: center + side * 10.5, z: south - 10 });
  }
  points.push(points[0]);
  return points;
}

/** Approach a slip along its adjacent open channel, not through the moored row. */
export function berthApproach(harbor: Harbor, slot: UnitSlot, from?: Vec2): Vec2[] {
  const mid = (harbor.rect.x0 + harbor.rect.x1) / 2;
  const side = (from?.x ?? slot.x) < mid ? -1 : 1;
  const edge = side < 0 ? harbor.rect.x0 + 17.5 : harbor.rect.x1 - 17.5;
  const z = slot.z - 7;
  return [from ?? { x: edge, z: harbor.rect.z0 + 1 }, { x: edge, z }, { x: slot.x, z }, slot];
}
