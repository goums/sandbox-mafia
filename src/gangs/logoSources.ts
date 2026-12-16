import type { ProviderId } from "../types";

/**
 * Where each provider's real logo comes from (see LOGOS.md for the research, terms and attribution).
 * Rule: a logo is vendored in the repo only when the provider's own brand page allows it (today only Orble); every other logo is loaded at runtime from the provider's domain
 * (directly in the browser for <img>, through the local server's /logo/<id> proxy for WebGL textures). Logos are never recoloured or distorted, only scaled.
 */
export interface LogoSource {
  id: ProviderId;
  /** The provider's real brand spelling */
  name: string;
  /** Candidate URLs on the provider's own domain, tried in order (add stable alternates: hashed build paths can change after a redeploy) */
  urls: string[];
  /** Backing plate the mark reads best on */
  plate: "dark" | "light";
  /** Bundled in /public/logos/<id>.svg (terms allow it) */
  vendored: boolean;
  /** The provider's server sends an access-control-allow-origin that lets a WebGL texture use it straight from the browser (measured with curl) */
  corsOk: boolean;
}

export const LOGO_SOURCES: Record<ProviderId, LogoSource> = {
  boat: { id: "boat", name: "boat", urls: ["https://boat.dev/brand/logomark-ocean.svg"], plate: "light", vendored: false, corsOk: false },
  munito: { id: "munito", name: "Munito", urls: ["https://munito.ai/favicon.svg", "https://munito.ai/favicon.svg?v=20261008-lime"], plate: "dark", vendored: false, corsOk: false },
  briq: { id: "briq", name: "briq", urls: ["https://briq.cloud/icon.svg"], plate: "dark", vendored: false, corsOk: false },
  instabox: { id: "instabox", name: "InstaBox", urls: ["https://instabox.sh/docs/favicon.svg", "https://instabox.sh/assets/fd000201231a1dba/favicon.svg"], plate: "light", vendored: false, corsOk: true },
  luxor: { id: "luxor", name: "Luxor", urls: ["https://luxor.ai/icon.svg"], plate: "dark", vendored: false, corsOk: false },
  agents37: { id: "agents37", name: "Agent37", urls: ["https://www.agent37.com/192.png"], plate: "light", vendored: false, corsOk: true },
  runcloud: { id: "runcloud", name: "run.cloud", urls: ["https://run.cloud/run-cloud-logo.svg"], plate: "dark", vendored: false, corsOk: true },
  lizard: { id: "lizard", name: "Lizard", urls: ["https://lizard.build/favicon.ico"], plate: "dark", vendored: false, corsOk: false },
  celesto: { id: "celesto", name: "Celesto", urls: ["https://ik.imagekit.io/gradsflow/celestoai/logo/celesto-logo_KDV0f6bxO.svg", "https://celesto.ai/favicon.ico"], plate: "dark", vendored: false, corsOk: true },
  superserve: { id: "superserve", name: "Superserve", urls: ["https://www.superserve.ai/favicon.svg"], plate: "dark", vendored: false, corsOk: true },
  orble: { id: "orble", name: "Orble", urls: ["https://orble.tech/logo.svg"], plate: "dark", vendored: true, corsOk: false },
  depot: { id: "depot", name: "Depot", urls: ["https://depot.dev/favicon-light/favicon.svg"], plate: "light", vendored: false, corsOk: false },
  styne: { id: "styne", name: "Styne", urls: ["https://styne.ai/icon.svg", "https://styne.ai/icon.svg?icon.0-3-tzxrl6i6.svg"], plate: "light", vendored: false, corsOk: false },
  avrea: { id: "avrea", name: "Avrea", urls: ["https://avrea.com/favicon.svg", "https://avrea.com/apple-touch-icon.png", "https://avrea.com/favicon.ico"], plate: "light", vendored: false, corsOk: false },
  archil: { id: "archil", name: "Archil", urls: ["https://archil.com/icon.svg", "https://archil.com/icon.svg?icon.25kgqruito4pb.svg"], plate: "dark", vendored: false, corsOk: true },
};
