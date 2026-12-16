import type { ProviderId } from "../types";
import { GANG_BASE } from "./defs";

/** Plain text on brand colour, never a substitute drawing of the provider's mark. */
export function monogram(id: ProviderId) {
  const { palette, provider } = GANG_BASE[id];
  const rgb = Number.parseInt(palette.primary.slice(1), 16);
  const brightness = (rgb >> 16) * 299 + ((rgb >> 8) & 255) * 587 + (rgb & 255) * 114;
  return { background: palette.primary, ink: brightness > 135000 ? "#101217" : "#FFFFFF", initial: provider[0].toUpperCase() };
}

/** Offline initial for DOM images and legacy consumers. */
export function emblemSvg(id: ProviderId): string {
  const { background, ink, initial } = monogram(id);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${background}"/><text x="32" y="48" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="45" fill="${ink}">&#${initial.codePointAt(0)};</text></svg>`;
}
