"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import OceanLoader from "../../components/ui/OceanLoader";

/** Client-only globe to avoid hydration mismatches */
const InteractiveGlobe = dynamic(
  () => import("../../components/globe/InteractiveGlobe"),
  { ssr: false }
);

/* --- Ocean options --- */
const OCEANS = [
  { id: "pacific",  label: "Pacific Ocean"  },
  { id: "atlantic", label: "Atlantic Ocean" },
  { id: "indian",   label: "Indian Ocean"   },
  { id: "southern", label: "Southern Ocean" },
  { id: "arctic",   label: "Arctic Ocean"   },
] as const;
type OceanId = (typeof OCEANS)[number]["id"];

export default function Landing() {
  const router = useRouter();
  const [loadingOcean, setLoadingOcean] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const toOceanId = useCallback((input: string): OceanId | null => {
    const s = input.trim().toLowerCase();
    const byId = OCEANS.find((o) => o.id === s)?.id ?? null;
    if (byId) return byId as OceanId;
    const byLabel = OCEANS.find((o) => o.label.toLowerCase() === s)?.id ?? null;
    if (byLabel) return byLabel as OceanId;
    const token = s.split(/\s+/)[0];
    const byToken = OCEANS.find((o) => o.label.toLowerCase().startsWith(token))?.id ?? null;
    return (byToken as OceanId | null) ?? null;
  }, []);

  const goToOcean = useCallback(
    (nameOrId: string) => {
      const id = (toOceanId(nameOrId) ?? "indian") as OceanId;
      const display = OCEANS.find((o) => o.id === id)?.label ?? "Indian Ocean";
      setLoadingOcean(display);
      setTimeout(() => router.push(`/search?ocean=${encodeURIComponent(id)}`), 700);
    },
    [router, toOceanId]
  );

  /** header height = top toolbar (64) + search row (56) + bottom border gap */
  const headerOffsetPx = 64 + 56;

  return (
    <main className="min-h-[100svh] bg-black text-white">
      {/* HEADER: row 1 (logo/name + buttons), row 2 (search) */}
      <header className="fixed inset-x-0 top-0 z-30">
        {/* Row 1 */}
        <div
          className="mx-auto max-w-[1400px] h-[64px] px-4
                     flex items-center justify-between
                     bg-[rgba(18,18,18,0.45)] backdrop-blur-md
                     border-b border-white/10
                     shadow-[0_2px_24px_rgba(0,0,0,0.35)]"
        >
          {/* Left: logo + brand */}
          <div className="flex items-center gap-3">
            <LogoBubble />
            <div className="font-semibold tracking-tight text-[15px] leading-none select-none">
              CMLRE Ocean Intelligence
            </div>
          </div>

          {/* Right: action buttons */}
          <div className="flex items-center gap-1.5">
            <ToolbarButton label="Home" onClick={() => router.push("/")} />
            <ToolbarButton label="Otolith Detector" onClick={() => router.push("/otolith-detector")} />
            <ToolbarButton label="Otolith Predictor" onClick={() => router.push("/otolith-predictor")} />
            <ToolbarButton label="E-DNA" onClick={() => router.push("/edna1")} />
            <ToolbarButton label="Taxonomy Predictor" onClick={() => router.push("/taxonomy1")} />
          </div>
        </div>

        {/* Row 2: search */}
        <div className="mx-auto max-w-[1400px] h-[56px] px-4 flex items-center bg-[rgba(18,18,18,0.45)] backdrop-blur-md border-b border-white/10">
          <form
            className="w-full flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!query.trim()) return;
              goToOcean(query);
            }}
          >
            <div className="relative w-full">
              <input
                list="ocean-list"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ocean… (Pacific, Atlantic, Indian, Southern, Arctic)"
                className="w-full h-10 px-3 rounded-xl bg-white/5 border border-white/10
                           outline-none text-[14px] placeholder:text-white/45
                           focus:border-white/20"
              />
              <datalist id="ocean-list">
                {OCEANS.map((o) => (
                  <option key={o.id} value={o.label} />
                ))}
              </datalist>
            </div>
            <button
              type="submit"
              className="h-10 px-3 rounded-xl bg-white/10 border border-white/10 text-[14px]
                         hover:bg-white/15"
            >
              Search
            </button>
          </form>
        </div>
      </header>

      {/* GLOBE */}
      <InteractiveGlobe headerOffsetPx={headerOffsetPx} onSelect={(name: string) => goToOcean(name)} />

      {/* Spotlight vignette */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(950px 950px at 50% 55%, rgba(0,0,0,0), rgba(0,0,0,0.68) 70%)",
        }}
      />

      {/* Bottom-right control dock */}
      <ControlDock />

      {/* Bottom-left info strip */}
      <InfoStrip />

      {/* Loader */}
      {loadingOcean && <OceanLoader message={`Exploring ${loadingOcean}...`} />}
    </main>
  );
}

/* ---------- Components ---------- */

function ToolbarButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="px-3 h-9 rounded-full bg-white/10 border border-white/10 text-[13px]
                 text-white/90 hover:bg-white/15 transition"
    >
      {label}
    </button>
  );
}

