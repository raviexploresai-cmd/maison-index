import type { Category, VerificationStatus } from "./types";

export const STATUS_LABEL: Record<VerificationStatus, string> = {
  verified: "Verified",
  partially_verified: "Partially verified",
  unconfirmed: "Unconfirmed",
  analytical_interpretation: "Analytical interpretation",
  ai_researched_draft: "AI-researched draft",
};

export const CATEGORY_LABEL: Record<Category, string> = {
  luxury: "Luxury",
  haute_couture: "Haute couture",
  ready_to_wear: "Ready-to-wear",
  menswear: "Menswear",
  womenswear: "Womenswear",
  avant_garde: "Avant-garde",
  independent: "Independent",
  emerging: "Emerging",
  sustainable: "Sustainable",
  costume_design: "Costume design",
  textile_innovation: "Textile innovation",
  experimental: "Experimental",
};

export const SCOPE_LABEL: Record<string, string> = {
  all: "All collections",
  womenswear: "Womenswear",
  menswear: "Menswear",
  haute_couture: "Haute couture",
  accessories: "Accessories",
  ready_to_wear: "Ready-to-wear",
  line: "Line",
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Formats partial ISO dates ("2025", "2025-03", "2025-03-13") without inventing precision. */
export function fmtDate(d?: string | null): string {
  if (!d) return "—";
  const m = d.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
  if (!m) return d;
  const [, y, mo, da] = m;
  if (!mo) return y;
  if (!da) return `${MONTHS[Number(mo) - 1]} ${y}`;
  return `${Number(da)} ${MONTHS[Number(mo) - 1]} ${y}`;
}

export const yearOf = (d?: string | null) => (d ? Number(d.slice(0, 4)) || null : null);

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((w) => /^[A-ZÀ-Ý]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
}

export const todayISO = () => new Date().toISOString().slice(0, 10);
export const dayIndex = () => Math.floor(Date.now() / 86_400_000);
export const daysAgoISO = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
