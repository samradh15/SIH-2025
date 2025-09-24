// app/(platform)/dashboard/page.tsx
import Link from "next/link";
import Card from "@/components/ui/Card";
import Spark from "@/components/charts/Spark";
import OceanMap from "@/components/map/OceanMap";
import {
  getKPIs,
  getOceans,
  getSpecies,
  getSpeciesMeta,
  queryOccurrences,
  getTrends,
} from "@/server/data";
import type { OceanId } from "@/src/types";
import { getSpeciesImages } from "@/server/imageIndex"; // ⟵ auto-wires files in /public/images

export const revalidate = 60;

/** Prefer explicit ocean param; otherwise infer from freeform q. */
function resolveOceanId(q?: string | null, explicit?: string | null): OceanId {
  const ids: OceanId[] = ["pacific", "atlantic", "indian", "southern", "arctic"];
  const toId = (s?: string | null): OceanId | undefined => {
    const v = (s ?? "").toLowerCase();
    return ids.includes(v as OceanId) ? (v as OceanId) : undefined;
  };
  const direct = toId(explicit);
  if (direct) return direct;
  if (!q) return "indian";
  const txt = q.toLowerCase();
  const match = getOceans().find((o) => txt.includes(o.name.toLowerCase().split(" ")[0]));
  return toId(match?.id) ?? "indian";
}

/** Count occurrences within a time window (days) */
function countInLastDays<T extends { date: string }>(rows: T[], days: number) {
  const since = Date.now() - days * 24 * 60 * 60 * 1000;
  return rows.filter((r) => new Date(r.date).getTime() >= since).length;
}

