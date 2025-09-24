// /src/types.ts
export type OceanId = "pacific" | "atlantic" | "indian" | "southern" | "arctic";

export type Ocean = {
  id: OceanId;
  name: string;
  // [minLat, minLng, maxLat, maxLng]
  bbox: [number, number, number, number];
};

export type Species = {
  id: string;
  oceanId: OceanId;
  commonName: string;
  scientificName: string;
  trophic: "Apex" | "Pelagic" | "Demersal";
  protection: "None" | "NearThreatened" | "Vulnerable" | "Endangered";
  iucn: string;
  image?: string;         // /public/images/species/<id>.jpg
  otolithImage?: string;  // /public/images/species/<id>_otolith.jpg
  wikiUrl?: string;
  wikiSummary?: string;
};

export type Taxonomy = {
  speciesId: string;
  family: string;
  genus: string;
  species: string; // binomial or species epithet
  order?: string;
  class?: string;
  phylum?: string;
};

export type Traits = {
  speciesId: string;
  lengthCmMax?: number;
  weightKgMax?: number;
  habitat?: string;
  diet?: string;
  growthRate?: string;
  reproduction?: string;
  spawningSeason?: string;
  lifeNotes?: string;
};

export type Morphology = {
  speciesId: string;
  bodyLengthCm?: number;
  bodyWeightG?: number;
  finFormula?: string;
  colour?: string;
  otolithNotes?: string;
};

export type Env = {
  sst: number;       // °C
  salinity: number;  // PSU
  chlA: number;      // mg m^-3
  oxygen: number;    // mg L^-1
  nitrate: number;   // µM
};

export type Occurrence = {
  id: string;
  oceanId: OceanId;
  speciesId: string;
  date: string;
  lat: number;
  lng: number;
  abundance: number;
  env: Env;
};

export type EDNAHit = {
  id: string;
  oceanId: OceanId;
  speciesId: string;
  stationId?: string;
  date: string;
  loci: number;
  confidence: number; // 0..1
};

export type KPI = {
  label: string;
  value: number;
  delta?: number;
};