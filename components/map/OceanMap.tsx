"use client";

import React, { useEffect, useMemo, useRef } from "react";

type LatLng = { lat: number; lng: number };

function equirect(lat: number, lng: number, w: number, h: number) {
  // center(0,0), pad edges a bit
  const x = ((lng + 180) / 360) * w;
  const y = ((90 - lat) / 180) * h;
  return [x, y] as const;
}

export default function OceanMap({
  occurrences,
  className,
  width = 1000,
  height = 480,
}: {
  occurrences: LatLng[];
  className?: string;
  width?: number;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const pts = useMemo(() => occurrences ?? [], [occurrences]);

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;

    // Handle high-DPI
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cvs.width = Math.floor(width * dpr);
    cvs.height = Math.floor(height * dpr);
    cvs.style.width = `${width}px`;
    cvs.style.height = `${height}px`;

    const ctx = cvs.getContext("2d");
    if (!ctx) return;
    ctx.resetTransform();
    ctx.scale(dpr, dpr);

    // Background gradient (deep ocean)
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, "#061225");
    g.addColorStop(0.55, "#081a33");
    g.addColorStop(1, "#05101f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    // Subtle grid
    ctx.globalAlpha = 0.15;
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    const stepX = Math.round(width / 18);
    const stepY = Math.round(height / 8);
    for (let x = stepX; x < width; x += stepX) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
      ctx.stroke();
    }
    for (let y = stepY; y < height; y += stepY) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Occurrence points with soft glow
    for (const p of pts) {
      const [x, y] = equirect(p.lat, p.lng, width, height);
      ctx.beginPath();
      ctx.fillStyle = "rgba(14,165,233,0.95)"; // cyan-500
      ctx.shadowBlur = 12;
      ctx.shadowColor = "rgba(56,189,248,0.6)"; // sky-400 glow
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Legend
    ctx.shadowBlur = 0;
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = "12px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto";
    ctx.fillText("Occurrences (mock)", 12, height - 12);
  }, [pts, width, height]);

  return (
    <div className={className}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="block"
        aria-label="Ocean occurrence map"
      />
    </div>
  );
}