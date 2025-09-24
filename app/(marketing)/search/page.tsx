// app/search/page.tsx
"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import UnderwaterFX from "./UnderwaterFX";

/* ---------- Types ---------- */
type OceanId = "pacific" | "atlantic" | "indian" | "southern" | "arctic";

type Species = {
  id: string;
  oceanId: OceanId;
  commonName: string;
  scientificName: string;
  trophic: string;
  protection: string;
};

/* ---------- Ocean resolver (id or human name both work) ---------- */
const OCEANS: { id: OceanId; label: string; tokens: string[] }[] = [
  { id: "pacific",  label: "Pacific Ocean",  tokens: ["pacific"] },
  { id: "atlantic", label: "Atlantic Ocean", tokens: ["atlantic"] },
  { id: "indian",   label: "Indian Ocean",   tokens: ["indian"] },
  { id: "southern", label: "Southern Ocean", tokens: ["southern", "antarctic"] },
  { id: "arctic",   label: "Arctic Ocean",   tokens: ["arctic"] },
];

function resolveOceanId(input?: string | null): OceanId | undefined {
  if (!input) return undefined;
  const s = input.trim().toLowerCase();
  // exact id
  if ((OCEANS as any).some((o: any) => o.id === s)) return s as OceanId;
  // exact label
  const exact = OCEANS.find((o) => o.label.toLowerCase() === s)?.id;
  if (exact) return exact;
  // token match (first word works too)
  const token = s.split(/\s+/)[0];
  return OCEANS.find((o) => o.tokens.includes(token))?.id;
}

