import { GANG_IDS, type ProviderId } from "../types";
import { GANG_BASE, type GangBase } from "./defs";
import { VOICES, type GangVoice } from "./voices";

export { GANG_BASE, VOICES };
export type { GangBase, GangVoice };
export { emblemTexture, emblemAtlas } from "./emblemTexture";
export { installLogoFallback, loadLogo, logoHtml, logoInfo, logoUrl, onLogoChange, setLogoBase } from "./logos";
export { LOGO_SOURCES } from "./logoSources";

export interface GangDef extends GangBase { voice: GangVoice }

export const GANGS = Object.fromEntries(GANG_IDS.map((id) => [id, { ...GANG_BASE[id], voice: VOICES[id] }])) as Record<ProviderId, GangDef>;
export const gangList: GangDef[] = GANG_IDS.map((id) => GANGS[id]);
export { GANG_IDS };
