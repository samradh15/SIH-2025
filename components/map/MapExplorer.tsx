"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type SpeciesLite = { id: string; commonName: string; scientificName: string };

export default function MapExplorer({
  oceanId,
  q,
  allSpecies,
  selectedId,
  fromISO,
  toISO,
  layer,
}: {
  oceanId: string;
  q?: string;
  allSpecies: SpeciesLite[];
  selectedId?: string;
  fromISO: string;
  toISO: string;
  layer: "occ" | "heat" | "sst" | "chla" | "sal";
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const pathname = usePathname();

  const updateParam = (key: string, value?: string) => {
    const p = new URLSearchParams(sp?.toString());
    if (value == null || value === "") p.delete(key);
    else p.set(key, value);
    // always persist ocean + species
    p.set("ocean", oceanId);
    if (selectedId) p.set("speciesId", selectedId);
    if (q) p.set("q", q);
    router.replace(`${pathname}?${p.toString()}`);
  };

  const LayerChip = ({ id, label }: { id: typeof layer; label: string }) => {
    const active = layer === id;
    const p = new URLSearchParams(sp?.toString());
    p.set("layer", id);
    p.set("ocean", oceanId);
    if (selectedId) p.set("speciesId", selectedId);
    if (q) p.set("q", q);
    return (
      <Link
        href={`${pathname}?${p.toString()}`}
        className={[
          "px-2.5 py-1 rounded-full text-[12px] border transition",
          active
            ? "bg-white/10 border-white/20 text-white"
            : "bg-white/5 border-white/10 text-white/70 hover:text-white",
        ].join(" ")}
      >
        {label}
      </Link>
    );
  };

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      {/* Title & species pills */}
      <div>
        <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight leading-tight">
          Map Explorer
        </h1>
        <p className="text-white/60 text-sm mt-1">
          Ocean: <span className="text-white/85">{oceanId.toUpperCase()}</span>
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {allSpecies.map((s) => {
            const active = s.id === selectedId;
            const p = new URLSearchParams(sp?.toString());
            p.set("ocean", oceanId);
            p.set("speciesId", s.id);
            if (q) p.set("q", q);
            return (
              <Link
                key={s.id}
                href={`${pathname}?${p.toString()}`}
                className={[
                  "px-3 py-1.5 rounded-full text-sm border transition",
                  active
                    ? "bg-white/10 border-white/20 text-white"
                    : "bg-white/5 border-white/10 text-white/70 hover:text-white",
                ].join(" ")}
              >
                {s.commonName}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Tools: layers + date range */}
      <div className="flex flex-col gap-3 md:items-end">
        <div className="flex gap-1.5">
          <LayerChip id="occ" label="Occurrences" />
          <LayerChip id="heat" label="Heat" />
          <LayerChip id="sst" label="SST" />
          <LayerChip id="chla" label="Chl-a" />
          <LayerChip id="sal" label="Salinity" />
        </div>

        <div className="flex gap-2 text-[13px]">
          <label className="flex items-center gap-2">
            <span className="text-white/70">From</span>
            <input
              type="date"
              defaultValue={fromISO}
              onChange={(e) => updateParam("from", e.target.value)}
              className="rounded-md bg-white/10 text-white border border-white/15 px-2 py-1 outline-none"
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-white/70">To</span>
            <input
              type="date"
              defaultValue={toISO}
              onChange={(e) => updateParam("to", e.target.value)}
              className="rounded-md bg-white/10 text-white border border-white/15 px-2 py-1 outline-none"
            />
          </label>
        </div>
      </div>
    </div>
  );
}