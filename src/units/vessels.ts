import { Finish as F, Model } from "./models";

/** Beam, length, waterline-to-deck height, cabin roof and skipper station. */
export const vessels = [
  { width: 1.85, length: 3.6, deck: 0.55, roof: 0.74, helm: -0.28 },
  { width: 2.32, length: 5.5, deck: 0.74, roof: 1.19, helm: -0.39 },
  { width: 3.04, length: 7.3, deck: 0.93, roof: 2.07, helm: -2.29 },
  { width: 3.74, length: 8.6, deck: 1.26, roof: 2.82, helm: -2.88 },
  { width: 3.98, length: 11.5, deck: 1.14, roof: 2.96, helm: -3.97 },
  { width: 4.65, length: 13.7, deck: 1.41, roof: 3.63, helm: -5.31 },
];

/** The showroom berth fits inside the same fence as a muscle car. */
export const displayScale = (tier: number) => Math.min(1, 4.93 / vessels[tier].length);

type Point = [number, number, number];

function hull(m: Model, tier: number) {
  const { width, length, deck } = vessels[tier];
  const blunt = tier === 3 || tier === 5;
  const section = (scale: number, y: number): Point[] => {
    const a = width * scale / 2, b = length * scale / 2;
    return [
      [-a * 0.06, y, b], [a * 0.06, y, b],
      [a * (blunt ? 0.85 : 0.61), y, b * 0.78], [a, y, b * (blunt ? 0.53 : 0.29)],
      [a, y, -b * 0.8], [a * 0.76, y, -b], [-a * 0.76, y, -b],
      [-a, y, -b * 0.8], [-a, y, b * (blunt ? 0.53 : 0.29)], [-a * (blunt ? 0.85 : 0.61), y, b * 0.78],
    ];
  };
  const band = (low: Point[], high: Point[], color: F) => {
    for (let i = 0; i < low.length; i++) {
      const j = (i + 1) % low.length;
      m.face([low[i], low[j], high[j], high[i]], color);
    }
  };
  const chine = section(0.87, 0.07), line = section(0.93, deck * 0.33);
  const top = section(1, deck), lip = section(1.015, deck + 0.095);
  band(section(0.71, -0.24), chine, F.Body);
  band(chine, line, F.Stripe);
  band(line, top, F.Paint);
  band(top, lip, tier === 3 ? F.Rubber : F.Ivory);
  const inner = section(0.86, deck + 0.11);
  band(lip, inner, F.Stripe);
  m.face(inner, F.Paint);
}

