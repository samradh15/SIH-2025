"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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

const IconCatalog = (
  <svg width="18" height="18" viewBox="0 0 24 24" className="shrink-0">
    <path d="M4 6h16v2H4zM4 11h16v2H4zM4 16h10v2H4z" fill="currentColor" />
  </svg>
);

const IconMap = (
  <svg width="18" height="18" viewBox="0 0 24 24" className="shrink-0">
    <path d="M9 3l6 2.5 6-2.5v18l-6 2.5-6-2.5-6 2.5V5.5z" fill="currentColor" opacity="0.8" />
    <path d="M9 21V3M15 23V5" stroke="currentColor" strokeWidth="1.4" opacity="0.85" />
  </svg>
);

const IconSpecies = (
  <svg width="18" height="18" viewBox="0 0 24 24" className="shrink-0">
    <path d="M4 12c3.5-4 12.5-4 16 0-3.5 4-12.5 4-16 0z" fill="currentColor" />
    <circle cx="9" cy="12" r="1.2" fill="#0ea5e9" />
  </svg>
);

const IconAdmin = (
  <svg width="18" height="18" viewBox="0 0 24 24" className="shrink-0">
    <path d="M12 2l7 4v5c0 5-3 9-7 11-4-2-7-6-7-11V6z" fill="currentColor" />
  </svg>
);

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const nav = useMemo<NavItem[]>(
    () => [
      { label: "Dashboard", href: "/dashboard", icon: IconDash },
      // Use # for placeholders if not built yet; avoids 404s while keeping premium look
      { label: "Catalog", href: "#", icon: IconCatalog },
      { label: "Map", href: "#", icon: IconMap },
      { label: "Species", href: "#", icon: IconSpecies },
      { label: "Admin", href: "#", icon: IconAdmin },
    ],
    []
  );

  return (
    <aside
      className="
        relative z-10 w-[260px] shrink-0
        border-r border-white/10
        bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.03))]
        backdrop-blur-xl
        shadow-[0_10px_40px_rgba(0,0,0,0.35)]
        hidden md:flex md:flex-col
      "
    >
      {/* Brand */}
      <div className="px-4 pt-4 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-cyan-400/90 ring-1 ring-white/30" />
          <div className="font-semibold tracking-tight">CMLRE Ocean Intelligence</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-3 space-y-1">
        {nav.map((item) => {
          const active = pathname?.startsWith(item.href) && item.href !== "#";
          return item.href === "#" ? (
            <div
              key={item.label}
              className="
                flex items-center gap-3 px-3 py-2 rounded-xl text-white/45
                border border-transparent
                cursor-default select-none
              "
              title="Coming soon"
            >
              <span className="text-white/45">{item.icon}</span>
              <span className="text-sm">{item.label}</span>
            </div>
          ) : (
            <Link
              key={item.label}
              href={item.href}
              className={`
                flex items-center gap-3 px-3 py-2 rounded-xl
                border
                ${active
                  ? "bg-white/10 border-white/15 text-white"
                  : "bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-white/80 hover:text-white"}
              `}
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
          Mock UI. Replace with real auth & roles (RBAC) later.
        </div>
      </div>
    </aside>
  );
}