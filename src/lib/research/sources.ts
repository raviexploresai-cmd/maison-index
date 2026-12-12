import type { Source, SourceType } from "../types";

/**
 * Source registry used during a research run. Only URLs returned by the
 * search/fetch tools are registered, which is what allows citation
 * validation: any source the model mentions that is not in the registry is
 * discarded as unverifiable.
 */
const OFFICIAL_HINTS = [
  "chanel.com", "dior.com", "louisvuitton.com", "hermes.com", "ysl.com", "balenciaga.com", "givenchy.com", "celine.com",
  "loewe.com", "chloe.com", "valentino.com", "schiaparelli.com", "maisonmargiela.com", "courreges.com", "lanvin.com",
  "gucci.com", "prada.com", "miumiu.com", "bottegaveneta.com", "fendi.com", "versace.com", "armani.com", "jilsander.com",
  "marni.com", "moschino.com", "ferragamo.com", "burberry.com", "burberryplc.com", "alexandermcqueen.com", "stellamccartney.com",
  "jwanderson.com", "ralphlauren.com", "marcjacobs.com", "comme-des-garcons.com", "isseymiyake.com", "yohjiyamamoto.co.jp",
  "rickowens.eu", "irisvanherpen.com", "eliesaab.com", "jacquemus.com", "maison-alaia.com", "balmain.com", "rabanne.com",
  "jeanpaulgaultier.com", "mugler.com", "kenzo.com", "driesvannoten.com", "tomford.com", "lvmh.com", "kering.com",
  "pradagroup.com", "richemont.com", "otb.net", "puig.com", "fhcm.paris", "euronext.com", "globenewswire.com", "businesswire.com",
];
const MUSEUM_HINTS = ["metmuseum.org", "vam.ac.uk", "palaisgalliera.paris.fr", "madparis.fr", "fitnyc.edu", "momu.be", "kci.or.jp", "museeyslparis.com", "fondationcartier.com"];
const RUNWAY_HINTS = ["vogue.com", "wwd.com", "businessoffashion.com", "theimpression.com", "nowfashion.com", "anothermag.com", "wmagazine.com", "dazeddigital.com", "fashionunited.com", "fashionnetwork.com", "showstudio.com", "i-d.co", "harpersbazaar.com", "elle.com", "nytimes.com", "theguardian.com", "ft.com", "lofficiel.com", "numero.com", "hypebeast.com", "highsnobiety.com", "wallpaper.com"];
const ENCYCLOPAEDIA_HINTS = ["wikipedia.org", "britannica.com", "fashionmodeldirectory.com", "fashion-history.lovetoknow.com"];
const ACADEMIC_HINTS = [".edu", "jstor.org", "tandfonline.com", "bloomsburyfashioncentral.com", "berg", "doi.org"];

export function classify(url: string): SourceType {
  const host = safeHost(url);
  if (OFFICIAL_HINTS.some((h) => host.endsWith(h))) return "official";
  if (MUSEUM_HINTS.some((h) => host.endsWith(h))) return "museum";
  if (ACADEMIC_HINTS.some((h) => host.includes(h))) return "academic";
  if (ENCYCLOPAEDIA_HINTS.some((h) => host.endsWith(h))) return "encyclopaedia";
  if (RUNWAY_HINTS.some((h) => host.endsWith(h))) return /interview/i.test(url) ? "interview" : "press";
  return "other";
}

/** Higher is more authoritative. Used to order the bibliography and to brief the model. */
export const RANK: Record<SourceType, number> = { official: 6, museum: 5, academic: 5, interview: 4, runway_review: 4, press: 3, encyclopaedia: 2, other: 1 };

export function safeHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function canonicalUrl(url: string) {
  try {
    const u = new URL(url);
    u.hash = "";
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid"].forEach((k) => u.searchParams.delete(k));
    return u.toString().replace(/\/$/, "");
  } catch {
    return url;
  }
}

export class SourceRegistry {
  private byUrl = new Map<string, Source>();
  private seq = 0;
  constructor(private accessedAt: string, existing: Source[] = []) {
    existing.forEach((s) => {
      this.byUrl.set(canonicalUrl(s.url), s);
      const n = Number(s.id.replace(/^S/, ""));
      if (!Number.isNaN(n)) this.seq = Math.max(this.seq, n);
    });
  }
  add(url: string, title?: string | null, publishedAt?: string | null): Source | null {
    if (!/^https?:\/\//.test(url)) return null;
    const key = canonicalUrl(url);
    const found = this.byUrl.get(key);
    if (found) {
      if (!found.title && title) found.title = title;
      return found;
    }
    const s: Source = {
      id: `S${++this.seq}`,
      title: (title ?? "").trim() || safeHost(url),
      publisher: publisherFromHost(safeHost(url)),
      url: key,
      type: classify(url),
      publishedAt: publishedAt ?? null,
      accessedAt: this.accessedAt,
    };
    this.byUrl.set(key, s);
    return s;
  }
  get(url: string) {
    return this.byUrl.get(canonicalUrl(url)) ?? null;
  }
  has(id: string) {
    return this.all().some((s) => s.id === id);
  }
  all(): Source[] {
    return [...this.byUrl.values()];
  }
  ranked(): Source[] {
    return this.all().sort((a, b) => RANK[b.type] - RANK[a.type]);
  }
}

const PUBLISHERS: Record<string, string> = {
  "vogue.com": "Vogue", "wwd.com": "WWD", "businessoffashion.com": "The Business of Fashion", "nytimes.com": "The New York Times",
  "theguardian.com": "The Guardian", "ft.com": "Financial Times", "metmuseum.org": "The Metropolitan Museum of Art",
  "vam.ac.uk": "Victoria and Albert Museum", "en.wikipedia.org": "Wikipedia", "lvmh.com": "LVMH", "kering.com": "Kering",
  "anothermag.com": "AnOther", "dazeddigital.com": "Dazed", "wmagazine.com": "W Magazine", "theimpression.com": "The Impression",
  "fashionunited.com": "FashionUnited", "hypebeast.com": "Hypebeast", "numero.com": "Numéro", "wallpaper.com": "Wallpaper*",
};

function publisherFromHost(host: string) {
  if (PUBLISHERS[host]) return PUBLISHERS[host];
  const base = host.split(".").slice(-2, -1)[0] ?? host;
  return base.charAt(0).toUpperCase() + base.slice(1);
}
