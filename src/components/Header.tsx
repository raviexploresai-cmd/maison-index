"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV } from "@/lib/nav";
import { GlobalSearch } from "./GlobalSearch";

export function Header({ signedIn, isAdmin }: { signedIn: boolean; isAdmin: boolean }) {
  const path = usePathname();
  // The menu is open only for the path it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const setOpen = (v: boolean | ((o: boolean) => boolean)) => setOpenOn((typeof v === "function" ? v(open) : v) ? path : null);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-stone/70 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1400px] items-center gap-6 px-5 py-4 md:px-10">
        <Link href="/" className="font-serif shrink-0 text-[1.55rem] font-normal tracking-[0.18em] text-ink">
          ATELIER <span className="font-light italic tracking-[0.06em]">Atlas</span>
        </Link>
        <div className="hidden flex-1 justify-center lg:flex">
          <div className="w-full max-w-md">
            <GlobalSearch />
          </div>
        </div>
        <div className="ml-auto flex items-center gap-5 text-[0.68rem] uppercase tracking-[0.18em]">
          {isAdmin && (
            <Link href="/admin" className="hidden text-bronze hover:text-ink md:inline">
              Admin
            </Link>
          )}
          <Link href={signedIn ? "/workspace" : "/login"} className="hidden text-greige hover:text-ink md:inline">
            {signedIn ? "Account" : "Sign in"}
          </Link>
          <button onClick={() => setOpen((v) => !v)} className="text-ink lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      <nav aria-label="Primary" className="hidden border-t border-stone/50 lg:block">
        <ul className="no-scrollbar mx-auto flex max-w-[1400px] items-center justify-between gap-4 overflow-x-auto px-10 py-2.5">
          {NAV.map((n) => (
            <li key={n.href}>
              <Link href={n.href} className={`whitespace-nowrap text-[0.66rem] uppercase tracking-[0.17em] transition-colors ${active(n.href) ? "text-ink" : "text-greige hover:text-ink"}`} aria-current={active(n.href) ? "page" : undefined}>
                {n.label}
                {active(n.href) && <span className="mt-1 block h-px bg-ink" />}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {open && (
        <div className="fixed inset-x-0 bottom-0 top-[61px] z-50 overflow-y-auto bg-paper px-5 pb-10 pt-6 lg:hidden">
          <GlobalSearch onNavigate={() => setOpen(false)} />
          <ul className="mt-8 divide-y divide-stone/60 border-y border-stone/60">
            {NAV.map((n, i) => (
              <li key={n.href}>
                <Link href={n.href} className="flex items-baseline gap-4 py-3.5">
                  <span className="label w-6">{String(i + 1).padStart(2, "0")}</span>
                  <span className={`font-serif text-2xl ${active(n.href) ? "text-ink" : "text-charcoal"}`}>{n.label}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex gap-6 text-[0.7rem] uppercase tracking-[0.18em]">
            <Link href={signedIn ? "/workspace" : "/login"}>{signedIn ? "Account" : "Sign in"}</Link>
            {isAdmin && <Link href="/admin" className="text-bronze">Admin</Link>}
          </div>
        </div>
      )}
    </header>
  );
}
