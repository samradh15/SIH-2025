"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const links: [string,string][] = [
  ["/dashboard","Dashboard"], ["/catalog","Catalog"], ["/map","Map"],
  ["/species","Species"], ["/otolith","Otolith"], ["/edna","eDNA"],
  ["/correlator","Correlator"], ["/projects","Projects"], ["/ingest","Ingest"],
  ["/api-docs","API"], ["/admin","Admin"], ["/help","Help"],
];

export default function Topbar(){
  const pathname = usePathname();
  const q = useSearchParams().get("q") ?? "";
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <div className="mx-auto max-w-7xl px-4 py-3 flex items-center gap-3">
        <Link href="/" className="font-semibold tracking-tight">CMLRE Ocean Intelligence</Link>
        <nav className="hidden md:flex ml-6 gap-2">
          {links.map(([href,label]) => {
            const active = pathname.startsWith(href);
            const url = q ? `${href}?q=${encodeURIComponent(q)}` : href;
            return (
              <Link key={href} href={url}
                className={`px-3 py-1.5 rounded-full text-sm border transition
                  ${active ? "bg-white/10 border-white/20" : "bg-white/5 hover:bg-white/10 border-white/10"}`}>
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="h-2 bg-gradient-to-r from-cyan-500/30 via-sky-500/30 to-teal-400/30" />
    </header>
  );
}
