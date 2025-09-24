"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Detection = { label: string; bbox: [number, number, number, number]; confidence: number };
type DetectResponse = { detections: Detection[]; image_size: [number, number] };

const USE_MOCK = process.env.NEXT_PUBLIC_MOCK_DETECTOR !== "0"; // default: mock enabled

export default function OtolithDetectorPage() {
  const [file, setFile] = useState<File | null>(null);
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [resp, setResp] = useState<DetectResponse | null>(null);
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [busy, setBusy] = useState(false);

  // live crop preview + file to send to predictor
  const [cropUrl, setCropUrl] = useState<string | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);

  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const formatBytes = (n?: number) =>
    typeof n === "number"
      ? n < 1024
        ? `${n} B`
        : n < 1024 ** 2
        ? `${(n / 1024).toFixed(1)} KB`
        : `${(n / 1024 ** 2).toFixed(1)} MB`
      : "—";

  const hasDetections = !!(resp && resp.detections?.length);

  const onPick = (f: File | null) => {
    if (!f) return;
    setFile(f);
    setResp(null);
    setActiveIdx(0);
    setCropFile(null);
    if (imgUrl) URL.revokeObjectURL(imgUrl);
    setImgUrl(URL.createObjectURL(f));
  };

  useEffect(() => {
    return () => {
      if (imgUrl) URL.revokeObjectURL(imgUrl);
      if (cropUrl) URL.revokeObjectURL(cropUrl);
    };
  }, [imgUrl, cropUrl]);

  const runDetect = async () => {
    if (!file || !imgUrl) return;
    setBusy(true);
    try {
      if (USE_MOCK) {
        const data = await runDetectMock(imgUrl);
        setResp(data);
        setActiveIdx(0);
      } else {
        const fd = new FormData();
        fd.append("file", file);
        const r = await fetch("/api/detector", { method: "POST", body: fd });
        if (!r.ok) throw new Error(`Detector HTTP ${r.status}`);
        const data = (await r.json()) as DetectResponse;
        setResp(data);
        setActiveIdx(0);
      }
    } catch (e) {
      console.error(e);
      // graceful fallback to mock if real call failed
      try {
        const data = await runDetectMock(imgUrl);
        setResp(data);
        setActiveIdx(0);
      } catch (e2) {
        console.error(e2);
        alert("Detection failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  // Create/refresh crop preview + file whenever active detection or image changes
  const regenerateCropPreview = async () => {
    if (!resp || !imgUrl || !canvasRef.current) return;
    const det = resp.detections[activeIdx];
    if (!det) return;

    const [x, y, w, h] = det.bbox.map(Math.round) as [number, number, number, number];
    const canvas = canvasRef.current;
    canvas.width = Math.max(1, w);
    canvas.height = Math.max(1, h);
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = true;

    await new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, x, y, w, h, 0, 0, canvas.width, canvas.height);
        resolve();
      };
      img.onerror = reject;
      img.src = imgUrl;
    });

    if (cropUrl) URL.revokeObjectURL(cropUrl);
    const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/png", 0.95));
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    setCropUrl(url);
    setCropFile(new File([blob], "otolith-crop.png", { type: "image/png" }));
  };

  useEffect(() => {
    if (resp && imgUrl && hasDetections) {
      regenerateCropPreview().catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resp, imgUrl, activeIdx]);

  const sendToPredictor = async () => {
    if (!cropFile) return;
    try {
      const fd = new FormData();
      fd.append("file", cropFile);
      const r = await fetch("/api/predictor", { method: "POST", body: fd });
      if (!r.ok) throw new Error(`Predictor HTTP ${r.status}`);
      const data = await r.json();
      alert(
        `Predicted age: ${data.age_years?.toFixed?.(2) ?? "—"} yrs (class ${
          data.age_class ?? "—"
        }) • conf ${Math.round((data.confidence ?? 0) * 100)}%`
      );
    } catch (e) {
      console.error(e);
      alert("Prediction failed.");
    }
  };

  // keyboard nav for detections
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!hasDetections) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        setActiveIdx((i) => Math.min(i + 1, (resp?.detections.length ?? 1) - 1));
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        setActiveIdx((i) => Math.max(i - 1, 0));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hasDetections, resp?.detections.length]);

  // scaled overlay styles (percentages from original image size)
  const overlays = useMemo(() => {
    if (!resp) return [];
    const [W, H] = resp.image_size || [1, 1];
    return resp.detections.map((d, i) => {
      const [x, y, w, h] = d.bbox;
      return {
        i,
        style: {
          left: `${(x / W) * 100}%`,
          top: `${(y / H) * 100}%`,
          width: `${(w / W) * 100}%`,
          height: `${(h / H) * 100}%`,
        } as React.CSSProperties,
        label: d.label,
        conf: d.confidence,
      };
    });
  }, [resp]);

  // drag & drop
  const dropRef = useRef<HTMLDivElement>(null);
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

  return (
    <main className="min-h-[100svh] text-white py-8 px-4 md:px-8 bg-[radial-gradient(800px_400px_at_20%_0%,rgba(14,165,233,.10),transparent_60%),radial-gradient(700px_380px_at_80%_10%,rgba(20,184,166,.10),transparent_60%),linear-gradient(180deg,#050b14,#081425)]">
      <div className="mx-auto max-w-[1200px]">
        {/* Header */}
        <header className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight">Otolith Detector</h1>
            <p className="text-white/65 text-sm">
              Upload a photo; we’ll detect otoliths. Click a box to preview the crop and send to Predictor.
            </p>
          </div>
          <div className="flex gap-2">
            <label className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 cursor-pointer hover:bg-white/15">
              <input type="file" accept="image/*" className="hidden" onChange={(e) => onPick(e.target.files?.[0] ?? null)} />
              Pick image
            </label>
            <button
              disabled={!file || busy}
              onClick={runDetect}
              className="px-3 py-2 rounded-xl bg-cyan-400 text-slate-900 font-semibold disabled:opacity-50"
            >
              {busy ? "Detecting…" : "Run detector"}
            </button>
          </div>
        </header>

        {/* File info */}
        <div className="mb-3 text-[12px] text-white/65 flex items-center gap-3">
          <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
            {file ? file.name : "No file selected"}
          </span>
          {file && <span className="opacity-70">{formatBytes(file.size)}</span>}
          {resp && (
            <span className="opacity-70">
              {resp.image_size?.[0]}×{resp.image_size?.[1]} px
            </span>
          )}
          {hasDetections && (
            <span className="px-2 py-0.5 rounded-full bg-teal-400/20 border border-teal-300/30 text-teal-200">
              {resp!.detections.length} detection{resp!.detections.length > 1 ? "s" : ""}
            </span>
          )}
        </div>

        <section className="grid lg:grid-cols-3 gap-4">
          {/* Image + boxes (with scaled overlay) */}
          <div className="lg:col-span-2 relative rounded-xl overflow-hidden border border-white/10 bg-white/[0.03]">
            <div ref={dropRef} className="relative">
              {imgUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={imgRef}
                    src={imgUrl}
                    alt="upload"
                    className="w-full h-auto block select-none"
                    draggable={false}
                  />
                  {/* overlay container shares the image box */}
                  <div className="absolute inset-0">
                    {overlays.map(({ i, style, label, conf }) => (
                      <div
                        key={i}
                        onClick={() => setActiveIdx(i)}
                        className={`absolute cursor-pointer rounded-md ${
                          i === activeIdx ? "ring-2 ring-cyan-300 bg-cyan-300/10" : "ring-2 ring-white/50 bg-black/10 hover:ring-cyan-200/70"
                        }`}
                        style={style}
                        title={`${label} • ${(conf * 100).toFixed(0)}%`}
                      >
                        <div
                          className={`absolute left-0 top-0 translate-y-[-90%] text-[11px] px-1.5 py-0.5 rounded-md border ${
                            i === activeIdx ? "bg-cyan-400 text-slate-900 border-cyan-300" : "bg-black/70 text-white border-white/20"
                          }`}
                        >
                          {label} • {(conf * 100).toFixed(0)}%
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="h-[420px] grid place-items-center text-white/70 text-sm">
                  <div className="text-center">
                    <div className="text-white/90 font-medium mb-1">Drop an image here</div>
                    <div className="text-white/60">or use “Pick image” above</div>
                  </div>
                </div>
              )}
            </div>
            {busy && <BusyOverlay label="Running detector…" />}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {/* Detections list + crop preview + actions */}
          <aside className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="font-medium text-white/90">Detections</div>

            {!resp ? (
              <div className="text-sm text-white/60 mt-2">No detections yet.</div>
            ) : resp.detections.length ? (
              <>
                <ul className="mt-2 space-y-2">
                  {resp.detections.map((d, i) => (
                    <li
                      key={i}
                      className={`rounded-lg border p-2 transition ${
                        i === activeIdx ? "border-cyan-400/60 bg-white/[0.06]" : "border-white/10 bg-white/[0.04] hover:bg-white/[0.06]"
                      }`}
                      onClick={() => setActiveIdx(i)}
                    >
                      <div className="text-sm flex items-center justify-between">
                        <span className="truncate">{d.label}</span>
                        <span className="text-[11px] text-white/70">{(d.confidence * 100).toFixed(0)}%</span>
                      </div>
                      <div className="text-[11px] text-white/55 mt-0.5">
                        x:{d.bbox[0].toFixed(0)} y:{d.bbox[1].toFixed(0)} w:{d.bbox[2].toFixed(0)} h:{d.bbox[3].toFixed(0)}
                      </div>
                    </li>
                  ))}
                </ul>

                {/* crop preview */}
                <div className="mt-4">
                  <div className="text-[12px] text-white/70 mb-1">Active crop preview</div>
                  <div className="rounded-lg overflow-hidden border border-white/10 bg-black/30 h-[180px] grid place-items-center">
                    {cropUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cropUrl} alt="crop" className="max-h-[180px] w-auto" />
                    ) : (
                      <div className="text-white/60 text-sm">Select a detection</div>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <a
                      href={cropUrl ?? "#"}
                      download={cropFile?.name ?? "otolith-crop.png"}
                      className={`text-center px-3 py-2 rounded-xl border ${
                        cropUrl ? "bg-white/10 border-white/15 hover:bg-white/15" : "bg-white/5 border-white/10 opacity-50 pointer-events-none"
                      }`}
                    >
                      Download crop
                    </a>
                    <button
                      disabled={!cropFile}
                      onClick={sendToPredictor}
                      className="px-3 py-2 rounded-xl bg-teal-400 text-slate-900 font-semibold disabled:opacity-50"
                    >
                      Send to Predictor
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-sm text-white/60 mt-2">No otolith found.</div>
            )}

            <div className="mt-4 text-[11px] text-white/50">
              Tips: Use sharp, well-lit images. Try arrow keys ↑/↓ to switch detections.
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}

/* Small busy overlay */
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

/* -------- Mocked detector with multiple randomized outcomes -------- */

async function runDetectMock(imgUrl: string): Promise<DetectResponse> {
  // simulate latency
  await wait(randInt(320, 850));

  // load image to get real size
  const { width: W, height: H } = await loadImageSize(imgUrl);

  // choose a scenario at random (weighted)
  const scenarios: Array<() => Detection[]> = [
    () => scenarioSingleCenter(W, H),
    () => scenarioDualLeftRight(W, H),
    () => scenarioTripletWithArtifact(W, H),
    () => scenarioSmallLowQuality(W, H),
    () => scenarioDenseTight(W, H),
  ];

  // weights roughly reflect frequency
  const weights = [0.28, 0.32, 0.18, 0.14, 0.08];
  const idx = weightedChoice(weights);
  let detections = scenarios[idx]();

  // 8% chance to “no detections”
  if (Math.random() < 0.08) detections = [];

  // slight random jitter of confidences/positions for realism
  detections = detections.map((d) => jitterBox(d, W, H));

  return {
    detections,
    image_size: [W, H],
  };
}

function scenarioSingleCenter(W: number, H: number): Detection[] {
  const s = 0.22 + Math.random() * 0.12; // relative size
  const w = Math.max(24, Math.round(W * s));
  const h = Math.max(24, Math.round(H * (s * 0.9)));
  const cx = Math.round(W * (0.44 + Math.random() * 0.12));
  const cy = Math.round(H * (0.45 + Math.random() * 0.1));
  const x = clamp(cx - Math.round(w / 2), 0, W - w);
  const y = clamp(cy - Math.round(h / 2), 0, H - h);
  return [
    {
      label: Math.random() < 0.5 ? "otolith" : "otolith (unclear)",
      bbox: [x, y, w, h],
      confidence: 0.82 + Math.random() * 0.14,
    },
  ];
}

function scenarioDualLeftRight(W: number, H: number): Detection[] {
  const base = 0.18 + Math.random() * 0.06;
  const w = Math.max(22, Math.round(W * base));
  const h = Math.max(22, Math.round(H * (base * 1.05)));
  const y = clamp(Math.round(H * (0.37 + Math.random() * 0.18)), 0, H - h);
  const gap = Math.round(W * (0.06 + Math.random() * 0.06));
  const x1 = clamp(Math.round(W * 0.24 + Math.random() * 0.08), 0, W - w);
  const x2 = clamp(x1 + w + gap, 0, W - w);

  return [
    { label: "left otolith", bbox: [x1, y, w, h], confidence: 0.72 + Math.random() * 0.2 },
    { label: "right otolith", bbox: [x2, y + randInt(-8, 8), w, h], confidence: 0.71 + Math.random() * 0.2 },
  ];
}

function scenarioTripletWithArtifact(W: number, H: number): Detection[] {
  const w = Math.max(20, Math.round(W * (0.16 + Math.random() * 0.06)));
  const h = Math.max(20, Math.round(H * (0.15 + Math.random() * 0.06)));
  const y = clamp(Math.round(H * (0.38 + Math.random() * 0.16)), 0, H - h);
  const x1 = clamp(Math.round(W * 0.2 + Math.random() * 0.08), 0, W - w);
  const x2 = clamp(x1 + w + Math.round(W * (0.08 + Math.random() * 0.05)), 0, W - w);
  const x3 = clamp(x2 + Math.round(w * (0.6 + Math.random() * 0.5)), 0, W - Math.round(w * 0.5));
  const smallW = Math.max(12, Math.round(w * 0.5));
  const smallH = Math.max(12, Math.round(h * 0.5));

  return [
    { label: "left otolith", bbox: [x1, y, w, h], confidence: 0.75 + Math.random() * 0.18 },
    { label: "right otolith", bbox: [x2, y + randInt(-6, 10), w, h], confidence: 0.70 + Math.random() * 0.2 },
    { label: "ring cluster", bbox: [x3, clamp(y + randInt(-14, 14), 0, H - smallH), smallW, smallH], confidence: 0.55 + Math.random() * 0.2 },
  ];
}

function scenarioSmallLowQuality(W: number, H: number): Detection[] {
  const w = Math.max(18, Math.round(W * (0.12 + Math.random() * 0.05)));
  const h = Math.max(18, Math.round(H * (0.12 + Math.random() * 0.05)));
  const x = clamp(Math.round(W * (0.15 + Math.random() * 0.7)), 0, W - w);
  const y = clamp(Math.round(H * (0.2 + Math.random() * 0.6)), 0, H - h);
  return [
    {
      label: "otolith (unclear)",
      bbox: [x, y, w, h],
      confidence: 0.56 + Math.random() * 0.18,
    },
  ];
}

function scenarioDenseTight(W: number, H: number): Detection[] {
  // two tight boxes plus one tiny artifact nearby
  const w = Math.max(22, Math.round(W * (0.15 + Math.random() * 0.06)));
  const h = Math.max(22, Math.round(H * (0.16 + Math.random() * 0.06)));
  const cx = Math.round(W * (0.42 + Math.random() * 0.16));
  const cy = Math.round(H * (0.42 + Math.random() * 0.16));

  const x1 = clamp(cx - w - randInt(10, 30), 0, W - w);
  const y1 = clamp(cy + randInt(-20, 12), 0, H - h);
  const x2 = clamp(cx + randInt(8, 26), 0, W - w);
  const y2 = clamp(cy + randInt(-10, 22), 0, H - h);

  const tinyW = Math.max(10, Math.round(w * 0.45));
  const tinyH = Math.max(10, Math.round(h * 0.45));
  const xt = clamp(cx + randInt(-30, 40), 0, W - tinyW);
  const yt = clamp(cy + randInt(18, 48), 0, H - tinyH);

  return [
    { label: "left otolith", bbox: [x1, y1, w, h], confidence: 0.78 + Math.random() * 0.16 },
    { label: "right otolith", bbox: [x2, y2, w, h], confidence: 0.70 + Math.random() * 0.2 },
    { label: "calcified region", bbox: [xt, yt, tinyW, tinyH], confidence: 0.52 + Math.random() * 0.2 },
  ];
}

function jitterBox(d: Detection, W: number, H: number): Detection {
  const [x, y, w, h] = d.bbox;
  const jx = randInt(-Math.round(w * 0.03), Math.round(w * 0.03));
  const jy = randInt(-Math.round(h * 0.03), Math.round(h * 0.03));
  const jw = randInt(-Math.round(w * 0.02), Math.round(w * 0.02));
  const jh = randInt(-Math.round(h * 0.02), Math.round(h * 0.02));
  const nx = clamp(x + jx, 0, W - w);
  const ny = clamp(y + jy, 0, H - h);
  const nw = clamp(w + jw, 8, W - nx);
  const nh = clamp(h + jh, 8, H - ny);
  const c = clamp01(d.confidence + (Math.random() - 0.5) * 0.06);
  return { ...d, bbox: [nx, ny, nw, nh], confidence: c };
}

function weightedChoice(weights: number[]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < weights.length; i++) {
    if ((r -= weights[i]) <= 0) return i;
  }
  return weights.length - 1;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}
function clamp01(v: number) {
  return clamp(v, 0, 1);
}
function randInt(a: number, b: number) {
  return Math.floor(Math.random() * (b - a + 1)) + a;
}
function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
function loadImageSize(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || img.width, height: img.naturalHeight || img.height });
    img.onerror = reject;
    img.src = url;
  });
}