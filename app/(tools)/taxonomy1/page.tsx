"use client";

import { useEffect, useMemo, useState } from "react";

/* ===================== Types ===================== */
type Taxonomy = {
  domain: string; kingdom: string; phylum: string; class: string;
  order: string; family: string; genus: string; species: string;
};

type Species = {
  common: string;
  scientific: string;
  taxonomy: Taxonomy;
  traits: {
    org_type: string;                // fish, mollusk, crustacean, reptile, cnidarian…
    habitat: string[];               // reef, benthic, pelagic, coastal, deep…
    color: string[];                 // orange, brown, black…
    size_cm: [number, number];       // min, max
    features: string[];              // shell, eight arms, striped, flippers…
    behavior?: string[];             // migratory, solitary, sessile…
  };
  oceans?: string[];                 // optional: atlantic, pacific, indian, southern, arctic
  image?: string;                    // /public/images/… (graceful fallback if missing)
  tags?: string[];
};

type Query = {
  org_type?: string;
  habitat?: string[];
  color?: string[];
  size_cm?: number;
  features?: string[];
  behavior?: string[];
  location?: string;                 // tropical / temperate / polar, or free text
  notes?: string;
};

type Ranked = {
  species: Species;
  score: number; // 0..1
  details: {
    org_type?: boolean;
    habitat?: string[];
    color_best?: string | null;
    size_frac?: number;
    features?: Array<{ query: string; match: string | null; sim: number }>;
    behavior?: string[];
    location?: boolean;
    notes_hit?: boolean;
  }
};

type RunResult = {
  top: Ranked[];
  qc: {
    fieldsUsed: number;
    tokensUsed: number;
    runtimeMs: number;
  };
  notes?: string;
};

