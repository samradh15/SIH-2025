// Server wrapper that uses the facade to provide dictionaries to the pure parser.
import { getOceans, getSpecies } from "@/server/data";
import { parseQueryFreeform, type Intent } from "@/lib/parseQuery";

export async function parseSearchIntent(q: string): Promise<Intent> {
  // Facade is synchronous today (mock). Keeping async for future live mode.
  const oceans = getOceans().map(o => ({ id: o.id, name: o.name }));
  const species = getSpecies().map(s => ({
    id: s.id, oceanId: s.oceanId, commonName: s.commonName, scientificName: s.scientificName
  }));
  return parseQueryFreeform(q, oceans, species);
}