/** Pure-SVG circular logo: water waves translate, fish gently bobs in place (no left/right drift). */
function LogoBubble() {
  const size = 45;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-label="CMLRE Logo"
      className="shrink-0"
      style={{ filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.35))" }}
    >
      <defs>
        <radialGradient id="oceanGrad" cx="50%" cy="22%" r="85%">
          <stop offset="0%" stopColor="#45c9ff" />
          <stop offset="55%" stopColor="#0077be" />
          <stop offset="100%" stopColor="#02253f" />
        </radialGradient>
        <clipPath id="circleClip">
          <circle cx="50" cy="50" r="48" />
        </clipPath>
      </defs>

      {/* ring */}
      <circle cx="50" cy="50" r="49" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
      {/* ocean fill */}
      <g clipPath="url(#circleClip)">
        <rect x="0" y="0" width="100" height="100" fill="url(#oceanGrad)" />

        {/* waves */}
        <g opacity="0.9">
          <path
            d="M-200,60 C-160,56 -120,64 -80,60 C-40,56 0,64 40,60 C80,56 120,64 160,60 L160,100 L-200,100 Z"
            fill="#baf0ff"
          >
            <animateTransform attributeName="transform" type="translate" from="0 0" to="200 0" dur="4.2s" repeatCount="indefinite" />
          </path>
        </g>
        <g opacity="0.78">
          <path
            d="M-200,62 C-170,66 -140,58 -110,62 C-80,66 -50,58 -20,62 C10,66 40,58 70,62 L70,100 L-200,100 Z"
            fill="#63dcff"
          >
            <animateTransform attributeName="transform" type="translate" from="0 0" to="220 0" dur="6s" repeatCount="indefinite" />
          </path>
        </g>

        {/* fish (centered, bob only) */}
        <g transform="translate(50,54)">
          <g>
            <animateTransform attributeName="transform" type="translate" values="0,0; 0,-3; 0,0" dur="2.1s" repeatCount="indefinite" />
            {/* tiny fish */}
            <g transform="scale(0.62) translate(-32,-16)">
              <ellipse cx="30" cy="26" rx="16" ry="5" fill="#00131f" opacity="0.22" />
              <ellipse cx="26" cy="16" rx="18" ry="9" fill="#e0fff9" opacity="0.98" stroke="#00425b" strokeOpacity="0.28" />
              <g>
                <animateTransform attributeName="transform" type="rotate" values="4 46 16; -5 46 16; 4 46 16" dur="0.6s" repeatCount="indefinite" />
                <path d="M44 16 L62 8 L58 16 L62 24 Z" fill="#aaf3ff" />
                <path d="M44 16 L62 8 L58 16 L62 24 Z" stroke="#007aa3" strokeOpacity="0.35" fill="none" />
              </g>
              <path d="M24.5 15.5 L33 12 L32.5 20 Z" fill="#c8fbff" opacity="0.9" />
              <circle cx="18.5" cy="15.5" r="1.6" fill="#0b2b3a" />
            </g>
          </g>
        </g>

        {/* subtle inner vignette */}
        <circle cx="50" cy="68" r="60" fill="rgba(0,0,0,0.28)" />
      </g>
    </svg>
  );
}

/** Bottom-right Earth-like control dock */
function ControlDock() {
  const Btn = ({
    label,
    children,
  }: {
    label: string;
    children: React.ReactNode;
  }) => (
    <button
      aria-label={label}
      title={label}
      className="w-10 h-10 grid place-items-center rounded-full
                 bg-white/10 hover:bg-white/15 border border-white/10
                 text-white/85"
      onClick={() => {}}
    >
      {children}
    </button>
  );

  return (
    <div className="fixed right-4 bottom-4 z-20 flex items-center gap-2">
      <Btn label="Street view / person">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
          <circle cx="12" cy="6" r="3" fill="currentColor" />
          <path d="M8 21v-7a4 4 0 018 0v7" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </svg>
      </Btn>
      <Btn label="3D">
        <span className="text-[11px] font-semibold">3D</span>
      </Btn>
      <Btn label="Compass">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M12 5l3 7-7 3 4-10z" fill="currentColor" />
        </svg>
      </Btn>
      <Btn label="Reset view">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 5v3l4-4-4-4v3A9 9 0 103 12" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </svg>
      </Btn>
      <div className="ml-1 flex flex-col gap-2">
        <Btn label="Zoom in">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </Btn>
        <Btn label="Zoom out">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
            <path d="M5 12h14" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </Btn>
      </div>
    </div>
  );
}

/** Bottom-left scale & coordinates */
function InfoStrip() {
  return (
    <div className="fixed left-3 bottom-3 z-20 flex items-end gap-3 text-[11px] text-white/70">
      <div className="flex flex-col items-start">
        <div className="w-40 h-[3px] bg-white/70 rounded-sm" />
        <div className="mt-1">4,000 km</div>
      </div>
      <div className="hidden md:block whitespace-nowrap">
        Camera: 30,000 km • 42°38&apos;58&quot;S 19°22&apos;27&quot;W
      </div>
    </div>
  );
}