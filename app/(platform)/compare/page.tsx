"use client";

import { useMemo, useState } from "react";

/* ============================================================
   Types
   ============================================================ */
type OceanId = "pacific" | "atlantic" | "indian" | "southern" | "arctic";

type Taxonomy = {
  kingdom?: string; phylum?: string; class?: string; order?: string;
  family?: string; genus?: string; species?: string;
};

type Trends = {
  sst: number[];     // 13 points, °C
  chlA: number[];    // 13 points, mg m^-3
  salinity: number[];// 13 points, PSU
};

type Morphology = {
  maxLengthCm?: number;
  maxWeightKg?: number;
  lifespanY?: number;
  trophicLevel?: number;  // 2–5 approx.
  otolithNotes?: string;
};

type Molecular = {
  barcode?: "COI" | "16S" | "CYTB" | "RAG1";
  gcContentPct?: number;  // %
  markers?: string[];     // e.g., ["COI-5P (658 bp)", "12S MiFish"]
};

type Species = {
  id: string;
  commonName: string;
  scientificName: string;
  ocean: OceanId;
  iucn?: "LC" | "NT" | "VU" | "EN" | "CR" | "DD";
  regionNote?: string;
  taxonomy?: Taxonomy;
  morph?: Morphology;
  molecular?: Molecular;
  trends?: Trends;
  facts?: string[];
};

/* ============================================================
   Client-safe static catalog (extend freely)
   ============================================================ */
const OCEANS: { id: OceanId; label: string }[] = [
  { id: "pacific",  label: "Pacific Ocean"  },
  { id: "atlantic", label: "Atlantic Ocean" },
  { id: "indian",   label: "Indian Ocean"   },
  { id: "southern", label: "Southern Ocean" },
  { id: "arctic",   label: "Arctic Ocean"   },
];

// Helper to make gently varying trends of length 13
function makeTrend(base: number, amp: number) {
  const out: number[] = [];
  for (let i = 0; i < 13; i++) {
    const t = i / 12;
    out.push(Number((base + Math.sin(t * Math.PI * 2) * amp + (i % 3 === 0 ? amp * 0.15 : 0)).toFixed(2)));
  }
  return out;
}

