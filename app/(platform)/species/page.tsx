import Link from "next/link";
import Card from "@/components/ui/Card";
import { getOceans, getSpecies } from "@/server/data";

export const revalidate = 60;

/** Prefer explicit ocean param; otherwise infer from freeform q (fallback to 'indian'). */
function resolveOceanId(q?: string | null, explicit?: string | null) {
  if (explicit) return explicit.toLowerCase();
  if (!q) return "indian";
  const txt = q.toLowerCase();
  const match = getOceans().find((o) =>
    txt.includes(o.name.toLowerCase().split(" ")[0])
  );
  return match?.id ?? "indian";
}

export default async function SpeciesPage({
  searchParams,
}: {
  searchParams: Promise<{ ocean?: string; q?: string; speciesId?: string }>;
}) {
  const sp = await searchParams;
  const q = sp?.q ?? "";
  const oceanId = resolveOceanId(q, sp?.ocean);

  const species = getSpecies(oceanId);

  return (
    <main className="px-4 md:px-6 pt-5 pb-10">
      <div className="mx-auto w-full max-w-[1400px]">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight leading-tight">
              Species catalogue
            </h1>
            <p className="text-white/60 text-sm mt-1">
              Ocean:{" "}
              <span className="text-white/85">{oceanId.toUpperCase()}</span>
              {q ? (
                <>
                  {" "}
                  • Query: <span className="text-white/85">{q}</span>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div className="grid xl:grid-cols-5 md:grid-cols-4 sm:grid-cols-2 gap-4 mt-5">
          {species.map((s) => {
            const baseParams = new URLSearchParams();
            baseParams.set("ocean", oceanId);
            baseParams.set("speciesId", s.id);
            if (q) baseParams.set("q", q);

            const dashHref = `/dashboard?${baseParams.toString()}`;
            const mapParams = new URLSearchParams(baseParams);
            mapParams.set("layer", "occ");
            const mapHref = `/map?${mapParams.toString()}`;

            return (
              <Card
                key={s.id}
                className="overflow-hidden bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.35)]"
              >
                <div className="relative h-24 bg-white/[0.04]">
                  <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent opacity-70" />
                </div>
                <div className="p-4">
                  <div className="font-semibold tracking-tight">{s.commonName}</div>
                  <div className="text-white/60 text-xs italic">
                    {s.scientificName}
                  </div>
                  <div className="mt-2 flex gap-2 text-[11px] text-white/70">
                    <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
                      {s.trophic}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
                      {s.protection}
                    </span>
                  </div>

                  <div className="mt-3 flex gap-2">
                    <Link
                      href={dashHref}
                      className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 hover:bg-white/15 text-[12px]"
                      prefetch={false}
                    >
                      Open dashboard
                    </Link>
                    <Link
                      href={mapHref}
                      className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-[12px]"
                      prefetch={false}
                    >
                      View on map
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </main>
  );
}