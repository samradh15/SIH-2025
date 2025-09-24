"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

/**
 * A handcrafted, simplified world map using pure SVG paths (no images, no libs).
 * - Land masses are stylized silhouettes (Americas, Afro-Eurasia, Australia, Antarctica).
 * - Oceans are clickable regions (accurate enough for UX, not cartography).
 * - Hover = glow; Click = navigate to /search?ocean=...
 * - Fully responsive (viewBox).
 */
type OceanKey = "Arctic Ocean" | "Pacific Ocean" | "Atlantic Ocean" | "Indian Ocean" | "Southern Ocean";

export default function WorldOceans() {
  const r = useRouter();
  const [hover, setHover] = React.useState<OceanKey | null>(null);

  const go = (o: OceanKey) => r.push(`/search?ocean=${encodeURIComponent(o)}`);

  return (
    <svg
      role="img"
      aria-label="Interactive world map, click an ocean to search"
      viewBox="0 0 1000 540"
      className="w-full h-auto"
    >
      {/* ======== defs: gradients, glow, patterns ======== */}
      <defs>
        <radialGradient id="oceanGrad" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.14" />
          <stop offset="55%" stopColor="#0ea5e9" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.04" />
        </radialGradient>

        <linearGradient id="landGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#111827" />
        </linearGradient>

        <filter id="glow">
          <feGaussianBlur stdDeviation="8" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* label halo for readability */}
        <filter id="labelHalo">
          <feMorphology operator="dilate" radius="1" in="SourceAlpha" result="thicken" />
          <feGaussianBlur in="thicken" stdDeviation="2" result="blurred" />
          <feMerge>
            <feMergeNode in="blurred" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* subtle grid (lat/lon feel, not accurate) */}
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        </pattern>
      </defs>

      {/* ======== backdrop ======== */}
      <rect x="0" y="0" width="1000" height="540" fill="url(#oceanGrad)" />
      <rect x="0" y="0" width="1000" height="540" fill="url(#grid)" />

      {/* ======== land silhouettes (stylized) ======== */}
      {/* Americas */}
      <path
        d="M140,110 C220,40 300,65 325,110 C350,155 315,195 300,210 C285,225 270,245 275,270 C280,295 310,315 300,345 C286,385 240,395 210,370 C190,355 190,340 185,320 C175,280 130,260 135,220 C138,194 115,180 120,160 C125,140 120,130 140,110 Z"
        fill="url(#landGrad)"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1"
      />
      {/* Afro-Eurasia */}
      <path
        d="M520,120 C590,80 690,75 750,105 C815,138 840,170 825,200 C810,230 770,230 740,230 C700,230 670,235 650,250 C625,270 620,290 640,310 C660,330 680,335 700,345 C720,355 710,380 675,390 C640,400 580,390 555,370 C520,345 505,315 490,300 C475,285 440,280 435,260 C430,240 450,205 470,190 C490,175 510,160 520,120 Z"
        fill="url(#landGrad)"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1"
      />
      {/* Australia */}
      <path
        d="M800,380 C820,365 855,360 875,370 C895,380 900,400 885,415 C870,430 830,435 810,425 C790,415 780,395 800,380 Z"
        fill="url(#landGrad)"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1"
      />
      {/* Antarctica */}
      <path
        d="M80,490 C180,470 340,480 520,485 C700,490 860,470 950,480 L950,520 L80,520 Z"
        fill="url(#landGrad)"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1"
      />

      {/* ======== clickable ocean regions (approx polygons) ======== */}
      {/* Pacific Ocean (two spans across dateline) */}
      <g
        onMouseEnter={() => setHover("Pacific Ocean")}
        onMouseLeave={() => setHover(null)}
        onClick={() => go("Pacific Ocean")}
        style={{ cursor: "pointer" }}
      >
        {/* west span */}
        <path
          d="M20,160 C80,130 140,150 200,180 C250,205 260,250 225,290 C190,330 135,345 90,330 C40,314 15,280 20,240 Z"
          fill="rgba(34,211,238,0.10)"
          stroke={hover === "Pacific Ocean" ? "rgba(34,211,238,0.55)" : "rgba(34,211,238,0.25)"}
          strokeWidth={hover === "Pacific Ocean" ? 2 : 1}
          filter={hover === "Pacific Ocean" ? "url(#glow)" : undefined}
        />
        {/* east span */}
        <path
          d="M810,180 C860,160 900,180 940,210 C980,240 980,280 955,305 C930,330 890,345 850,340 C810,335 790,315 785,295 C780,275 785,200 810,180 Z"
          fill="rgba(34,211,238,0.10)"
          stroke={hover === "Pacific Ocean" ? "rgba(34,211,238,0.55)" : "rgba(34,211,238,0.25)"}
          strokeWidth={hover === "Pacific Ocean" ? 2 : 1}
          filter={hover === "Pacific Ocean" ? "url(#glow)" : undefined}
        />
        <text x="110" y="240" textAnchor="middle" fill="white" fontSize="16" opacity="0.9" filter="url(#labelHalo)">
          Pacific Ocean
        </text>
        <text x="880" y="260" textAnchor="middle" fill="white" fontSize="16" opacity="0.9" filter="url(#labelHalo)">
          Pacific Ocean
        </text>
      </g>

      {/* Atlantic Ocean */}
      <g
        onMouseEnter={() => setHover("Atlantic Ocean")}
        onMouseLeave={() => setHover(null)}
        onClick={() => go("Atlantic Ocean")}
        style={{ cursor: "pointer" }}
      >
        <path
          d="M320,180 C360,160 420,165 470,185 C510,200 520,235 505,265 C490,295 455,315 410,315 C365,315 330,295 320,270 C310,245 305,200 320,180 Z"
          fill="rgba(56,189,248,0.10)"
          stroke={hover === "Atlantic Ocean" ? "rgba(56,189,248,0.55)" : "rgba(56,189,248,0.25)"}
          strokeWidth={hover === "Atlantic Ocean" ? 2 : 1}
          filter={hover === "Atlantic Ocean" ? "url(#glow)" : undefined}
        />
        <text x="410" y="245" textAnchor="middle" fill="white" fontSize="16" opacity="0.9" filter="url(#labelHalo)">
          Atlantic Ocean
        </text>
      </g>

      {/* Indian Ocean */}
      <g
        onMouseEnter={() => setHover("Indian Ocean")}
        onMouseLeave={() => setHover(null)}
        onClick={() => go("Indian Ocean")}
        style={{ cursor: "pointer" }}
      >
        <path
          d="M590,270 C640,245 710,250 760,270 C800,285 815,315 800,340 C785,365 745,380 700,380 C655,380 615,365 600,340 C585,315 575,295 590,270 Z"
          fill="rgba(45,212,191,0.10)"
          stroke={hover === "Indian Ocean" ? "rgba(45,212,191,0.55)" : "rgba(45,212,191,0.25)"}
          strokeWidth={hover === "Indian Ocean" ? 2 : 1}
          filter={hover === "Indian Ocean" ? "url(#glow)" : undefined}
        />
        <text x="690" y="325" textAnchor="middle" fill="white" fontSize="16" opacity="0.9" filter="url(#labelHalo)">
          Indian Ocean
        </text>
      </g>

      {/* Arctic Ocean */}
      <g
        onMouseEnter={() => setHover("Arctic Ocean")}
        onMouseLeave={() => setHover(null)}
        onClick={() => go("Arctic Ocean")}
        style={{ cursor: "pointer" }}
      >
        <path
          d="M260,60 C420,45 600,45 760,60 C780,62 800,75 800,90 C800,110 770,120 730,125 C600,140 420,140 290,125 C245,120 210,110 210,90 C210,75 230,62 260,60 Z"
          fill="rgba(99,102,241,0.10)"
          stroke={hover === "Arctic Ocean" ? "rgba(99,102,241,0.55)" : "rgba(99,102,241,0.25)"}
          strokeWidth={hover === "Arctic Ocean" ? 2 : 1}
          filter={hover === "Arctic Ocean" ? "url(#glow)" : undefined}
        />
        <text x="500" y="100" textAnchor="middle" fill="white" fontSize="16" opacity="0.9" filter="url(#labelHalo)">
          Arctic Ocean
        </text>
      </g>

      {/* Southern Ocean */}
      <g
        onMouseEnter={() => setHover("Southern Ocean")}
        onMouseLeave={() => setHover(null)}
        onClick={() => go("Southern Ocean")}
        style={{ cursor: "pointer" }}
      >
        <path
          d="M120,455 C240,440 420,440 620,448 C820,456 900,452 940,456 C960,458 980,470 980,485 C980,500 960,510 940,512 C880,518 780,520 620,520 C460,520 260,520 160,515 C130,513 110,505 100,495 C92,487 95,462 120,455 Z"
          fill="rgba(59,130,246,0.10)"
          stroke={hover === "Southern Ocean" ? "rgba(59,130,246,0.55)" : "rgba(59,130,246,0.25)"}
          strokeWidth={hover === "Southern Ocean" ? 2 : 1}
          filter={hover === "Southern Ocean" ? "url(#glow)" : undefined}
        />
        <text x="520" y="500" textAnchor="middle" fill="white" fontSize="16" opacity="0.9" filter="url(#labelHalo)">
          Southern Ocean
        </text>
      </g>

      {/* decorative soft vignette */}
      <rect x="0" y="0" width="1000" height="540" fill="url(#oceanGrad)" pointerEvents="none" />
    </svg>
  );
}