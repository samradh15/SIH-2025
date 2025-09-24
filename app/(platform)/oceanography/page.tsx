import Link from "next/link";
import Card from "@/components/ui/Card";
import Spark from "@/components/charts/Spark";
import { getOceans, getSpecies, getTrends, queryOccurrences } from "@/server/data";
import type { OceanId } from "@/src/types";

export const revalidate = 60;

/** Prefer explicit ocean param; otherwise infer from freeform q text (fallback to 'indian'). */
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

function parseDateISO(s?: string) {
  if (!s) return undefined;
  const t = Date.parse(s);
  return Number.isNaN(t) ? undefined : new Date(t);
}
const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

type SP = { q?: string; ocean?: string; speciesId?: string; from?: string; to?: string };

export default async function OceanographyPage({
  searchParams,
}: {
  searchParams?: Promise<SP>;
}) {
  const sp = (await searchParams) ?? {};
  const q = sp.q ?? "";
  const oceanId = resolveOceanId(q, sp.ocean);

  const allSpecies = getSpecies(oceanId);
  const selected = allSpecies.find((s) => s.id === sp.speciesId) ?? allSpecies[0];

  // window (90d default)
  const to = parseDateISO(sp.to) ?? new Date();
  const from = parseDateISO(sp.from) ?? new Date(to.getTime() - 90 * 24 * 60 * 60 * 1000);

  // occurrences for stats (species + ocean, 90d)
  const occ = queryOccurrences({
    oceanId,
    speciesId: selected?.id,
    from: from.toISOString(),
    to: to.toISOString(),
  });

  const phys = {
    sst: r1(mean(occ.map((o) => o.env.sst))),
    sal: r2(mean(occ.map((o) => o.env.salinity))),
    chla: r2(mean(occ.map((o) => o.env.chlA))),
    o2: r2(mean(occ.map((o) => o.env.oxygen))),
    no3: r2(mean(occ.map((o) => o.env.nitrate))),
    abundance: occ.reduce((a, b) => a + b.abundance, 0),
    diversity90d: new Set(
      queryOccurrences({ oceanId, from: from.toISOString(), to: to.toISOString() }).map((x) => x.speciesId)
    ).size,
  };

  const trends = getTrends(oceanId);

  return (
    <main className="min-h-[100svh] w-full text-white bg-[radial-gradient(800px_400px_at_20%_0%,rgba(14,165,233,.10),transparent_60%),radial-gradient(700px_380px_at_80%_10%,rgba(20,184,166,.10),transparent_60%),linear-gradient(180deg,#050b14,#081425)] py-8 px-4 md:px-8">
      <div className="mx-auto w-full max-w-[1400px]">
        {/* Title + species switch */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight">Oceanography — {selected?.commonName}</h1>
            <p className="text-white/60 text-sm mt-1">
              Ocean: <span className="text-white/85">{oceanId.toUpperCase()}</span> • Window:{" "}
              {from.toISOString().slice(0, 10)} → {to.toISOString().slice(0, 10)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {allSpecies.map((s) => {
              const active = s.id === selected?.id;
              const params = new URLSearchParams({ ocean: oceanId, speciesId: s.id });
              if (q) params.set("q", q);
              return (
                <Link
                  key={s.id}
                  href={`/oceanography?${params.toString()}`}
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
        </div>

        {/* KPI band */}
        <div className="grid md:grid-cols-6 gap-4 mt-6">
          <Card className="p-4"><div className="text-[12px] text-white/70">SST (°C)</div><div className="text-2xl font-semibold">{phys.sst}</div></Card>
          <Card className="p-4"><div className="text-[12px] text-white/70">Salinity (PSU)</div><div className="text-2xl font-semibold">{phys.sal}</div></Card>
          <Card className="p-4"><div className="text-[12px] text-white/70">Chl-a (mg m⁻³)</div><div className="text-2xl font-semibold">{phys.chla}</div></Card>
          <Card className="p-4"><div className="text-[12px] text-white/70">Dissolved O₂ (mg L⁻¹)</div><div className="text-2xl font-semibold">{phys.o2}</div></Card>
          <Card className="p-4"><div className="text-[12px] text-white/70">Nitrate (µM)</div><div className="text-2xl font-semibold">{phys.no3}</div></Card>
          <Card className="p-4"><div className="text-[12px] text-white/70">Diversity (90d)</div><div className="text-2xl font-semibold">{phys.diversity90d}</div></Card>
        </div>

        {/* Trends + narrative */}
        <div className="grid lg:grid-cols-3 gap-4 mt-6">
          <Card className="p-4 lg:col-span-2 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10">
            <div className="text-white/90 font-medium">Environmental trends (90d)</div>
            <div className="mt-3 space-y-4">
              <div><div className="text-[11px] text-white/70 mb-1.5">SST</div><Spark values={trends.sst} /></div>
              <div><div className="text-[11px] text-white/70 mb-1.5">Chl-a</div><Spark values={trends.chlA} /></div>
              <div><div className="text-[11px] text-white/70 mb-1.5">Salinity</div><Spark values={trends.salinity} /></div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="text-white/90 font-medium">Quick facts</div>
            <ul className="mt-3 text-sm space-y-2 text-white/80">
              <li>• <b>Physical:</b> mean SST {phys.sst}°C; salinity {phys.sal} PSU.</li>
              <li>• <b>Chemical:</b> nitrate {phys.no3} µM; oxygen {phys.o2} mg L⁻¹.</li>
              <li>• <b>Biological:</b> chlorophyll-a {phys.chla} mg m⁻³ (proxy for productivity).</li>
              <li>• <b>Fish abundance (90d):</b> {phys.abundance.toLocaleString()} occurrences counted.</li>
              <li>• <b>Species diversity (90d):</b> {phys.diversity90d} species observed in this ocean window.</li>
            </ul>
          </Card>
        </div>
      </div>
    </main>
  );
}