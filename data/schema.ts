export type OceanName =
  | "Pacific Ocean"
  | "Atlantic Ocean"
  | "Indian Ocean"
  | "Southern Ocean"
  | "Arctic Ocean";

export type MonthISO = `${number}-${"01"|"02"|"03"|"04"|"05"|"06"|"07"|"08"|"09"|"10"|"11"|"12"}`;

export interface LifeHistory {
  longevityYears: number;
  spawningMonths: number[]; // 0-11
  maturityLengthCm: number;
}

export interface Traits {
  trophicLevel: number; // 2-5
  typicalLengthCm: number;
  maxLengthCm: number;
  depthMinM: number;
  depthMaxM: number;
}

export interface Envelope {
  sstC: [number, number];
  salinityPsu: [number, number];
  dissolvedOxygenMgL: [number, number];
  chlMgM3: [number, number];
}

export interface Species {
  id: string;
  commonName: string;
  scientificName: string;
  ocean: OceanName;
  conservation?: "Least Concern" | "Near Threatened" | "Vulnerable" | "Endangered";
  image?: string; // your image box can use this later
  traits: Traits;
  life: LifeHistory;
  envelope: Envelope;
  monthlyIndex: { month: MonthISO; index: number }[]; // presence/abundance index 0..1
}

export interface Station {
  id: string;
  name: string;
  ocean: OceanName;
  lat: number;
  lng: number;
}

export interface EDNARun {
  id: string;
  stationId: string;
  date: string; // ISO
  speciesId: string;
  locus: string; // e.g. 12S, COI
  identityPct: number; // 0..100
  reads: number;
  confidence: number; // 0..1
}

export interface Occurrence {
  id: string;
  speciesId: string;
  date: string; // ISO
  lat: number;
  lng: number;
  count: number;
}

export interface DriversRecord {
  date: MonthISO;
  ocean: OceanName;
  sstC: number;
  salinityPsu: number;
  dissolvedOxygenMgL: number;
  chlMgM3: number;
  currentMs: number;
}

// Summary for dashboard KPIs
export interface OceanSummary {
  kpis: {
    datasets: number;
    activeStations: number;
    speciesObserved: number;
    ednaMatches30d: number;
  };
  topSpecies: { id: string; commonName: string; indexNow: number }[];
}