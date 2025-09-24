"use client";

import React from "react";

export default function OceanLoader({ message = "Diving in…" }: { message?: string }) {
  return (
    <>
      <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center">
        {/* Bubble (slightly smaller per your ask) */}
        <div
          className="relative rounded-full overflow-hidden shadow-[0_25px_80px_rgba(0,0,0,0.6)] ring-1 ring-white/10"
          style={{ width: 208, height: 208 }}
        >
          {/* Ocean depth + subtle caustics */}
          <div className="absolute inset-0 bg-[radial-gradient(110%_85%_at_50%_22%,#45c9ff_0%,#0077be_55%,#02253f_100%)]" />
          <div className="absolute inset-0 mix-blend-screen opacity-30 animate-caustics pointer-events-none" />

          {/* Waves (pure transform → GPU) */}
          <svg className="wave wave1" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="w1" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#baf0ff" />
                <stop offset="100%" stopColor="#63dcff" />
              </linearGradient>
            </defs>
            <path
              d="M0,120 C150,80 300,160 450,120 C600,80 750,160 900,120 C1050,80 1200,160 1350,120 L1350,200 L0,200 Z"
              fill="url(#w1)"
            />
          </svg>
          <svg className="wave wave2" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="w2" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#89dbff" />
                <stop offset="100%" stopColor="#2fb8ff" />
              </linearGradient>
            </defs>
            <path
              d="M0,120 C180,150 360,90 540,120 C720,150 900,90 1080,120 C1260,150 1440,90 1620,120 L1620,200 L0,200 Z"
              fill="url(#w2)"
            />
          </svg>

          {/* Fish lanes (outer = horizontal glide, inner = bob) */}
          <div className="lane lane1">
            <div className="bob">
              <Fish scale={1.0} />
            </div>
          </div>
          <div className="lane lane2">
            <div className="bob">
              <Fish scale={0.9} />
            </div>
          </div>
          <div className="lane lane3">
            <div className="bob">
              <Fish scale={1.1} />
            </div>
          </div>

          {/* Soft inner vignette */}
          <div className="absolute inset-0 rounded-full shadow-[inset_0_-48px_80px_-40px_rgba(0,0,0,0.55)] pointer-events-none" />
        </div>

        <div className="absolute bottom-10 text-white/90 text-sm md:text-base">
          {message}
        </div>
      </div>

      <style jsx global>{`
        /* --- Performance knobs --- */
        .wave,
        .lane,
        .bob,
        .fish {
          will-change: transform, opacity;
          backface-visibility: hidden;
          transform: translateZ(0);
        }

        /* --- Caustics shimmer --- */
        .animate-caustics {
          background-image:
            repeating-conic-gradient(from 0deg, rgba(255,255,255,.08) 0deg 3deg, transparent 3deg 9deg),
            repeating-linear-gradient(120deg, rgba(255,255,255,.06) 0 8px, transparent 8px 16px);
          background-size: 220% 220%, 200% 200%;
          animation: caust 3.6s linear infinite;
        }
        @keyframes caust {
          0%   { background-position: 0% 0%, 0% 0%; }
          100% { background-position: 220% 100%, 200% 100%; }
        }

        /* --- Waves (translate3d only) --- */
        .wave {
          position: absolute;
          left: -100%;
          width: 220%;
          height: 60%;
          transform: translate3d(0, 0, 0);
          pointer-events: none;
        }
        .wave1 { top: 56%; opacity: 0.92; animation: w1 4.2s linear infinite; }
        .wave2 { top: 58%; opacity: 0.78; animation: w2 6.0s linear infinite; }

        @keyframes w1 { from { transform: translate3d(0, -50%, 0); } to { transform: translate3d(50%, -50%, 0); } }
        @keyframes w2 { from { transform: translate3d(0,   0%, 0); } to { transform: translate3d(60%,   0%, 0); } }

        /* --- Fish glide: left -> right across bubble (no layout, no vw) --- */
        .lane {
          position: absolute;
          left: -28%;
          width: 100%;
          transform: translate3d(0, 0, 0);
          animation: swimLR 7.6s linear infinite;
        }
        .lane1 { top: 60%; animation-duration: 7.2s; animation-delay: -2.1s; }
        .lane2 { top: 53%; animation-duration: 8.2s; animation-delay: -3.0s; }
        .lane3 { top: 46%; animation-duration: 9.0s; animation-delay: -1.4s; }

        /* Pure transform travel for ultra-smooth GPU animation */
        @keyframes swimLR {
          0%   { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(180%, 0, 0); }
        }

        /* Vertical bob (separate wrapper to compose transforms) */
        .bob { animation: bob 2.1s ease-in-out infinite; }
        @keyframes bob {
          0%   { transform: translate3d(0, 0, 0); }
          50%  { transform: translate3d(0, -4px, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }

        /* Respect user's reduced motion preference */
        @media (prefers-reduced-motion: reduce) {
          .wave1, .wave2, .lane, .bob { animation: none !important; }
        }
      `}</style>
    </>
  );
}

function Fish({ scale = 1 }: { scale?: number }) {
    const w = 60 * scale;
    const h = 30 * scale;
  
    return (
      <svg
        className="fish"
        width={w}
        height={h}
        viewBox="0 0 64 32"
        fill="none"
        aria-hidden
        style={{
          /* Flip horizontally so fish faces right (forward) */
          transform: "translateZ(0) scale3d(-1, 1, 1)",
          transformOrigin: "32px 16px", // center of the viewBox for a clean flip
          filter: "drop-shadow(0 1px 2px rgba(0,0,0,.25))",
          willChange: "transform",
          backfaceVisibility: "hidden",
        }}
      >
        <defs>
          <linearGradient id="fg" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#e0fff9" />
            <stop offset="100%" stopColor="#8cf6ff" />
          </linearGradient>
        </defs>
  
        {/* soft floor shadow for depth */}
        <ellipse cx="30" cy="26" rx="16" ry="5" fill="#00131f" opacity=".25" />
  
        {/* body */}
        <ellipse cx="26" cy="16" rx="18" ry="9" fill="url(#fg)" opacity=".98" stroke="#00425b" strokeOpacity=".28" />
  
        {/* tail (keeps its own wag) */}
        <g className="tail" style={{ transformOrigin: "46px 16px", animation: "wag .33s ease-in-out infinite", willChange: "transform" }}>
          <path d="M44 16 L62 8 L58 16 L62 24 Z" fill="#aaf3ff" />
          <path d="M44 16 L62 8 L58 16 L62 24 Z" stroke="#007aa3" strokeOpacity=".35" />
        </g>
  
        {/* fin */}
        <path d="M24.5 15.5 L33 12 L32.5 20 Z" fill="#c8fbff" opacity=".9" />
  
        {/* eye */}
        <circle cx="18.5" cy="15.5" r="1.8" fill="#0b2b3a" />
  
        <style>{`
          @keyframes wag { 0%{transform:rotate(8deg)} 50%{transform:rotate(-10deg)} 100%{transform:rotate(8deg)} }
        `}</style>
      </svg>
    );
  }