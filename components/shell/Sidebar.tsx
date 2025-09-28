"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { JSX, useMemo } from "react";

type NavItem = {
  label: string;
  href: string;
  icon: JSX.Element;
};

const IconDash = (
  <svg width="18" height="18" viewBox="0 0 24 24" className="shrink-0">
    <rect x="3" y="3" width="7" height="7" rx="1.5" fill="currentColor" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" fill="currentColor" opacity="0.7" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" fill="currentColor" opacity="0.7" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" fill="currentColor" />
  </svg>
);

const IconCompare = (
  <svg width="18" height="18" viewBox="0 0 24 24" className="shrink-0">
    <path d="M4 7h8M8 3l-4 4 4 4" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M20 17h-8M16 21l4-4-4-4" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.9"/>
    <rect x="3" y="12" width="6" height="6" rx="1.2" fill="currentColor" opacity="0.18"/>
    <rect x="15" y="6" width="6" height="6" rx="1.2" fill="currentColor" opacity="0.18"/>
  </svg>
);

const IconOcean = (
  <svg width="18" height="18" viewBox="0 0 24 24" className="shrink-0">
    <path d="M2 12c2-1 4-1 6 0s4 1 6 0 4-1 6 0v7H2z" fill="currentColor" opacity="0.7" />
    <path d="M2 9c2-1 4-1 6 0s4 1 6 0 4-1 6 0V6c-2 1-4 1-6 0s-4-1-6 0-4 1-6 0z" fill="currentColor" />
  </svg>
);

const IconTax = (
  <svg width="18" height="18" viewBox="0 0 24 24" className="shrink-0">
    <path d="M4 6h16v2H4zM4 11h16v2H4zM4 16h10v2H4z" fill="currentColor" />
  </svg>
);

const IconMorph = (
  <svg width="18" height="18" viewBox="0 0 24 24" className="shrink-0">
    <path d="M12 3l4 4-4 4-4-4 4-4zm0 10l4 4-4 4-4-4 4-4z" fill="currentColor" />
  </svg>
);

const IconDNA = (
  <svg width="18" height="18" viewBox="0 0 24 24" className="shrink-0">
    <path d="M8 3c0 5 8 5 8 10s-8 5-8 10" stroke="currentColor" strokeWidth="1.7" fill="none" />
    <path d="M6 7h12M6 17h12" stroke="currentColor" strokeWidth="1.2" opacity="0.8" />
  </svg>
);

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Preserve important query params across sections so ocean/species context sticks
  const qs = useMemo(() => {
    const keep = ["ocean", "speciesId", "q", "from", "to", "layer"];
    const p = new URLSearchParams();
    keep.forEach((k) => {
      const v = searchParams.get(k);
      if (v) p.set(k, v);
    });
    const s = p.toString();
    return s ? `?${s}` : "";
  }, [searchParams.toString()]);

  const nav = useMemo<NavItem[]>(
    () => [
      { label: "Dashboard",         href: "/dashboard",    icon: IconDash },
      { label: "Compare",           href: "/compare",      icon: IconCompare }, // ⟵ NEW
      { label: "Oceanography",      href: "/oceanography", icon: IconOcean },
      { label: "Taxonomy",          href: "/taxonomy",     icon: IconTax },
      { label: "Morphology",        href: "/morphology",   icon: IconMorph },
      { label: "Molecular Biology", href: "/molecular",    icon: IconDNA },
    ],
    []
  );

  return (
    <aside
      className="
        sticky top-0 h-[100svh] w-[264px] shrink-0
        hidden md:flex md:flex-col
        border-r border-white/10
        bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.03))]
        backdrop-blur-xl
        shadow-[0_10px_40px_rgba(0,0,0,0.35)]
        z-10
        /* allow inner areas to scroll within flex column */
        min-h-0
      "
      role="navigation"
      aria-label="Primary"
    >
      {/* Brand */}
      <div className="px-4 pt-4 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-cyan-400/90 ring-1 ring-white/30" />
          <div className="font-semibold tracking-tight leading-5">
            CMLRE Ocean<br />Intelligence
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-3 space-y-1 overflow-y-auto">
        {nav.map((item) => {
          const active = pathname?.startsWith(item.href);
          return (
            <Link
              key={item.label}
              href={`${item.href}${qs}`}
              aria-current={active ? "page" : undefined}
              className={[
                "flex items-center gap-3 px-3 py-2 rounded-xl border",
                active
                  ? "bg-white/10 border-white/15 text-white"
                  : "bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-white/80 hover:text-white",
              ].join(" ")}
            >
              <span className={active ? "text-white" : "text-white/70"}>{item.icon}</span>
              <span className="text-sm">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer / Profile */}
      <div className="mt-auto p-3 border-t border-white/10">
        <button
          onClick={() => router.push("/")}
          className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 hover:bg-white/15 text-sm"
        >
          Logout (demo)
        </button>
        <div className="mt-3 text-[11px] text-white/45">
          Mock UI. Replace with real auth &amp; RBAC later.
        </div>
      </div>
    </aside>
  );
}