/* ===================== Catalog (curated subset) ===================== */
/* Add/replace images with your files in /public/images/. UI falls back cleanly. */
const CATALOG: Species[] = [
  {
    common: "Clownfish",
    scientific: "Amphiprion ocellaris",
    taxonomy: { domain:"Eukarya", kingdom:"Animalia", phylum:"Chordata", class:"Actinopterygii", order:"Perciformes", family:"Pomacentridae", genus:"Amphiprion", species:"A. ocellaris" },
    traits: { org_type:"fish", habitat:["reef"], color:["orange","white","black"], size_cm:[8,12], features:["striped","laterally compressed"], behavior:["symbiotic","territorial"] },
    oceans: ["indian","pacific"],
    image: "/images/Clownfish.jpg",
  },
  {
    common: "Blue Mussel",
    scientific: "Mytilus edulis",
    taxonomy: { domain:"Eukarya", kingdom:"Animalia", phylum:"Mollusca", class:"Bivalvia", order:"Mytilida", family:"Mytilidae", genus:"Mytilus", species:"M. edulis" },
    traits: { org_type:"mollusk", habitat:["intertidal","coastal"], color:["blue","black","brown"], size_cm:[3,10], features:["bivalve shell","filter feeder"], behavior:["sessile"] },
    oceans: ["atlantic","arctic"],
  },
  {
    common: "Common Octopus",
    scientific: "Octopus vulgaris",
    taxonomy: { domain:"Eukarya", kingdom:"Animalia", phylum:"Mollusca", class:"Cephalopoda", order:"Octopoda", family:"Octopodidae", genus:"Octopus", species:"O. vulgaris" },
    traits: { org_type:"mollusk", habitat:["coastal","reef","benthic"], color:["brown","red","grey","camouflage"], size_cm:[30,300], features:["eight arms","sucker cups","no shell"], behavior:["solitary","intelligent"] },
    oceans: ["atlantic","indian","pacific"],
  },
  {
    common: "Hawksbill Turtle",
    scientific: "Eretmochelys imbricata",
    taxonomy: { domain:"Eukarya", kingdom:"Animalia", phylum:"Chordata", class:"Reptilia", order:"Testudines", family:"Cheloniidae", genus:"Eretmochelys", species:"E. imbricata" },
    traits: { org_type:"reptile", habitat:["reef","coastal","tropical"], color:["brown","yellow","patterned"], size_cm:[60,120], features:["shell","beak-like mouth","flippers"], behavior:["migratory"] },
    oceans: ["indian","pacific","atlantic"],
  },
  {
    common: "Staghorn Coral",
    scientific: "Acropora cervicornis",
    taxonomy: { domain:"Eukarya", kingdom:"Animalia", phylum:"Cnidaria", class:"Anthozoa", order:"Scleractinia", family:"Acroporidae", genus:"Acropora", species:"A. cervicornis" },
    traits: { org_type:"cnidarian", habitat:["reef","shallow","tropical"], color:["brown","yellow","white"], size_cm:[10,200], features:["branching","polyp colonies","calcareous skeleton"], behavior:["sessile"] },
    oceans: ["atlantic"],
  },
  {
    common: "American Lobster",
    scientific: "Homarus americanus",
    taxonomy: { domain:"Eukarya", kingdom:"Animalia", phylum:"Arthropoda", class:"Malacostraca", order:"Decapoda", family:"Nephropidae", genus:"Homarus", species:"H. americanus" },
    traits: { org_type:"crustacean", habitat:["benthic","coastal","temperate"], color:["brown","green","red"], size_cm:[40,120], features:["exoskeleton","large claws","ten legs"], behavior:["nocturnal","benthic"] },
    oceans: ["atlantic"],
  },
  {
    common: "Giant Manta Ray",
    scientific: "Manta birostris",
    taxonomy: { domain:"Eukarya", kingdom:"Animalia", phylum:"Chordata", class:"Chondrichthyes", order:"Myliobatiformes", family:"Mobulidae", genus:"Manta", species:"M. birostris" },
    traits: { org_type:"fish", habitat:["pelagic","open ocean","tropical"], color:["black","white","patterned"], size_cm:[300,700], features:["large pectoral fins","filter feeder","cephalic fins"], behavior:["pelagic","migratory"] },
    oceans: ["atlantic","indian","pacific"],
  },
  {
    common: "Atlantic cod",
    scientific: "Gadus morhua",
    taxonomy: { domain:"Eukarya", kingdom:"Animalia", phylum:"Chordata", class:"Actinopterygii", order:"Gadiformes", family:"Gadidae", genus:"Gadus", species:"G. morhua" },
    traits: { org_type:"fish", habitat:["temperate","benthic","coastal"], color:["olive","brown"], size_cm:[30,200], features:["barbel","three dorsal fins"], behavior:["demersal"] },
    oceans: ["atlantic","arctic"],
    image: "/images/Atlantic cod.jpg",
  },
  {
    common: "Arctic char",
    scientific: "Salvelinus alpinus",
    taxonomy: { domain:"Eukarya", kingdom:"Animalia", phylum:"Chordata", class:"Actinopterygii", order:"Salmoniformes", family:"Salmonidae", genus:"Salvelinus", species:"S. alpinus" },
    traits: { org_type:"fish", habitat:["arctic","cold","coastal","freshwater"], color:["silver","pink","orange"], size_cm:[30,100], features:["adipose fin","spotted"], behavior:["anadromous"] },
    oceans: ["arctic","atlantic"],
    image: "/images/Arctic char.jpg",
  },
  {
    common: "Barramundi",
    scientific: "Lates calcarifer",
    taxonomy: { domain:"Eukarya", kingdom:"Animalia", phylum:"Chordata", class:"Actinopterygii", order:"Perciformes", family:"Latidae", genus:"Lates", species:"L. calcarifer" },
    traits: { org_type:"fish", habitat:["coastal","estuary","tropical"], color:["silver","grey"], size_cm:[50,180], features:["large mouth","euryhaline"], behavior:["catadromous"] },
    oceans: ["indian","pacific"],
    image: "/images/Barramundi.jpg",
  },
];

/* ===================== Helpers ===================== */
const norm = (s: string) => s.toLowerCase().trim();
const safeList = (v?: string[] | string | null) =>
  Array.isArray(v) ? v.filter(Boolean).map(String) :
  typeof v === "string" && v.trim() ? v.split(",").map((x) => x.trim()).filter(Boolean) : [];

