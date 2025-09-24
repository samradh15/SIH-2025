import { mulberry32, pick } from "@/lib/seedRandom";
import type { Ocean, Species, Station, Occurrence, EDNAHit, KPI, Env } from "@/src/types";

/**
 * Deterministic premium mock with seasonality & habitat logic
 * - 5 species per ocean (stable ids)
 * - Stations biased toward coasts when needed
 * - Occurrences shaped by species habitat bands
 * - Ocean-aware environment + Indian monsoon effects
 * - WRAP-SAFE longitude math (works across the dateline)
 */

/* ---------------- OCEANS ---------------- */

export const OCEANS: Ocean[] = [
  { id: "pacific",  name: "Pacific Ocean",  bbox: [-60, 110, 60, -70] }, // crosses the dateline
  { id: "atlantic", name: "Atlantic Ocean", bbox: [-60, -60, 60,  20] },
  { id: "indian",   name: "Indian Ocean",   bbox: [-45,  20, 25, 120] },
  { id: "southern", name: "Southern Ocean", bbox: [-75, -180, -45, 180] },
  { id: "arctic",   name: "Arctic Ocean",   bbox: [ 65, -180,  90, 180] },
];

/* ---------------- SPECIES (5 per ocean) ---------------- */

const SPECIES_BY_OCEAN: Record<Ocean["id"], Species[]> = {
  pacific: [
    { id:"pac-1", oceanId:"pacific", commonName:"Bigeye Tuna",        scientificName:"Thunnus obesus",              trophic:"Apex",     protection:"Vulnerable" },
    { id:"pac-2", oceanId:"pacific", commonName:"Albacore",           scientificName:"Thunnus alalunga",            trophic:"Apex",     protection:"NearThreatened" },
    { id:"pac-3", oceanId:"pacific", commonName:"Mahi-mahi",          scientificName:"Coryphaena hippurus",         trophic:"Pelagic",  protection:"None" },
    { id:"pac-4", oceanId:"pacific", commonName:"Pacific Sardine",    scientificName:"Sardinops sagax",             trophic:"Pelagic",  protection:"None" },
    { id:"pac-5", oceanId:"pacific", commonName:"Blue Marlin",        scientificName:"Makaira nigricans",           trophic:"Apex",     protection:"Vulnerable" },
  ],
  atlantic: [
    { id:"atl-1", oceanId:"atlantic", commonName:"Atlantic Mackerel", scientificName:"Scomber scombrus",            trophic:"Pelagic",  protection:"None" },
    { id:"atl-2", oceanId:"atlantic", commonName:"Bluefin Tuna",      scientificName:"Thunnus thynnus",             trophic:"Apex",     protection:"Endangered" },
    { id:"atl-3", oceanId:"atlantic", commonName:"Herring",           scientificName:"Clupea harengus",             trophic:"Pelagic",  protection:"None" },
    { id:"atl-4", oceanId:"atlantic", commonName:"Swordfish",         scientificName:"Xiphias gladius",             trophic:"Apex",     protection:"Vulnerable" },
    { id:"atl-5", oceanId:"atlantic", commonName:"Anchovy",           scientificName:"Engraulis encrasicolus",      trophic:"Pelagic",  protection:"None" },
  ],
  indian: [
    { id:"ind-1", oceanId:"indian",   commonName:"Yellowfin Tuna",    scientificName:"Thunnus albacares",           trophic:"Apex",     protection:"NearThreatened" },
    { id:"ind-2", oceanId:"indian",   commonName:"Skipjack Tuna",     scientificName:"Katsuwonus pelamis",          trophic:"Pelagic",  protection:"None" },
    { id:"ind-3", oceanId:"indian",   commonName:"Indian Mackerel",   scientificName:"Rastrelliger kanagurta",      trophic:"Pelagic",  protection:"None" },
    { id:"ind-4", oceanId:"indian",   commonName:"Sailfish",          scientificName:"Istiophorus platypterus",     trophic:"Apex",     protection:"Vulnerable" },
    { id:"ind-5", oceanId:"indian",   commonName:"Oil Sardine",       scientificName:"Sardinella longiceps",        trophic:"Pelagic",  protection:"None" },
  ],
  southern: [
    { id:"sou-1", oceanId:"southern", commonName:"Antarctic Krill",   scientificName:"Euphausia superba",           trophic:"Pelagic",  protection:"None" },
    { id:"sou-2", oceanId:"southern", commonName:"Toothfish",         scientificName:"Dissostichus eleginoides",    trophic:"Apex",     protection:"Vulnerable" },
    { id:"sou-3", oceanId:"southern", commonName:"Icefish",           scientificName:"Channichthyidae spp.",        trophic:"Demersal", protection:"NearThreatened" },
    { id:"sou-4", oceanId:"southern", commonName:"Silverfish",        scientificName:"Pleuragramma antarctica",     trophic:"Pelagic",  protection:"NearThreatened" },
    { id:"sou-5", oceanId:"southern", commonName:"Mackerel Icefish",  scientificName:"Champsocephalus gunnari",     trophic:"Pelagic",  protection:"Vulnerable" },
  ],
  arctic: [
    { id:"arc-1", oceanId:"arctic",   commonName:"Capelin",           scientificName:"Mallotus villosus",           trophic:"Pelagic",  protection:"None" },
    { id:"arc-2", oceanId:"arctic",   commonName:"Polar Cod",         scientificName:"Boreogadus saida",            trophic:"Pelagic",  protection:"NearThreatened" },
    { id:"arc-3", oceanId:"arctic",   commonName:"Greenland Halibut", scientificName:"Reinhardtius hippoglossoides",trophic:"Demersal", protection:"Vulnerable" },
    { id:"arc-4", oceanId:"arctic",   commonName:"Atlantic Cod",      scientificName:"Gadus morhua",                trophic:"Apex",     protection:"Vulnerable" },
    { id:"arc-5", oceanId:"arctic",   commonName:"Arctic Char",       scientificName:"Salvelinus alpinus",          trophic:"Demersal", protection:"NearThreatened" },
  ],
};