/** Build 13 weekly buckets (last 90d) oldest → newest */
function weeklyCounts90d(rows: { date: string }[]) {
  const weeks = 13;
  const dayMs = 24 * 60 * 60 * 1000;
  const weekMs = 7 * dayMs;
  const now = Date.now();
  const start = now - 90 * dayMs;
  const counts = Array.from({ length: weeks }, () => 0);
  for (const r of rows) {
    const t = new Date(r.date).getTime();
    if (t < start || t > now) continue;
    const idx = Math.min(weeks - 1, Math.max(0, Math.floor((t - start) / weekMs)));
    counts[idx] += 1;
  }
  return counts;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; ocean?: string; speciesId?: string }>;
}) {
  // ✅ Await the RFC searchParams object ONCE
  const sp = await searchParams;

  const q = sp?.q ?? "";
  const oceanId = resolveOceanId(q, sp?.ocean);

  // Species in this ocean & selected fish (fallback safely)
  const allSpecies = getSpecies(oceanId);
  const selected = allSpecies.find((s) => s.id === sp?.speciesId) ?? allSpecies[0];

  // Fallback UI if no species exists (unlikely)
  if (!selected) {
    const to = new Date();
    const from = new Date(to.getTime() - 90 * 24 * 60 * 60 * 1000);
    const diversity90d = new Set(
      queryOccurrences({ oceanId, from: from.toISOString(), to: to.toISOString() }).map((x) => x.speciesId)
    ).size;

    const kpisOcean = getKPIs(oceanId);
    const kpiCards = kpisOcean.map((k) =>
      k.label === "Datasets onboarded" ? { label: "Unique species (90d)", value: diversity90d } : k
    );
    const trends = getTrends(oceanId);

    return (
      <main className="min-h-[100svh] w-full text-white bg-[radial-gradient(800px_400px_at_20%_0%,rgba(14,165,233,.10),transparent_60%),radial-gradient(700px_380px_at_80%_10%,rgba(20,184,166,.10),transparent_60%),linear-gradient(180deg,#050b14,#081425)] py-8 px-4 md:px-8">
        <div className="mx-auto w-full max-w-[1400px]">
          <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight leading-tight">Ocean Insights</h1>
          <p className="text-white/60 text-sm mt-1">
            Ocean: <span className="text-white/85">{oceanId.toUpperCase()}</span>
            {q ? <> • Query: <span className="text-white/85">{q}</span></> : null}
          </p>

          <div className="grid md:grid-cols-4 gap-4 mt-6">
            {kpiCards.map((k) => (
              <Card key={k.label} className="p-4 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10">
                <div className="text-[12px] text-white/70">{k.label}</div>
                <div className="text-[28px] md:text-[32px] font-semibold mt-1 tabular-nums">
                  {k.value.toLocaleString()}
                </div>
              </Card>
            ))}
          </div>

          <div className="mt-6 grid md:grid-cols-3 gap-4">
            <Card className="p-4 md:col-span-2">
              <div className="text-white/90 font-medium">Trends (90d) — SST</div>
              <div className="mt-3">
                <Spark values={trends.sst} />
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-white/90 font-medium">Trends (90d) — Chl-a</div>
              <div className="mt-3">
                <Spark values={trends.chlA} />
              </div>
            </Card>
          </div>
        </div>
      </main>
    );
  }

  // Build base QS for cross-section links (preserve ocean/species/q)
  const baseQS = (() => {
    const p = new URLSearchParams();
    p.set("ocean", oceanId);
    p.set("speciesId", selected.id);
    if (q) p.set("q", q);
    return p.toString();
  })();

  // Occurrences for this fish (last 180d for map/KPIs)
  const occ = queryOccurrences({
    oceanId,
    speciesId: selected.id,
    from: new Date(Date.now() - 1000 * 60 * 60 * 24 * 180).toISOString(),
  });

  // Weekly detections for fish graph (last 90d)
  const occ90 = occ.filter(
    (o) => new Date(o.date).getTime() >= Date.now() - 90 * 24 * 60 * 60 * 1000
  );
  const weeklyFish = weeklyCounts90d(occ90);

  const trends = getTrends(oceanId);
  const kpisOcean = getKPIs(oceanId);

  // Replace "Datasets onboarded" with unique species in last 90d
  const to90 = new Date();
  const from90 = new Date(to90.getTime() - 90 * 24 * 60 * 60 * 1000);
  const diversity90d = new Set(
    queryOccurrences({ oceanId, from: from90.toISOString(), to: to90.toISOString() }).map((x) => x.speciesId)
  ).size;
  const kpiCards = kpisOcean.map((k) =>
    k.label === "Datasets onboarded" ? { label: "Unique species (90d)", value: diversity90d } : k
  );

  const fishOcc180 = occ.length;
  const fishOcc30 = countInLastDays(occ, 30);
  const fishOcc7 = countInLastDays(occ, 7);
  const occPoints = occ.map((o) => ({ lat: o.lat, lng: o.lng }));

  // Bounds for axis labels
  const bounds =
    occPoints.length > 0
      ? {
          minLat: Math.min(...occPoints.map((p) => p.lat)),
          maxLat: Math.max(...occPoints.map((p) => p.lat)),
          minLng: Math.min(...occPoints.map((p) => p.lng)),
          maxLng: Math.max(...occPoints.map((p) => p.lng)),
        }
      : null;

  // Species meta (metrics/facts)
  const meta = getSpeciesMeta(selected.id);
  const maxLenCm = meta.morph?.bodyLengthCm ?? undefined;
  const maxWtKg = meta.morph?.bodyWeightG ? meta.morph.bodyWeightG / 1000 : undefined;
  const iucn = meta.species.iucn;
  const facts: string[] = [
    meta.species.wikiSummary,
    meta.traits?.lifeNotes,
    meta.morph?.otolithNotes,
  ].filter(Boolean) as string[];

  // 🔗 Images from /public/images via filename matching
  const imgs = getSpeciesImages(selected.id, selected.commonName);
  const fishImg = imgs.photo;      // e.g. "/images/Atlantic cod.jpg"
  const otolithImg = imgs.otolith; // e.g. "/images/Atlantic cod otolith.png"

  return (
    <main
      className="
        min-h-[100svh] w-full text-white
        bg-[radial-gradient(800px_400px_at_20%_0%,rgba(14,165,233,.10),transparent_60%),radial-gradient(700px_380px_at_80%_10%,rgba(20,184,166,.10),transparent_60%),linear-gradient(180deg,#050b14,#081425)]
        py-8 px-4 md:px-8
      "
    >
      <div className="mx-auto w-full max-w-[1400px]">
        {/* Title row */}
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight leading-tight">
              {selected.commonName}
            </h1>
            <p className="text-white/60 text-sm mt-1">
              <span className="italic text-white/80">{selected.scientificName}</span> • Ocean:{" "}
              <span className="text-white/85">{oceanId.toUpperCase()}</span>
              {q ? <> • Query: <span className="text-white/85">{q}</span></> : null}
            </p>

            {/* Quick section links with preserved context */}
            <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
              <Link className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 hover:bg-white/10"
                href={`/oceanography?${baseQS}`}>Oceanography</Link>
              <Link className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 hover:bg-white/10"
                href={`/taxonomy?${baseQS}`}>Taxonomy</Link>
              <Link className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 hover:bg-white/10"
                href={`/morphology?${baseQS}`}>Morphology</Link>
              <Link className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 hover:bg-white/10"
                href={`/molecular?${baseQS}`}>Molecular Biology</Link>
            </div>
          </div>

          {/* Species switcher (fish-driven) */}
          <div className="flex flex-wrap gap-2">
            {allSpecies.map((s) => {
              const active = s.id === selected.id;
              const params = new URLSearchParams();
              params.set("ocean", oceanId);
              params.set("speciesId", s.id);
              if (q) params.set("q", q);
              return (
                <Link
                  key={s.id}
                  href={`/dashboard?${params.toString()}`}
                  className={[
                    "px-3 py-1.5 rounded-full text-sm border transition",
                    active
                      ? "bg-white/10 border-white/20 text-white"
                      : "bg-white/5 border-white/10 text-white/70 hover:text-white",
                  ].join(" ")}
                >
                  {s.commonName}
                </Link>
              );
            })}
          </div>
        </div>

        {/* === Species Profile (images + KPIs + facts + fish graph) === */}
        <section className="mt-6 grid xl:grid-cols-4 lg:grid-cols-3 gap-4">
          {/* Normal photo */}
          <ImageTile title="Fish image" src={fishImg} alt={`${selected.commonName} image`} />

          {/* Otolith photo */}
          <ImageTile title="Otolith image" src={otolithImg} alt={`${selected.commonName} otolith`} />

          {/* KPIs: length / max size / weight / IUCN */}
          <Card className="p-4 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10">
            <div className="text-white/90 font-medium mb-2">Key metrics</div>
            <div className="grid grid-cols-2 gap-3">
              <Metric label="Length (max)" value={maxLenCm != null ? `${maxLenCm} cm` : "—"} />
              <Metric label="Max size (cm)" value={maxLenCm != null ? `${maxLenCm}` : "—"} />
              <Metric label="Weight (max)" value={maxWtKg != null ? `${r2(maxWtKg)} kg` : "—"} />
              <Metric label="IUCN" value={iucn ?? "—"} />
            </div>
          </Card>

          {/* Fish-specific graph: detections by week (last 90d) */}
          <Card className="p-4 lg:col-span-1 xl:col-span-1 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10">
            <div className="text-white/90 font-medium">Detections by week (90d)</div>
            <div className="mt-3">
              <Spark values={weeklyFish} />
            </div>
            <div className="text-[11px] text-white/60 mt-2">Each point ≈ 1 week; newest at right.</div>
          </Card>

          {/* Facts (no external link) */}
          <Card className="p-4 lg:col-span-3 xl:col-span-4 bg-white/[0.03] border-white/10">
            <div className="text-white/90 font-medium">Facts</div>
            {facts.length ? (
              <ul className="mt-2 text-sm space-y-2 text-white/80">
                {facts.map((f, i) => <li key={i}>• {f}</li>)}
              </ul>
            ) : (
              <div className="mt-2 text-sm text-white/60">Add species summary / life-history notes here.</div>
            )}
          </Card>
        </section>

        {/* KPI strip (ocean + fish occurrences) */}
        <div className="grid md:grid-cols-5 gap-4 mt-6">
          <Card className="p-4 relative overflow-hidden bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.35)]">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-cyan-400/60 via-sky-400/60 to-teal-300/60" />
            <div className="text-[12px] text-white/70 tracking-wide">
              {selected.commonName} — Occurrences (180d)
            </div>
            <div className="text-[28px] md:text-[32px] font-semibold mt-1 tabular-nums">
              {fishOcc180.toLocaleString()}
            </div>
            <div className="text-[11px] text-white/60 mt-1">
              {fishOcc30.toLocaleString()} in last 30d • {fishOcc7.toLocaleString()} in last 7d
            </div>
          </Card>

          {kpiCards.map((k) => (
            <Card
              key={k.label}
              className="p-4 relative overflow-hidden bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.35)]"
            >
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-cyan-400/60 via-sky-400/60 to-teal-300/60" />
              <div className="text-[12px] text-white/70 tracking-wide">{k.label}</div>
              <div className="text-[28px] md:text-[32px] font-semibold mt-1 tabular-nums">
                {k.value.toLocaleString()}
              </div>
              {typeof (k as any).delta === "number" && (
                <div className="text-[11px] text-cyan-300/85 mt-1">+{(k as any).delta.toLocaleString()} this month</div>
              )}
            </Card>
          ))}
        </div>

        {/* Map + Trends */}
        <div className="grid lg:grid-cols-3 gap-4 mt-6">
          <Card className="p-4 lg:col-span-2 overflow-hidden bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.35)]">
            <div className="flex items-center justify-between">
              <div className="text-white/90 font-medium">Geospatial — {selected.commonName}</div>
              <div className="hidden md:flex gap-1.5 text-[11px]">
                <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15">Occurrences</span>
                <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/70">SST</span>
                <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/70">Chl-a</span>
                <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/70">Salinity</span>
              </div>
            </div>

            {/* Map with overlayed axes/labels/legend */}
            <div className="mt-3 rounded-xl overflow-hidden border border-white/10 relative">
              <OceanMap className="w-full" occurrences={occPoints} width={1100} height={480} />

              {/* Axes labels + bounds (overlay; non-interactive) */}
              <div className="pointer-events-none absolute inset-0">
                {/* Y-axis label */}
                <div className="absolute left-2 top-1/2 -translate-y-1/2 -rotate-90 text-[11px] text-white/70">
                  Latitude (°)
                </div>
                {/* X-axis label */}
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[11px] text-white/70">
                  Longitude (°)
                </div>

                {/* Bounds readout */}
                {bounds ? (
                  <>
                    <div className="absolute left-2 top-2 text-[11px] text-white/65 bg-black/30 rounded px-1.5 py-0.5">
                      Lat: {bounds.minLat.toFixed(2)} → {bounds.maxLat.toFixed(2)}
                    </div>
                    <div className="absolute right-2 bottom-2 text-[11px] text-white/65 bg-black/30 rounded px-1.5 py-0.5">
                      Lon: {bounds.minLng.toFixed(2)} → {bounds.maxLng.toFixed(2)}
                    </div>
                  </>
                ) : (
                  <div className="absolute left-2 top-2 text-[11px] text-white/60 bg-black/30 rounded px-1.5 py-0.5">
                    No occurrence points in window
                  </div>
                )}
              </div>
            </div>

            {/* Legend + parameter note */}
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/70">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-cyan-300" />
                Occurrence (point)
              </span>
              <span>Window: last 180 days</span>
              <span>Count: {occPoints.length}</span>
              <span className="opacity-70">CRS: WGS84 (EPSG:4326), units in degrees</span>
            </div>
          </Card>

          <Card className="p-4 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.35)]">
            <div className="text-white/90 font-medium">Environmental trends (90d)</div>
            <div className="mt-3 space-y-4">
              <div>
                <div className="text-[11px] text-white/70 mb-1.5">SST (°C)</div>
                <Spark values={trends.sst} />
              </div>
              <div>
                <div className="text-[11px] text-white/70 mb-1.5">Chl-a (mg m⁻³)</div>
                <Spark values={trends.chlA} />
              </div>
              <div>
                <div className="text-[11px] text-white/70 mb-1.5">Salinity (PSU)</div>
                <Spark values={trends.salinity} />
              </div>
            </div>
          </Card>
        </div>
      </div>
    </main>
  );
}

/** Tiny metric cell */
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl p-3 bg-white/[0.04] border border-white/10">
      <div className="text-[11px] text-white/65">{label}</div>
      <div className="text-lg font-semibold mt-0.5">{value}</div>
    </div>
  );
}

/** Image card that auto-fits any aspect ratio (no cropping), within tasteful bounds */
function ImageTile({ title, src, alt }: { title: string; src?: string; alt: string }) {
  return (
    <Card className="p-0 overflow-hidden bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10">
      <div className="p-3 text-white/85 font-medium">{title}</div>
      <div
        className="
          border-t border-white/10
          bg-[#0b1422]
          px-2 py-2
          flex items-center justify-center
          min-h-[160px]   /* never too tiny */
          max-h-[320px]   /* never too big */
          overflow-hidden
        "
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            loading="lazy"
            className="
              block
              max-h-[310px]   /* slightly less than container to give breathing room */
              max-w-full
              w-auto
              h-auto
              object-contain
              rounded-md
              shadow-[0_8px_30px_rgba(0,0,0,0.35)]
            "
          />
        ) : (
          <div className="grid place-items-center">
            <div className="px-3 py-1 rounded-full text-[12px] bg-white/8 border border-white/15 text-white/65">
              Coming soon
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}