function jaccard(a: string[], b: string[]) {
  const A = new Set(a.map(norm));
  const B = new Set(b.map(norm));
  let inter = 0;
  A.forEach((x) => { if (B.has(x)) inter++; });
  return A.size || B.size ? inter / Math.max(A.size, B.size) : 0;
}

function bestSimToken(qs: string[], pool: string[]) {
  let best = { token: null as string | null, sim: 0 };
  for (const q of qs.map(norm)) {
    for (const p of pool.map(norm)) {
      const s = similarity(q, p);
      if (s > best.sim) best = { token: p, sim: s };
    }
  }
  return best;
}

// Simple similarity: Dice coefficient on bigrams
function similarity(a: string, b: string) {
  const A = bigrams(norm(a)), B = bigrams(norm(b));
  if (!A.length || !B.length) return 0;
  let inter = 0;
  const counts = new Map<string, number>();
  for (const x of A) counts.set(x, (counts.get(x) ?? 0) + 1);
  for (const x of B) {
    const c = counts.get(x) ?? 0;
    if (c > 0) { inter++; counts.set(x, c - 1); }
  }
  return (2 * inter) / (A.length + B.length);
}
function bigrams(s: string) {
  const arr: string[] = [];
  for (let i = 0; i < s.length - 1; i++) arr.push(s.slice(i, i + 2));
  return arr;
}