/* ------------- Habitat envelopes (lat center/spread, pelagic flag) ------------- */

type Habitat = { latCenter: number; latSpread: number; pelagic: boolean };

const COAST_LON_BANDS: Record<Ocean["id"], number[]> = {
  pacific:  [-120, -90, -75, 140, 150],
  atlantic: [-60, -15, 0, 10],
  indian:   [40, 60, 75, 90, 100],
  southern: [-60, 20, 120, -120],
  arctic:   [-50, 0, 30, 60, 120, -150],
};

const HABITAT: Record<string, Habitat> = {
  // Pacific
  "pac-1": { latCenter: 8,   latSpread: 18, pelagic: true  },
  "pac-2": { latCenter: 22,  latSpread: 14, pelagic: true  },
  "pac-3": { latCenter: 10,  latSpread: 18, pelagic: true  },
  "pac-4": { latCenter: 18,  latSpread: 16, pelagic: true  },
  "pac-5": { latCenter: 12,  latSpread: 15, pelagic: true  },
  // Atlantic
  "atl-1": { latCenter: 45,  latSpread: 12, pelagic: false },
  "atl-2": { latCenter: 35,  latSpread: 16, pelagic: true  },
  "atl-3": { latCenter: 50,  latSpread: 10, pelagic: false },
  "atl-4": { latCenter: 20,  latSpread: 14, pelagic: true  },
  "atl-5": { latCenter: 45,  latSpread: 12, pelagic: false },
  // Indian
  "ind-1": { latCenter: 10,  latSpread: 14, pelagic: true  },
  "ind-2": { latCenter: 8,   latSpread: 16, pelagic: true  },
  "ind-3": { latCenter: 14,  latSpread: 10, pelagic: false },
  "ind-4": { latCenter: 12,  latSpread: 12, pelagic: true  },
  "ind-5": { latCenter: 12,  latSpread: 12, pelagic: false },
  // Southern
  "sou-1": { latCenter: -58, latSpread: 6,  pelagic: true  },
  "sou-2": { latCenter: -55, latSpread: 5,  pelagic: false },
  "sou-3": { latCenter: -60, latSpread: 5,  pelagic: false },
  "sou-4": { latCenter: -60, latSpread: 5,  pelagic: true  },
  "sou-5": { latCenter: -55, latSpread: 6,  pelagic: true  },
  // Arctic
  "arc-1": { latCenter: 72,  latSpread: 6,  pelagic: false },
  "arc-2": { latCenter: 75,  latSpread: 5,  pelagic: true  },
  "arc-3": { latCenter: 72,  latSpread: 5,  pelagic: false },
  "arc-4": { latCenter: 68,  latSpread: 6,  pelagic: false },
  "arc-5": { latCenter: 70,  latSpread: 6,  pelagic: false },
};

/* ---------------- Build store once (no runtime randomness) ---------------- */

