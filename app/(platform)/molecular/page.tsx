import Link from "next/link";
import Card from "@/components/ui/Card";
import Spark from "@/components/charts/Spark";
import { getOceans, getSpecies, getEDNA, getTrends, queryOccurrences } from "@/server/data";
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
const r2 = (n: number) => Math.round(n * 100) / 100;

type SP = { q?: string; ocean?: string; speciesId?: string };

export default async function MolecularPage({
  searchParams,
}: {
  searchParams?: Promise<SP>;
}) {
  const sp = (await searchParams) ?? {};
  const q = sp.q ?? "";
  const oceanId = resolveOceanId(q, sp.ocean);

  const species = getSpecies(oceanId);
  const selected = species.find((s) => s.id === sp.speciesId) ?? species[0];

  const ednaOcean = getEDNA(oceanId);
  const ednaSpecies = ednaOcean.filter((e) => e.speciesId === selected.id);

  // confidence histogram
  const bins = [0, 0, 0, 0, 0];
  ednaSpecies.forEach((e) => {
    const i = Math.min(4, Math.floor(e.confidence * 5));
    bins[i] += 1;
  });
  const meanConf = ednaSpecies.length ? r2(ednaSpecies.reduce((a, b) => a + b.confidence, 0) / ednaSpecies.length) : 0;
  const lociMean = ednaSpecies.length ? r2(ednaSpecies.reduce((a, b) => a + b.loci, 0) / ednaSpecies.length) : 0;

  // biodiversity context (unique species in ocean, 90d)
  const to = new Date();
  const from = new Date(to.getTime() - 90 * 24 * 60 * 60 * 1000);
  const diversity90d = new Set(
    queryOccurrences({ oceanId, from: from.toISOString(), to: to.toISOString() }).map((x) => x.speciesId)
  ).size;

  const trends = getTrends(oceanId);

  return (
    <main className="min-h-[100svh] w-full text-white bg-[radial-gradient(800px_400px_at_20%_0%,rgba(14,165,233,.10),transparent_60%),radial-gradient(700px_380px_at_80%_10%,rgba(20,184,166,.10),transparent_60%),linear-gradient(180deg,#050b14,#081425)] py-8 px-4 md:px-8">
      <div className="mx-auto w-full max-w-[1200px]">
        <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight">Molecular Biology — {selected.commonName}</h1>
        <p className="text-white/60 text-sm mt-1">
          Ocean: <span className="text-white/85">{oceanId.toUpperCase()}</span>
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
                href={`/molecular?${params.toString()}`}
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

        <div className="grid lg:grid-cols-3 gap-4 mt-6">
          <Card className="p-5 lg:col-span-2 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10">
            <div className="text-white/90 font-medium">eDNA detections</div>
            <div className="mt-2 grid sm:grid-cols-3 gap-4">
              <Metric label="Total matches" value={ednaSpecies.length} />
              <Metric label="Mean confidence" value={meanConf} suffix="" />
              <Metric label="Mean loci" value={lociMean} />
            </div>

            <div className="mt-5">
              <div className="text-[12px] text-white/70 mb-1.5">Confidence distribution</div>
              <MiniBars bins={bins} />
            </div>

            <div className="mt-5 text-[12px] text-white/60">
              *Counts are mock but deterministic. Replace with lab pipeline outputs when available.
            </div>
          </Card>

          <Card className="p-5">
            <div className="text-white/90 font-medium">Context</div>
            <ul className="text-sm space-y-2 text-white/80 mt-2">
              <li>• Ocean biodiversity (unique species, last 90 days): <b>{diversity90d}</b></li>
              <li>• eDNA indicates presence/absence; pair with occurrences for robust inference.</li>
              <li>• Use SST/Chl-a/Salinity trends as environmental covariates.</li>
            </ul>

            <div className="mt-4 space-y-3">
              <div><div className="text-[11px] text-white/70 mb-1.5">SST</div><Spark values={trends.sst} /></div>
              <div><div className="text-[11px] text-white/70 mb-1.5">Chl-a</div><Spark values={trends.chlA} /></div>
              <div><div className="text-[11px] text-white/70 mb-1.5">Salinity</div><Spark values={trends.salinity} /></div>
            </div>
          </Card>
        </div>
      </div>
    </main>
  );
}

function Metric({ label, value, suffix = "" }: { label: string; value: number; suffix?: string }) {
  return (
    <Card className="p-4 bg-white/[0.03] border-white/10">
      <div className="text-[12px] text-white/70">{label}</div>
      <div className="text-2xl font-semibold">{value}{suffix}</div>
    </Card>
  );
}

function MiniBars({ bins }: { bins: number[] }) {
  const max = Math.max(1, ...bins);
  return (
    <div className="grid grid-cols-5 gap-2 items-end h-24 rounded-md p-3 bg-[#0b1422] border border-white/10">
      {bins.map((b, i) => (
        <div key={i} className="flex flex-col items-center gap-1">
          <div className="w-8 rounded-md bg-gradient-to-t from-cyan-500/70 to-teal-300/70" style={{ height: `${(b / max) * 100}%` }} />
          <div className="text-[10px] text-white/60">{i * 0.2}-{(i + 1) * 0.2}</div>
        </div>
      ))}
    </div>
  );
}