const CATALOG: Species[] = [
  {
    id: "atlantic-cod",
    commonName: "Atlantic cod",
    scientificName: "Gadus morhua",
    ocean: "atlantic",
    iucn: "VU",
    regionNote: "North Atlantic shelf seas",
    taxonomy: { kingdom: "Animalia", phylum: "Chordata", class: "Actinopterygii", order: "Gadiformes", family: "Gadidae", genus: "Gadus", species: "G. morhua" },
    morph: { maxLengthCm: 120, maxWeightKg: 40, lifespanY: 25, trophicLevel: 4.3, otolithNotes: "Distinct annual rings; edge readability moderate in older fish." },
    molecular: { barcode: "COI", gcContentPct: 46.7, markers: ["COI-5P (658 bp)", "CYTB", "12S MiFish"] },
    trends: { sst: makeTrend(8.7, 0.7), chlA: makeTrend(0.8, 0.2), salinity: makeTrend(34.7, 0.15) },
    facts: ["Demersal; prefers cooler waters.", "Historically overfished; managed recovery ongoing."],
  },
  {
    id: "barramundi",
    commonName: "Barramundi",
    scientificName: "Lates calcarifer",
    ocean: "indian",
    iucn: "LC",
    regionNote: "Indo-West Pacific estuaries & coastal",
    taxonomy: { kingdom: "Animalia", phylum: "Chordata", class: "Actinopterygii", order: "Perciformes", family: "Latidae", genus: "Lates", species: "L. calcarifer" },
    morph: { maxLengthCm: 150, maxWeightKg: 60, lifespanY: 20, trophicLevel: 4.0, otolithNotes: "Annuli clear in cultured fish; wild samples may show crowding." },
    molecular: { barcode: "COI", gcContentPct: 47.9, markers: ["COI-5P (658 bp)", "RAG1"] },
    trends: { sst: makeTrend(27.5, 0.8), chlA: makeTrend(0.5, 0.12), salinity: makeTrend(33.9, 0.2) },
    facts: ["Catadromous life cycle.", "High-value aquaculture species."],
  },
  {
    id: "arctic-char",
    commonName: "Arctic char",
    scientificName: "Salvelinus alpinus",
    ocean: "arctic",
    iucn: "LC",
    regionNote: "Arctic & sub-Arctic lakes/coasts",
    taxonomy: { kingdom: "Animalia", phylum: "Chordata", class: "Actinopterygii", order: "Salmoniformes", family: "Salmonidae", genus: "Salvelinus", species: "S. alpinus" },
    morph: { maxLengthCm: 80, maxWeightKg: 9, lifespanY: 20, trophicLevel: 3.6, otolithNotes: "Narrow increments; cold-water growth checks visible." },
    molecular: { barcode: "COI", gcContentPct: 45.4, markers: ["COI-5P", "16S"] },
    trends: { sst: makeTrend(1.8, 0.5), chlA: makeTrend(0.3, 0.08), salinity: makeTrend(33.0, 0.25) },
    facts: ["Anadromous and resident forms.", "Cold-adapted salmonid."],
  },
  {
    id: "blacktip-reef-shark",
    commonName: "Blacktip reef shark",
    scientificName: "Carcharhinus melanopterus",
    ocean: "indian",
    iucn: "VU",
    regionNote: "Shallow coral reefs, Indo-Pacific",
    taxonomy: { kingdom: "Animalia", phylum: "Chordata", class: "Chondrichthyes", order: "Carcharhiniformes", family: "Carcharhinidae", genus: "Carcharhinus", species: "C. melanopterus" },
    morph: { maxLengthCm: 170, maxWeightKg: 30, lifespanY: 25, trophicLevel: 4.4, otolithNotes: "Use vertebral centra rather than otoliths for aging." },
    molecular: { barcode: "COI", gcContentPct: 47.1, markers: ["COI-5P", "CYTB"] },
    trends: { sst: makeTrend(28.6, 0.9), chlA: makeTrend(0.35, 0.1), salinity: makeTrend(34.1, 0.15) },
    facts: ["Distinct black fin tips.", "Reef-associated predator."],
  },
  {
    id: "antarctic-toothfish",
    commonName: "Antarctic toothfish",
    scientificName: "Dissostichus mawsoni",
    ocean: "southern",
    iucn: "DD",
    regionNote: "Southern Ocean / Antarctic shelf",
    taxonomy: { kingdom: "Animalia", phylum: "Chordata", class: "Actinopterygii", order: "Perciformes", family: "Nototheniidae", genus: "Dissostichus", species: "D. mawsoni" },
    morph: { maxLengthCm: 200, maxWeightKg: 120, lifespanY: 50, trophicLevel: 4.6, otolithNotes: "Broad translucent zones; long-lived." },
    molecular: { barcode: "COI", gcContentPct: 44.9, markers: ["COI-5P", "16S"] },
    trends: { sst: makeTrend(-1.0, 0.3), chlA: makeTrend(0.22, 0.07), salinity: makeTrend(34.6, 0.1) },
    facts: ["Antarctic apex predator.", "Commercial interest (Chilean sea bass)."],
  },
  {
    id: "bluefin-tuna",
    commonName: "Pacific bluefin tuna",
    scientificName: "Thunnus orientalis",
    ocean: "pacific",
    iucn: "EN",
    regionNote: "North Pacific pelagic",
    taxonomy: { kingdom: "Animalia", phylum: "Chordata", class: "Actinopterygii", order: "Scombriformes", family: "Scombridae", genus: "Thunnus", species: "T. orientalis" },
    morph: { maxLengthCm: 300, maxWeightKg: 450, lifespanY: 20, trophicLevel: 4.5, otolithNotes: "Otolith microchemistry used for stock structure." },
    molecular: { barcode: "COI", gcContentPct: 47.3, markers: ["COI-5P", "CYTB", "RAG1"] },
    trends: { sst: makeTrend(19.5, 0.9), chlA: makeTrend(0.4, 0.1), salinity: makeTrend(34.5, 0.1) },
    facts: ["Highly migratory pelagic predator.", "Economically critical species."],
  },
  {
    id: "mahi-mahi",
    commonName: "Mahi-mahi (Dolphinfish)",
    scientificName: "Coryphaena hippurus",
    ocean: "atlantic",
    iucn: "LC",
    regionNote: "Tropical/subtropical pelagic",
    taxonomy: { kingdom: "Animalia", phylum: "Chordata", class: "Actinopterygii", order: "Carangiformes", family: "Coryphaenidae", genus: "Coryphaena", species: "C. hippurus" },
    morph: { maxLengthCm: 210, maxWeightKg: 40, lifespanY: 5, trophicLevel: 4.4, otolithNotes: "Fast-growing; daily increments studied in early life stages." },
    molecular: { barcode: "COI", gcContentPct: 46.2, markers: ["COI-5P", "CYTB"] },
    trends: { sst: makeTrend(23.5, 0.9), chlA: makeTrend(0.35, 0.08), salinity: makeTrend(35.0, 0.12) },
    facts: ["Very fast growth rate.", "Short lifespan, high turnover."],
  },
];

