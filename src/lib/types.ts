/**
 * Core domain model for ATELIER ATLAS.
 * Designers and fashion houses are separate entities joined through positions
 * (many-to-many, with role, scope and dates on every relationship).
 */

export type VerificationStatus =
  | "verified"
  | "partially_verified"
  | "unconfirmed"
  | "analytical_interpretation"
  | "ai_researched_draft";

export type SourceType =
  | "official"
  | "press"
  | "runway_review"
  | "interview"
  | "encyclopaedia"
  | "museum"
  | "academic"
  | "other";

export interface Source {
  id: string;
  title: string;
  publisher: string;
  author?: string | null;
  publishedAt?: string | null; // ISO date or year, as published
  url: string;
  type: SourceType;
  accessedAt: string; // research date
  claims?: string[]; // which claims this source supports
}

export type PositionScope =
  | "all"
  | "womenswear"
  | "menswear"
  | "haute_couture"
  | "accessories"
  | "ready_to_wear"
  | "line";

export type PositionStatus = "current" | "former" | "announced" | "founder";

export interface Position {
  designerSlug: string;
  houseSlug: string;
  role: string;
  scope: PositionScope;
  /** Free-form date strings, as precise as the evidence allows (e.g. "2025-03-13", "2016-04", "1957"). */
  announced?: string | null;
  start?: string | null;
  end?: string | null;
  firstCollection?: string | null;
  status: PositionStatus;
  sourceIds: string[];
  verifiedOn?: string | null;
  verification: VerificationStatus;
  note?: string | null;
}

export type CareerStage = "established" | "emerging" | "independent" | "historical";

export type Category =
  | "luxury"
  | "haute_couture"
  | "ready_to_wear"
  | "menswear"
  | "womenswear"
  | "avant_garde"
  | "independent"
  | "emerging"
  | "sustainable"
  | "costume_design"
  | "textile_innovation"
  | "experimental";

export interface ConceptLink {
  concept: string; // concept slug
  reason: string; // why the designer belongs here (editorial reasoning, must cite work)
}

export interface Designer {
  slug: string;
  name: string;
  aka?: string[];
  nationality: string;
  country: string; // country primarily associated with their practice
  born?: string | null;
  died?: string | null;
  birthplace?: string | null;
  education: string[];
  capitals: string[]; // fashion capitals: Paris, Milan, London, New York, Tokyo, Antwerp...
  categories: Category[];
  careerStage: CareerStage;
  period: string; // e.g. "1990s–present"
  intro: string;
  concepts: ConceptLink[];
  sourceIds: string[];
  verification: VerificationStatus;
  portrait?: ImageAsset | null;
  updatedAt: string;
  origin: "curated" | "ai";
}

export interface ImageAsset {
  url: string;
  source: string;
  sourceUrl: string;
  photographer?: string | null;
  copyright?: string | null;
  licence: string;
  attribution?: string | null;
  displayAllowed: boolean;
}

export interface FashionHouse {
  slug: string;
  name: string;
  founders: string[];
  foundedYear: number | null;
  headquarters: string;
  country: string;
  parentCompany?: string | null;
  background: string;
  philosophy: string;
  signatureProducts: string[];
  craftsmanship: string[];
  materials: string[];
  brandCodes: string[];
  notableCollaborations: string[];
  leadershipNote?: string | null; // e.g. "Successor not yet announced as of 2026-12-12"
  sourceIds: string[];
  verification: VerificationStatus;
  updatedAt: string;
}

export type Season =
  | "Spring/Summer"
  | "Autumn/Winter"
  | "Resort"
  | "Pre-Fall"
  | "Haute Couture Spring/Summer"
  | "Haute Couture Autumn/Winter"
  | "Métiers d'art"
  | "Other";

export interface Collection {
  slug: string;
  title: string; // official or commonly documented title; season label if untitled
  designerSlugs: string[];
  houseSlug: string;
  season: Season;
  year: number;
  fashionWeek?: string | null;
  type: "ready_to_wear" | "haute_couture" | "menswear" | "resort" | "pre_fall" | "other";
  gender: "womenswear" | "menswear" | "co_ed";
  description: string;
  inspiration?: string | null;
  analysis?: string | null; // labelled as analytical interpretation
  keyLooks: string[];
  materials: string[];
  silhouettes: string[];
  images: ImageAsset[];
  sourceIds: string[];
  verification: VerificationStatus;
}

export interface DesignConcept {
  slug: string;
  name: string;
  definition: string;
  history: string;
  characteristics: string[];
  materials: string[];
  silhouettes: string[];
  construction: string[];
  houses: string[]; // house slugs
  collections: string[]; // collection slugs
  furtherReading: { title: string; url: string; publisher: string }[];
}

/* ───────────── AI research profile (ten-section structure) ───────────── */

export type ResearchMode = "quick" | "detailed" | "academic";

export interface Claim {
  text: string;
  status: VerificationStatus;
  sourceIds: string[];
}

export interface ResearchSection {
  key: string;
  title: string;
  summary: string; // narrative paragraph(s)
  claims: Claim[];
  fields?: Record<string, string>;
  items?: ResearchItem[];
  missing?: string[];
}

export interface ResearchItem {
  heading: string;
  subheading?: string | null;
  body: string;
  status: VerificationStatus;
  sourceIds: string[];
  meta?: Record<string, string>;
}

export interface Contradiction {
  topic: string;
  positions: { claim: string; sourceIds: string[]; date?: string | null }[];
  assessment: string;
}

export interface ResearchProfile {
  id: string;
  designerSlug: string;
  subjectName: string;
  mode: ResearchMode;
  researchedAt: string;
  model: string;
  status: VerificationStatus; // always starts as ai_researched_draft
  reviewState: "pending" | "approved" | "rejected" | "archived";
  sections: ResearchSection[];
  sources: Source[];
  contradictions: Contradiction[];
  researchGaps: string[];
  citationReport: { total: number; valid: number; removed: number; notes: string[] };
  version: number;
}

export type JobStage =
  | "queued"
  | "identifying"
  | "needs_disambiguation"
  | "not_a_designer"
  | "gathering"
  | "synthesizing"
  | "validating"
  | "complete"
  | "failed";

export interface Candidate {
  name: string;
  description: string;
  isFashionDesigner: boolean;
  confidence: "high" | "medium" | "low";
  disambiguator: string;
}

export interface ResearchJob {
  id: string;
  query: string;
  mode: ResearchMode;
  stage: JobStage;
  progress: number; // 0–100
  message: string;
  candidates?: Candidate[];
  chosenIdentity?: string | null;
  designerSlug?: string | null;
  profileId?: string | null;
  error?: string | null;
  attempts: number;
  userId?: string | null;
  createdAt: string;
  updatedAt: string;
  /** Intermediate research state saved between stages so the job can resume. */
  scratch?: {
    identityNotes?: string;
    dossier?: string;
    sources?: Source[];
  } | null;
}