const STORE = buildStore();

function buildStore() {
  const oceans = OCEANS;
  const species = oceans.flatMap((o) => SPECIES_BY_OCEAN[o.id]);
  const stations: Station[] = [];
  const occurrences: Occurrence[] = [];
  const edna: EDNAHit[] = [];

  for (const ocean of oceans) {
    const rng = mulberry32(hash(ocean.id));
    const [minLat, minLng, maxLat, maxLng] = ocean.bbox;

    // Stations (~24 per ocean), coastal bias when pelagic=false species exist
    for (let i = 0; i < 24; i++) {
      const lat = clamp(lerp(minLat + 1.5, maxLat - 1.5, rng()), -80, 85);
      const coastalNorm = biasLonToCoast(ocean.id, minLng, maxLng, rng);
      const lng = lngFromNormInBox(minLng, maxLng, coastalNorm);
      stations.push({
        id: `${ocean.id}-st-${i}`,
        oceanId: ocean.id,
        name: `${ocean.name} Station ${i + 1}`,
        lat,
        lng,
        depth: Math.floor(60 + rng() * 4200),
      });
    }

    // Occurrences (~2k per ocean across 12 months)
    const spList = SPECIES_BY_OCEAN[ocean.id];
    const start = firstDayUTCMonthsAgo(11);
    for (let m = 0; m < 12; m++) {
      for (let i = 0; i < 170; i++) {
        const sp = pick(rng, spList);
        const d = dateInMonth(start, m, rng);
        const [lat, lng] = placeOccurrence(ocean, sp.id, rng);
        const env = synthEnv(ocean.id, lat, d, rng);
        occurrences.push({
          id: `${ocean.id}-oc-${m}-${i}`,
          oceanId: ocean.id,
          speciesId: sp.id,
          date: d.toISOString(),
          lat,
          lng,
          abundance: Math.max(1, Math.floor(1 + rng() * 40) + seasonalBoost(sp.id, d)),
          env,
        });
      }
    }

    // eDNA (~150 per ocean), near stations
    for (let i = 0; i < 150; i++) {
      const sp = pick(rng, SPECIES_BY_OCEAN[ocean.id]);
      const st = pick(rng, stations.filter((s) => s.oceanId === ocean.id));
      const d = randomRecentDayUTC(rng, 6); // last 6 months
      edna.push({
        id: `${ocean.id}-ed-${i}`,
        oceanId: ocean.id,
        speciesId: sp.id,
        stationId: st.id,
        date: d.toISOString(),
        loci: 1 + Math.floor(rng() * 5),
        confidence: round2(0.6 + rng() * 0.4),
      });
    }
  }

  return Object.freeze({ oceans, species, stations, occurrences, edna });
}

/* ---------------- Public getters ---------------- */

export function getOceans(): Ocean[] {
  return STORE.oceans;
}
export function getOcean(id: Ocean["id"]): Ocean | undefined {
  return STORE.oceans.find(o => o.id === id);
}

export function getSpecies(oceanId?: Ocean["id"]): Species[] {
  return oceanId ? STORE.species.filter((s) => s.oceanId === oceanId) : STORE.species;
}
export function getSpeciesById(id: string): Species | undefined {
  return STORE.species.find(s => s.id === id);
}

export function getStations(oceanId?: Ocean["id"]): Station[] {
  return oceanId ? STORE.stations.filter((s) => s.oceanId === oceanId) : STORE.stations;
}

export function getKPIs(oceanId?: Ocean["id"]): KPI[] {
  const occ = oceanId ? STORE.occurrences.filter((o) => o.oceanId === oceanId) : STORE.occurrences;
  const st  = oceanId ? STORE.stations.filter((s) => s.oceanId === oceanId)    : STORE.stations;
  const uniqueSpecies = new Set(occ.map((o) => o.speciesId)).size;
  const recentEdna = (oceanId ? STORE.edna.filter((e) => e.oceanId === oceanId) : STORE.edna)
    .filter((e) => Date.now() - new Date(e.date).getTime() < 30 * 24 * 60 * 60 * 1000).length;

  return [
    { label: "Datasets onboarded", value: 1284, delta: 42 },
    { label: "Active stations",    value: st.length },
    { label: "Species observed",   value: uniqueSpecies },
    { label: "eDNA matches (30d)", value: recentEdna, delta: Math.max(1, Math.floor(recentEdna * 0.06)) },
  ];
}

