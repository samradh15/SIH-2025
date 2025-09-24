// Live adapters — SAME signatures as mock.
// Fill these later to call OBIS/GBIF/NOAA/WMS/STAC etc.

import type { Ocean, Species, Station, Occurrence, EDNAHit, KPI } from "@/src/types";

// TEMP: Throw clearly so we don’t silently ship stubbed data in “live” mode.
function notImplemented(fn: string): never {
  throw new Error(`[live adapter] ${fn} not implemented yet`);
}

export function getOceans(): Ocean[] {
  notImplemented("getOceans");
}

export function getSpecies(oceanId?: string): Species[] {
  notImplemented("getSpecies");
}

export function getStations(oceanId?: string): Station[] {
  notImplemented("getStations");
}

export function getKPIs(oceanId?: string): KPI[] {
  notImplemented("getKPIs");
}

export function queryOccurrences(params: {
  oceanId?: string; speciesId?: string; from?: string; to?: string;
}): Occurrence[] {
  notImplemented("queryOccurrences");
}

export function getEDNA(oceanId?: string): EDNAHit[] {
  notImplemented("getEDNA");
}

export function getTrends(oceanId: string): {
  dates: string[]; sst: number[]; chlA: number[]; salinity: number[];
} {
  notImplemented("getTrends");
}