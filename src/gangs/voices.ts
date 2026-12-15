import type { ProviderId } from "../types";

/** What a unit says depends on its state (see mood()). */
export type VoiceMood = "ready" | "working" | "deploying" | "sleeping" | "busted" | "retired" | "annoyed";

export interface GangVoice {
  /** Web Speech pitch 0..2 and rate 0.1..10; per-gang flavour */
  pitch: number;
  rate: number;
  /** Prefer a voice whose name matches (case-insensitive substring), when the browser has one */
  prefer?: string[];
  lines: Record<VoiceMood, string[]>;
}

export const GENERIC_VOICE: GangVoice = {
  pitch: 0.8, rate: 0.95,
  lines: {
    ready: ["You talkin' to me?", "Capisce?", "Make it quick.", "I got a job for ya?"],
    working: ["Business is booming.", "I'm out on the job.", "Nobody saw nothin'."],
    deploying: ["Pullin' up to the safehouse.", "Fresh in town, boss."],
    sleeping: ["Layin' low... zzz.", "Don't wake the family."],
    busted: ["The cops got me!", "It's a frame-up!"],
    retired: ["I'm retired. Leave me be."],
    annoyed: ["Stop pokin' me!", "Fuggedaboutit!"],
  },
};

/** Per-gang flavour. Owned by the gangs work area: replace with the full per-gang scripts. */
export const VOICES: Record<ProviderId, GangVoice> = new Proxy({} as Record<ProviderId, GangVoice>, { get: () => GENERIC_VOICE });