/* ============================================================
   Small UI helpers
   ============================================================ */
function Card({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={`rounded-xl border border-white/10 bg-gradient-to-b from-white/[0.07] to-white/[0.03] ${className}`}>
      {children}
    </div>
  );
}

function Badge({ children, tone = "default" }: { children: React.ReactNode; tone?: "default" | "green" | "yellow" | "red" }) {
  const styles =
    tone === "green" ? "bg-emerald-400/20 border-emerald-300/40 text-emerald-200" :
    tone === "yellow" ? "bg-amber-400/20 border-amber-300/40 text-amber-200" :
    tone === "red" ? "bg-rose-400/20 border-rose-300/40 text-rose-200" :
    "bg-white/8 border-white/15 text-white/75";
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border ${styles}`}>{children}</span>;
}

function fmt(n?: number, suffix = "") {
  if (typeof n !== "number" || !isFinite(n)) return "—";
  return `${n}${suffix}`;
}

function deltaFmt(a?: number, b?: number) {
  if (typeof a !== "number" || typeof b !== "number") return { txt: "—", tone: "default" as const };
  const d = b - a;
  const abs = Math.abs(d);
  const txt = `${d > 0 ? "+" : d < 0 ? "−" : ""}${abs.toFixed(1)}`;
  const tone = d > 0 ? "green" : d < 0 ? "red" : "default";
  return { txt, tone };
}

/* ============================================================
   Visuals: tiny charts (SVG, no deps)
   ============================================================ */
function Spark({ values, height = 56, strokeWidth = 2 }: { values: number[]; height?: number; strokeWidth?: number }) {
  if (!values || values.length < 2) return <div className="h-[56px] grid place-items-center text-white/60 text-xs">No data</div>;
  const w = 240;
  const min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * (w - 8) + 4;
    const y = height - 6 - ((v - min) / span) * (height - 12);
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg width={w} height={height} className="block">
      <polyline fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={strokeWidth} points={pts} />
    </svg>
  );
}

function DualBar({
  label, a, b, suffix = "", better = "higher",
}: { label: string; a?: number; b?: number; suffix?: string; better?: "higher" | "lower" }) {
  const valid = [a, b].filter((x) => typeof x === "number") as number[];
  const denom = Math.max(1, ...valid, 1);
  const pa = typeof a === "number" ? Math.max(4, Math.round((a / denom) * 100)) : 0;
  const pb = typeof b === "number" ? Math.max(4, Math.round((b / denom) * 100)) : 0;
  const winner =
    typeof a !== "number" || typeof b !== "number" ? "none" :
    better === "higher" ? (a === b ? "tie" : a > b ? "a" : "b") :
    (a === b ? "tie" : a < b ? "a" : "b");
  return (
    <div className="grid grid-cols-[160px_1fr] items-center gap-3">
      <div className="text-sm text-white/70">{label}</div>
      <div className="grid grid-cols-2 gap-2">
        <div className={`h-8 rounded-md bg-white/10 border border-white/10 overflow-hidden ${winner==="a" ? "ring-1 ring-emerald-300/60" : ""}`}>
          <div className="h-full bg-emerald-400/30" style={{ width: `${pa}%` }} />
          <div className="absolute sr-only">{a}</div>
        </div>
        <div className={`h-8 rounded-md bg-white/10 border border-white/10 overflow-hidden ${winner==="b" ? "ring-1 ring-emerald-300/60" : ""}`}>
          <div className="h-full bg-cyan-400/30" style={{ width: `${pb}%` }} />
        </div>
      </div>
      <div className="col-span-2 grid grid-cols-2 gap-2 text-[12px] text-white/75 mt-1">
        <div>A: <span className="text-white">{fmt(a, suffix)}</span></div>
        <div>B: <span className="text-white">{fmt(b, suffix)}</span></div>
      </div>
    </div>
  );
}

/* ============================================================
   Images (compact) with multi-extension fallback
   ============================================================ */
function buildImageCandidates(commonName: string, kind: "photo" | "otolith") {
  const base = kind === "photo" ? commonName : `${commonName} otolith`;
  return [
    `/images/${base}.webp`,
    `/images/${base}.jpg`,
    `/images/${base}.jpeg`,
    `/images/${base}.png`,
  ];
}

function ImageTile({ species, title, kind }: { species: Species; title: string; kind: "photo" | "otolith" }) {
  const candidates = useMemo(() => buildImageCandidates(species.commonName, kind), [species.commonName, kind]);
  const [idx, setIdx] = useState(0);
  const src = candidates[idx];

  const onErr = () => setIdx((i) => (i + 1 < candidates.length ? i + 1 : i));

  return (
    <Card className="p-0 overflow-hidden">
      <div className="px-3 py-2 text-white/85 text-sm border-b border-white/10 flex items-center justify-between">
        <div>{title}</div>
        <div className="text-white/60 text-[11px]">{species.commonName}</div>
      </div>
      <div className="relative bg-[#0b1422]">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            onError={onErr}
            alt={`${species.commonName} ${kind}`}
            className="w-full max-h-[220px] object-contain block"
            draggable={false}
          />
        ) : null}
        {idx >= candidates.length - 1 && (
          <div className="absolute inset-0 grid place-items-center">
            <div className="px-3 py-1 rounded-full text-[12px] bg-white/8 border border-white/15 text-white/65">Coming soon</div>
          </div>
        )}
      </div>
    </Card>
  );
}

/* ============================================================
   Compare Page
   ============================================================ */
export default function ComparePage() {
  // Left panel defaults
  const [oceanA, setOceanA] = useState<OceanId>("indian");
  const speciesAInOcean = useMemo(() => CATALOG.filter(s => s.ocean === oceanA), [oceanA]);
  const [idA, setIdA] = useState<string>(speciesAInOcean[0]?.id ?? CATALOG[0].id);

  // Right panel defaults
  const [oceanB, setOceanB] = useState<OceanId>("atlantic");
  const speciesBInOcean = useMemo(() => CATALOG.filter(s => s.ocean === oceanB), [oceanB]);
  const [idB, setIdB] = useState<string>(speciesBInOcean[0]?.id ?? CATALOG[1].id);

  // Keep selected species valid when ocean changes
  const selectedA = useMemo(() => (CATALOG.find(s => s.id === idA && s.ocean === oceanA) ?? speciesAInOcean[0] ?? CATALOG[0]), [idA, oceanA, speciesAInOcean]);
  const selectedB = useMemo(() => (CATALOG.find(s => s.id === idB && s.ocean === oceanB) ?? speciesBInOcean[0] ?? CATALOG[1]), [idB, oceanB, speciesBInOcean]);

  const same = selectedA?.id === selectedB?.id;

  const swapSides = () => {
    const oa = oceanA, ob = oceanB, ia = selectedA.id, ib = selectedB.id;
    setOceanA(ob); setOceanB(oa);
    setIdA(ib); setIdB(ia);
  };

  return (
    <main className="min-h-[100svh] text-white py-8 px-4 md:px-8
      bg-[radial-gradient(800px_400px_at_20%_0%,rgba(14,165,233,.10),transparent_60%),radial-gradient(700px_380px_at_80%_10%,rgba(20,184,166,.10),transparent_60%),linear-gradient(180deg,#050b14,#081425)]">
      <div className="mx-auto w-full max-w-[1400px]">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight leading-tight">Species Compare</h1>
            <p className="text-white/65 text-sm">Pick any two species and compare images, metrics, and trends.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={swapSides}
              className="px-3 h-9 rounded-xl bg-white/10 border border-white/15 text-[13px] hover:bg-white/15"
            >
              Swap sides
            </button>
            {same && <Badge tone="yellow">Comparing the same species</Badge>}
          </div>
        </header>

        {/* Controls */}
        <section className="mt-5 grid md:grid-cols-2 gap-4">
          <Card className="p-4">
            <div className="text-white/85 font-medium mb-2">Left panel</div>
            <div className="grid grid-cols-2 gap-2">
              <Select
                label="Ocean"
                value={oceanA}
                onChange={(v) => {
                  const val = v as OceanId;
                  setOceanA(val);
                  const first = CATALOG.find(s => s.ocean === val);
                  if (first) setIdA(first.id);
                }}
                options={OCEANS.map(o => ({ value: o.id, label: o.label }))}
              />
              <Select
                label="Species"
                value={selectedA?.id ?? ""}
                onChange={(v) => setIdA(v)}
                options={speciesAInOcean.map(s => ({ value: s.id, label: s.commonName }))}
                disabled={!speciesAInOcean.length}
                helper={!speciesAInOcean.length ? "No species in this ocean" : undefined}
              />
            </div>
          </Card>

          <Card className="p-4">
            <div className="text-white/85 font-medium mb-2">Right panel</div>
            <div className="grid grid-cols-2 gap-2">
              <Select
                label="Ocean"
                value={oceanB}
                onChange={(v) => {
                  const val = v as OceanId;
                  setOceanB(val);
                  const first = CATALOG.find(s => s.ocean === val);
                  if (first) setIdB(first.id);
                }}
                options={OCEANS.map(o => ({ value: o.id, label: o.label }))}
              />
              <Select
                label="Species"
                value={selectedB?.id ?? ""}
                onChange={(v) => setIdB(v)}
                options={speciesBInOcean.map(s => ({ value: s.id, label: s.commonName }))}
                disabled={!speciesBInOcean.length}
                helper={!speciesBInOcean.length ? "No species in this ocean" : undefined}
              />
            </div>
          </Card>
        </section>

        {/* Images (compact) */}
        <section className="mt-5 grid lg:grid-cols-2 gap-4">
          <ImageTile species={selectedA} title="Fish image" kind="photo" />
          <ImageTile species={selectedB} title="Fish image" kind="photo" />
          <ImageTile species={selectedA} title="Otolith image" kind="otolith" />
          <ImageTile species={selectedB} title="Otolith image" kind="otolith" />
        </section>

        {/* Key metrics — dual bars + deltas */}
        <section className="mt-5">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div className="text-white/90 font-medium">Key metrics</div>
              <div className="text-[11px] text-white/50">
                A: <Badge>Left</Badge> &nbsp; B: <Badge>Right</Badge>
              </div>
            </div>
            <div className="mt-3 grid gap-4">
              <RowWithDelta
                label="Max length (cm)"
                a={selectedA?.morph?.maxLengthCm}
                b={selectedB?.morph?.maxLengthCm}
                suffix=" cm"
                better="higher"
              />
              <RowWithDelta
                label="Max weight (kg)"
                a={selectedA?.morph?.maxWeightKg}
                b={selectedB?.morph?.maxWeightKg}
                suffix=" kg"
                better="higher"
              />
              <RowWithDelta
                label="Lifespan (yrs)"
                a={selectedA?.morph?.lifespanY}
                b={selectedB?.morph?.lifespanY}
                suffix=" yrs"
                better="higher"
              />
              <RowWithDelta
                label="Trophic level"
                a={selectedA?.morph?.trophicLevel}
                b={selectedB?.morph?.trophicLevel}
                suffix=""
                better="higher"
              />
              <RowWithDelta
                label="GC content"
                a={selectedA?.molecular?.gcContentPct}
                b={selectedB?.molecular?.gcContentPct}
                suffix="%"
                better="none"
              />
            </div>
          </Card>
        </section>

        {/* Environmental trends — three tiny sparklines per side */}
        <section className="mt-5 grid lg:grid-cols-2 gap-4">
          <TrendCard side="Left" sp={selectedA} />
          <TrendCard side="Right" sp={selectedB} />
        </section>

        {/* Taxonomy compare */}
        <section className="mt-5">
          <Card className="p-4">
            <div className="text-white/90 font-medium">Taxonomy</div>
            <div className="mt-3 grid grid-cols-[160px_1fr_1fr] gap-x-4 text-sm">
              <TaxRow label="Common name" a={selectedA.commonName} b={selectedB.commonName} />
              <TaxRow label="Scientific name" a={selectedA.scientificName} b={selectedB.scientificName} />
              <TaxRow label="Kingdom" a={selectedA.taxonomy?.kingdom} b={selectedB.taxonomy?.kingdom} />
              <TaxRow label="Phylum" a={selectedA.taxonomy?.phylum} b={selectedB.taxonomy?.phylum} />
              <TaxRow label="Class" a={selectedA.taxonomy?.class} b={selectedB.taxonomy?.class} />
              <TaxRow label="Order" a={selectedA.taxonomy?.order} b={selectedB.taxonomy?.order} />
              <TaxRow label="Family" a={selectedA.taxonomy?.family} b={selectedB.taxonomy?.family} />
              <TaxRow label="Genus" a={selectedA.taxonomy?.genus} b={selectedB.taxonomy?.genus} />
              <TaxRow label="Species" a={selectedA.taxonomy?.species} b={selectedB.taxonomy?.species} />
              <TaxRow label="IUCN" a={selectedA.iucn} b={selectedB.iucn} />
            </div>
          </Card>
        </section>

        {/* Facts & notes */}
        <section className="mt-5 grid lg:grid-cols-2 gap-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div className="text-white/90 font-medium">Notes — Left</div>
              <Badge>{selectedA.regionNote ?? "—"}</Badge>
            </div>
            <NotesList facts={selectedA.facts} morphNote={selectedA.morph?.otolithNotes} mol={selectedA.molecular} />
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div className="text-white/90 font-medium">Notes — Right</div>
              <Badge>{selectedB.regionNote ?? "—"}</Badge>
            </div>
            <NotesList facts={selectedB.facts} morphNote={selectedB.morph?.otolithNotes} mol={selectedB.molecular} />
          </Card>
        </section>
      </div>
    </main>
  );
}

/* ============================================================
   Subcomponents
   ============================================================ */

function RowWithDelta({
  label, a, b, suffix, better = "higher" as "higher" | "lower" | "none",
}: { label: string; a?: number; b?: number; suffix?: string; better?: "higher" | "lower" | "none" }) {
  const d = better === "none" ? { txt: "—", tone: "default" as const } : deltaFmt(a, b);
  return (
    <div className="rounded-lg border border-white/10 p-3 bg-white/[0.03]">
      <DualBar label={label} a={a} b={b} suffix={suffix} better={better === "none" ? "higher" : better} />
      <div className="mt-2 text-[12px] text-white/70">
        Delta (B−A): <Badge tone={d.tone as "default" | "green" | "yellow" | "red" | undefined}>{d.txt}{suffix ?? ""}</Badge>
      </div>
    </div>
  );
}

function TrendCard({ side, sp }: { side: "Left" | "Right"; sp: Species }) {
  const t = sp.trends;
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <div className="text-white/90 font-medium">Environmental trends — {side}</div>
        <div className="text-[11px] text-white/60">Window: last 90 days • 13 points</div>
      </div>
      {t ? (
        <div className="mt-3 grid lg:grid-cols-3 gap-4">
          <div>
            <div className="text-[11px] text-white/70 mb-1">SST (°C)</div>
            <Spark values={t.sst} />
          </div>
          <div>
            <div className="text-[11px] text-white/70 mb-1">Chl-a (mg m⁻³)</div>
            <Spark values={t.chlA} />
          </div>
          <div>
            <div className="text-[11px] text-white/70 mb-1">Salinity (PSU)</div>
            <Spark values={t.salinity} />
          </div>
        </div>
      ) : (
        <div className="mt-2 text-sm text-white/60">No trend data.</div>
      )}
    </Card>
  );
}

function TaxRow({ label, a, b }: { label: string; a?: string; b?: string }) {
  const diff = (a ?? "—") !== (b ?? "—");
  return (
    <>
      <div className="py-2 border-t border-white/10 text-white/80">{label}</div>
      <div className={`py-2 border-t border-white/10 ${diff ? "bg-white/[0.04] rounded-md px-2 -mx-2" : ""}`}>{a ?? "—"}</div>
      <div className={`py-2 border-t border-white/10 ${diff ? "bg-white/[0.04] rounded-md px-2 -mx-2" : ""}`}>{b ?? "—"}</div>
    </>
  );
}

function NotesList({ facts, morphNote, mol }: { facts?: string[]; morphNote?: string; mol?: Molecular }) {
  const hasAnything = (facts && facts.length) || morphNote || mol?.markers?.length || mol?.barcode;
  if (!hasAnything) return <div className="mt-2 text-sm text-white/60">No notes available.</div>;
  return (
    <div className="mt-2 text-sm space-y-2">
      {facts?.length ? (
        <ul className="text-white/80 space-y-1">{facts.map((f, i) => <li key={i}>• {f}</li>)}</ul>
      ) : null}
      {morphNote && <div className="text-white/75"><span className="text-white/60">Otolith:</span> {morphNote}</div>}
      {(mol?.barcode || mol?.markers?.length) && (
        <div className="text-white/75">
          <span className="text-white/60">Molecular:</span>{" "}
          {mol?.barcode ? <Badge>{mol.barcode}</Badge> : null}{" "}
          {mol?.markers?.length ? <span className="text-white/80">{mol.markers.join(" • ")}</span> : null}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   Form Inputs
   ============================================================ */
function Select({
  label, value, onChange, options, disabled, helper,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
  helper?: string;
}) {
  return (
    <label className={`text-[12px] ${disabled ? "text-white/40" : "text-white/70"}`}>
      <span className="block mb-1">{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full h-10 rounded-xl ${disabled ? "bg-white/5" : "bg-white/5 hover:bg-white/10"} border border-white/10 px-3 outline-none focus:border-white/20`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {helper && <div className="mt-1 text-[11px] text-amber-300/80">{helper}</div>}
    </label>
  );
}
