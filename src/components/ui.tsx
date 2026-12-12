import Link from "next/link";
import type { ReactNode } from "react";
import { STATUS_LABEL, initials } from "@/lib/format";
import type { Source, VerificationStatus } from "@/lib/types";

const STATUS_STYLE: Record<VerificationStatus, string> = {
  verified: "text-verified border-verified/40",
  partially_verified: "text-partial border-partial/40",
  unconfirmed: "text-unconfirmed border-unconfirmed/40",
  analytical_interpretation: "text-analysis border-analysis/40",
  ai_researched_draft: "text-bronze border-bronze/50 bg-bronze/5",
};

export function StatusBadge({ status, className = "" }: { status: VerificationStatus; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[0.6rem] font-medium uppercase tracking-[0.16em] ${STATUS_STYLE[status]} ${className}`}>
      <span className="h-1 w-1 rounded-full bg-current" aria-hidden />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function SectionHeading({ index, kicker, title, children, action }: { index?: string; kicker?: string; title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-10 grid gap-6 border-t border-stone/70 pt-6 md:grid-cols-12">
      <div className="md:col-span-3">
        <p className="label">
          {index && <span className="mr-3 text-ink">{index}</span>}
          {kicker}
        </p>
      </div>
      <div className="md:col-span-6">
        <h2 className="display text-4xl md:text-5xl">{title}</h2>
        {children && <div className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-greige">{children}</div>}
      </div>
      {action && <div className="flex items-end md:col-span-3 md:justify-end">{action}</div>}
    </div>
  );
}

export function PageHeader({ kicker, title, children }: { kicker: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="mx-auto max-w-[1400px] px-5 pb-10 pt-14 md:px-10 md:pt-20">
      <p className="label rise">{kicker}</p>
      <h1 className="display rise rise-2 mt-5 text-5xl md:text-7xl">{title}</h1>
      {children && <div className="rise rise-3 mt-6 max-w-2xl text-[1rem] leading-relaxed text-greige">{children}</div>}
    </header>
  );
}

/** Typographic placeholder used instead of photographs until licensed images are added. */
export function Monogram({ name, dark = false, className = "" }: { name: string; dark?: boolean; className?: string }) {
  return (
    <div className={`grain relative flex items-end overflow-hidden ${dark ? "pleats-dark text-ivory/90" : "pleats text-ink/80"} ${className}`} role="img" aria-label={`${name} (no licensed image)`}>
      <span className="font-serif absolute right-4 top-2 text-[5.5rem] font-light leading-none opacity-30 md:text-[7rem]">{initials(name)}</span>
      <span className="relative m-4 text-[0.58rem] uppercase tracking-[0.2em] opacity-60">No licensed image</span>
    </div>
  );
}

export function SourceList({ sources, numbered = true }: { sources: Source[]; numbered?: boolean }) {
  if (!sources.length) return <p className="text-sm text-greige">Reliable information not found.</p>;
  return (
    <ol className="space-y-3">
      {sources.map((s, i) => (
        <li key={s.id} id={`src-${s.id}`} className="grid grid-cols-[2.5rem_1fr] gap-2 text-[0.85rem] leading-snug">
          <span className="font-serif text-lg text-taupe">{numbered ? String(i + 1).padStart(2, "0") : "·"}</span>
          <span>
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-underline text-ink">
              {s.title}
            </a>
            <span className="block text-[0.75rem] text-greige">
              {[s.publisher, s.author, s.publishedAt, s.type.replace("_", " "), `accessed ${s.accessedAt?.slice(0, 10)}`].filter(Boolean).join(" · ")}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Cite({ ids, sources }: { ids: string[]; sources: Source[] }) {
  const nums = ids.map((id) => ({ id, n: sources.findIndex((s) => s.id === id) + 1 })).filter((x) => x.n > 0);
  if (!nums.length) return null;
  return (
    <sup className="ml-0.5 whitespace-nowrap text-[0.65rem] text-bronze">
      {nums.map((x, i) => (
        <span key={x.id}>
          {i > 0 && ","}
          <a href={`#src-${x.id}`} className="hover:text-ink">
            {x.n}
          </a>
        </span>
      ))}
    </sup>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="border border-dashed border-stone px-6 py-10 text-center text-sm text-greige">{children}</p>;
}

export function ArrowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-ink">
      {children}
      <span className="inline-block h-px w-8 bg-ink transition-all duration-300 group-hover:w-14" aria-hidden />
    </Link>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-[1400px] px-5 md:px-10 ${className}`}>{children}</div>;
}
