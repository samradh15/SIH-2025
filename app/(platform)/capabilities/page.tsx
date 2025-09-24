import Link from "next/link";
import Card from "@/components/ui/Card";
import { getOceans } from "@/server/data";

export const revalidate = 60;

/** Prefer explicit ocean param; otherwise infer from freeform q text (fallback to 'indian'). */
function resolveOceanId(q?: string | null, explicit?: string | null) {
  if (explicit) return explicit.toLowerCase();
  if (!q) return "indian";
  const txt = q.toLowerCase();
  const match = getOceans().find((o) =>
    txt.includes(o.name.toLowerCase().split(" ")[0])
  );
  return match?.id ?? "indian";
}

export default async function CapabilitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ ocean?: string; q?: string; speciesId?: string }>;
}) {
  const sp = await searchParams;
  const q = sp?.q ?? "";
  const oceanId = resolveOceanId(q, sp?.ocean);
  const speciesId = sp?.speciesId;

  // Build base params so all links keep the user's current context
  const base = new URLSearchParams();
  base.set("ocean", oceanId);
  if (q) base.set("q", q);
  if (speciesId) base.set("speciesId", speciesId);

  const toDash = `/dashboard?${base.toString()}`;

  const toMap = (layer: "occ" | "sst" | "sal" | "chla" | "heat") => {
    const p = new URLSearchParams(base);
    p.set("layer", layer);
    return `/map?${p.toString()}`;
  };

  return (
    <main className="px-4 md:px-6 pt-5 pb-10">
      <div className="mx-auto w-full max-w-[1400px]">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight leading-tight">
              Capabilities
            </h1>
            <p className="text-white/60 text-sm mt-1">
              Ocean: <span className="text-white/85">{oceanId.toUpperCase()}</span>
              {q ? (
                <>
                  {" "}
                  • Query: <span className="text-white/85">{q}</span>
                </>
              ) : null}
              {speciesId ? (
                <>
                  {" "}
                  • Species ID: <span className="text-white/85">{speciesId}</span>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4 mt-6">
          {/* 1. Oceanography */}
          <Card className="p-5 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.35)]">
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-emerald-500/20 text-emerald-300">✓</span>
              <div className="text-white font-medium">1. Oceanography</div>
            </div>
            <ul className="text-[13px] text-white/80 space-y-1.5 pl-7 list-disc">
              <li>Physical Oceanography</li>
              <li>Chemical Oceanography</li>
              <li>Biological Oceanography</li>
              <li>eDNA and biodiversity assessments</li>
              <li>Fish abundance</li>
              <li>Species diversity</li>
              <li>Life history traits</li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2 text-[12px]">
              <Link href={toMap("sst")} className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 hover:bg-white/15">SST view</Link>
              <Link href={toMap("sal")} className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 hover:bg-white/15">Salinity view</Link>
              <Link href={toMap("chla")} className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 hover:bg-white/15">Chl-a view</Link>
              <Link href={toDash} className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10">Open dashboard</Link>
            </div>
          </Card>

          {/* 2. Taxonomy */}
          <Card className="p-5 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.35)]">
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-emerald-500/20 text-emerald-300">✓</span>
              <div className="text-white font-medium">2. Taxonomy</div>
            </div>
            <ul className="text-[13px] text-white/80 space-y-1.5 pl-7 list-disc">
              <li>Fish taxonomy</li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2 text-[12px]">
              <Link href={`/species?${base.toString()}`} className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 hover:bg-white/15">Browse species</Link>
              <Link href={toDash} className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10">Open dashboard</Link>
            </div>
          </Card>

          {/* 3. Morphology */}
          <Card className="p-5 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.35)]">
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-emerald-500/20 text-emerald-300">✓</span>
              <div className="text-white font-medium">3. Morphology</div>
            </div>
            <ul className="text-[13px] text-white/80 space-y-1.5 pl-7 list-disc">
              <li>Ecomorphology</li>
              <li>Otolith morphology</li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2 text-[12px]">
              <Link href={`/species?${base.toString()}`} className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 hover:bg-white/15">Explore species</Link>
              <Link href={toDash} className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10">Open dashboard</Link>
            </div>
          </Card>

          {/* 4. Molecular Biology */}
          <Card className="p-5 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.35)]">
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-emerald-500/20 text-emerald-300">✓</span>
              <div className="text-white font-medium">4. Molecular Biology</div>
            </div>
            <ul className="text-[13px] text-white/80 space-y-1.5 pl-7 list-disc">
              <li>Molecular biology</li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2 text-[12px]">
              <Link href={`/datasets`} className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 hover:bg-white/15">eDNA datasets</Link>
              <Link href={toDash} className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10">Open dashboard</Link>
            </div>
          </Card>
        </div>
      </div>
    </main>
  );
}