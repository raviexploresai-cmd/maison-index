import Link from "next/link";
import type { Catalogue } from "@/lib/data/catalogue";
import { currentLeadership } from "@/lib/data/catalogue";
import { fmtDate } from "@/lib/format";
import type { Collection, Designer, FashionHouse } from "@/lib/types";
import { Monogram, StatusBadge } from "./ui";

export function DesignerCard({ d, cat, dark = false }: { d: Designer; cat: Catalogue; dark?: boolean }) {
  const current = cat.positions.filter((p) => p.designerSlug === d.slug && p.status === "current");
  const houses = current.map((p) => cat.houses.find((h) => h.slug === p.houseSlug)?.name).filter(Boolean);
  return (
    <Link href={`/designers/${d.slug}`} className="group block">
      {d.portrait?.displayAllowed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={d.portrait.url} alt={d.name} className="aspect-[3/4] w-full object-cover grayscale transition duration-700 group-hover:grayscale-0" />
      ) : (
        <Monogram name={d.name} dark={dark} className="aspect-[3/4] w-full transition duration-700 group-hover:opacity-90" />
      )}
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-2xl leading-tight text-ink group-hover:text-bronze">{d.name}</h3>
          <p className="mt-1 text-[0.72rem] uppercase tracking-[0.14em] text-greige">{houses.length ? Array.from(new Set(houses)).join(" · ") : d.period}</p>
        </div>
        {d.origin === "ai" && <StatusBadge status="ai_researched_draft" />}
      </div>
      <p className="mt-2 line-clamp-2 text-[0.85rem] leading-relaxed text-greige">{d.intro}</p>
    </Link>
  );
}

export function HouseCard({ h, cat }: { h: FashionHouse; cat: Catalogue }) {
  const lead = currentLeadership(cat, h.slug);
  return (
    <Link href={`/houses/${h.slug}`} className="group block border-t border-stone/70 pt-5">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="font-serif text-3xl leading-none text-ink group-hover:text-bronze">{h.name}</h3>
        <span className="font-serif text-xl text-taupe">{h.foundedYear ?? "—"}</span>
      </div>
      <p className="mt-2 text-[0.72rem] uppercase tracking-[0.14em] text-greige">{h.headquarters}</p>
      <p className="mt-3 text-[0.82rem] text-charcoal">
        {lead.length ? lead.map((p) => p.designerName).filter((v, i, a) => a.indexOf(v) === i).join(", ") : h.leadershipNote ? "Leadership in transition" : "—"}
      </p>
    </Link>
  );
}

export function CollectionCard({ c, cat }: { c: Collection; cat: Catalogue }) {
  const house = cat.houses.find((h) => h.slug === c.houseSlug);
  const designers = c.designerSlugs.map((s) => cat.designers.find((d) => d.slug === s)?.name ?? cat.positions.find((p) => p.designerSlug === s)?.designerName ?? s);
  const img = c.images.find((i) => i.displayAllowed);
  return (
    <Link href={`/runway/${c.slug}`} className="group block">
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img.url} alt={c.title} className="aspect-[4/5] w-full object-cover" />
      ) : (
        <div className="pleats-dark grain relative flex aspect-[4/5] w-full flex-col justify-between p-5 text-ivory">
          <span className="label text-ivory/60">{c.season} {c.year}</span>
          <span className="font-serif text-3xl leading-tight">{house?.name}</span>
        </div>
      )}
      <h3 className="mt-4 font-serif text-xl leading-snug text-ink group-hover:text-bronze">{c.title}</h3>
      <p className="mt-1 text-[0.72rem] uppercase tracking-[0.14em] text-greige">
        {designers.join(" & ")} · {c.fashionWeek ?? c.season}
      </p>
    </Link>
  );
}

export function TenureLine({ start, end, announced }: { start?: string | null; end?: string | null; announced?: string | null }) {
  return (
    <span className="text-[0.75rem] text-greige">
      {fmtDate(start)} – {end ? fmtDate(end) : "present"}
      {announced && <span className="ml-2 text-taupe">(announced {fmtDate(announced)})</span>}
    </span>
  );
}
