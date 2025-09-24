// Pure parser: no server imports. Feed it oceans & species arrays.
export type Intent = {
  oceanId?: string | null;
  speciesId?: string | null;
  time?: { from?: string; to?: string } | null;
  metrics?: string[]; // e.g., ["sst","chl-a","salinity"]
};

type OceanLite = { id: string; name: string };
type SpeciesLite = { id: string; oceanId: string; commonName: string; scientificName: string };

const METRIC_ALIASES: Record<string,string> = {
  "sst":"sst","sea surface temp":"sst","temperature":"sst","temp":"sst",
  "chl-a":"chl-a","chla":"chl-a","chlorophyll":"chl-a",
  "salinity":"salinity","salt":"salinity",
};

export function parseQueryFreeform(
  qRaw: string,
  oceans: OceanLite[],
  species: SpeciesLite[]
): Intent {
  const q = (qRaw || "").toLowerCase().trim();
  const intent: Intent = { metrics: [], time: null, oceanId: null, speciesId: null };

  if (!q) return intent;

  // ocean detection (first token hit wins)
  for (const o of oceans) {
    const token = o.name.toLowerCase().split(" ")[0]; // "indian", "atlantic", ...
    if (q.includes(token)) { intent.oceanId = o.id; break; }
  }

  // species by common or scientific name (prefer exact word match)
  const candidates = species.filter(s =>
    q.includes(s.commonName.toLowerCase()) || q.includes(s.scientificName.toLowerCase())
  );
  if (candidates.length) {
    // if multiple, pick the one that matches detected ocean; else first
    const inOcean = intent.oceanId ? candidates.find(s => s.oceanId === intent.oceanId) : candidates[0];
    intent.speciesId = (inOcean || candidates[0]).id;
    // if species implies ocean, set it if missing
    if (!intent.oceanId) intent.oceanId = (inOcean || candidates[0]).oceanId;
  }

  // Year ranges like "2023", "2022-2023", "last 6 months"
  const yearMatch = q.match(/\b(20\d{2})(?:\s*-\s*(20\d{2}))?\b/);
  if (yearMatch) {
    const fromY = parseInt(yearMatch[1],10);
    const toY = yearMatch[2] ? parseInt(yearMatch[2],10) : fromY;
    intent.time = {
      from: new Date(Date.UTC(fromY,0,1)).toISOString(),
      to:   new Date(Date.UTC(toY,11,31,23,59,59)).toISOString(),
    };
  } else if (/\blast\s*(\d+)\s*(days|day|months|month)\b/.test(q)) {
    const [, nStr, unit] = q.match(/\blast\s*(\d+)\s*(days|day|months|month)\b/) as RegExpMatchArray;
    const n = parseInt(nStr,10);
    const now = Date.now();
    const dur = /month/.test(unit) ? n*30*24*3600*1000 : n*24*3600*1000;
    intent.time = { from: new Date(now - dur).toISOString(), to: new Date(now).toISOString() };
  }

  // metrics
  for (const [k, canonical] of Object.entries(METRIC_ALIASES)) {
    if (q.includes(k)) intent.metrics!.push(canonical);
  }
  // de-dup
  intent.metrics = Array.from(new Set(intent.metrics));

  return intent;
}