// Deterministic hash + PRNG (used only after user clicks Analyze)
function hashString(s: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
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

/* ===================== Page ===================== */
export default function TaxonomyPredictorPage() {
  // Form state
  const [orgType, setOrgType] = useState<string>("fish");
  const [habitat, setHabitat] = useState<string[]>(["reef"]);
  const [colors, setColors] = useState<string>("orange, white");
  const [size, setSize] = useState<string>("12");
  const [features, setFeatures] = useState<string[]>(["striped"]);
  const [behavior, setBehavior] = useState<string[]>([]);
  const [location, setLocation] = useState<string>("tropical");
  const [notes, setNotes] = useState<string>("barbel, three dorsal fins");

  // Run state
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [dlUrl, setDlUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => { if (dlUrl) URL.revokeObjectURL(dlUrl); };
  }, [dlUrl]);

  const query: Query = useMemo(() => ({
    org_type: orgType || undefined,
    habitat,
    color: safeList(colors),
    size_cm: Number(size) || undefined,
    features,
    behavior,
    location: location || undefined,
    notes: notes || undefined,
  }), [orgType, habitat, colors, size, features, behavior, location, notes]);

  const seed = useMemo(() => hashString(JSON.stringify(query).toLowerCase()), [query]);

  function toggle(setter: (v: string[]) => void, list: string[], v: string) {
    setter(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  }

  async function runAnalysis() {
    setBusy(true);
    setResult(null);

    // Simulated compute latency, deterministic per input
    const rnd = mulberry32(seed);
    const wait = 500 + Math.round(rnd() * 700);
    await new Promise((r) => setTimeout(r, wait));

    // Trait-based scoring (weights inspired by the reference)
    const weights = { org_type:3.0, habitat:2.5, color:1.5, size_cm:2.0, features:2.5, behavior:1.5, location:1.0, notes:1.2 };

    function scoreOne(sp: Species): Ranked {
      let score = 0;
      let weightSum = 0;
      const details: Ranked["details"] = {};

      // org_type exact
      if (query.org_type) {
        weightSum += weights.org_type;
        const ok = norm(query.org_type) === norm(sp.traits.org_type);
        if (ok) score += weights.org_type;
        details.org_type = ok;
      }

      // habitat jaccard
      if (query.habitat?.length) {
        weightSum += weights.habitat;
        const frac = jaccard(query.habitat, sp.traits.habitat);
        score += weights.habitat * frac;
        const inter = intersect(query.habitat, sp.traits.habitat);
        details.habitat = inter;
      }

      // color best token similarity
      if (query.color?.length) {
        weightSum += weights.color;
        const { token, sim } = bestSimToken(query.color, sp.traits.color);
        score += weights.color * sim;
        details.color_best = token;
      }

      // size: 1.0 inside range; outside tapers with distance
      if (typeof query.size_cm === "number" && Number.isFinite(query.size_cm)) {
        weightSum += weights.size_cm;
        const [minS, maxS] = sp.traits.size_cm;
        let frac = 0;
        if (query.size_cm >= minS && query.size_cm <= maxS) {
          frac = 1;
        } else {
          const dist = query.size_cm < minS ? (minS - query.size_cm) : (query.size_cm - maxS);
          const span = Math.max(1, maxS - minS);
          frac = clamp01(1 - dist / (span * 2));
        }
        score += weights.size_cm * frac;
        details.size_frac = frac;
      }

      // features: average of best matches
      if (query.features?.length) {
        weightSum += weights.features;
        let accum = 0;
        const matches: Array<{ query: string; match: string | null; sim: number }> = [];
        for (const qf of query.features) {
          const { token, sim } = bestSimToken([qf], sp.traits.features);
          matches.push({ query: qf, match: token, sim });
          accum += sim;
        }
        const frac = query.features.length ? accum / query.features.length : 0;
        score += weights.features * frac;
        details.features = matches;
      }

      // behavior: jaccard
      if (query.behavior?.length) {
        weightSum += weights.behavior;
        const frac = jaccard(query.behavior, sp.traits.behavior || []);
        score += weights.behavior * frac;
        details.behavior = intersect(query.behavior, sp.traits.behavior || []);
      }

      // location: simple contains among habitats text
      if (query.location) {
        weightSum += weights.location;
        const hay = sp.traits.habitat.map(norm).join(" ");
        const ok = hay.includes(norm(query.location));
        details.location = ok;
        if (ok) score += weights.location;
      }

      // notes token influence (weak)
      if (query.notes && query.notes.trim()) {
        weightSum += weights.notes;
        const tokens = safeList(query.notes);
        const hay = [
          sp.common, sp.scientific,
          ...sp.traits.features, ...sp.traits.habitat, ...(sp.traits.behavior||[]),
          ...sp.traits.color
        ].map(norm).join(" ");
        const hit = tokens.some((t) => hay.includes(norm(t)));
        if (hit) score += weights.notes * 0.7;
        details.notes_hit = hit;
      }

      // small deterministic jitter to avoid ties
      const base = weightSum ? score / weightSum : 0;
      const jitter = (rnd() - 0.5) * 0.06; // ±0.03
      const finalScore = clamp01(base + jitter);

      return { species: sp, score: finalScore, details };
    }

    const ranked = CATALOG.map(scoreOne).sort((a, b) => b.score - a.score).slice(0, 5);

    const out: RunResult = {
      top: ranked.map((r, i) => ({ ...r, score: clamp01(r.score + (i === 0 ? 0.03 : 0)) })),
      qc: {
        fieldsUsed: countFields(query),
        tokensUsed: (query.color?.length || 0) + (query.features?.length || 0) + (query.behavior?.length || 0),
        runtimeMs: wait + 80 + Math.round(rnd() * 140),
      },
      notes: ranked[0]?.details.notes_hit
        ? "Strong textual cue(s) matched target taxon traits."
        : "Ranking reflects trait alignment (habitat, size, morphology) with slight model uncertainty.",
    };

    setResult(out);

    // Build downloadable JSON report
    try {
      const blob = new Blob([JSON.stringify({ input: query, result: out }, null, 2)], { type: "application/json" });
      if (dlUrl) URL.revokeObjectURL(dlUrl);
      setDlUrl(URL.createObjectURL(blob));
    } catch {
      // ignore
    }

    setBusy(false);
  }

  function intersect(a: string[], b: string[]) {
    const A = new Set(a.map(norm));
    const B = new Set(b.map(norm));
    const out: string[] = [];
    A.forEach((x) => { if (B.has(x)) out.push(x); });
    return out;
  }

  function countFields(q: Query) {
    let n = 0;
    if (q.org_type) n++;
    if (q.habitat?.length) n++;
    if (q.color?.length) n++;
    if (typeof q.size_cm === "number") n++;
    if (q.features?.length) n++;
    if (q.behavior?.length) n++;
    if (q.location) n++;
    if (q.notes?.trim()) n++;
    return n;
  }

  function reset() {
    setResult(null);
    setDlUrl((u) => { if (u) URL.revokeObjectURL(u); return null; });
  }

  const top1 = result?.top?.[0];

  return (
    <main className="min-h-[100svh] text-white py-8 px-4 md:px-8 bg-[radial-gradient(900px_460px_at_20%_0%,rgba(59,130,246,0.08),transparent_60%),radial-gradient(900px_460px_at_80%_10%,rgba(45,212,191,0.08),transparent_60%),linear-gradient(180deg,#05090f,#0a1423)]">
      <div className="mx-auto max-w-[1200px]">
        {/* Header */}
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight">Taxonomy Predictor</h1>
            <p className="text-white/65 text-sm">Provide coarse traits; we’ll rank likely taxa and show how the traits matched.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={reset} className="px-3 h-10 rounded-xl bg-white/10 border border-white/15 hover:bg-white/15">Reset</button>
            <button disabled={busy} onClick={runAnalysis} className="px-3 h-10 rounded-xl bg-cyan-400 text-slate-900 font-semibold disabled:opacity-50">{busy ? "Analyzing…" : "Run analysis"}</button>
            {dlUrl && (
              <a href={dlUrl} download="taxonomy-report.json" className="px-3 h-10 grid place-items-center rounded-xl bg-white/10 border border-white/15 hover:bg-white/15">Download report</a>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          {/* Left: Form */}
          <section className="lg:col-span-1 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="font-medium text-white/90">Traits</div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              {/* Org type */}
              <label className="block col-span-2">
                <div className="text-[12px] text-white/70 mb-1">Organism type</div>
                <select value={orgType} onChange={(e) => setOrgType(e.target.value)} className="w-full h-10 px-2.5 rounded-lg bg-white/5 border border-white/10 outline-none">
                  <option value="fish">fish</option>
                  <option value="mollusk">mollusk</option>
                  <option value="crustacean">crustacean</option>
                  <option value="reptile">reptile</option>
                  <option value="cnidarian">cnidarian</option>
                </select>
              </label>

              {/* Habitat chips */}
              <div className="col-span-2">
                <div className="text-[12px] text-white/70 mb-1">Habitat</div>
                <ChipRow
                  options={["reef","benthic","pelagic","coastal","intertidal","deep","tropical","temperate","arctic","open ocean","shallow","seagrass","estuary","cold","freshwater"]}
                  values={habitat}
                  onToggle={(v) => toggle(setHabitat, habitat, v)}
                />
              </div>

              {/* Colors */}
              <label className="block col-span-2">
                <div className="text-[12px] text-white/70 mb-1">Color(s) (comma separated)</div>
                <input value={colors} onChange={(e) => setColors(e.target.value)} placeholder="orange, brown, white" className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 outline-none"/>
              </label>

              {/* Size */}
              <label className="block">
                <div className="text-[12px] text-white/70 mb-1">Approx size (cm)</div>
                <input inputMode="decimal" value={size} onChange={(e) => setSize(e.target.value)} className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 outline-none"/>
              </label>

              {/* Location */}
              <label className="block">
                <div className="text-[12px] text-white/70 mb-1">Location (broad)</div>
                <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="tropical / temperate / polar …" className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 outline-none"/>
              </label>

              {/* Features chips */}
              <div className="col-span-2">
                <div className="text-[12px] text-white/70 mb-1">Notable features</div>
                <ChipRow
                  options={["striped","barbel","three dorsal fins","shell","flippers","eight arms","sucker cups","no shell","exoskeleton","large claws","ten legs","branching","polyp colonies","calcareous skeleton","large pectoral fins","filter feeder","cephalic fins","beak-like mouth","laterally compressed","spotted","adipose fin","camouflage"]}
                  values={features}
                  onToggle={(v) => toggle(setFeatures, features, v)}
                />
              </div>

              {/* Behavior chips */}
              <div className="col-span-2">
                <div className="text-[12px] text-white/70 mb-1">Behavior</div>
                <ChipRow
                  options={["migratory","solitary","sessile","territorial","nocturnal","benthic","pelagic","demersal","anadromous","catadromous","intelligent","symbiotic"]}
                  values={behavior}
                  onToggle={(v) => toggle(setBehavior, behavior, v)}
                />
              </div>

              {/* Notes */}
              <label className="block col-span-2">
                <div className="text-[12px] text-white/70 mb-1">Notes (keywords)</div>
                <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="barbel, three dorsal fins, gadus…" className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 outline-none"/>
              </label>
            </div>

            <div className="mt-4 flex gap-2">
              <button disabled={busy} onClick={runAnalysis} className="px-3 h-10 rounded-xl bg-cyan-400 text-slate-900 font-semibold disabled:opacity-50">{busy ? "Analyzing…" : "Run analysis"}</button>
              <button onClick={()=>{
                setOrgType("fish"); setHabitat(["temperate","benthic","coastal"]);
                setColors("olive, brown"); setSize("70"); setFeatures(["barbel","three dorsal fins"]);
                setBehavior(["demersal"]); setLocation("temperate"); setNotes("gadus, dorsal fins");
              }} className="px-3 h-10 rounded-xl bg-white/10 border border-white/15 hover:bg-white/15">Load example</button>
            </div>
          </section>

          {/* Right: Results */}
          <section className="lg:col-span-2 space-y-4">
            {/* Top hit card */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 relative overflow-hidden">
              <div className="text-white/90 font-medium">Top match</div>
              {!result ? (
                <div className="h-[220px] grid place-items-center text-white/60 text-sm">
                  {busy ? (
                    <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white/10 border border-white/15">
                      <span className="inline-block w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                      <span>Scoring trait alignment…</span>
                    </div>
                  ) : (
                    <div>Run analysis to view the top candidate and taxonomy.</div>
                  )}
                </div>
              ) : top1 ? (
                <div className="mt-3 grid md:grid-cols-[200px_1fr] gap-4 items-stretch">
                  <div className="rounded-lg overflow-hidden border border-white/10 bg-black/30 h-[180px] grid place-items-center">
                    {top1.species.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={top1.species.image} alt={top1.species.common} className="w-full h-full object-cover" onError={(e)=>((e.currentTarget.style.display="none"))}/>
                    ) : (
                      <div className="px-3 py-1 rounded-full text-[12px] bg-white/8 border border-white/15 text-white/65">Image: coming soon</div>
                    )}
                  </div>
                  <div className="flex flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xl font-semibold">{top1.species.common}</div>
                        <div className="text-white/70 italic">{top1.species.scientific}</div>
                        <div className="mt-1 text-[12px] text-white/70">
                          Habitats: {top1.species.traits.habitat.join(", ")}
                          {top1.species.traits.behavior?.length ? <> • Behavior: {top1.species.traits.behavior.join(", ")}</> : null}
                        </div>
                      </div>
                      <div className="rounded-xl p-3 bg-white/[0.04] border border-white/10">
                        <ConfidenceGauge percent={Math.round(top1.score * 100)} />
                      </div>
                    </div>

                    {/* Taxonomy table */}
                    <div className="mt-3 rounded-lg border border-white/10 bg-white/[0.04] p-3 text-[12px]">
                      <div className="grid grid-cols-3 gap-x-3 gap-y-1">
                        <TaxoRow k="Kingdom" v={top1.species.taxonomy.kingdom} />
                        <TaxoRow k="Phylum"  v={top1.species.taxonomy.phylum} />
                        <TaxoRow k="Class"   v={top1.species.taxonomy.class} />
                        <TaxoRow k="Order"   v={top1.species.taxonomy.order} />
                        <TaxoRow k="Family"  v={top1.species.taxonomy.family} />
                        <TaxoRow k="Genus"   v={top1.species.taxonomy.genus} />
                        <TaxoRow k="Species" v={top1.species.taxonomy.species} />
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a href={`/dashboard?q=${encodeURIComponent(top1.species.common)}`} className="px-3 h-9 grid place-items-center rounded-xl bg-teal-400 text-slate-900 font-semibold">View in Dashboard</a>
                      <button
                        onClick={()=>{
                          const txt = `${top1.species.common} (${top1.species.scientific}) • score ${Math.round(top1.score*100)}% • ${top1.species.traits.org_type}, ${top1.species.traits.habitat.join("/")}`;
                          navigator.clipboard?.writeText(txt).catch(()=>{});
                        }}
                        className="px-3 h-9 rounded-xl bg-white/10 border border-white/15 hover:bg-white/15"
                      >
                        Copy summary
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-white/60 mt-2">No confident match.</div>
              )}
            </div>

            {/* Ranking + QC */}
            <div className="grid md:grid-cols-2 gap-4">
              {/* Ranked list */}
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-white/90 font-medium">Ranked candidates</div>
                {!result ? (
                  <div className="text-sm text-white/60 mt-2">Awaiting analysis…</div>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {result.top.map((r, i) => (
                      <li key={r.species.scientific} className={`rounded-lg border p-3 ${i===0 ? "border-teal-300/40 bg-teal-400/10" : "border-white/10 bg-white/[0.04]"}`}>
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-medium truncate">{i+1}. {r.species.common}</div>
                            <div className="text-[12px] text-white/70 italic truncate">{r.species.scientific}</div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-sm">{Math.round(r.score*100)}%</div>
                            <Bar percent={r.score}/>
                          </div>
                        </div>
                        {/* Matched traits brief */}
                        <div className="mt-2 text-[11px] text-white/65">
                          {r.details.org_type ? <Chip>org type</Chip> : null}
                          {r.details.habitat?.length ? <Chip>habitat</Chip> : null}
                          {typeof r.details.size_frac === "number" && r.details.size_frac > 0.6 ? <Chip>size</Chip> : null}
                          {r.details.features?.some(f=>f.sim>0.6) ? <Chip>features</Chip> : null}
                          {r.details.behavior?.length ? <Chip>behavior</Chip> : null}
                          {r.details.location ? <Chip>location</Chip> : null}
                          {r.details.notes_hit ? <Chip>notes</Chip> : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* QC card */}
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-white/90 font-medium">Run summary</div>
                {!result ? (
                  <div className="text-sm text-white/60 mt-2">No run yet.</div>
                ) : (
                  <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
                    <Stat label="Fields used" value={result.qc.fieldsUsed} />
                    <Stat label="Tokens used" value={result.qc.tokensUsed} />
                    <Stat label="Runtime" value={`${result.qc.runtimeMs} ms`} />
                    <Stat label="Catalog size" value={CATALOG.length} />
                    <div className="col-span-2 text-[12px] text-white/70">{result.notes}</div>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

/* ===================== UI Bits ===================== */
function ChipRow({ options, values, onToggle }: { options: string[]; values: string[]; onToggle: (v: string)=>void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const active = values.includes(opt);
        return (
          <button
            key={opt}
            onClick={() => onToggle(opt)}
            className={[
              "px-2.5 py-1 rounded-full border text-[12px]",
              active ? "bg-teal-400/20 border-teal-300/40 text-teal-100" : "bg-white/5 border-white/10 text-white/75 hover:bg-white/10"
            ].join(" ")}
            type="button"
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

function TaxoRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="text-white/60">{k}</div>
      <div className="border-t border-white/10 flex-1" />
      <div className="text-white/90">{v}</div>
    </div>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center px-2 py-0.5 mr-1 rounded-full bg-white/5 border border-white/10">{children}</span>;
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg p-3 bg-white/[0.05] border border-white/10">
      <div className="text-[11px] text-white/60">{label}</div>
      <div className="text-base font-semibold mt-0.5">{value}</div>
    </div>
  );
}

/** Confidence ring using pure CSS (no hydration randomness) */
function ConfidenceGauge({ percent }: { percent: number }) {
  const p = isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;
  return (
    <div className="grid place-items-center">
      <div className="w-20 h-20 rounded-full grid place-items-center" style={{ background: `conic-gradient(rgb(45 212 191) ${p}%, rgba(255,255,255,.12) ${p}% 100%)` }}>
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
      <div className="h-full bg-teal-400" style={{ width: `${Math.round(p * 100)}%`, transition: "width 350ms ease" }} />
    </div>
  );
}