export function queryOccurrences(params: {
  oceanId?: Ocean["id"];
  speciesId?: string;
  from?: string;
  to?: string;
}): Occurrence[] {
  let res = STORE.occurrences;
  if (params.oceanId)   res = res.filter((o) => o.oceanId === params.oceanId);
  if (params.speciesId) res = res.filter((o) => o.speciesId === params.speciesId);
  if (params.from) {
    const t = new Date(params.from).getTime();
    res = res.filter((o) => new Date(o.date).getTime() >= t);
  }
  if (params.to) {
    const t = new Date(params.to).getTime();
    res = res.filter((o) => new Date(o.date).getTime() <= t);
  }
  return res;
}

export function getEDNA(oceanId?: Ocean["id"]): EDNAHit[] {
  return oceanId ? STORE.edna.filter((e) => e.oceanId === oceanId) : STORE.edna;
}

/** Trends (90d) — ocean-aware baselines + seasonal waves + noise */
export function getTrends(oceanId: Ocean["id"]): { dates: string[]; sst: number[]; chlA: number[]; salinity: number[] } {
  const rng = mulberry32(hash(`trend:${oceanId}`));
  const n = 90, now = new Date();
  const dates: string[] = [];
  const sst: number[]   = [];
  const chlA: number[]  = [];
  const sal: number[]   = [];

  const base = {
    pacific:  { sst: 25.0, amp: 1.2, chl: 0.7, sal: 34.6 },
    atlantic: { sst: 24.0, amp: 1.3, chl: 0.6, sal: 35.1 },
    indian:   { sst: 26.0, amp: 1.4, chl: 0.8, sal: 34.8 },
    southern: { sst:  2.5, amp: 0.9, chl: 0.7, sal: 34.2 },
    arctic:   { sst: -0.5, amp: 1.0, chl: 0.5, sal: 33.8 },
  }[oceanId] ?? { sst: 24, amp: 1.2, chl: 0.6, sal: 34.8 };

  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(now.getUTCDate() - i);
    const t = i / n;
    dates.push(d.toISOString().slice(0, 10));

    const wave = Math.sin(t * Math.PI * 2);
    let sstVal = base.sst + base.amp * wave + (rng() - 0.5) * 0.4;
    let chlVal = base.chl + 0.25 * Math.cos(t * Math.PI * 2 + 0.4) + (rng() - 0.5) * 0.06;

    // Monsoon modulation for Indian Ocean (Jun–Sep)
    if (oceanId === "indian") {
      const m = d.getUTCMonth();
      if (m >= 5 && m <= 8) {
        chlVal += 0.25;
        sstVal -= 0.4;
      }
    }

    const salVal = base.sal + 0.4 * Math.sin(t * Math.PI * 2 + 0.7) + (rng() - 0.5) * 0.05;

    sst.push(round1(sstVal));
    chlA.push(round2(Math.max(0.03, chlVal)));
    sal.push(round2(salVal));
  }

  return { dates, sst, chlA, salinity: sal };
}

/* ---------------- Helpers ---------------- */

function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
function clamp(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)); }

function wrapLng(lng: number) {
  let x = lng;
  while (x < -180) x += 360;
  while (x > 180)  x -= 360;
  return x;
}

/** Return positive span degrees within [min..max], supporting boxes that cross the dateline */
function lngSpan(minLng: number, maxLng: number) {
  return (maxLng >= minLng) ? (maxLng - minLng) : (maxLng + 360 - minLng);
}
/** Linear interpolate longitude inside a possibly wrapping box */
function lngLerpWrap(minLng: number, maxLng: number, t: number) {
  const span = lngSpan(minLng, maxLng);
  return wrapLng(minLng + span * t);
}
/** Normalize an absolute longitude to a 0..1 position inside a possibly wrapping box */
function lngNormInBox(minLng: number, maxLng: number, lon: number) {
  const span = lngSpan(minLng, maxLng);
  let delta = wrapLng(lon) - minLng;
  if (delta < 0) delta += 360;
  return clamp(delta / span, 0, 1);
}
/** Convert a normalized 0..1 position into an absolute longitude inside the box */
function lngFromNormInBox(minLng: number, maxLng: number, t: number) {
  return lngLerpWrap(minLng, maxLng, t);
}

function round1(v: number) { return Math.round(v * 10) / 10; }
function round2(v: number) { return Math.round(v * 100) / 100; }

function hash(s: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
  }
  return h >>> 0;
}

