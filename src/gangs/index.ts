import { GANG_IDS, type ProviderId } from "../types";
import { GANG_BASE, type GangBase } from "./defs";
import { emblemSvg } from "./emblems";
import { VOICES, type GangVoice } from "./voices";

export { GANG_BASE, emblemSvg, VOICES };
export type { GangBase, GangVoice };
export { emblemTexture } from "./emblemTexture";

export interface GangDef extends GangBase { emblem: string; voice: GangVoice }

export const GANGS = Object.fromEntries(GANG_IDS.map((id) => [id, { ...GANG_BASE[id], emblem: emblemSvg(id), voice: VOICES[id] }])) as Record<ProviderId, GangDef>;
export const gangList: GangDef[] = GANG_IDS.map((id) => GANGS[id]);
export { GANG_IDS };
