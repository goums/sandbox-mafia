export type { Unit, ProviderId, FleetSnapshot, ServerProviderStatus } from "simbox/server";
import type { ProviderId, Unit } from "simbox/server";

export type UnitState = Unit["state"];

/** The 13 ci-router providers, in Simbox's canonical order. Each one is a gang. */
export const GANG_IDS: ProviderId[] = [
  "boat", "munito", "briq", "instabox", "luxor", "agents37", "runcloud",
  "lizard", "celesto", "superserve", "orble", "depot", "styne",
];

/** A fleet is whatever the data layer returns: at least the units. */
export interface Fleet { units: Unit[] }
