import type { ProviderId } from "../types";

/** Brand-derived palette. `primary` is the provider's real brand colour (handoffs/sandbox-rts/brands.md); `neon` is a brighter tint of it for glow. */
export interface GangPalette { primary: string; secondary: string; neon: string; dark: string }

export interface GangBase {
  id: ProviderId;
  /** The provider's real brand name: the primary label everywhere ("Boat", "briq", "run.cloud") */
  provider: string;
  /** The mob epithet: a secondary line ("the Dockside Dons") */
  name: string;
  /** Short tag for tight spaces (HUD chips, minimap) */
  tag: string;
  motto: string;
  boss: string;
  palette: GangPalette;
  /** What a member of this gang is called */
  member: string;
  /** What the headquarters is called */
  hq: string;
}

const g = (b: GangBase) => b;

/** Names, mottos and colours of the 15 gangs. All original; colours follow each provider's real brand palette. */
export const GANG_BASE: Record<ProviderId, GangBase> = {
  boat: g({ id: "boat", provider: "Boat", name: "Dockside Dons", tag: "BOAT", motto: "Nobody leaves the harbor.", boss: "Don Carmine \"Anchors\" Vella", member: "Longshoreman", hq: "The Sunken Anchor", palette: { primary: "#263FA9", secondary: "#E8EEFF", neon: "#5B7CFF", dark: "#0A1030" } }),
  munito: g({ id: "munito", provider: "Munito", name: "Cube Cartel", tag: "MUNITO", motto: "What happens in the cube stays in the cube.", boss: "Madame Violetta", member: "Cubist", hq: "The Violet Vault", palette: { primary: "#702CF6", secondary: "#D7FA4A", neon: "#A17BFF", dark: "#170833" } }),
  briq: g({ id: "briq", provider: "briq", name: "Brickhouse Boys", tag: "BRIQ", motto: "Brick by brick, hit by hit.", boss: "Big Tony \"Mortar\" Briqueti", member: "Bricklayer", hq: "The Kiln Club", palette: { primary: "#F06A3C", secondary: "#FFE2C8", neon: "#FF9A6E", dark: "#2A0F06" } }),
  instabox: g({ id: "instabox", provider: "InstaBox", name: "Flashbox Family", tag: "INSTABOX", motto: "One command. No witnesses.", boss: "Johnny \"Snap\" Fulmini", member: "Sparky", hq: "The Strobe Room", palette: { primary: "#3ECF8E", secondary: "#08241A", neon: "#7DFFC0", dark: "#05140E" } }),
  luxor: g({ id: "luxor", provider: "Luxor", name: "Gilded Obelisk Outfit", tag: "LUXOR", motto: "Half the price, twice the muscle.", boss: "Aurelio \"Goldfinger\" Dorato", member: "Gold Hand", hq: "The Obelisk Casino", palette: { primary: "#FFC547", secondary: "#09EB86", neon: "#FFDA85", dark: "#2B1F00" } }),
  agents37: g({ id: "agents37", provider: "Agent37", name: "Thirty-Seven Syndicate", tag: "AGENT37", motto: "We never pay retail.", boss: "Sal \"Discount\" Trentasette", member: "Bargain Man", hq: "The Clearance Rack", palette: { primary: "#819B68", secondary: "#EEF1E3", neon: "#B8DE90", dark: "#141B0E" } }),
  runcloud: g({ id: "runcloud", provider: "run.cloud", name: "Nimbus Mob", tag: "RUN.CLOUD", motto: "Everything's in the cloud, capisce?", boss: "Stormy \"Fog\" Nuvola", member: "Stormcrow", hq: "The Thunderhead Lounge", palette: { primary: "#6EE7F9", secondary: "#17191D", neon: "#A6F5FF", dark: "#061C22" } }),
  lizard: g({ id: "lizard", provider: "Lizard", name: "Lounge Lizards", tag: "LIZARD", motto: "Cold-blooded. Hot service.", boss: "Lenny \"Tail\" Geco", member: "Gecko", hq: "The Sunbaked Lounge", palette: { primary: "#10B981", secondary: "#E9EDF4", neon: "#4DFFC2", dark: "#04180F" } }),
  celesto: g({ id: "celesto", provider: "Celesto", name: "Vermilion Eclipse", tag: "CELESTO", motto: "One job. One machine. One alibi.", boss: "Donna Celeste Rossa", member: "Eclipser", hq: "The Red Moon Diner", palette: { primary: "#F04C24", secondary: "#FFB020", neon: "#FF7B52", dark: "#2A0A03" } }),
  superserve: g({ id: "superserve", provider: "Superserve", name: "Mint Condition Crew", tag: "SUPERSERVE", motto: "Always in mint condition.", boss: "Mama Menta", member: "Fan Hand", hq: "The Fresh Breeze Club", palette: { primary: "#B2FAB4", secondary: "#0A2B0C", neon: "#D6FFD7", dark: "#0C1E0D" } }),
  orble: g({ id: "orble", provider: "Orble", name: "Purple Boxers", tag: "ORBLE", motto: "Box 'em in.", boss: "Bruno \"The Crate\" Boxi", member: "Boxer", hq: "The Padded Cell Gym", palette: { primary: "#5B3FD9", secondary: "#FBFAF7", neon: "#9279FF", dark: "#150C38" } }),
  depot: g({ id: "depot", provider: "Depot", name: "Freightline Firm", tag: "DEPOT", motto: "Delivery guaranteed. Or else.", boss: "Don Vittorio \"Rails\" Depotti", member: "Teamster", hq: "The Last Mile Depot", palette: { primary: "#00AAFF", secondary: "#A033FF", neon: "#55C8FF", dark: "#04182B" } }),
  styne: g({ id: "styne", provider: "Styne", name: "Apricot Accountants", tag: "STYNE", motto: "We cook the books. Gently.", boss: "Signor Albicocca", member: "Bookkeeper", hq: "The Ledger & Co.", palette: { primary: "#D9A07A", secondary: "#D5C8A7", neon: "#FFC9A0", dark: "#241810" } }),
  avrea: g({ id: "avrea", provider: "Avrea", name: "Capybara Cosa Nostra", tag: "AVREA", motto: "Nobody sweats in the hot springs.", boss: "Don Nino \"No Rush\" Bagni", member: "Capy", hq: "The Slow Soak Social Club", palette: { primary: "#D88D26", secondary: "#5D3B20", neon: "#FFB84D", dark: "#2A1A0C" } }),
  archil: g({ id: "archil", provider: "Archil", name: "Filing Cabinet Firm", tag: "ARCHIL", motto: "We keep receipts.", boss: "Donna Dot \"Two Copies\" Carboni", member: "File Clerk", hq: "The Alibi Archive", palette: { primary: "#E2625A", secondary: "#FFF4EF", neon: "#F4A59B", dark: "#1E1918" } }),
};