/** Six hulls: skiff, runabout, cruiser, tug, stepped yacht and container ship. */
export function vesselGeometry(tier: number) {
  const m = new Model(), { width: w, length: l, deck, roof, helm } = vessels[tier];
  const yacht = tier === 4, tug = tier === 3, cargo = tier === 5;
  const z = cargo ? -2.44 : tug ? 0.64 : yacht ? -0.51 : -0.09;
  const cabinWidth = w * (yacht ? 0.75 : 0.7), cabinLength = l * (cargo ? 0.22 : 0.37);
  hull(m, tier);
  m.block(0, deck + 0.15, -l * 0.142, w * 0.77, 0.09, l * 0.53, F.Timber, 0.18);
  for (const side of [-1, 1]) {
    const x = side * w * 0.46;
    m.block(x, deck + 0.21, -0.1 * l, 0.086, 0.12, l * 0.61, F.Stripe);
    m.block(x, deck + 0.3, l * 0.156, 0.2, 0.21, 0.33, side === 1 ? F.Port : F.Starboard, 0.035);
    if (tier > 1) {
      for (let i = -1; i <= 1; i++) {
        m.block(x, deck + 0.37, i * l * 0.236 - 0.1 * l, 0.07, 0.49, 0.086, F.Chrome);
        m.block(x * 1.074, deck * 0.72, i * l * 0.18, 0.12, 0.23, 0.36, F.Glass, 0.05);
      }
      m.block(x, deck + 0.62, -0.1 * l, 0.066, 0.061, l * 0.49, F.Chrome);
    }
    if (tug) for (let i = -1; i <= 1; i++) {
      m.wheel(side * (w * 0.5 + 0.13), i * 1.48 - 0.63, 0.47, side);
    }
  }
  if (tier < 2) {
    m.block(0, deck + 0.28, helm - 0.38, w * 0.69, 0.19, 0.39, F.Ivory, 0.09);
    m.block(0, deck + 0.24, -0.5 * l, 0.47, 0.54, 0.46, F.Body, 0.08);
    if (tier === 1) {
      m.block(0, roof - 0.07, 0.46, w * 0.76, 0.4, 0.53, F.Glass, 0.17, 0.13, 0.083);
      m.block(0, roof + 0.16, 0.46, w * 0.66, 0.07, 0.38, F.Chrome, 0.11);
    }
    const size = w * 0.53;
    m.block(0, deck + 0.215, 0.234 * l, size + 0.06, 0.11, size + 0.06, F.Paint, 0.12);
    m.panel(0, deck + 0.28, 0.234 * l, size, size, F.Badge);
  } else {
    const top = roof - 0.14, bridge = (yacht || cargo) ? top - 0.68 : deck + 0.59;
    m.block(0, (deck + bridge) / 2 + 0.07, z, cabinWidth + 0.22, bridge - deck, cabinLength + 0.43, F.Ivory, 0.22, 0.13, 0.11);
    if (yacht || cargo) {
      m.block(0, bridge - 0.36, z, cabinWidth + 0.19, 0.41, cabinLength + 0.38, F.Glass, 0.23, 0.1, 0.11);
      m.block(0, bridge - 0.08, z, cabinWidth + 0.47, 0.17, cabinLength + 0.55, F.Ivory, 0.28);
    }
    m.block(0, (bridge + top) / 2, z, cabinWidth, top - bridge, cabinLength, F.Glass, 0.19, 0.14, yacht ? 0.36 : 0.14);
    m.block(0, top, z, cabinWidth + 0.09, 0.19, cabinLength, F.Ivory, 0.23);
    m.block(0, roof, z, cabinWidth - 0.12, 0.126, cabinLength - 0.15, F.Paint, 0.19);
    const size = Math.min(cabinWidth - 0.17, cabinLength - 0.19);
    m.panel(0, roof + 0.075, z, size, size, F.Badge);
    if (cargo) {
      for (const side of [-1, 1]) for (let j = 0; j < 2; j++) {
        const cx = side * 0.79, cz = 1.19 + j * 2.47;
        m.block(cx, deck + 0.78, cz, 1.45, 1.32, 2.32, side === 1 && j === 0 ? F.Ivory : F.Paint, 0.05);
        for (let k = -1; k <= 1; k++) m.block(cx + k * 0.36, deck + 1.47, cz, 0.083, 0.073, 2.23, F.Chrome);
      }
    } else {
      m.block(0, deck + 0.32, l * 0.316, w * 0.34, 0.24, 0.63, F.Chrome, 0.16);
      m.panel(0, deck + 0.45, l * 0.316, w * 0.27, 0.42, F.Glass);
    }
    if (tug || cargo) {
      for (const side of [-1, 1]) {
        m.block(side * w * 0.29, deck + 1, helm + 0.77, 0.57, 1.82, 0.64, F.Body, 0.16);
        m.block(side * w * 0.29, deck + 1.8, helm + 0.77, 0.61, 0.21, 0.68, F.Rescue, 0.16);
      }
    }
    const mast = z - cabinLength * 0.51;
    m.block(0, roof + 0.4, mast, 0.09, 1.42, 0.09, F.Chrome);
    m.block(0, roof + 0.84, mast, 1.21, 0.086, 0.14, F.Ivory);
    m.block(0, roof + 1.13, mast, 0.22, 0.2, 0.22, F.Head, 0.06);
    m.block(0.34, roof + 0.48, mast, 0.64, 0.38, 0.08, F.Paint);
  }
  m.block(0, deck + 0.31, l * 0.428, 0.33, 0.22, 0.29, F.Head, 0.08);
  return m.geometry();
}
