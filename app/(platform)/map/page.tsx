// app/(platform)/map/page.tsx
import Card from "@/components/ui/Card";
import OceanMap from "@/components/map/OceanMap";
import MapExplorer from "@/components/map/MapExplorer";
import { getOceans, getSpecies, queryOccurrences, getTrends } from "@/server/data";

export const revalidate = 60;

/** Prefer explicit ocean param; otherwise infer from freeform q (fallback to 'indian'). */
function resolveOceanId(q?: string | null, explicit?: string | null) {
  if (explicit) return explicit.toLowerCase();
  if (!q) return "indian";
  const txt = q.toLowerCase();
  const match = getOceans().find((o) => txt.includes(o.name.toLowerCase().split(" ")[0]));
  return match?.id ?? "indian";
}

function parseDateISO(s?: string) {
  if (!s) return undefined;
  const t = Date.parse(s);
  return Number.isNaN(t) ? undefined : new Date(t);
}

type LayerKey = "occ" | "sst" | "sal" | "chla" | "heat";

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    ocean?: string;
    speciesId?: string;
    from?: string;
    to?: string;
    layer?: LayerKey | string;
  }>;
}) {
  // ✅ Await before using any props to satisfy Next’s dynamic API rule
  const sp = await searchParams;

  const q = sp?.q ?? "";
  const oceanId = resolveOceanId(q, sp?.ocean);

  // Species in this ocean & selected fish
  const allSpecies = getSpecies(oceanId);
  const selected = allSpecies.find((s) => s.id === sp?.speciesId) ?? allSpecies[0];

  // Time window defaults (last 90d)
  const to = parseDateISO(sp?.to) ?? new Date();
  const from =
    parseDateISO(sp?.from) ?? new Date(to.getTime() - 90 * 24 * 60 * 60 * 1000);

  // Data (server-filtered)
  const occ = queryOccurrences({
    oceanId,
    speciesId: selected?.id,
    from: from.toISOString(),
    to: to.toISOString(),
  });
  const occPoints = occ.map((o) => ({ lat: o.lat, lng: o.lng }));

  const trends = getTrends(oceanId);

  const layer: LayerKey =
    sp?.layer && ["occ", "sst", "sal", "chla", "heat"].includes(sp.layer as string)
      ? (sp.layer as LayerKey)
      : "occ";

  return (
    <main className="min-h-[100svh] w-full py-6 px-4 md:px-8">
      <div className="mx-auto w-full max-w-[1400px]">
        {/* Title + selectors (URL-driven UX) */}
        <MapExplorer
          oceanId={oceanId}
          q={q}
          allSpecies={allSpecies}
          selectedId={selected?.id}
          fromISO={from.toISOString().slice(0, 10)}
          toISO={to.toISOString().slice(0, 10)}
          layer={layer}
        />

        {/* Map canvas */}
        <div className="grid lg:grid-cols-3 gap-4 mt-6">
          <Card className="p-4 lg:col-span-2 overflow-hidden bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.35)]">
            <div className="flex items-center justify-between">
              <div className="text-white/90 font-medium">
                Geospatial — {selected?.commonName ?? "Species"} (
                {from.toISOString().slice(0, 10)} → {to.toISOString().slice(0, 10)})
              </div>
            </div>

            <div className="mt-3 rounded-xl overflow-hidden border border-white/10">
              <OceanMap
                className="w-full"
                occurrences={occPoints}
                width={1100}
                height={520}
                // If your OceanMap supports layers, pass it through:
                // @ts-expect-error custom prop for your component
                layer={layer}
              />
            </div>

            <div className="mt-2 text-[11px] text-white/60">
              Occurrence points shown. Layer chips & heat/rasters are URL-driven and ready for
              wiring to WMS/STAC later.
            </div>
          </Card>

          {/* Legend / Context */}
          <Card className="p-4 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.35)]">
            <div className="text-white/90 font-medium">Legend & context</div>
            <div className="mt-3 text-[13px] space-y-2 text-white/75">
              <div>Points: occurrence locations for selected species.</div>
              <div>
                SST last-90d range (ocean-wide):{" "}
                {Math.min(...trends.sst).toFixed(1)}–{Math.max(...trends.sst).toFixed(1)} °C
              </div>
              <div>
                Chl-a last-90d range:{" "}
                {Math.min(...trends.chlA).toFixed(2)}–{Math.max(...trends.chlA).toFixed(2)} mg m⁻³
              </div>
              <div>
                Salinity last-90d range:{" "}
                {Math.min(...trends.salinity).toFixed(2)}–{Math.max(...trends.salinity).toFixed(2)} PSU
              </div>
            </div>
          </Card>
        </div>
      </div>
    </main>
  );
}