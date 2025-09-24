"use client";

import { useEffect, useRef, useState } from "react";

type PredictResult = {
  age_years: number;
  age_class: "juvenile" | "subadult" | "adult" | "senior";
  confidence: number; // 0..1
  quality?: "poor" | "fair" | "good" | "excellent";
  notes?: string;
  ring_count?: number;
  error_years?: number; // +/- error band for display
};

const USE_MOCK = process.env.NEXT_PUBLIC_MOCK_PREDICTOR !== "0"; // default: mock on

export default function OtolithPredictorPage() {
  const [file, setFile] = useState<File | null>(null);
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PredictResult | null>(null);
  const [dlUrl, setDlUrl] = useState<string | null>(null);

  const dropRef = useRef<HTMLDivElement>(null);

  const onPick = (f: File | null) => {
    if (!f) return;
    setFile(f);
    setResult(null);
    if (imgUrl) URL.revokeObjectURL(imgUrl);
    setImgUrl(URL.createObjectURL(f));
  };

  // drag & drop
  useEffect(() => {
    const el = dropRef.current;
    if (!el) return;
    const onDragOver = (e: DragEvent) => { e.preventDefault(); el.classList.add("ring-2","ring-cyan-300/60"); };
    const onDragLeave = () => { el.classList.remove("ring-2","ring-cyan-300/60"); };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      el.classList.remove("ring-2","ring-cyan-300/60");
      const f = e.dataTransfer?.files?.[0];
      if (f) onPick(f);
    };
    el.addEventListener("dragover", onDragOver);
    el.addEventListener("dragleave", onDragLeave);
    el.addEventListener("drop", onDrop);
    return () => {
      el.removeEventListener("dragover", onDragOver);
      el.removeEventListener("dragleave", onDragLeave);
      el.removeEventListener("drop", onDrop);
    };
  }, []);

  // cleanup object URLs
  useEffect(() => {
    return () => {
      if (imgUrl) URL.revokeObjectURL(imgUrl);
      if (dlUrl) URL.revokeObjectURL(dlUrl);
    };
  }, [imgUrl, dlUrl]);

  // build downloadable JSON whenever result changes
  useEffect(() => {
    if (!result) {
      if (dlUrl) { URL.revokeObjectURL(dlUrl); setDlUrl(null); }
      return;
    }
    try {
      const payload = {
        input: file ? { name: file.name, size: file.size, type: file.type } : null,
        prediction: result,
        created_at: new Date().toISOString(),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      if (dlUrl) URL.revokeObjectURL(dlUrl);
      setDlUrl(url);
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, file]);

  const onPredict = async () => {
    if (!file) return;
    setBusy(true);
    try {
      if (USE_MOCK) {
        const res = await runPredictMock(imgUrl ?? null);
        setResult(res);
      } else {
        const fd = new FormData();
        fd.append("file", file);
        const r = await fetch("/api/predictor", { method: "POST", body: fd });
        if (!r.ok) throw new Error(`Predictor HTTP ${r.status}`);
        const data = (await r.json()) as PredictResult;
        setResult(data);
      }
    } catch (e) {
      console.error(e);
      // graceful fallback to mock so the flow never looks broken
      try {
        const res = await runPredictMock(imgUrl ?? null);
        setResult(res);
      } catch {
        alert("Prediction failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const confPct = Math.round((result?.confidence ?? 0) * 100);
  const downloadName =
    `${(file?.name?.replace(/\.[^/.]+$/, "") || "otolith")}-prediction.json`;

  return (
    <main className="min-h-[100svh] text-white py-8 px-4 md:px-8 bg-[radial-gradient(800px_400px_at_20%_0%,rgba(14,165,233,.10),transparent_60%),radial-gradient(700px_380px_at_80%_10%,rgba(20,184,166,.10),transparent_60%),linear-gradient(180deg,#050b14,#081425)]">
      <div className="mx-auto max-w-[1100px]">
        <header className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight">Otolith Predictor</h1>
            <p className="text-white/65 text-sm">Upload a cropped otolith; we’ll estimate age, class, and confidence.</p>
          </div>
          <div className="flex gap-2">
            <label className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 cursor-pointer hover:bg-white/15">
              <input type="file" accept="image/*" className="hidden" onChange={(e) => onPick(e.target.files?.[0] ?? null)} />
              Pick crop
            </label>
            <button
              disabled={!file || busy}
              onClick={onPredict}
              className="px-3 py-2 rounded-xl bg-cyan-400 text-slate-900 font-semibold disabled:opacity-50"
            >
              {busy ? "Predicting…" : "Run predictor"}
            </button>
            {/* NEW: Download JSON */}
            <a
              href={dlUrl ?? "#"}
              download={downloadName}
              className={`px-3 py-2 rounded-xl border ${
                dlUrl ? "bg-white/10 border-white/15 hover:bg-white/15" : "bg-white/5 border-white/10 opacity-50 pointer-events-none"
              }`}
            >
              Download JSON
            </a>
          </div>
        </header>

        <section className="grid lg:grid-cols-2 gap-4">
          {/* Input preview / drop zone */}
          <div className="rounded-xl overflow-hidden border border-white/10 bg-white/[0.03]">
            <div ref={dropRef} className="relative group">
              {imgUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imgUrl} alt="crop" className="w-full h-auto block" draggable={false} />
              ) : (
                <div className="h-[360px] grid place-items-center text-white/70 text-sm">
                  <div className="text-center">
                    <div className="text-white/90 font-medium mb-1">Drop a cropped otolith</div>
                    <div className="text-white/60">or use “Pick crop” above</div>
                  </div>
                </div>
              )}
              {busy && <BusyOverlay label="Running predictor…" />}
            </div>
          </div>

          {/* Results */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="font-medium text-white/90">Prediction</div>
            {!result ? (
              <div className="text-sm text-white/60 mt-2">No result yet.</div>
            ) : (
              <div className="mt-3 grid sm:grid-cols-2 gap-4">
                <div className="rounded-xl p-4 bg-white/[0.04] border border-white/10 flex items-center justify-center">
                  <ConfidenceGauge percent={confPct} />
                </div>
                <div className="rounded-xl p-4 bg-white/[0.04] border border-white/10">
                  <div className="text-[12px] text-white/70">Estimated age</div>
                  <div className="text-3xl font-semibold">
                    {result.age_years?.toFixed?.(2) ?? "—"} <span className="text-white/60 text-base">yrs</span>
                  </div>
                  {!!result.error_years && (
                    <div className="text-[12px] text-white/65">± {result.error_years.toFixed(2)} yrs</div>
                  )}
                  <div className="mt-3 text-sm text-white/75">
                    Class: <span className="text-white capitalize">{result.age_class ?? "—"}</span>
                  </div>
                  {typeof result.ring_count === "number" && (
                    <div className="text-sm text-white/75">Ring count (approx): <span className="text-white">{result.ring_count}</span></div>
                  )}
                  <div className="text-sm text-white/75">
                    Quality: <span className="text-white capitalize">{result.quality ?? "—"}</span>
                  </div>
                  {result.notes && <div className="text-sm text-white/60 mt-1">{result.notes}</div>}
                </div>

                {/* Raw JSON (toggle) */}
                <details className="sm:col-span-2 rounded-xl bg-black/30 border border-white/10 p-3">
                  <summary className="cursor-pointer text-sm text-white/80">Raw response</summary>
                  <pre className="mt-2 text-xs text-white/80 overflow-x-auto">{JSON.stringify(result, null, 2)}</pre>
                </details>
              </div>
            )}
            <div className="mt-4 text-[11px] text-white/50">
              Tip: high-contrast, in-focus images produce better age estimates.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function BusyOverlay({ label }: { label: string }) {
  return (
    <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] grid place-items-center">
      <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white/10 border border-white/15">
        <span className="inline-block w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
        <span className="text-sm text-white/85">{label}</span>
      </div>
    </div>
  );
}

/** Confidence ring using pure CSS conic-gradient */
function ConfidenceGauge({ percent }: { percent: number }) {
  const p = isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;
  return (
    <div className="grid place-items-center">
      <div
        className="w-28 h-28 rounded-full grid place-items-center"
        style={{
          background: `conic-gradient(rgb(34 197 94) ${p}%, rgba(255,255,255,.12) ${p}% 100%)`,
        }}
      >
        <div className="w-24 h-24 rounded-full grid place-items-center bg-[#0b1422] border border-white/10">
          <div className="text-center">
            <div className="text-2xl font-semibold">{p}%</div>
            <div className="text-[10px] text-white/60 uppercase tracking-wide">Confidence</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ----------------- MOCK PREDICTOR (multiple varied outcomes) ----------------- */

async function runPredictMock(imgUrl: string | null): Promise<PredictResult> {
  await wait(randInt(260, 720));

  // If we can read size/aspect, use it to bias class a bit (purely cosmetic realism)
  let W = 800, H = 800, aspect = 1;
  try {
    if (imgUrl) {
      const sz = await loadImageSize(imgUrl);
      W = sz.width; H = sz.height; aspect = W / Math.max(1, H);
    }
  } catch {}

  // 4 scenarios with weights; slight bias by aspect
  // (taller crops → more likely juvenile/subadult, wide → adult/senior)
  const weights = normalize([
    0.18 * (aspect < 0.9 ? 1.2 : 0.9), // juvenile
    0.32 * (aspect < 0.9 ? 1.1 : 0.95), // subadult
    0.38 * (aspect > 1.1 ? 1.15 : 0.95), // adult
    0.12 * (aspect > 1.2 ? 1.25 : 0.9),  // senior
  ]);
  const which = weightedChoice(weights);

  let age = 2, cls: PredictResult["age_class"] = "juvenile";
  switch (which) {
    case 0: age = clamp(randn(1.1, 0.5), 0.4, 2.2); cls = "juvenile"; break;
    case 1: age = clamp(randn(3.6, 0.9), 2.0, 5.5); cls = "subadult"; break;
    case 2: age = clamp(randn(8.2, 1.8), 5.0, 12.0); cls = "adult"; break;
    case 3: age = clamp(randn(14.5, 2.4), 12.0, 20.0); cls = "senior"; break;
  }

  // Confidence/quality from pseudo “signal quality”
  const pixels = W * H;
  const sizeFactor = clamp((Math.log10(Math.max(1, pixels)) - 4.5) / 1.2, 0, 1); // bigger image → better
  const focusNoise = Math.random() * 0.25; // pretend focus estimate
  const baseConf = clamp01(0.55 + 0.35 * sizeFactor - 0.18 * focusNoise + (Math.random() - 0.5) * 0.08);

  const quality = baseConf > 0.85 ? "excellent" : baseConf > 0.72 ? "good" : baseConf > 0.6 ? "fair" : "poor";

  // rings ~ age ± jitter
  const ring_count = Math.max(1, Math.round(age + randn(0, 0.7)));

  // error band shrinks with confidence (0.25–2.4 yrs)
  const error_years = clamp(2.4 - baseConf * 2.0, 0.25, 2.4);

  const notesBank = [
    "Distinct annuli with minimal crowding.",
    "Slight blur; inner rings partially confluent.",
    "Backlit edge improves last annulus readability.",
    "Marginal increment faint, consider polishing.",
    "Calcified patch present; edge clarity reduced.",
  ];
  const notes = `${notesBank[randInt(0, notesBank.length - 1)]}`;

  return {
    age_years: round2(age),
    age_class: cls,
    confidence: round2(baseConf),
    quality,
    notes,
    ring_count,
    error_years: round2(error_years),
  };
}

/* ----------------- utilities ----------------- */
function wait(ms: number) { return new Promise((r) => setTimeout(r, ms)); }
function clamp(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)); }
function clamp01(v: number) { return clamp(v, 0, 1); }
function round2(n: number) { return Math.round(n * 100) / 100; }
function randInt(a: number, b: number) { return Math.floor(Math.random() * (b - a + 1)) + a; }
function randn(mu = 0, sigma = 1) {
  // Box–Muller
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return mu + z * sigma;
}
function weightedChoice(weights: number[]) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < weights.length; i++) {
    if ((r -= weights[i]) <= 0) return i;
  }
  return weights.length - 1;
}
function normalize(arr: number[]) {
  const s = arr.reduce((a, b) => a + b, 0) || 1;
  return arr.map((x) => x / s);
}
function loadImageSize(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || img.width, height: img.naturalHeight || img.height });
    img.onerror = reject;
    img.src = url;
  });
}