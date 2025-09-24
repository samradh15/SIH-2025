// app/(platform)/layout.tsx
import "@/app/globals.css";
import type { ReactNode } from "react";
import Sidebar from "@/components/shell/Sidebar";

/** Deterministic SVG noise (fixed seed) + URI-encoded to avoid hydration diffs */
const NOISE_BG = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='40' height='440'>
     <filter id='n'>
       <feTurbulence type='fractalNoise' baseFrequency='0.7' numOctaves='2' seed='7' stitchTiles='stitch'/>
     </filter>
     <rect width='40' height='440' filter='url(#n)' opacity='0.6'/>
   </svg>`
)}")`;

export default function PlatformLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100svh] min-h-dvh flex bg-[#05090f] text-white overflow-hidden">
      {/* Global background once (pages shouldn't add their own big gradients) */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(900px 460px at 20% 0%, rgba(59,130,246,0.08) 0%, transparent 60%), radial-gradient(900px 460px at 80% 10%, rgba(45,212,191,0.08) 0%, transparent 60%), linear-gradient(180deg,#05090f,#0a1423)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 opacity-[0.05] mix-blend-soft-light"
        style={{ backgroundImage: NOISE_BG }}
      />

      {/* Sidebar column (sticky, takes space, doesn't overlap) */}
      <aside aria-label="Primary" className="shrink-0">
        <Sidebar />
      </aside>

      {/* Scrollable content area */}
      <main
        id="content"
        role="main"
        className="flex-1 min-w-0 h-[100svh] h-dvh overflow-y-auto focus:outline-none"
      >
        {children}
      </main>
    </div>
  );
}