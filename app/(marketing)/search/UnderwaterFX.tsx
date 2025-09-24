"use client";

import React, { useMemo } from "react";

export default function UnderwaterFX() {
  // Bubbles — negative delays so animation is already in progress on mount
  const bubbles = useMemo(
    () =>
      Array.from({ length: 34 }).map((_, i) => {
        const dur = 18 + Math.random() * 12; // 18–30s
        const negDelay = -(Math.random() * dur);
        return {
          key: `b-${i}`,
          left: `${Math.random() * 100}%`,
          size: 6 + Math.round(Math.random() * 10), // 6–16px
          delay: `${negDelay.toFixed(2)}s`,
          dur: `${dur.toFixed(2)}s`,
          drift: `${(Math.random() * 18 - 9).toFixed(1)}px`,
        };
      }),
    []
  );

  // Schools (all LEFT → RIGHT). Two schools are rotated 180° to satisfy the ask.
  const fish = useMemo(
    () =>
      [
        { top: "46%", scale: 1.05, dur: 26, delay: -5.2, opacity: 0.065, rotate180: true },
        { top: "60%", scale: 0.92, dur: 30, delay: -8.6, opacity: 0.055, rotate180: true }, // rotated
        { top: "74%", scale: 1.18, dur: 32, delay: -12.4, opacity: 0.05, rotate180: true }, // rotated
      ] as const,
    []
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Base water & gentle surface bloom */}
      <div className="absolute inset-0 bg-[radial-gradient(1100px_680px_at_50%_-6%,#9fe7ff22_0%,transparent_60%),linear-gradient(180deg,#0b2a3f_0%,#071f30_50%,#041826_100%)]" />

      {/* Subtle vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(130%_95%_at_50%_10%,transparent_0%,transparent_56%,#00000085_100%)]" />

      {/* God rays — top only, soft + non-rotational */}
      <div className="rays3 absolute top-0 left-0 right-0 h-[42%] mix-blend-screen opacity-50" />

      {/* Caustics near surface (fade downward) */}
      <svg
        className="absolute top-0 left-0 right-0 h-[55%]"
        width="100%"
        height="100%"
        viewBox="0 0 100 55"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <filter id="u-caustics-3">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="11" />
            <feDisplacementMap in="SourceGraphic" scale="3" />
            <feGaussianBlur stdDeviation="0.35" />
          </filter>
          <linearGradient id="u-c-grad-3" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.00" />
          </linearGradient>
          <linearGradient id="mask-fade3" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#000" />
            <stop offset="80%" stopColor="transparent" />
          </linearGradient>
          <mask id="fade-down3">
            <rect x="0" y="0" width="100" height="55" fill="url(#mask-fade3)" />
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100"
          height="55"
          filter="url(#u-caustics-3)"
          fill="url(#u-c-grad-3)"
          opacity="0.14"
          mask="url(#fade-down3)"
        >
          <animate attributeName="x" values="0; -1; 0" dur="28s" repeatCount="indefinite" />
          <animate attributeName="y" values="0; 0.8; -0.3; 0" dur="28s" repeatCount="indefinite" />
        </rect>
      </svg>

      {/* Bubbles (already “mid-rise” thanks to negative delays) */}
      {bubbles.map((b) => (
        <span
          key={b.key}
          className="bubble absolute bottom-[-6%] rounded-full"
          style={
            {
              left: b.left,
              width: b.size,
              height: b.size,
              animationDuration: `${b.dur}, ${(parseFloat(b.dur) * 0.6).toFixed(2)}s`,
              animationDelay: `${b.delay}, ${b.delay}`,
              ["--drift" as any]: b.drift,
            } as React.CSSProperties
          }
        />
      ))}

      {/* Fish — LEFT→RIGHT. rotate180 renders the same icon upside-down but keeps flow. */}
      {fish.map((f, i) => (
        <FishRight
          key={`f-${i}`}
          top={f.top}
          scale={f.scale}
          dur={f.dur}
          delay={f.delay}
          opacity={f.opacity}
          rotate180={f.rotate180}
        />
      ))}

      {/* Parallax seabed: reef silhouettes + swaying kelp + fog */}
      <Seabed />

      {/* CSS */}
      <style jsx global>{`
        /* Rays v3: radial fan from top, masked, subtle breathing */
        .rays3 {
          background:
            radial-gradient(80% 60% at 50% -10%, rgba(255,255,255,0.18), transparent 60%) top/100% 100% no-repeat,
            conic-gradient(
              from -8deg at 50% 0%,
              rgba(255,255,255,0.10) 0deg,
              rgba(255,255,255,0.00) 10deg,
              rgba(255,255,255,0.10) 20deg,
              rgba(255,255,255,0.00) 30deg,
              rgba(255,255,255,0.10) 40deg,
              rgba(255,255,255,0.00) 50deg,
              rgba(255,255,255,0.10) 60deg,
              rgba(255,255,255,0.00) 70deg
            );
          filter: blur(1.2px);
          mask-image: linear-gradient(180deg, #000 0%, #000 35%, transparent 100%);
          -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 35%, transparent 100%);
          animation: rays3-breathe 22s ease-in-out infinite;
        }
        @keyframes rays3-breathe {
          0%   { transform: translate3d(0,0,0); opacity: .5; }
          55%  { transform: translate3d(0,-2%,0); opacity: .4; }
          100% { transform: translate3d(0,0,0); opacity: .5; }
        }

        /* Bubbles: realistic translucency + rim */
        .bubble {
          background:
            radial-gradient(circle at 32% 32%, rgba(255,255,255,0.85) 0 12%, rgba(255,255,255,0.16) 26%, rgba(255,255,255,0.06) 42%, transparent 70%),
            radial-gradient(circle at 70% 70%, rgba(255,255,255,0.08), transparent 60%);
          border: 1px solid rgba(255,255,255,0.22);
          box-shadow:
            inset 0 0 6px rgba(255,255,255,0.55),
            0 0 8px rgba(0,140,255,0.10);
          mix-blend-mode: screen;
          animation-name: bubble-rise, bubble-drift;
          animation-timing-function: linear, ease-in-out;
          animation-iteration-count: infinite, infinite;
          will-change: transform, translate, opacity;
        }
        @keyframes bubble-rise {
          0%   { transform: translate3d(0,0,0); opacity: 0; }
          8%   { opacity: .6; }
          92%  { opacity: .45; }
          100% { transform: translate3d(0,-115vh,0); opacity: 0; }
        }
        @keyframes bubble-drift {
          0%   { translate: 0 0; }
          50%  { translate: var(--drift, 10px) 0; }
          100% { translate: 0 0; }
        }

        /* Fish — LEFT→RIGHT, facing RIGHT; option to rotate 180° */
        .fish-right {
          position: absolute;
          left: -22vw;
          fill: #a8e2ff;
          opacity: var(--o, 0.06);
          filter: drop-shadow(0 0 4px rgba(80,180,255,0.06)) blur(0.8px);
          transform-origin: center;
          transform: translate3d(0,0,0) scaleX(1) scale(var(--s,1));
          animation-name: swim-right, swim-bob, tail-flick;
          animation-iteration-count: infinite, infinite, infinite;
          animation-timing-function: linear, ease-in-out, ease-in-out;
          will-change: transform, opacity;
          mix-blend-mode: screen;
        }
        @keyframes swim-right {
          0%   { transform: translate3d(0,0,0) scaleX(1) scale(var(--s,1)) rotate(var(--rot,0deg)); opacity: 0; }
          8%   { opacity: var(--o, 0.06); }
          94%  { opacity: var(--o, 0.06); }
          100% { transform: translate3d(140vw,0,0) scaleX(1) scale(var(--s,1)) rotate(var(--rot,0deg)); opacity: 0; }
        }
        @keyframes swim-bob {
          0%, 100% { translate: 0 0; }
          50%      { translate: 0 -5px; }
        }
        @keyframes tail-flick {
          0%,100% { rotate: 0deg; }
          25%     { rotate: 0.35deg; }
          75%     { rotate: -0.35deg; }
        }
      `}</style>
    </div>
  );
}

