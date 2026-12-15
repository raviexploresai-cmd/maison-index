import Link from "next/link";
import { NAV } from "@/lib/nav";

export function Footer() {
  return (
    <footer className="mt-32 bg-ink text-ivory/80">
      <div className="mx-auto grid max-w-[1400px] gap-12 px-5 py-16 md:grid-cols-12 md:px-10">
        <div className="md:col-span-5">
          <p className="font-serif text-3xl tracking-[0.18em] text-ivory">
            ATELIER <span className="italic tracking-[0.06em]">Atlas</span>
          </p>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-ivory/60">
            A research platform for the designers, creative directors and houses shaping the language of fashion. Every factual claim carries its sources and a verification status. Editorial analysis is labelled as interpretation.
          </p>
        </div>
        <nav className="md:col-span-4" aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-[0.72rem] uppercase tracking-[0.16em]">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="hover:text-ivory">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-2 text-[0.72rem] uppercase tracking-[0.16em] md:col-span-3">
          <Link href="/methodology" className="block hover:text-ivory">Methodology &amp; verification</Link>
          <Link href="/compare" className="block hover:text-ivory">Compare designers</Link>
          <Link href="/search" className="block hover:text-ivory">Search</Link>
        </div>
      </div>
      <div className="border-t border-ivory/10">
        <p className="mx-auto max-w-[1400px] px-5 py-6 text-[0.68rem] tracking-[0.08em] text-ivory/45 md:px-10">
          Images appear only when their licence permits display. Designer names and house names are used for identification and research. AI-researched drafts may contain errors until reviewed.
        </p>
      </div>
    </footer>
  );
}
