"use client";

import { useEffect, useRef } from "react";

/**
 * Fullscreen, high-FPS underwater background:
 * - Procedural caustics (two animated layers)
 * - Volumetric glow
 * - Rising bubbles
 * - Fish schools moving forward (L → R)
 *
 * Everything is drawn on a single canvas for smoothness.
 */
export default function UnderwaterBG({
  className = "",
}: {
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d", { alpha: true })!;
    const DPR = Math.min(window.devicePixelRatio || 1, 2);

    // ---- size handling
    const resize = () => {
      const r = wrap.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(r.width * DPR));
      canvas.height = Math.max(1, Math.floor(r.height * DPR));
    };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    // ---- offscreen caustic tiles (static textures; we animate transforms)
    const TILE = 256;
    const makeTile = (seed: number) => {
      const c = document.createElement("canvas");
      c.width = c.height = TILE;
      const x = c.getContext("2d")!;
      const img = x.createImageData(TILE, TILE);
      // sine-interference caustic look
      for (let j = 0; j < TILE; j++) {
        for (let i = 0; i < TILE; i++) {
          const u = i / TILE;
          const v = j / TILE;
          const k1 = Math.sin((u * 22 + v * 3.5 + seed) * 2.0 * Math.PI);
          const k2 = Math.sin((u * 4.3 + v * 18 + 0.7 * seed) * 2.0 * Math.PI);
          const k3 = Math.sin(((u + v) * 12.0 + 0.37 * seed) * 2.0 * Math.PI);
          // enhance highlights -> sharp caustic lines
          let val = Math.max(0, (k1 + k2 + k3) / 3);
          val = Math.pow(val, 8); // tighten to bright filaments
          const cR = Math.round(50 + 180 * val);
          const cG = Math.round(180 + 60 * val);
          const cB = Math.round(255);
          const idx = (j * TILE + i) * 4;
          img.data[idx + 0] = cR;
          img.data[idx + 1] = cG;
          img.data[idx + 2] = cB;
          img.data[idx + 3] = Math.round(255 * val);
        }
      }
      x.putImageData(img, 0, 0);
      return c;
    };

    const tileA = makeTile(0.0);
    const tileB = makeTile(0.6);

    // ---- particles: bubbles
    type Bubble = { x: number; y: number; r: number; vy: number; drift: number; a: number; };
    const bubbles: Bubble[] = Array.from({ length: 28 }).map((_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 4 + Math.random() * 10,
      vy: 0.02 + Math.random() * 0.05,   // vertical speed (per second, normalized)
      drift: (Math.random() * 0.04 - 0.02), // slight left/right
      a: Math.random() * Math.PI * 2,    // wobble phase
    }));

    // ---- fish (forward L->R), small schools
    type Fish = { x: number; y: number; s: number; speed: number; phase: number; };
    const fishes: Fish[] = [
      { x: -0.2, y: 0.62, s: 1.0, speed: 0.06, phase: 0.0 },
      { x: -0.35, y: 0.52, s: 0.9, speed: 0.05, phase: 0.9 },
      { x: -0.28, y: 0.44, s: 1.1, speed: 0.04, phase: 1.7 },
    ];

    let raf = 0;
    let last = performance.now();

    // ---- drawing helpers
    const drawBackground = () => {
      const w = canvas.width, h = canvas.height;
      // depth gradient
      const g = ctx.createRadialGradient(w * 0.5, h * 0.18, h * 0.05, w * 0.5, h * 0.65, h * 0.9);
      g.addColorStop(0, "#0a3a55");
      g.addColorStop(0.45, "#092d46");
      g.addColorStop(1, "#051b2b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // volumetric glow from surface
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.05, 0, w * 0.5, -h * 0.2, h * 0.9);
      glow.addColorStop(0, "rgba(120,220,255,0.18)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
    };

    const drawCaustics = (t: number) => {
      const w = canvas.width, h = canvas.height;

      // layer A
      ctx.save();
      ctx.globalAlpha = 0.34;
      ctx.globalCompositeOperation = "screen";
      ctx.filter = "blur(8px) saturate(130%)";
      const pA = ctx.createPattern(tileA, "repeat")!;
      (pA as any).setTransform?.(new DOMMatrix()
        .translate((t * 0.06 * w) % TILE, (t * 0.03 * h) % TILE)
        .rotate(18)
        .scale(w / TILE, h / TILE));
      ctx.fillStyle = pA;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      // layer B
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.globalCompositeOperation = "screen";
      ctx.filter = "blur(10px) saturate(140%)";
      const pB = ctx.createPattern(tileB, "repeat")!;
      (pB as any).setTransform?.(new DOMMatrix()
        .translate((t * -0.04 * w) % TILE, (t * 0.05 * h) % TILE)
        .rotate(-12)
        .scale(w / TILE, h / TILE));
      ctx.fillStyle = pB;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    };

    const drawBubbles = (dt: number) => {
      const w = canvas.width, h = canvas.height;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (const b of bubbles) {
        b.y -= b.vy * dt;
        b.x += b.drift * dt + Math.sin(b.a + b.y * 6) * 0.002 * dt;
        if (b.y + b.r / h < -0.02) {
          b.y = 1.05 + Math.random() * 0.2;
          b.x = Math.random();
          b.r = 4 + Math.random() * 10;
        }
        const cx = b.x * w, cy = b.y * h;
        const grd = ctx.createRadialGradient(cx - b.r * 0.3, cy - b.r * 0.3, b.r * 0.1, cx, cy, b.r);
        grd.addColorStop(0, "rgba(255,255,255,0.95)");
        grd.addColorStop(0.4, "rgba(255,255,255,0.55)");
        grd.addColorStop(0.75, "rgba(255,255,255,0.15)");
        grd.addColorStop(1, "rgba(255,255,255,0.0)");
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(cx, cy, b.r * DPR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const drawFish = (t: number, dt: number) => {
      const w = canvas.width, h = canvas.height;

      for (const f of fishes) {
        // move forward (L -> R)
        f.x += f.speed * dt * 0.12;
        if (f.x > 1.2) {
          f.x = -0.2;
          f.y = 0.40 + Math.random() * 0.25;
          f.s = 0.9 + Math.random() * 0.3;
          f.speed = 0.04 + Math.random() * 0.06;
          f.phase = Math.random() * Math.PI * 2;
        }

        const X = f.x * w;
        const Y = f.y * h + Math.sin(t * 0.9 + f.phase) * 6 * DPR;
        const S = 0.85 * f.s * DPR * 1.0;

        // body
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.translate(X, Y);
        ctx.scale(S, S);

        // subtle shadow
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.beginPath();
        ctx.ellipse(0, 6, 18, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // body ellipse
        const body = ctx.createLinearGradient(-18, 0, 18, 0);
        body.addColorStop(0, "#c8f7ff");
        body.addColorStop(1, "#7feeff");
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.ellipse(-4, 0, 18, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // animated tail wag (pivot at 14,0)
        const wag = Math.sin(t * 10 + f.phase) * 0.25;
        ctx.save();
        ctx.translate(14, 0);
        ctx.rotate(wag);
        ctx.fillStyle = "#98ecff";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(18, -8);
        ctx.lineTo(14, 0);
        ctx.lineTo(18, 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // eye
        ctx.fillStyle = "#0b2b3a";
        ctx.beginPath();
        ctx.arc(-12, -0.5, 1.7, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    };

    // ---- main loop
    const loop = (now: number) => {
      const dtMs = Math.min(48, now - last); // clamp step
      const dt = dtMs / 16.6667; // ~ frames
      last = now;

      drawBackground();
      drawCaustics(now * 0.001);
      drawBubbles(dt);
      drawFish(now * 0.001, dt);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={wrapRef} className={`absolute inset-0 -z-10 pointer-events-none ${className}`}>
      <canvas ref={canvasRef} className="w-full h-full" />
    </div>
  );
}