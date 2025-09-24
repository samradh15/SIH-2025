import Link from "next/link";
import Card from "@/components/ui/Card";
import { getOceans, getSpecies, getSpeciesMeta } from "@/server/data";
import type { OceanId } from "@/src/types";

export const revalidate = 60;

function resolveOceanId(q?: string, explicit?: string): OceanId {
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

type SP = { q?: string; ocean?: string; speciesId?: string };

export default async function TaxonomyPage({
  searchParams,
}: {
  // Use Promise<...> for Next 15 async searchParams
  searchParams?: Promise<SP>;
}) {
  const sp = (await searchParams) ?? {};
  const q = sp.q ?? "";
  const oceanId = resolveOceanId(q, sp.ocean);

  const species = getSpecies(oceanId);
  const selected = species.find((s) => s.id === sp.speciesId) ?? species[0];
  const meta = getSpeciesMeta(selected.id);

  return (
    <main className="min-h-[100svh] w-full text-white bg-[radial-gradient(800px_400px_at_20%_0%,rgba(14,165,233,.10),transparent_60%),radial-gradient(700px_380px_at_80%_10%,rgba(20,184,166,.10),transparent_60%),linear-gradient(180deg,#050b14,#081425)] py-8 px-4 md:px-8">
      <div className="mx-auto w-full max-w-[1000px]">
        <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight">Taxonomy — {meta.species.commonName}</h1>
        <p className="text-white/60 text-sm mt-1">
          <span className="italic text-white/80">{meta.species.scientificName}</span> • Ocean:{" "}
          <span className="text-white/85">{oceanId.toUpperCase()}</span>
        </p>

        {/* Switcher */}
        <div className="flex flex-wrap gap-2 mt-4">
          {species.map((s) => {
            const active = s.id === selected.id;
            const params = new URLSearchParams({ ocean: oceanId, speciesId: s.id });
            if (q) params.set("q", q);
            return (
              <Link
                key={s.id}
                href={`/taxonomy?${params.toString()}`}
                className={[
                  "px-3 py-1.5 rounded-full text-sm border transition",
                  active ? "bg-white/10 border-white/20 text-white" : "bg-white/5 border-white/10 text-white/70 hover:text-white",
                ].join(" ")}
              >
                {s.commonName}
              </Link>
            );
          })}
        </div>

        <div className="grid md:grid-cols-2 gap-4 mt-6">
          <Card className="p-5">
            <div className="text-white/90 font-medium mb-2">Classification</div>
            <div className="text-sm grid grid-cols-3 gap-y-2">
              <div className="text-white/60">Phylum</div><div className="col-span-2">{meta.taxonomy?.phylum ?? "—"}</div>
              <div className="text-white/60">Class</div><div className="col-span-2">{meta.taxonomy?.class ?? "—"}</div>
              <div className="text-white/60">Order</div><div className="col-span-2">{meta.taxonomy?.order ?? "—"}</div>
              <div className="text-white/60">Family</div><div className="col-span-2">{meta.taxonomy?.family ?? "—"}</div>
              <div className="text-white/60">Genus</div><div className="col-span-2">{meta.taxonomy?.genus ?? "—"}</div>
              <div className="text-white/60">Species</div><div className="col-span-2">{meta.taxonomy?.species ?? "—"}</div>
              <div className="text-white/60">Common name</div><div className="col-span-2">{meta.species.commonName}</div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="text-white/90 font-medium mb-2">Notes</div>
            <ul className="text-sm space-y-2 text-white/80">
              <li>• IUCN status: <b>{meta.species.iucn}</b></li>
              {meta.species.wikiSummary && <li>• {meta.species.wikiSummary}</li>}
              {meta.traits?.lifeNotes && <li>• {meta.traits.lifeNotes}</li>}
            </ul>
            
          </Card>
        </div>
      </div>
    </main>
  );
}