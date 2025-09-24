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

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const pct = (v: number, min: number, max: number) => (max === min ? 0.5 : (v - min) / (max - min));

type SP = { q?: string; ocean?: string; speciesId?: string };

export default async function MorphologyPage({
  searchParams,
}: {
  searchParams?: Promise<SP>;
}) {
  const sp = (await searchParams) ?? {};
  const q = sp.q ?? "";
  const oceanId = resolveOceanId(q, sp.ocean);

  const species = getSpecies(oceanId);
  const selected = species.find((s) => s.id === sp.speciesId) ?? species[0];
  const meta = getSpeciesMeta(selected.id);

  // Ocean peer distribution for percentile gauges
  const peers = species.map((s) => getSpeciesMeta(s.id).morph).filter(Boolean) as NonNullable<typeof meta.morph>[];
  const lenVals = peers.map((m) => m.bodyLengthCm ?? 0);
  const wtVals = peers.map((m) => m.bodyWeightG ?? 0);
  const minL = Math.min(...lenVals), maxL = Math.max(...lenVals);
  const minW = Math.min(...wtVals), maxW = Math.max(...wtVals);
  const L = meta.morph?.bodyLengthCm ?? 0, W = meta.morph?.bodyWeightG ?? 0;
  const Lp = clamp(pct(L, minL, maxL), 0, 1), Wp = clamp(pct(W, minW, maxW), 0, 1);

  return (
    <main className="min-h-[100svh] w-full text-white bg-[radial-gradient(800px_400px_at_20%_0%,rgba(14,165,233,.10),transparent_60%),radial-gradient(700px_380px_at_80%_10%,rgba(20,184,166,.10),transparent_60%),linear-gradient(180deg,#050b14,#081425)] py-8 px-4 md:px-8">
      <div className="mx-auto w-full max-w-[1200px]">
        <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight">Morphology — {meta.species.commonName}</h1>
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
                href={`/morphology?${params.toString()}`}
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
          {/* Facts */}
          <Card className="p-5">
            <div className="text-white/90 font-medium mb-2">Key traits</div>
            <ul className="text-sm space-y-2 text-white/80">
              <li>• Max body length: <b>{meta.morph?.bodyLengthCm ?? "—"} cm</b></li>
              <li>• Max weight: <b>{meta.morph?.bodyWeightG ? `${(meta.morph!.bodyWeightG / 1000).toFixed(1)} kg` : "—"}</b></li>
              <li>• Fin formula: {meta.morph?.finFormula ?? "—"}</li>
              <li>• Colouration: {meta.morph?.colour ?? "—"}</li>
              {meta.morph?.otolithNotes && <li>• Otolith: {meta.morph.otolithNotes}</li>}
              {meta.traits?.lifeNotes && <li>• Life-history: {meta.traits.lifeNotes}</li>}
            </ul>
          </Card>

          {/* Percentile gauges */}
          <Card className="p-5">
            <div className="text-white/90 font-medium">Size index (vs. {oceanId} peers)</div>
            <div className="mt-4 space-y-4">
              <Gauge label="Length percentile" value={Lp} />
              <Gauge label="Weight percentile" value={Wp} />
            </div>
          </Card>

          {/* Ocean peers scatter */}
          <Card className="p-5">
            <div className="text-white/90 font-medium">Length vs Weight — peers</div>
            <Scatter
              points={peers.map((m, i) => ({
                x: m.bodyLengthCm ?? 0,
                y: (m.bodyWeightG ?? 0) / 1000,
                active: species[i].id === selected.id,
                label: species[i].commonName,
              }))}
            />
            <div className="text-[11px] text-white/60 mt-2">Circle size constant; highlighted dot is the selected species.</div>
          </Card>
        </div>
      </div>
    </main>
  );
}

/** Simple ring gauge (no external deps) */
function Gauge({ label, value }: { label: string; value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div>
      <div className="text-xs text-white/70 mb-1">{label}</div>
      <div className="h-3 w-full rounded-full bg-white/10 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-cyan-400/70 to-teal-300/70" style={{ width: `${pct}%` }} />
      </div>
      <div className="text-xs mt-1 text-white/80">{pct}%</div>
    </div>
  );
}

/** Lightweight SVG scatter */
function Scatter({ points }: { points: { x: number; y: number; active?: boolean; label?: string }[] }) {
  const pad = 18;
  const w = 380, h = 180;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const sx = (x: number) => pad + ((x - minX) / (maxX - minX || 1)) * (w - pad * 2);
  const sy = (y: number) => h - pad - ((y - minY) / (maxY - minY || 1)) * (h - pad * 2);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full mt-3 rounded-lg border border-white/10 bg-[#0a1423]">
      {/* axes */}
      <line x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} stroke="currentColor" opacity={0.25} />
      <line x1={pad} y1={pad} x2={pad} y2={h - pad} stroke="currentColor" opacity={0.25} />
      {points.map((p, i) => (
        <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={p.active ? 4.5 : 3} fill={p.active ? "rgba(34,211,238,0.95)" : "rgba(125,211,252,0.85)"} />
      ))}
      {/* labels (optional: only active) */}
      {points.map((p, i) =>
        p.active ? (
          <text key={`t${i}`} x={sx(p.x) + 6} y={sy(p.y) - 6} fontSize="10" fill="white" opacity={0.9}>
            {p.label}
          </text>
        ) : null
      )}
      <text x={w - pad} y={h - 4} textAnchor="end" fontSize="10" fill="white" opacity={0.6}>
        Length (cm)
      </text>
      <text x={4} y={10} textAnchor="start" fontSize="10" fill="white" opacity={0.6}>
        Weight (kg)
      </text>
    </svg>
  );
}