function firstDayUTCMonthsAgo(months: number) {
  const d = new Date();
  d.setUTCHours(0,0,0,0);
  d.setUTCMonth(d.getUTCMonth() - months, 1);
  return d;
}
function dateInMonth(base: Date, offset: number, rng: () => number) {
  const d = new Date(base);
  d.setUTCMonth(base.getUTCMonth() + offset);
  d.setUTCDate(Math.max(1, Math.floor(1 + rng() * 27)));
  return d;
}
function randomRecentDayUTC(rng: () => number, monthsBack: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - Math.floor(rng() * (monthsBack * 30)));
  d.setUTCHours(0,0,0,0);
  return d;
}

// bias [0..1] toward nearest coastal longitude band (wrap-safe)
function biasLonToCoast(oceanId: Ocean["id"], minLng: number, maxLng: number, rng: () => number) {
  const bands = COAST_LON_BANDS[oceanId] ?? [];
  if (!bands.length) return rng();
  const target = bands[Math.floor(rng() * bands.length)];
  const norm = lngNormInBox(minLng, maxLng, target);
  const t = clamp(norm + (rng() - 0.5) * 0.12, 0.02, 0.98);
  // Occasionally allow fully pelagic placement
  return rng() < 0.25 ? rng() : t;
}

// sample lat ~ N(center, spread) clamped to ocean bbox
function sampleLat(center: number, spread: number, min: number, max: number, rng: () => number) {
  // Box–Muller
  const u = Math.max(1e-6, rng());
  const v = Math.max(1e-6, rng());
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  const lat = center + z * spread;
  return clamp(lat, min + 0.5, max - 0.5);
}

function placeOccurrence(ocean: Ocean, speciesId: string, rng: () => number): [number, number] {
  const [minLat, minLng, maxLat, maxLng] = ocean.bbox;
  const h = HABITAT[speciesId];
  if (!h) {
    return [clamp(lerp(minLat, maxLat, rng()), -80, 85), lngFromNormInBox(minLng, maxLng, rng())];
  }
  const lat = sampleLat(h.latCenter, h.latSpread, minLat, maxLat, rng);
  const lonT = h.pelagic ? rng() : biasLonToCoast(ocean.id, minLng, maxLng, rng);
  const lng = lngFromNormInBox(minLng, maxLng, lonT);
  return [lat, lng];
}

// environment with ocean-aware seasonal logic
function synthEnv(oceanId: Ocean["id"], lat: number, d: Date, rng: () => number): Env {
  const m = d.getUTCMonth();
  const yearT = Math.sin(((m + 1) / 12) * Math.PI * 2);
  const polar = oceanId === "southern" || oceanId === "arctic";

  let sstBase = polar
    ? 0 + 7 * yearT - (Math.abs(lat) - 60) * 0.06
    : 22 + 5 * yearT - Math.abs(lat) * 0.06;

  if (oceanId === "indian" && (m >= 5 && m <= 8)) sstBase -= 0.6;

  const sst = sstBase + (rng() - 0.5) * 0.8;

  let chlA = (polar ? 0.4 + 0.7 * Math.max(0, yearT) : 0.5 + 0.5 * Math.max(0, -yearT));
  if (oceanId === "indian" && (m >= 5 && m <= 8)) chlA += 0.3;
  chlA += (rng() - 0.5) * 0.08;

  const salinity = (oceanId === "atlantic" ? 35.2 : 34.7) + 0.6 * yearT + (rng() - 0.5) * 0.06;
  const oxygen   = Math.max(0.5, 6.2 - 0.06 * (sst - 10) + (rng() - 0.5) * 0.12);
  const nitrate  = Math.max(0.1, 3.5 + 6.5 * Math.max(0, polar ? yearT : -yearT) + (rng() - 0.5) * 0.35);

  return {
    sst: round1(sst),
    salinity: round2(salinity),
    chlA: round2(chlA),
    oxygen: round2(oxygen),
    nitrate: round2(nitrate),
  };
}

// species-specific seasonal abundance bumps
function seasonalBoost(speciesId: string, d: Date) {
  const m = d.getUTCMonth();
  const bucket = hash(speciesId) % 3;
  const waveA = [0,1,2,3,4,5,6,5,4,3,2,1][m];
  const waveB = [3,4,5,6,5,4,3,2,1,0,1,2][m];
  const waveC = [1,1,2,3,4,6,6,4,3,2,1,1][m];
  return bucket === 0 ? waveA : bucket === 1 ? waveB : waveC;
}