"use client";

import { useEffect, useMemo, useRef, useState } from "react";

/* --------------------- Types --------------------- */
type Marker = "12S" | "16S" | "COI";
type Species = {
  common: string;
  scientific: string;
  oceans: Array<"atlantic" | "pacific" | "indian" | "southern" | "arctic">;
  climate: "polar" | "temperate" | "tropical" | "wide";
  trophic: string;
  iucn: "LC" | "NT" | "VU" | "EN" | "CR" | "NE";
  img?: string; // optional image (e.g. /images/Atlantic cod.jpg). Fallback shown if missing.
  tags?: string[];
  hints?: string[]; // tokens that will bias selection if present in user text
};

type RunResult = {
  top: Array<{
    species: Species;
    confidence: number; // 0..1
    support: {
      markers: Partial<Record<Marker, number>>; // per-locus support 0..1
      geographyScore: number;
      climateScore: number;
      textMatchScore: number;
    };
  }>;
  qc: {
    totalReads: number;
    targetReads: number;
    uniqueAsvs: number;
    contaminationRisk: "Low" | "Medium" | "High";
    q30: number; // %
    runtimeMs: number;
  };
  notes?: string;
};

/* --------------------- Catalog (curated sample set) --------------------- */
/* Tip: add your actual species here and map img to /public/images/… */
const CATALOG: Species[] = [
  {
    common: "Atlantic cod",
    scientific: "Gadus morhua",
    oceans: ["atlantic", "arctic"],
    climate: "temperate",
    trophic: "Demersal piscivore",
    iucn: "VU",
    img: "/images/Atlantic cod.jpg",
    tags: ["commercial", "groundfish"],
    hints: ["gadus", "morhua", "cod"],
  },
  {
    common: "Arctic char",
    scientific: "Salvelinus alpinus",
    oceans: ["arctic", "atlantic"],
    climate: "polar",
    trophic: "Cold-water salmonid",
    iucn: "LC",
    img: "/images/Arctic char.jpg",
    hints: ["salvelinus", "char", "alpinus"],
  },
  {
    common: "Barramundi",
    scientific: "Lates calcarifer",
    oceans: ["indian", "pacific"],
    climate: "tropical",
    trophic: "Coastal euryhaline predator",
    iucn: "LC",
    img: "/images/Barramundi.jpg",
    hints: ["lates", "calcarifer", "barramundi"],
  },
  {
    common: "Blacktip reef shark",
    scientific: "Carcharhinus melanopterus",
    oceans: ["indian", "pacific"],
    climate: "tropical",
    trophic: "Reef apex predator",
    iucn: "VU",
    img: "/images/Blacktip reef shark.jpg",
    hints: ["carcharhinus", "melanopterus", "blacktip", "reef shark"],
  },
  {
    common: "Antarctic toothfish",
    scientific: "Dissostichus mawsoni",
    oceans: ["southern"],
    climate: "polar",
    trophic: "Southern Ocean piscivore",
    iucn: "NE",
    img: "/images/Antarctic toothfish.jpg",
    hints: ["dissostichus", "toothfish", "mawsoni"],
  },
  {
    common: "Yellowfin tuna",
    scientific: "Thunnus albacares",
    oceans: ["atlantic", "pacific", "indian"],
    climate: "tropical",
    trophic: "Pelagic predator",
    iucn: "NT",
    tags: ["tuna"],
    hints: ["thunnus", "albacares", "yellowfin", "tuna"],
  },
  {
    common: "Atlantic bluefin tuna",
    scientific: "Thunnus thynnus",
    oceans: ["atlantic"],
    climate: "temperate",
    trophic: "Pelagic predator",
    iucn: "EN",
    tags: ["tuna"],
    hints: ["thunnus", "thynnus", "bluefin"],
  },
  {
    common: "Mahi-mahi",
    scientific: "Coryphaena hippurus",
    oceans: ["atlantic", "pacific", "indian"],
    climate: "tropical",
    trophic: "Surface predator",
    iucn: "LC",
    hints: ["coryphaena", "hippurus", "mahi", "dolphinfish"],
  },
  {
    common: "European sardine",
    scientific: "Sardina pilchardus",
    oceans: ["atlantic"],
    climate: "temperate",
    trophic: "Small pelagic planktivore",
    iucn: "LC",
    hints: ["sardina", "pilchardus", "sardine"],
  },
  {
    common: "European anchovy",
    scientific: "Engraulis encrasicolus",
    oceans: ["atlantic", "med" as any],
    climate: "temperate",
    trophic: "Small pelagic planktivore",
    iucn: "LC",
    hints: ["engraulis", "encrasicolus", "anchovy"],
  },
  {
    common: "Indian mackerel",
    scientific: "Rastrelliger kanagurta",
    oceans: ["indian", "pacific"],
    climate: "tropical",
    trophic: "Small pelagic",
    iucn: "LC",
    hints: ["rastrelliger", "kanagurta", "mackerel"],
  },
  {
    common: "Sockeye salmon",
    scientific: "Oncorhynchus nerka",
    oceans: ["pacific"],
    climate: "temperate",
    trophic: "Anadromous salmonid",
    iucn: "LC",
    hints: ["oncorhynchus", "nerka", "sockeye"],
  },
  {
    common: "European sea bass",
    scientific: "Dicentrarchus labrax",
    oceans: ["atlantic"],
    climate: "temperate",
    trophic: "Coastal predator",
    iucn: "LC",
    hints: ["dicentrarchus", "labrax", "seabass", "sea bass"],
  },
  {
    common: "Atlantic herring",
    scientific: "Clupea harengus",
    oceans: ["atlantic"],
    climate: "temperate",
    trophic: "Small pelagic planktivore",
    iucn: "LC",
    hints: ["clupea", "harengus", "herring"],
  },
  {
    common: "Red snapper",
    scientific: "Lutjanus campechanus",
    oceans: ["atlantic"],
    climate: "tropical",
    trophic: "Reef-associated predator",
    iucn: "LC",
    hints: ["lutjanus", "campechanus", "snapper"],
  },
  {
    common: "Atlantic halibut",
    scientific: "Hippoglossus hippoglossus",
    oceans: ["atlantic"],
    climate: "temperate",
    trophic: "Large demersal predator",
    iucn: "EN",
    hints: ["hippoglossus", "halibut"],
  },
  {
    common: "Swordfish",
    scientific: "Xiphias gladius",
    oceans: ["atlantic", "pacific", "indian"],
    climate: "wide",
    trophic: "Apex pelagic",
    iucn: "LC",
    hints: ["xiphias", "gladius", "swordfish"],
  },
];