function FishRight({
  top,
  scale,
  dur,
  delay,
  opacity,
  rotate180,
}: {
  top: string;
  scale: number;
  dur: number;
  delay: number;
  opacity: number;
  rotate180?: boolean; // rotates the fish icon 180° but keeps left→right flow
}) {
  const w = Math.round(78 * scale);
  const h = Math.round(36 * scale);
  return (
    <svg
      className="fish-right"
      style={
        {
          top,
          width: w,
          height: h,
          animationDuration: `${dur}s, ${(dur / 3).toFixed(1)}s, ${(dur / 6).toFixed(1)}s`,
          animationDelay: `${delay}s, ${delay}s, ${delay}s`,
          ["--s" as any]: scale,
          ["--o" as any]: opacity,
          ["--rot" as any]: rotate180 ? "180deg" : "0deg",
        } as React.CSSProperties
      }
      viewBox="0 0 78 36"
      aria-hidden="true"
    >
      {/* Slightly more detailed streamlined fish (faces RIGHT) */}
      {/* body */}
      <path d="M12 18c0-7.6 12.5-14 26-14s26 6.4 26 14-12.5 14-26 14S12 25.6 12 18Z" />
      {/* tail */}
      <path d="M64 18l14-8-3 8 3 8-14-8Z" />
      {/* dorsal + pelvic */}
      <path d="M34 10l8-4v6l-8-2Z" />
      <path d="M36 26l7-2-3 5-4-3Z" />
      {/* eye hint */}
      <circle cx="26" cy="16" r="0.9" />
    </svg>
  );
}