/* ---------- Page ---------- */
export default function SearchPage() {
  const router = useRouter();
  const sp = useSearchParams();

  const [oceanParam, setOceanParam] = useState<string | undefined>();
  const [oceanId, setOceanId] = useState<OceanId | undefined>();
  const [species, setSpecies] = useState<Species[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const blurTimeout = useRef<number | null>(null);

  // read ?ocean=… from URL (can be id or label)
  useEffect(() => {
    const oc = sp.get("ocean") || undefined;
    setOceanParam(oc);
    setQ(oc ? `species in ${oc}` : "");
    setOceanId(resolveOceanId(oc));
  }, [sp]);

  // fetch species for that oceanId (API now expects id; we still guard)
  useEffect(() => {
    if (!oceanId) {
      setSpecies([]);
      return;
    }
    const ac = new AbortController();
    const run = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/species?ocean=${oceanId}`, {
          signal: ac.signal,
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Bad response");
        const data = (await res.json()) as {
          oceanId?: string;
          species?: Species[];
          items?: Species[]; // tolerate older key
        };

        // normalize + hard-filter on oceanId to be safe with the new dataset
        const rows = (data.species ?? data.items ?? []).filter(
          (s) => s && s.oceanId === oceanId
        );
        setSpecies(rows.slice(0, 50)); // cap defensively
      } catch {
        setSpecies([]);
      } finally {
        setLoading(false);
      }
    };
    run();
    return () => ac.abort();
  }, [oceanId]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = q.trim() || (oceanParam ? `species in ${oceanParam}` : "");
    if (!query) return;
    const p = new URLSearchParams();
    if (oceanId) p.set("ocean", oceanId);
    p.set("q", query);
    router.push(`/dashboard?${p.toString()}`);
  };

  const onPick = (s: Species) => {
    const oceanLabel =
      OCEANS.find((o) => o.id === (oceanId ?? s.oceanId))?.label ?? "Ocean";
    const text = `${s.commonName} in ${oceanLabel}`;
    const params = new URLSearchParams();
    params.set("ocean", (oceanId ?? s.oceanId) as OceanId);
    params.set("speciesId", s.id);
    params.set("q", text);
    router.push(`/dashboard?${params.toString()}`);
  };

  const filtered = useMemo(() => {
    if (!species?.length) return [];
    const t = q.toLowerCase().trim();
    if (!t || (oceanParam && t === `species in ${oceanParam}`.toLowerCase())) {
      return species.slice(0, 5);
    }
    const scored = species.map((s) => {
      const cn = s.commonName.toLowerCase();
      const sn = s.scientificName.toLowerCase();
      const words = t.split(/\s+/).filter(Boolean);
      const hits = words.reduce((acc, w) => acc + (cn.includes(w) ? 1 : 0), 0);
      const score = (cn.includes(t) ? 3 : 0) + (sn.includes(t) ? 1 : 0) + hits;
      return { s, score };
    });
    return scored.sort((a, b) => b.score - a.score).map((x) => x.s).slice(0, 5);
  }, [q, species, oceanParam]);

  const oceanLabel =
    (oceanId && OCEANS.find((o) => o.id === oceanId)?.label) || oceanParam || "Choose an ocean";

  return (
    <main className="relative min-h-[100svh] overflow-hidden text-white">
      {/* Underwater background */}
      <UnderwaterFX />

      {/* Header */}
      <header className="relative z-10">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <button onClick={() => router.back()} className="font-semibold tracking-tight">
            ← Back
          </button>
          <div className="text-white/75">{oceanLabel}</div>
        </div>
        <div className="h-[2px] bg-gradient-to-r from-cyan-400/30 via-sky-400/30 to-teal-400/30" />
      </header>

      {/* Content */}
      <section className="relative z-10 grid place-items-center min-h-[70svh] px-4">
        <div className="w-full max-w-3xl text-center">
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]">
            {oceanId ? `Search the ${oceanLabel}` : "Search the Ocean"}
          </h1>
          <p className="mt-3 text-white/80">
            Type a species name — we’ll open the dashboard with the latest data for this ocean.
          </p>

          <form onSubmit={submit} className="mt-8 flex items-center justify-center gap-2 relative">
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onFocus={() => setOpen(true)}
              onBlur={() => {
                blurTimeout.current = window.setTimeout(() => setOpen(false), 120);
              }}
              placeholder={
                oceanId
                  ? `Try: yellowfin in ${oceanLabel}`
                  : "Try: yellowfin in Indian Ocean"
              }
              className="w-full max-w-2xl rounded-xl px-4 py-3 bg-white/10 text-white placeholder-white/65
                         border border-white/15 outline-none focus:ring-2 focus:ring-cyan-300/60
                         focus:border-cyan-300/40 backdrop-blur-[2px]"
              aria-autocomplete="list"
              aria-expanded={open}
            />
            <button
              type="submit"
              className="rounded-xl px-4 py-3 bg-cyan-400 text-slate-900 font-semibold
                         border border-cyan-300/60 hover:brightness-105"
            >
              Search
            </button>

            {/* Suggestions */}
            {open && species.length > 0 && (
              <div
                className="absolute left-0 right-0 top-[calc(100%+8px)] mx-auto max-w-3xl w-full"
                onMouseDown={(e) => {
                  if (blurTimeout.current) {
                    clearTimeout(blurTimeout.current);
                    blurTimeout.current = null;
                  }
                  e.preventDefault();
                }}
              >
                <div className="mx-auto max-w-2xl rounded-xl border border-white/15 bg-black/50 backdrop-blur-md shadow-[0_12px_40px_rgba(0,0,0,0.45)] divide-y divide-white/10 overflow-hidden">
                  {filtered.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onPick(s)}
                      className="w-full text-left px-4 py-3 hover:bg-white/10 transition flex items-center justify-between"
                    >
                      <div>
                        <div className="font-medium">{s.commonName}</div>
                        <div className="text-white/60 text-xs italic">{s.scientificName}</div>
                      </div>
                      <div className="text-[11px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-white/70">
                        {s.trophic}
                      </div>
                    </button>
                  ))}
                  {loading && (
                    <div className="px-4 py-3 text-white/60 text-sm">Loading species…</div>
                  )}
                </div>
              </div>
            )}
          </form>

          {/* Small hint about which dataset is active */}
          {oceanId && (
            <div className="mt-4 text-[12px] text-white/60">
              Showing species available for <span className="text-white/85">{oceanLabel}</span>.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}