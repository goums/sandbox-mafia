export type { ProviderId, ServerProviderStatus } from "simbox/server";
import type { ProviderId, Unit as SimboxUnit, FleetSnapshot as SimboxSnapshot } from "simbox/server";

/** A sandbox. `stoppedAt` (ISO) is when it stopped, from the provider or observed by the data layer; it drives the "parked" window. */
export type Unit = SimboxUnit & { stoppedAt?: string };
export type UnitState = Unit["state"];
export type FleetSnapshot = Omit<SimboxSnapshot, "units"> & { units: Unit[]; parkedMinutes?: number };

/** The 13 ci-router providers, in Simbox's canonical order. Each one is a gang. */
export const GANG_IDS: ProviderId[] = [
  "boat", "munito", "briq", "instabox", "luxor", "agents37", "runcloud",
  "lizard", "celesto", "superserve", "orble", "depot", "styne",
];

/** A fleet is whatever the data layer returns: at least the units. */
export interface Fleet { units: Unit[] }
