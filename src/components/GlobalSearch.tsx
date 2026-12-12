"use client";

import { Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { SEARCH_PLACEHOLDER } from "@/lib/nav";

interface Results {
  designers: { slug: string; name: string; period: string; nationality: string; origin: string }[];
  houses: { slug: string; name: string; foundedYear: number | null; country: string }[];
  concepts: { slug: string; name: string }[];
  collections: { slug: string; title: string; year: number }[];
  people: { slug: string; name: string }[];
}

export function GlobalSearch({ variant = "bar", autoFocus = false, onNavigate }: { variant?: "bar" | "hero"; autoFocus?: boolean; onNavigate?: () => void }) {
  const [q, setQ] = useState("");
  const [r, setR] = useState<Results | null>(null);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setR(null);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((res) => res.json())
        .then(setR)
        .catch(() => undefined);
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    setQ("");
    onNavigate?.();
    router.push(href);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    if (term.length < 2) return;
    go(`/search?q=${encodeURIComponent(term)}`);
  };

  const hero = variant === "hero";
  const hasResults = r && (r.designers.length || r.houses.length || r.concepts.length || r.collections.length || r.people.length);

  return (
    <div ref={box} className="relative w-full">
      <form onSubmit={submit} role="search" className={`flex items-center gap-3 ${hero ? "border-b border-ivory/40 pb-3" : "border-b border-stone pb-1.5"}`}>
        <Search className={hero ? "h-5 w-5 text-ivory/70" : "h-4 w-4 text-greige"} aria-hidden />
        <input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={SEARCH_PLACEHOLDER}
          aria-label="Search designers, creative directors and fashion houses"
          aria-controls={listId}
          className={`w-full bg-transparent focus:outline-none ${hero ? "py-2 text-lg text-ivory placeholder:text-ivory/50 md:text-xl" : "py-1 text-[0.85rem] text-ink placeholder:text-taupe"}`}
        />
      </form>
      {open && q.trim().length >= 2 && (
        <div id={listId} className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto border border-stone bg-paper text-left text-ink shadow-[0_20px_60px_-20px_rgba(20,19,18,0.35)]">
          {hasResults ? (
            <div className="divide-y divide-stone/60">
              {r!.designers.length > 0 && (
                <Group label="Designers">
                  {r!.designers.map((d) => (
                    <Row key={d.slug} onClick={() => go(`/designers/${d.slug}`)} title={d.name} meta={[d.nationality, d.period, d.origin === "ai" ? "AI-researched" : null].filter(Boolean).join(" · ")} />
                  ))}
                </Group>
              )}
              {r!.people.length > 0 && (
                <Group label="People in leadership records">
                  {r!.people.map((p) => (
                    <Row key={p.slug} onClick={() => go(`/research?q=${encodeURIComponent(p.name)}`)} title={p.name} meta="No full profile yet · research with AI" />
                  ))}
                </Group>
              )}
              {r!.houses.length > 0 && (
                <Group label="Fashion houses">
                  {r!.houses.map((h) => (
                    <Row key={h.slug} onClick={() => go(`/houses/${h.slug}`)} title={h.name} meta={[h.foundedYear, h.country].filter(Boolean).join(" · ")} />
                  ))}
                </Group>
              )}
              {r!.concepts.length > 0 && (
                <Group label="Design language">
                  {r!.concepts.map((c) => (
                    <Row key={c.slug} onClick={() => go(`/design-language/${c.slug}`)} title={c.name} />
                  ))}
                </Group>
              )}
              {r!.collections.length > 0 && (
                <Group label="Collections">
                  {r!.collections.map((c) => (
                    <Row key={c.slug} onClick={() => go(`/runway/${c.slug}`)} title={c.title} meta={String(c.year)} />
                  ))}
                </Group>
              )}
            </div>
          ) : (
            <p className="px-5 py-4 text-sm text-greige">{r ? "Not in the archive yet." : "Searching…"}</p>
          )}
          <button onClick={() => go(`/research?q=${encodeURIComponent(q.trim())}`)} className="flex w-full items-center gap-3 border-t border-stone bg-ivory px-5 py-3.5 text-left text-[0.72rem] uppercase tracking-[0.18em] text-ink hover:bg-bone">
            <Sparkles className="h-4 w-4 text-bronze" aria-hidden />
            Research “{q.trim()}” with AI
          </button>
        </div>
      )}
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-2">
      <p className="label px-5 py-1.5">{label}</p>
      {children}
    </div>
  );
}

function Row({ title, meta, onClick }: { title: string; meta?: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-baseline justify-between gap-4 px-5 py-2 text-left hover:bg-ivory">
      <span className="font-serif text-xl leading-tight">{title}</span>
      {meta && <span className="shrink-0 text-[0.7rem] text-greige">{meta}</span>}
    </button>
  );
}

export function SearchLink() {
  return (
    <Link href="/search" className="text-greige hover:text-ink" aria-label="Search">
      <Search className="h-4 w-4" />
    </Link>
  );
}
