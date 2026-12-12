import type { Collection } from "../types";

/**
 * Curated runway archive.
 * Titles are official or long-documented collection names. For recent seasons
 * the description repeats only what the cited coverage reports; deeper
 * analysis is left empty until researched rather than invented.
 * No images are bundled: display rights have not been cleared, so the UI
 * shows elegant placeholders and links to the original coverage.
 */
type Cx = Omit<Collection, "images" | "verification" | "keyLooks" | "materials" | "silhouettes"> &
  Partial<Pick<Collection, "keyLooks" | "materials" | "silhouettes" | "verification">>;

const c = (x: Cx): Collection => ({
  images: [],
  keyLooks: [],
  materials: [],
  silhouettes: [],
  verification: "partially_verified",
  ...x,
});

export const COLLECTIONS: Collection[] = [
  /* ───────── Historical landmarks ───────── */
  c({ slug: "dior-ss-1947-new-look", title: "Corolle and En 8 lines (the 'New Look')", designerSlugs: ["christian-dior"], houseSlug: "dior", season: "Haute Couture Spring/Summer", year: 1947, fashionWeek: "Paris haute couture", type: "haute_couture", gender: "womenswear",
    description: "Christian Dior's debut collection, presented on 12 February 1947, which Harper's Bazaar editor Carmel Snow described as a 'New Look'. It reintroduced a sculpted, wasp-waisted silhouette with full, long skirts after wartime austerity.",
    inspiration: "A return to pre-war, Belle Époque femininity and abundance of fabric.",
    analysis: "Analytical interpretation: the collection relied on internal construction (padding, boning, petticoats) rather than surface decoration, making structure itself the statement.",
    keyLooks: ["Bar suit: shantung jacket with padded peplum and pleated black wool skirt"], materials: ["Wool", "Silk shantung", "Tulle petticoats"], silhouettes: ["Cinched waist", "Padded hips", "Full calf-length skirt"],
    sourceIds: ["w-newlook", "w-cdior", "w-dior"] }),
  c({ slug: "courreges-1964-space-age", title: "Space Age collection", designerSlugs: ["andre-courreges"], houseSlug: "courreges", season: "Spring/Summer", year: 1964, fashionWeek: "Paris", type: "haute_couture", gender: "womenswear",
    description: "Courrèges's 1964 presentation of white and silver trapeze dresses, trouser suits, goggles and flat white boots became a defining image of 1960s futurism.",
    keyLooks: ["White trapeze mini-dress with flat white boots"], materials: ["Wool gabardine", "Vinyl"], silhouettes: ["Trapeze", "A-line", "Short hemlines"],
    sourceIds: ["w-spaceage", "w-acourreges", "w-courreges"] }),
  c({ slug: "rabanne-1966-unwearable", title: "12 Unwearable Dresses in Contemporary Materials", designerSlugs: ["paco-rabanne"], houseSlug: "rabanne", season: "Other", year: 1966, fashionWeek: "Paris", type: "other", gender: "womenswear",
    description: "Paco Rabanne's manifesto debut presented dresses made from plastic discs and metal links assembled with pliers instead of needle and thread.",
    materials: ["Rhodoïd plastic", "Metal rings and discs"], silhouettes: ["Shift dresses"],
    sourceIds: ["w-prabanne", "w-rabanne"] }),
  c({ slug: "margiela-ss-1989-debut", title: "Spring/Summer 1989 debut", designerSlugs: ["martin-margiela"], houseSlug: "maison-margiela", season: "Spring/Summer", year: 1989, fashionWeek: "Paris", type: "ready_to_wear", gender: "womenswear",
    description: "Martin Margiela's first collection for his own house, shown in Paris in October 1988, introduced deconstructed tailoring and the split-toe Tabi boot.",
    keyLooks: ["Tabi boots"], sourceIds: ["w-mmargiela", "w-margiela"] }),
  c({ slug: "cdg-ss-1997-body-meets-dress", title: "Body Meets Dress, Dress Meets Body", designerSlugs: ["rei-kawakubo"], houseSlug: "comme-des-garcons", season: "Spring/Summer", year: 1997, fashionWeek: "Paris", type: "ready_to_wear", gender: "womenswear",
    description: "Rei Kawakubo's collection of stretch gingham and nylon garments with down-filled pads that distorted the body's outline. The pieces were later adapted for Merce Cunningham's dance 'Scenario' (1997).",
    analysis: "Analytical interpretation: by adding volume where the body has none, the collection challenged the Western ideal that clothing should flatter the figure.",
    materials: ["Stretch nylon", "Gingham", "Down-filled pads"], silhouettes: ["Distorted, padded protrusions"],
    sourceIds: ["w-kawakubo", "w-cdg", "w-artofinbetween"] }),
  c({ slug: "mcqueen-ss-1999-no-13", title: "No. 13", designerSlugs: ["alexander-mcqueen"], houseSlug: "alexander-mcqueen", season: "Spring/Summer", year: 1999, fashionWeek: "London", type: "ready_to_wear", gender: "womenswear",
    description: "Closed with model Shalom Harlow in a white dress spray-painted by two industrial robots on a rotating platform; the show also featured athlete Aimee Mullins in carved wooden prosthetic legs.",
    keyLooks: ["Spray-painted white strapless dress (finale)"],
    sourceIds: ["w-leemcqueen", "w-savagebeauty"] }),
  c({ slug: "chalayan-aw-2000-afterwords", title: "Afterwords", designerSlugs: ["hussein-chalayan"], houseSlug: "chalayan", season: "Autumn/Winter", year: 2000, fashionWeek: "London", type: "ready_to_wear", gender: "womenswear",
    description: "Chalayan transformed a living-room set into garments: chair covers became dresses and a wooden coffee table became a telescoping skirt, addressing the experience of refugees forced to leave home.",
    keyLooks: ["Wooden table skirt", "Chair-cover dresses"], sourceIds: ["w-chalayan"] }),
  c({ slug: "mcqueen-ss-2001-voss", title: "VOSS", designerSlugs: ["alexander-mcqueen"], houseSlug: "alexander-mcqueen", season: "Spring/Summer", year: 2001, fashionWeek: "London", type: "ready_to_wear", gender: "womenswear",
    description: "Staged inside a mirrored glass box resembling an asylum cell; included a dress of razor-clam shells and a finale revealing writer Michelle Olley surrounded by moths.",
    materials: ["Razor clam shells", "Ostrich feathers", "Microscope slides (painted red)"],
    sourceIds: ["w-leemcqueen", "w-savagebeauty"] }),
  c({ slug: "mcqueen-ss-2010-platos-atlantis", title: "Plato's Atlantis", designerSlugs: ["alexander-mcqueen"], houseSlug: "alexander-mcqueen", season: "Spring/Summer", year: 2010, fashionWeek: "Paris", type: "ready_to_wear", gender: "womenswear",
    description: "McQueen's last fully realised collection imagined humanity returning to the sea. Digitally engineered reptilian prints, 'Armadillo' shoes and robotic cameras on the runway were accompanied by a live internet stream.",
    analysis: "Analytical interpretation: the show merged digital print engineering with fashion broadcasting, anticipating livestreamed runway presentation.",
    keyLooks: ["Armadillo boots", "Engineered-print mini-dresses"], silhouettes: ["Short, body-skimming shift dresses with sculpted shoulders"],
    sourceIds: ["w-plato", "w-leemcqueen"] }),
  c({ slug: "ivh-2010-crystallization", title: "Crystallization", designerSlugs: ["iris-van-herpen"], houseSlug: "iris-van-herpen", season: "Other", year: 2010, fashionWeek: "Amsterdam International Fashion Week", type: "other", gender: "womenswear",
    description: "Included one of the first 3D-printed garments shown on a runway, a white top developed with architect Daniel Widrig and produced by Materialise.",
    materials: ["3D-printed polyamide"], sourceIds: ["w-vanherpen", "w-ivh"] }),

  /* ───────── Recent seasons (2025–2026) ───────── */
  c({ slug: "celine-spring-2026-rider", title: "Spring 2026 (Michael Rider debut)", designerSlugs: ["michael-rider"], houseSlug: "celine", season: "Spring/Summer", year: 2026, fashionWeek: "Paris", type: "ready_to_wear", gender: "co_ed",
    description: "Michael Rider's first collection as artistic director of Celine, presented in Paris in July 2025.",
    sourceIds: ["celine-rider-debut"], verification: "verified" }),
  c({ slug: "fendi-aw-2026-chiuri", title: "Autumn/Winter 2026-2027 (Maria Grazia Chiuri debut)", designerSlugs: ["maria-grazia-chiuri"], houseSlug: "fendi", season: "Autumn/Winter", year: 2026, fashionWeek: "Milan", type: "ready_to_wear", gender: "womenswear",
    description: "Maria Grazia Chiuri's first collection for Fendi as chief creative officer, presented in Milan in February 2026. Wallpaper* summarised her vision under the phrase 'Less I, more us'.",
    sourceIds: ["fendi-chiuri-debut", "trendland-fall26"], verification: "verified" }),
  c({ slug: "valentino-aw-2026-michele", title: "Autumn/Winter 2026", designerSlugs: ["alessandro-michele"], houseSlug: "valentino", season: "Autumn/Winter", year: 2026, fashionWeek: "Rome (off-calendar from Paris)", type: "ready_to_wear", gender: "womenswear",
    description: "Shown in Rome in March 2026; coverage described a mix of 1980s references and Baroque splendour, and noted it as the first ready-to-wear show since the founder's passing.",
    sourceIds: ["valentino-fw26-dazed", "valentino-garavani-hypebeast"], verification: "verified" }),
  c({ slug: "lv-men-ss-2027", title: "Men's Spring-Summer 2027", designerSlugs: ["pharrell-williams"], houseSlug: "louis-vuitton", season: "Spring/Summer", year: 2027, fashionWeek: "Paris Men's", type: "menswear", gender: "menswear",
    description: "Pharrell Williams's June 2026 menswear show, which LVMH titled 'New Wave' and AP described as sending Vuitton surfing.",
    sourceIds: ["lv-men-ss27"], verification: "verified" }),
  c({ slug: "gucci-ss-2027-demna", title: "Spring/Summer 2027", designerSlugs: ["demna"], houseSlug: "gucci", season: "Spring/Summer", year: 2027, fashionWeek: "Milan", type: "ready_to_wear", gender: "co_ed",
    description: "Demna's September 2026 Gucci show in Milan, reviewed as his most complete personal vision for the house to date.",
    sourceIds: ["gucci-ss27-impression"], verification: "verified" }),
  c({ slug: "saint-laurent-ss-2027", title: "Spring/Summer 2027", designerSlugs: ["anthony-vaccarello"], houseSlug: "saint-laurent", season: "Spring/Summer", year: 2027, fashionWeek: "Paris", type: "ready_to_wear", gender: "womenswear",
    description: "Anthony Vaccarello's final Saint Laurent show (29 September 2026), widely described as drenched in gold. Kering confirmed his departure on 9 October 2026.",
    sourceIds: ["ysl-ss27-another", "ysl-vaccarello-exit-kering", "ss27-stability-fu"], verification: "verified" }),
  c({ slug: "givenchy-ss-2027", title: "Summer 2027", designerSlugs: ["sarah-burton"], houseSlug: "givenchy", season: "Spring/Summer", year: 2027, fashionWeek: "Paris", type: "ready_to_wear", gender: "womenswear",
    description: "Sarah Burton's Spring/Summer 2027 womenswear for Givenchy, presented by LVMH under the theme of precision and clarity.",
    sourceIds: ["givenchy-ss27-lvmh", "givenchy-ss27-another"], verification: "verified" }),
  c({ slug: "loewe-ss-2027", title: "Spring-Summer 2027", designerSlugs: ["jack-mccollough", "lazaro-hernandez"], houseSlug: "loewe", season: "Spring/Summer", year: 2027, fashionWeek: "Paris", type: "ready_to_wear", gender: "co_ed",
    description: "Jack McCollough and Lazaro Hernandez's Loewe collection, framed by LVMH around 'ease and presence'; coverage highlighted the return of the tie and a new 'Pasito' bag.",
    sourceIds: ["loewe-ss27-lvmh", "loewe-ss27-another"], verification: "verified" }),
  c({ slug: "chloe-ss-2027", title: "Spring/Summer 2027", designerSlugs: ["chemena-kamali"], houseSlug: "chloe", season: "Spring/Summer", year: 2027, fashionWeek: "Paris", type: "ready_to_wear", gender: "womenswear",
    description: "Chemena Kamali's Spring/Summer 2027 Chloé collection; reviews noted lace co-ords, trench coats and a tribute to London tailor Edward Sexton.",
    sourceIds: ["chloe-ss27-another"], verification: "verified" }),
  c({ slug: "lv-women-ss-2027", title: "Women's Spring-Summer 2027", designerSlugs: ["nicolas-ghesquiere"], houseSlug: "louis-vuitton", season: "Spring/Summer", year: 2027, fashionWeek: "Paris", type: "ready_to_wear", gender: "womenswear",
    description: "Nicolas Ghesquière closed Paris Fashion Week in October 2026 with a collection FashionUnited described as futuristic lightness.",
    sourceIds: ["lv-women-ss27"], verification: "verified" }),
  c({ slug: "balenciaga-ss-2027-piccioli", title: "Spring/Summer 2027", designerSlugs: ["pierpaolo-piccioli"], houseSlug: "balenciaga", season: "Spring/Summer", year: 2027, fashionWeek: "Paris", type: "ready_to_wear", gender: "womenswear",
    description: "Pierpaolo Piccioli's second ready-to-wear collection for Balenciaga and, as it turned out, his last before his departure was announced in November 2026.",
    sourceIds: ["balenciaga-ss27-w", "balenciaga-piccioli-exit"], verification: "verified" }),
  c({ slug: "chanel-metiers-dart-2026", title: "Métiers d'art 2026", designerSlugs: ["matthieu-blazy"], houseSlug: "chanel", season: "Métiers d'art", year: 2026, fashionWeek: "Off-calendar", type: "other", gender: "womenswear",
    description: "Matthieu Blazy's first Métiers d'art collection for Chanel, celebrating the specialist ateliers of le19M (presented December 2025).",
    sourceIds: ["chanel-metiers-2026"], verification: "verified" }),
];