/** Parallax seabed with reef silhouettes, swaying kelp and low fog */
function Seabed() {
  return (
    <>
      {/* ground fog (parallax) */}
      <div className="absolute inset-x-0 bottom-0 h-[42%] pointer-events-none">
        <div className="absolute inset-x-0 bottom-0 h-full bg-[linear-gradient(0deg,rgba(5,20,30,0.65)_0%,rgba(5,20,30,0.0)_70%)]" />
        <div className="absolute inset-x-0 bottom-0 h-full bg-[radial-gradient(180%_50%_at_50%_100%,rgba(6,27,39,0.9)_0%,transparent_60%)]" />
      </div>

      {/* reefs + kelp silhouettes */}
      <svg
        className="absolute inset-x-0 bottom-0 h-[36%] w-full"
        viewBox="0 0 1200 400"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ opacity: 0.10, filter: "blur(0.7px)" }}
      >
        <defs>
          <linearGradient id="reef4" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7fd8ff" />
            <stop offset="100%" stopColor="#318fbe" />
          </linearGradient>
        </defs>

        {/* left reef */}
        <path
          d="M0,400 C60,320 120,280 150,240 C190,190 145,172 132,138 C125,118 152,112 175,135 C205,165 222,198 260,190 C300,182 302,224 263,252 C230,276 244,304 276,309 C220,334 150,365 0,400 Z"
          fill="url(#reef4)"
        />
        {/* right reef mirrored */}
        <g transform="translate(1200,0) scale(-1,1)">
          <path
            d="M0,400 C60,320 120,280 150,240 C190,190 145,172 132,138 C125,118 152,112 175,135 C205,165 222,198 260,190 C300,182 302,224 263,252 C230,276 244,304 276,309 C220,334 150,365 0,400 Z"
            fill="url(#reef4)"
          />
        </g>

        {/* seabed ridge */}
        <path d="M0,360 C200,330 420,350 600,340 C820,328 1000,348 1200,330 L1200,400 L0,400 Z" fill="url(#reef4)" opacity="0.6" />
      </svg>

      {/* swaying kelp (separate layer for motion) */}
      <div className="absolute inset-x-0 bottom-0 h-[36%] overflow-hidden">
        <Kelp x="8%"  delay={-3.4} />
        <Kelp x="18%" delay={-8.1} />
        <Kelp x="82%" delay={-4.9} flip />
        <Kelp x="90%" delay={-10.7} flip />
      </div>

      <style jsx global>{`
        .kelp {
          position: absolute;
          bottom: 0;
          height: 100%;
          width: 120px;
          opacity: 0.12;
          filter: blur(0.5px);
          animation: kelp-sway 8.5s ease-in-out infinite;
          transform-origin: bottom center;
          pointer-events: none;
        }
        .kelp.flip { transform: scaleX(-1); }
        @keyframes kelp-sway {
          0%   { transform: rotate(-2deg); }
          50%  { transform: rotate(2.5deg); }
          100% { transform: rotate(-2deg); }
        }
      `}</style>
    </>
  );
}

function Kelp({ x, delay, flip }: { x: string; delay?: number; flip?: boolean }) {
  return (
    <svg
      className={`kelp ${flip ? "flip" : ""}`}
      style={{ left: x, animationDelay: `${delay ?? 0}s` }}
      viewBox="0 0 120 400"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d="M60 400 C56 320, 80 280, 58 220 C40 180, 70 140, 50 100 C35 70, 65 60, 62 30" stroke="#7fd8ff" strokeWidth="10" fill="none" strokeLinecap="round" />
      <path d="M40 380 C36 300, 60 260, 42 210 C24 170, 52 140, 36 100 C24 70, 50 62, 46 28" stroke="#7fd8ff" strokeWidth="8" fill="none" strokeLinecap="round" />
    </svg>
  );
}