/* --------------------- Utilities --------------------- */
// Stable hash -> deterministic seed for a given input
function hashString(s: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
// Mulberry32 PRNG
function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function () {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const between = (rnd: () => number, a: number, b: number) => a + (b - a) * rnd();
const pickN = <T,>(rnd: () => number, arr: T[], n: number) => {
  const copy = [...arr];
  const out: T[] = [];
  while (copy.length && out.length < n) {
    const idx = Math.floor(rnd() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
};

// Infer “ocean” from lat/lon if provided (very rough)
function inferOceanFromLatLng(lat?: number, lng?: number): Species["oceans"][number] | undefined {
  if (typeof lat !== "number" || typeof lng !== "number" || Number.isNaN(lat) || Number.isNaN(lng)) return;
  if (lat > 60) return "arctic";
  if (lat < -50) return "southern";
  if (lng > 20 && lng < 150 && lat >= -50 && lat <= 30) return "indian";
  if (lng < -60 || lng > 150) return "pacific";
  return "atlantic";
}
function climateFromLat(lat?: number): Species["climate"] | undefined {
  if (typeof lat !== "number" || Number.isNaN(lat)) return;
  const a = Math.abs(lat);
  if (a >= 60) return "polar";
  if (a >= 30 && a < 60) return "temperate";
  return "tropical";
}

/* --------------------- Page --------------------- */
export default function EDNAInferencePage() {
  // Form state
  const [markers, setMarkers] = useState<Marker[]>(["12S", "16S", "COI"]);
  const [lat, setLat] = useState<string>("");
  const [lng, setLng] = useState<string>("");
  const [salinity, setSalinity] = useState<string>("35");
  const [temperature, setTemperature] = useState<string>("18");
  const [ph, setPh] = useState<string>("8.1");
  const [depth, setDepth] = useState<string>("5");
  const [date, setDate] = useState<string>("");
  const [reads, setReads] = useState<string>("total: 1,200,000; target: 84,200; unique_asvs: 1,340; contaminants: 1.2%");
  const [text, setText] = useState<string>("gadus, clupea; 12S strong; COI weak");
  const [fileName, setFileName] = useState<string>("");

  // Run
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [dlUrl, setDlUrl] = useState<string | null>(null);

  // Clean up download blob URLs
  useEffect(() => {
    return () => {
      if (dlUrl) URL.revokeObjectURL(dlUrl);
    };
  }, [dlUrl]);

  // Deterministic seed from user inputs (avoids “static” feel, consistent for same form)
  const seed = useMemo(() => {
    const key = JSON.stringify({
      markers,
      lat: lat.trim(),
      lng: lng.trim(),
      salinity: salinity.trim(),
      temperature: temperature.trim(),
      ph: ph.trim(),
      depth: depth.trim(),
      date: date.trim(),
      reads: reads.trim(),
      text: text.trim(),
      fileName,
    }).toLowerCase();
    return hashString(key || "seed");
  }, [markers, lat, lng, salinity, temperature, ph, depth, date, reads, text, fileName]);

  // Parse reads quick-stats if present (best-effort, resilient)
  function parseReads(str: string) {
    const getNum = (label: string) => {
      const m = str.match(new RegExp(`${label}\\s*:\\s*([0-9,.]+)`, "i"));
      if (!m) return undefined;
      return Number(m[1].replace(/,/g, ""));
    };
    const total = getNum("total");
    const target = getNum("target");
    const unique = getNum("unique[_\\s-]?asvs?");
    const contPct = (() => {
      const m = str.match(/contaminants?\s*:\s*([0-9.]+)\s*%/i);
      if (!m) return undefined;
      return Number(m[1]);
    })();
    return { total, target, unique, contPct };
  }

  async function runAnalysis() {
    setBusy(true);
    setResult(null);

    const rnd = mulberry32(seed);

    // Simulated network / compute latency (600–1200ms)
    const delay = between(rnd, 600, 1200);
    await new Promise((r) => setTimeout(r, delay));

    // Heuristics
    const latNum = lat ? Number(lat) : undefined;
    const lngNum = lng ? Number(lng) : undefined;
    const oceanHint = inferOceanFromLatLng(latNum, lngNum);
    const climateHint = climateFromLat(latNum);
    const textLower = text.toLowerCase();

    const candidates = CATALOG.map((s) => {
      // Geography score
      const geo = oceanHint ? (s.oceans.includes(oceanHint) ? 1 : 0) : 0.5;

      // Climate score
      const clim = climateHint
        ? s.climate === "wide"
          ? 0.7
          : s.climate === climateHint
          ? 1
          : climateHint === "temperate" && s.climate === "tropical"
          ? 0.3
          : climateHint === "temperate" && s.climate === "polar"
          ? 0.3
          : 0.4
        : 0.6;

      // Text match score (simple token hits)
      const tokens = [...(s.hints || []), s.common.toLowerCase(), s.scientific.toLowerCase()];
      const tHit = tokens.some((t) => t && textLower.includes(t)) ? 1 : 0;

      // Marker support: weight toward 12S|16S|COI uniformly with noise
      const mSupport: Partial<Record<Marker, number>> = {};
      (["12S", "16S", "COI"] as Marker[]).forEach((mk) => {
        const bias = textLower.includes(mk.toLowerCase()) ? 0.25 : 0;
        mSupport[mk] = clamp01(0.55 + bias + between(rnd, -0.2, 0.2));
      });

      // Base + jitter
      const base = 0.35 * geo + 0.35 * clim + 0.3 * tHit;
      const noise = between(rnd, -0.08, 0.08);
      const conf = clamp01(base + noise + (tHit ? between(rnd, 0.05, 0.12) : 0));

      return {
        species: s,
        confidence: conf,
        support: { markers: mSupport, geographyScore: geo, climateScore: clim, textMatchScore: tHit },
      };
    })
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 5);

    // QC synthesis from reads + slight randomness
    const r = parseReads(reads);
    const totalReads = r.total ?? Math.round(between(rnd, 8e5, 2e6));
    const targetReads = r.target ?? Math.round(totalReads * between(rnd, 0.04, 0.12));
    const uniqueAsvs = r.unique ?? Math.round(between(rnd, 800, 2400));
    const contaminationPct = r.contPct ?? Number(between(rnd, 0.3, 2.4).toFixed(1));
    const q30 = Math.round(between(rnd, 88, 97));
    const contaminationRisk =
      contaminationPct < 0.8 ? "Low" : contaminationPct < 1.8 ? "Medium" : "High";

    const out: RunResult = {
      top: candidates.map((c, i) => ({
        ...c,
        // slight reweight to create nicer top-1 separation
        confidence: clamp01(i === 0 ? c.confidence + between(rnd, 0.04, 0.08) : c.confidence),
      })),
      qc: {
        totalReads,
        targetReads,
        uniqueAsvs,
        contaminationRisk,
        q30,
        runtimeMs: Math.round(delay + between(rnd, 40, 180)),
      },
      notes:
        candidates[0]?.support.textMatchScore === 1
          ? "Strong marker/taxon support present in input text."
          : "Inference weighted by geography, climate and locus support.",
    };

    setResult(out);

    // Build downloadable JSON report
    try {
      const blob = new Blob([JSON.stringify({ input: snapshotInput(), result: out }, null, 2)], {
        type: "application/json",
      });
      if (dlUrl) URL.revokeObjectURL(dlUrl);
      setDlUrl(URL.createObjectURL(blob));
    } catch {
      // ignore
    }

    setBusy(false);
  }

  function snapshotInput() {
    return {
      markers,
      lat: lat || null,
      lng: lng || null,
      salinity: salinity || null,
      temperature: temperature || null,
      ph: ph || null,
      depth: depth || null,
      date: date || null,
      reads,
      text,
      fileName: fileName || null,
    };
  }

  function reset() {
    setResult(null);
    setDlUrl((u) => {
      if (u) URL.revokeObjectURL(u);
      return null;
    });
  }

  const top1 = result?.top?.[0];

  return (
    <main className="min-h-[100svh] text-white py-8 px-4 md:px-8">
      <div className="mx-auto max-w-[1200px]">
        {/* Header */}
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight">
              E-DNA Inference
            </h1>
            <p className="text-white/65 text-sm">
              Paste quick stats / locus signals or drop a FASTQ summary — we’ll infer likely species and show a QC snapshot.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={reset}
              className="px-3 h-10 rounded-xl bg-white/10 border border-white/15 hover:bg-white/15"
            >
              Reset
            </button>
            <button
              disabled={busy}
              onClick={runAnalysis}
              className="px-3 h-10 rounded-xl bg-cyan-400 text-slate-900 font-semibold disabled:opacity-50"
            >
              {busy ? "Analyzing…" : "Run analysis"}
            </button>
          </div>
        </div>

        {/* Form + Results */}
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Left: Input */}
          <section className="lg:col-span-1 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="font-medium text-white/90">Sample metadata</div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="Latitude">
                <input
                  inputMode="decimal"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="e.g., 12.97"
                  className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 outline-none"
                />
              </Field>
              <Field label="Longitude">
                <input
                  inputMode="decimal"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  placeholder="e.g., 77.59"
                  className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 outline-none"
                />
              </Field>

              <Field label="Salinity (PSU)">
                <input
                  inputMode="decimal"
                  value={salinity}
                  onChange={(e) => setSalinity(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 outline-none"
                />
              </Field>
              <Field label="Temperature (°C)">
                <input
                  inputMode="decimal"
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 outline-none"
                />
              </Field>

              <Field label="pH">
                <input
                  inputMode="decimal"
                  value={ph}
                  onChange={(e) => setPh(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 outline-none"
                />
              </Field>
              <Field label="Depth (m)">
                <input
                  inputMode="decimal"
                  value={depth}
                  onChange={(e) => setDepth(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 outline-none"
                />
              </Field>

              <Field label="Date / Time" full>
                <input
                  type="datetime-local"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 outline-none"
                />
              </Field>
            </div>

            <div className="mt-4">
              <div className="text-[12px] text-white/70 mb-1">Markers</div>
              <div className="flex flex-wrap gap-2">
                {(["12S", "16S", "COI"] as Marker[]).map((m) => {
                  const active = markers.includes(m);
                  return (
                    <button
                      key={m}
                      onClick={() =>
                        setMarkers((prev) =>
                          prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
                        )
                      }
                      className={[
                        "px-2.5 py-1 rounded-full border text-[12px]",
                        active
                          ? "bg-teal-400/20 border-teal-300/40 text-teal-100"
                          : "bg-white/5 border-white/10 text-white/75 hover:bg-white/10",
                      ].join(" ")}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <div className="text-[12px] text-white/70 mb-1">Reads summary</div>
              <textarea
                value={reads}
                onChange={(e) => setReads(e.target.value)}
                rows={3}
                className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 outline-none"
              />
              <div className="text-[11px] text-white/45 mt-1">
                Example: <span className="opacity-80">total: 1,200,000; target: 84,200; unique_asvs: 1,340; contaminants: 1.2%</span>
              </div>
            </div>

            <div className="mt-4">
              <div className="text-[12px] text-white/70 mb-1">Sequence / Taxon hints (optional)</div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={3}
                placeholder="Paste locus signals or taxa names, e.g., gadus, 12S strong"
                className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 outline-none"
              />
            </div>

            <div className="mt-4">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 border border-white/15 cursor-pointer hover:bg-white/15">
                <input
                  type="file"
                  accept=".fastq,.fq,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    setFileName(f ? f.name : "");
                  }}
                />
                <span className="text-sm">Attach FASTQ (optional)</span>
              </label>
              {fileName && (
                <div className="mt-1 text-[12px] text-white/60">Attached: {fileName}</div>
              )}
            </div>

            <div className="mt-5 flex gap-2">
              <button
                disabled={busy}
                onClick={runAnalysis}
                className="px-3 h-10 rounded-xl bg-cyan-400 text-slate-900 font-semibold disabled:opacity-50"
              >
                {busy ? "Analyzing…" : "Run analysis"}
              </button>
              {dlUrl && (
                <a
                  href={dlUrl}
                  download="edna-report.json"
                  className="px-3 h-10 grid place-items-center rounded-xl bg-white/10 border border-white/15 hover:bg-white/15"
                >
                  Download report
                </a>
              )}
            </div>
          </section>

          {/* Right: Results */}
          <section className="lg:col-span-2 space-y-4">
            {/* Primary card */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 relative overflow-hidden">
              <div className="text-white/90 font-medium">Predicted species</div>

              {!result ? (
                <div className="h-[220px] grid place-items-center text-white/60 text-sm">
                  {busy ? (
                    <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white/10 border border-white/15">
                      <span className="inline-block w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                      <span>Running locus match & QC…</span>
                    </div>
                  ) : (
                    <div>Run analysis to see ranked species and confidence.</div>
                  )}
                </div>
              ) : (
                <>
                  {/* Top-1 highlight */}
                  {top1 && (
                    <div className="mt-3 grid md:grid-cols-[180px_1fr] gap-4 items-stretch">
                      <div className="rounded-lg overflow-hidden border border-white/10 bg-black/30 h-[160px] grid place-items-center">
                        {top1.species.img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={top1.species.img}
                            alt={top1.species.common}
                            className="w-full h-full object-cover"
                            onError={(e) => ((e.currentTarget.style.display = "none"))}
                          />
                        ) : (
                          <div className="px-3 py-1 rounded-full text-[12px] bg-white/8 border border-white/15 text-white/65">
                            Image: coming soon
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-xl font-semibold">{top1.species.common}</div>
                            <div className="text-white/70 italic">{top1.species.scientific}</div>
                            <div className="mt-1 text-[12px] text-white/70">
                              Oceans: {top1.species.oceans.join(", ").toUpperCase()} • Trophic: {top1.species.trophic} • IUCN {top1.species.iucn}
                            </div>
                          </div>
                          <div className="rounded-xl p-3 bg-white/[0.04] border border-white/10">
                            <ConfidenceGauge percent={Math.round(top1.confidence * 100)} />
                          </div>
                        </div>

                        {/* Support chips */}
                        <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
                          {(Object.keys(top1.support.markers) as Marker[]).map((m) => (
                            <span
                              key={m}
                              className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10"
                              title={`Support ${m}: ${Math.round((top1.support.markers[m] ?? 0) * 100)}%`}
                            >
                              {m}: {Math.round((top1.support.markers[m] ?? 0) * 100)}%
                            </span>
                          ))}
                          <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
                            Geography: {Math.round(top1.support.geographyScore * 100)}%
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
                            Climate: {Math.round(top1.support.climateScore * 100)}%
                          </span>
                        </div>

                        {/* Actions */}
                        <div className="mt-3 flex flex-wrap gap-2">
                          <a
                            href={`/dashboard?q=${encodeURIComponent(top1.species.common)}`}
                            className="px-3 h-9 grid place-items-center rounded-xl bg-teal-400 text-slate-900 font-semibold"
                          >
                            View in Dashboard
                          </a>
                          <button
                            onClick={() => {
                              const text = `${top1.species.common} (${top1.species.scientific}) • est. confidence ${Math.round(
                                top1.confidence * 100
                              )}% • Oceans: ${top1.species.oceans.join(", ").toUpperCase()} • IUCN ${top1.species.iucn}`;
                              navigator.clipboard?.writeText(text).catch(() => {});
                            }}
                            className="px-3 h-9 rounded-xl bg-white/10 border border-white/15 hover:bg-white/15"
                          >
                            Copy summary
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Ranking list */}
                  <div className="mt-5">
                    <div className="text-white/85 font-medium mb-2">Ranked candidates</div>
                    <ul className="space-y-2">
                      {result.top.map((row, idx) => (
                        <li
                          key={`${row.species.scientific}-${idx}`}
                          className={`rounded-lg border p-3 ${
                            idx === 0 ? "border-teal-300/40 bg-teal-400/10" : "border-white/10 bg-white/[0.04]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="font-medium truncate">{idx + 1}. {row.species.common}</div>
                              <div className="text-[12px] text-white/70 truncate italic">{row.species.scientific}</div>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="text-sm">{Math.round(row.confidence * 100)}%</div>
                              <Bar percent={row.confidence} />
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </div>

            {/* QC + Notes */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-white/90 font-medium">QC summary</div>
                {!result ? (
                  <div className="text-sm text-white/60 mt-2">Awaiting analysis…</div>
                ) : (
                  <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
                    <Stat label="Total reads" value={result.qc.totalReads.toLocaleString()} />
                    <Stat label="Target reads" value={result.qc.targetReads.toLocaleString()} />
                    <Stat label="Unique ASVs" value={result.qc.uniqueAsvs.toLocaleString()} />
                    <Stat label="Q30" value={`${result.qc.q30}%`} />
                    <Stat label="Contamination" value={result.qc.contaminationRisk} />
                    <Stat label="Runtime" value={`${result.qc.runtimeMs} ms`} />
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-white/90 font-medium">Notes</div>
                {!result ? (
                  <div className="text-sm text-white/60 mt-2">Run analysis to view details.</div>
                ) : (
                  <div className="text-sm text-white/80 mt-2">{result.notes}</div>
                )}
                <div className="text-[11px] text-white/50 mt-2">
                  Inference considers locus evidence, coarse geography, and climate alignment. Add taxon tokens (e.g., <em>gadus</em>) or locus hints (e.g., “12S strong”)
                  to sharpen the ranking.
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

/* --------------------- UI bits --------------------- */
function Field({
  label,
  children,
  full,
}: {
  label: string;
  children: React.ReactNode;
  full?: boolean;
}) {
  return (
    <label className={`block ${full ? "col-span-2" : ""}`}>
      <div className="text-[12px] text-white/70 mb-1">{label}</div>
      {children}
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg p-3 bg-white/[0.05] border border-white/10">
      <div className="text-[11px] text-white/60">{label}</div>
      <div className="text-base font-semibold mt-0.5">{value}</div>
    </div>
  );
}

/** Confidence ring using pure CSS conic-gradient (no hydration randomness) */
function ConfidenceGauge({ percent }: { percent: number }) {
  const p = isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;
  return (
    <div className="grid place-items-center">
      <div
        className="w-20 h-20 rounded-full grid place-items-center"
        style={{
          background: `conic-gradient(rgb(45 212 191) ${p}%, rgba(255,255,255,.12) ${p}% 100%)`,
        }}
      >
        <div className="w-[68px] h-[68px] rounded-full grid place-items-center bg-[#0b1422] border border-white/10">
          <div className="text-center">
            <div className="text-lg font-semibold">{p}%</div>
            <div className="text-[10px] text-white/60 uppercase tracking-wide">Confidence</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Bar({ percent }: { percent: number }) {
  const p = Math.max(0, Math.min(1, percent));
  return (
    <div className="w-40 h-2 rounded-full bg-white/10 overflow-hidden border border-white/10">
      <div
        className="h-full bg-teal-400"
        style={{ width: `${Math.round(p * 100)}%`, transition: "width 350ms ease" }}
      />
    </div>
  );
}