import type { Position, PositionScope, PositionStatus, VerificationStatus } from "../types";

/**
 * Designer ⇄ fashion-house relationships (many-to-many).
 * Dates are only as precise as the cited evidence: "announced" is the
 * announcement date, "start"/"end" the effective tenure, and "firstCollection"
 * the debut collection. They are deliberately kept separate.
 *
 * Positions may reference designers who do not yet have a curated profile
 * (designerName is shown, and the UI offers AI research for them).
 */
const V = "2026-12-12";

interface Opt {
  announced?: string;
  first?: string;
  note?: string;
  v?: VerificationStatus;
}

export type SeedPosition = Position & { designerName: string };

const p = (
  designerSlug: string,
  designerName: string,
  houseSlug: string,
  role: string,
  scope: PositionScope,
  start: string | null,
  end: string | null,
  status: PositionStatus,
  sourceIds: string[],
  o: Opt = {},
): SeedPosition => ({
  designerSlug,
  designerName,
  houseSlug,
  role,
  scope,
  start,
  end,
  status,
  sourceIds,
  announced: o.announced ?? null,
  firstCollection: o.first ?? null,
  note: o.note ?? null,
  verifiedOn: V,
  verification: o.v ?? (status === "current" || status === "announced" ? "verified" : "partially_verified"),
});

export const POSITIONS: SeedPosition[] = [
  /* CHANEL */
  p("gabrielle-chanel", "Gabrielle Chanel", "chanel", "Founder and couturier", "all", "1910", "1971", "founder", ["w-cocochanel", "w-chanel"]),
  p("karl-lagerfeld", "Karl Lagerfeld", "chanel", "Creative director", "all", "1983", "2019", "former", ["w-lagerfeld", "w-chanel"]),
  p("virginie-viard", "Virginie Viard", "chanel", "Creative director", "all", "2019", "2024", "former", ["w-chanel"]),
  p("matthieu-blazy", "Matthieu Blazy", "chanel", "Artistic director of fashion", "all", "2025", null, "current", ["chanel-blazy-2024", "chanel-blazy-fortune", "trendland-fall26"], { announced: "2024-12-12", first: "Spring/Summer 2026 (October 2025)" }),

  /* DIOR */
  p("christian-dior", "Christian Dior", "dior", "Founder and couturier", "all", "1946", "1957", "founder", ["w-cdior", "w-dior"]),
  p("yves-saint-laurent", "Yves Saint Laurent", "dior", "Artistic director", "all", "1957", "1960", "former", ["w-ysaintlaurent", "w-dior"], { first: "Trapeze line, Spring 1958" }),
  p("marc-bohan", "Marc Bohan", "dior", "Artistic director", "all", "1961", "1989", "former", ["w-dior"]),
  p("gianfranco-ferre", "Gianfranco Ferré", "dior", "Artistic director", "all", "1989", "1996", "former", ["w-dior"]),
  p("john-galliano", "John Galliano", "dior", "Creative director", "womenswear", "1996", "2011", "former", ["w-galliano", "w-dior"]),
  p("hedi-slimane", "Hedi Slimane", "dior", "Creative director, Dior Homme", "menswear", "2000", "2007", "former", ["w-slimane"]),
  p("raf-simons", "Raf Simons", "dior", "Creative director", "womenswear", "2012", "2015", "former", ["w-simons", "w-dior"], { first: "Haute Couture Autumn/Winter 2012" }),
  p("maria-grazia-chiuri", "Maria Grazia Chiuri", "dior", "Creative director, women's collections", "womenswear", "2016", "2025", "former", ["w-chiuri", "w-dior"]),
  p("kim-jones", "Kim Jones", "dior", "Artistic director, Dior Men", "menswear", "2018", "2025", "former", ["w-kimjones"]),
  p("jonathan-anderson", "Jonathan Anderson", "dior", "Creative director, men's collections", "menswear", "2025", null, "current", ["dior-anderson-men"], { announced: "2025-04-17", first: "Men's Spring/Summer 2026 (June 2025)" }),
  p("jonathan-anderson", "Jonathan Anderson", "dior", "Creative director, women's and haute couture", "all", "2025", null, "current", ["dior-anderson-sole", "trendland-fall26", "dior-ss27-national"], { announced: "2025-06-02", first: "Women's Spring/Summer 2026" }),

  /* LOUIS VUITTON */
  p("marc-jacobs", "Marc Jacobs", "louis-vuitton", "Creative director", "all", "1997", "2013", "former", ["w-mjacobs", "w-lv"]),
  p("nicolas-ghesquiere", "Nicolas Ghesquière", "louis-vuitton", "Artistic director, women's collections", "womenswear", "2013", null, "current", ["w-ghesquiere", "lv-women-ss27"]),
  p("kim-jones", "Kim Jones", "louis-vuitton", "Men's style director", "menswear", "2011", "2018", "former", ["w-kimjones"]),
  p("virgil-abloh", "Virgil Abloh", "louis-vuitton", "Artistic director, menswear", "menswear", "2018", "2021", "former", ["w-abloh"]),
  p("pharrell-williams", "Pharrell Williams", "louis-vuitton", "Men's creative director", "menswear", "2023", null, "current", ["w-pharrell", "lv-men-ss27"]),

  /* HERMÈS */
  p("martin-margiela", "Martin Margiela", "hermes", "Women's ready-to-wear designer", "womenswear", "1997", "2003", "former", ["w-mmargiela", "w-hermes"]),
  p("jean-paul-gaultier", "Jean Paul Gaultier", "hermes", "Women's ready-to-wear designer", "womenswear", "2003", "2010", "former", ["w-jpgaultier", "w-hermes"]),
  p("christophe-lemaire", "Christophe Lemaire", "hermes", "Women's artistic director", "womenswear", "2010", "2014", "former", ["w-hermes"]),
  p("nadege-vanhee", "Nadège Vanhée", "hermes", "Artistic director, women's ready-to-wear", "womenswear", "2014", null, "current", ["hermes-vanhee-bof", "hermes-ss27-w"], { v: "partially_verified" }),
  p("veronique-nichanian", "Véronique Nichanian", "hermes", "Artistic director, men's universe", "menswear", "1988", "2026", "former", ["hermes-wales-bonner"]),
  p("grace-wales-bonner", "Grace Wales Bonner", "hermes", "Creative director, men's ready-to-wear", "menswear", null, null, "current", ["hermes-wales-bonner"], { announced: "2025-10-21", note: "Succeeds Véronique Nichanian; check the AI research engine for her first Hermès show date." }),

  /* SAINT LAURENT */
  p("yves-saint-laurent", "Yves Saint Laurent", "saint-laurent", "Founder and couturier", "all", "1961", "2002", "founder", ["w-ysaintlaurent", "w-ysl"]),
  p("tom-ford", "Tom Ford", "saint-laurent", "Creative director, Rive Gauche ready-to-wear", "ready_to_wear", "1999", "2004", "former", ["w-ford", "w-ysl"]),
  p("stefano-pilati", "Stefano Pilati", "saint-laurent", "Creative director", "all", "2004", "2012", "former", ["w-ysl"]),
  p("hedi-slimane", "Hedi Slimane", "saint-laurent", "Creative director", "all", "2012", "2016", "former", ["w-slimane", "w-ysl"]),
  p("anthony-vaccarello", "Anthony Vaccarello", "saint-laurent", "Creative director", "all", "2016", "2026-09-29", "former", ["ysl-vaccarello-exit-kering", "ysl-vaccarello-exit-fu", "ss27-stability-fu"], { announced: "2016-04", note: "Departure announced 9 October 2026; tenure ended after the Spring/Summer 2027 show (29 September 2026).", v: "verified" }),

  /* BALENCIAGA */
  p("cristobal-balenciaga", "Cristóbal Balenciaga", "balenciaga", "Founder and couturier", "all", "1917", "1968", "founder", ["w-cbalenciaga", "w-balenciaga"]),
  p("nicolas-ghesquiere", "Nicolas Ghesquière", "balenciaga", "Creative director", "all", "1997", "2012", "former", ["w-ghesquiere", "w-balenciaga"]),
  p("alexander-wang", "Alexander Wang", "balenciaga", "Creative director", "all", "2012", "2015", "former", ["w-balenciaga"]),
  p("demna", "Demna", "balenciaga", "Artistic director", "all", "2015", "2025", "former", ["w-demna", "gucci-demna-kering"], { v: "verified" }),
  p("pierpaolo-piccioli", "Pierpaolo Piccioli", "balenciaga", "Creative director", "all", "2025-07", "2026-11", "former", ["balenciaga-piccioli-2025", "balenciaga-piccioli-exit"], { announced: "2025-05-19", first: "Spring/Summer 2026", v: "verified" }),
  p("martine-rose", "Martine Rose", "balenciaga", "Creative director", "all", null, null, "current", ["balenciaga-rose-bof", "balenciaga-rose-fu"], { announced: "2026-11", note: "Confirmed November 2026; debut collection not yet presented at research date." }),

  /* GIVENCHY */
  p("hubert-de-givenchy", "Hubert de Givenchy", "givenchy", "Founder and couturier", "all", "1952", "1995", "founder", ["w-hgivenchy", "w-givenchy"]),
  p("john-galliano", "John Galliano", "givenchy", "Creative director", "all", "1995", "1996", "former", ["w-galliano", "w-givenchy"]),
  p("alexander-mcqueen", "Alexander McQueen", "givenchy", "Chief designer", "all", "1996", "2001", "former", ["w-leemcqueen", "w-givenchy"]),
  p("riccardo-tisci", "Riccardo Tisci", "givenchy", "Creative director", "all", "2005", "2017", "former", ["w-tisci", "w-givenchy"]),
  p("clare-waight-keller", "Clare Waight Keller", "givenchy", "Artistic director", "all", "2017", "2020", "former", ["w-waightkeller", "w-givenchy"]),
  p("matthew-m-williams", "Matthew M. Williams", "givenchy", "Creative director", "all", "2020", "2023", "former", ["w-givenchy"]),
  p("sarah-burton", "Sarah Burton", "givenchy", "Creative director", "all", "2024", null, "current", ["w-burton", "givenchy-ss27-lvmh", "givenchy-ss27-another"], { first: "Autumn/Winter 2025 (March 2025)" }),

  /* CELINE */
  p("michael-kors", "Michael Kors", "celine", "Creative director", "all", "1997", "2004", "former", ["w-celine"]),
  p("phoebe-philo", "Phoebe Philo", "celine", "Creative director", "all", "2008", "2017", "former", ["w-philo", "w-celine"]),
  p("hedi-slimane", "Hedi Slimane", "celine", "Artistic, creative and image director", "all", "2018", "2024", "former", ["w-slimane", "celine-rider-fu"]),
  p("michael-rider", "Michael Rider", "celine", "Artistic director", "all", "2024-10", null, "current", ["celine-rider-fu", "celine-rider-debut", "celine-ss27-w"], { announced: "2024-10-02", first: "Spring 2026 (July 2025)" }),

  /* LOEWE */
  p("jonathan-anderson", "Jonathan Anderson", "loewe", "Creative director", "all", "2013", "2025", "former", ["w-anderson", "loewe-anderson-exit"], { v: "verified" }),
  p("jack-mccollough", "Jack McCollough", "loewe", "Co-creative director", "all", "2025", null, "current", ["loewe-ss27-lvmh", "loewe-ss27-another"]),
  p("lazaro-hernandez", "Lazaro Hernandez", "loewe", "Co-creative director", "all", "2025", null, "current", ["loewe-ss27-lvmh", "loewe-ss27-another"]),

  /* CHLOÉ */
  p("karl-lagerfeld", "Karl Lagerfeld", "chloe", "Designer", "all", "1966", "1983", "former", ["w-lagerfeld", "w-chloe"], { note: "Returned 1992–1997." }),
  p("stella-mccartney", "Stella McCartney", "chloe", "Creative director", "all", "1997", "2001", "former", ["w-smccartney", "w-chloe"]),
  p("phoebe-philo", "Phoebe Philo", "chloe", "Creative director", "all", "2001", "2006", "former", ["w-philo", "w-chloe"]),
  p("clare-waight-keller", "Clare Waight Keller", "chloe", "Creative director", "all", "2011", "2017", "former", ["w-waightkeller", "w-chloe"]),
  p("chemena-kamali", "Chemena Kamali", "chloe", "Creative director", "all", "2023-10", null, "current", ["chloe-kamali-bof", "chloe-ss27-another"], { note: "Unconfirmed late-2026 press reports link her to Saint Laurent." }),

  /* VALENTINO */
  p("valentino-garavani", "Valentino Garavani", "valentino", "Founder and couturier", "all", "1960", "2008", "founder", ["w-vgaravani", "w-valentino"]),
  p("maria-grazia-chiuri", "Maria Grazia Chiuri", "valentino", "Co-creative director", "all", "2008", "2016", "former", ["w-chiuri", "w-valentino"]),
  p("pierpaolo-piccioli", "Pierpaolo Piccioli", "valentino", "Creative director (co-director 2008–2016)", "all", "2008", "2024", "former", ["w-ppiccioli", "w-valentino"]),
  p("alessandro-michele", "Alessandro Michele", "valentino", "Creative director", "all", "2024", null, "current", ["w-michele", "valentino-fw26-dazed"], { first: "Spring/Summer 2025 (September 2024)" }),

  /* SCHIAPARELLI */
  p("elsa-schiaparelli", "Elsa Schiaparelli", "schiaparelli", "Founder and couturier", "all", "1927", "1954", "founder", ["w-eschiaparelli", "w-schiaparelli"]),
  p("daniel-roseberry", "Daniel Roseberry", "schiaparelli", "Artistic director", "haute_couture", "2019", null, "current", ["w-roseberry", "w-schiaparelli"], { v: "partially_verified" }),

  /* MAISON MARGIELA */
  p("martin-margiela", "Martin Margiela", "maison-margiela", "Co-founder and designer", "all", "1988", "2009", "founder", ["w-mmargiela", "w-margiela"]),
  p("john-galliano", "John Galliano", "maison-margiela", "Creative director", "all", "2014", "2024", "former", ["w-galliano", "w-margiela"]),
  p("glenn-martens", "Glenn Martens", "maison-margiela", "Creative director", "all", "2025", null, "current", ["margiela-martens-wiki", "margiela-ss27-impression"], { announced: "2025-01", first: "Artisanal haute couture (July 2025)" }),

  /* COURRÈGES */
  p("andre-courreges", "André Courrèges", "courreges", "Founder", "all", "1961", null, "founder", ["w-acourreges", "w-courreges"], { note: "Retired in the 1990s." }),
  p("nicolas-di-felice", "Nicolas Di Felice", "courreges", "Artistic director", "all", "2020", "2026-03", "former", ["courreges-difelice-exit"], { v: "verified" }),
  p("drew-henry", "Drew Henry", "courreges", "Artistic director", "all", null, null, "current", ["courreges-henry-fu"], { announced: "2026-03-30" }),

  /* LANVIN */
  p("jeanne-lanvin", "Jeanne Lanvin", "lanvin", "Founder", "all", "1889", "1946", "founder", ["w-jlanvin", "w-lanvin"]),
  p("alber-elbaz", "Alber Elbaz", "lanvin", "Artistic director", "all", "2001", "2015", "former", ["w-lanvin"]),
  p("peter-copping", "Peter Copping", "lanvin", "Artistic director", "all", "2024", null, "current", ["lanvin-copping-fn", "lanvin-copping-wallpaper"], { announced: "2024-06-27", v: "partially_verified" }),

  /* GUCCI */
  p("tom-ford", "Tom Ford", "gucci", "Creative director", "all", "1994", "2004", "former", ["w-ford", "w-gucci"]),
  p("frida-giannini", "Frida Giannini", "gucci", "Creative director", "all", "2006", "2014", "former", ["w-gucci"]),
  p("alessandro-michele", "Alessandro Michele", "gucci", "Creative director", "all", "2015", "2022", "former", ["w-michele", "w-gucci"]),
  p("sabato-de-sarno", "Sabato De Sarno", "gucci", "Creative director", "all", "2023", "2025", "former", ["w-gucci"]),
  p("demna", "Demna", "gucci", "Artistic director", "all", "2025-07", null, "current", ["gucci-demna-kering", "trendland-fall26", "gucci-ss27-impression"], { announced: "2025-03-13", first: "First runway show Autumn/Winter 2026; earlier film and lookbook presentations" }),

  /* PRADA & MIU MIU */
  p("miuccia-prada", "Miuccia Prada", "prada", "Creative director (co-creative director since 2020)", "all", "1978", null, "current", ["w-mprada", "w-prada"], { v: "partially_verified" }),
  p("raf-simons", "Raf Simons", "prada", "Co-creative director", "all", "2020", null, "current", ["w-simons", "w-prada"], { v: "partially_verified" }),
  p("miuccia-prada", "Miuccia Prada", "miu-miu", "Founder and creative director", "all", "1993", null, "founder", ["w-miumiu"]),

  /* BOTTEGA VENETA */
  p("tomas-maier", "Tomas Maier", "bottega-veneta", "Creative director", "all", "2001", "2018", "former", ["w-bv"]),
  p("daniel-lee", "Daniel Lee", "bottega-veneta", "Creative director", "all", "2018", "2021", "former", ["w-dlee", "w-bv"]),
  p("matthieu-blazy", "Matthieu Blazy", "bottega-veneta", "Creative director", "all", "2021", "2024", "former", ["w-blazy", "bv-trotter-kering"], { v: "verified" }),
  p("louise-trotter", "Louise Trotter", "bottega-veneta", "Creative director", "all", "2025", null, "current", ["bv-trotter-kering", "bv-ss27-w", "trendland-fall26"], { announced: "2024-12-12" }),

  /* FENDI */
  p("karl-lagerfeld", "Karl Lagerfeld", "fendi", "Creative director", "womenswear", "1965", "2019", "former", ["w-lagerfeld", "w-fendi"]),
  p("kim-jones", "Kim Jones", "fendi", "Artistic director, couture and womenswear", "womenswear", "2020", "2024", "former", ["w-kimjones", "w-fendi"]),
  p("maria-grazia-chiuri", "Maria Grazia Chiuri", "fendi", "Chief creative officer", "all", "2025-10", null, "current", ["fendi-chiuri-lvmh", "fendi-chiuri-debut"], { first: "Autumn/Winter 2026 (February 2026)" }),

  /* VERSACE */
  p("gianni-versace", "Gianni Versace", "versace", "Founder and designer", "all", "1978", "1997", "founder", ["w-gversace", "w-versace"]),
  p("donatella-versace", "Donatella Versace", "versace", "Artistic director", "all", "1997", "2025", "former", ["w-dversace", "versace-vitale-appointed"]),
  p("dario-vitale", "Dario Vitale", "versace", "Chief creative officer", "all", "2025-04", "2025-12", "former", ["versace-vitale-appointed", "versace-vitale-exit"], { v: "verified" }),
  p("pieter-mulier", "Pieter Mulier", "versace", "Chief creative officer", "all", null, null, "current", ["versace-mulier-dazed", "versace-mulier-hypebeast"], { announced: "2026-02-05" }),

  /* ARMANI */
  p("giorgio-armani", "Giorgio Armani", "giorgio-armani", "Founder and designer", "all", "1975", "2025-09-04", "founder", ["w-garmani", "w-armani"]),
  p("silvana-armani", "Silvana Armani", "giorgio-armani", "Head of womenswear design", "womenswear", "2025", null, "current", ["armani-silvana-numero", "giorgio-armani-ss27-fu"], { v: "partially_verified" }),
  p("leo-dellorco", "Leo Dell'Orco", "giorgio-armani", "Head of menswear design", "menswear", "2025", null, "current", ["armani-dellorco-numero"], { v: "partially_verified" }),
  p("dario-vitale", "Dario Vitale", "giorgio-armani", "Creative director, Emporio Armani and Giorgio Armani accessories", "line", null, null, "current", ["emporio-vitale"], { announced: "2026-09-16" }),

  /* JIL SANDER, MARNI, MOSCHINO */
  p("jil-sander", "Jil Sander", "jil-sander", "Founder and designer", "all", "1968", "2013", "founder", ["w-jsander", "w-jilsander"], { note: "Left and returned more than once." }),
  p("raf-simons", "Raf Simons", "jil-sander", "Creative director", "all", "2005", "2012", "former", ["w-simons", "w-jilsander"]),
  p("lucie-and-luke-meier", "Lucie and Luke Meier", "jil-sander", "Co-creative directors", "all", "2017", "2025", "former", ["w-jilsander"]),
  p("simone-bellotti", "Simone Bellotti", "jil-sander", "Creative director", "all", "2025", null, "current", ["jil-sander-ss27-w", "milan-ss27-ap", "trendland-fall26"]),
  p("consuelo-castiglioni", "Consuelo Castiglioni", "marni", "Founder and creative director", "all", "1994", "2016", "founder", ["w-marni"]),
  p("francesco-risso", "Francesco Risso", "marni", "Creative director", "all", "2016", "2025", "former", ["risso-wiki"]),
  p("meryll-rogge", "Meryll Rogge", "marni", "Creative director", "all", "2025-07", null, "current", ["marni-rogge-otb", "marni-rogge-fu", "milan-ss27-ap"], { announced: "2025-07-15" }),
  p("franco-moschino", "Franco Moschino", "moschino", "Founder", "all", "1983", "1994", "founder", ["w-moschino"]),
  p("jeremy-scott", "Jeremy Scott", "moschino", "Creative director", "all", "2013", "2023", "former", ["w-moschino"]),
  p("adrian-appiolaza", "Adrian Appiolaza", "moschino", "Creative director", "all", "2024-01", "2026-06", "former", ["moschino-appiolaza-exit"], { v: "verified" }),
  p("loris-messina", "Loris Messina", "moschino", "Co-creative director", "all", "2026-06", null, "current", ["moschino-sunnei"]),
  p("simone-rizzo", "Simone Rizzo", "moschino", "Co-creative director", "all", "2026-06", null, "current", ["moschino-sunnei"]),

  /* FERRAGAMO, BURBERRY, McQUEEN, UK */
  p("maximilian-davis", "Maximilian Davis", "ferragamo", "Creative director", "all", "2022-03", null, "current", ["ferragamo-davis-bof", "ferragamo-ss27-wwwear"]),
  p("christopher-bailey", "Christopher Bailey", "burberry", "Chief creative officer", "all", "2001", "2018", "former", ["w-burberry"]),
  p("riccardo-tisci", "Riccardo Tisci", "burberry", "Chief creative officer", "all", "2018", "2022", "former", ["w-tisci", "w-burberry"]),
  p("daniel-lee", "Daniel Lee", "burberry", "Chief creative officer", "all", "2022-10", null, "current", ["burberry-lee-fn", "burberry-summer26"], { first: "Autumn/Winter 2023 (February 2023)" }),
  p("alexander-mcqueen", "Alexander McQueen", "alexander-mcqueen", "Founder and creative director", "all", "1992", "2010", "founder", ["w-leemcqueen", "w-mcqueen"]),
  p("sarah-burton", "Sarah Burton", "alexander-mcqueen", "Creative director", "all", "2010", "2023", "former", ["w-burton", "w-mcqueen"]),
  p("sean-mcgirr", "Seán McGirr", "alexander-mcqueen", "Creative director", "all", "2023-10", "2026-10", "former", ["mcqueen-mcgirr-appointed", "mcqueen-mcgirr-exit"], { first: "Autumn/Winter 2024 (March 2024)", v: "verified" }),
  p("virginia-burlina", "Virginia Burlina", "alexander-mcqueen", "Creative director", "all", null, null, "current", ["mcqueen-burlina-kering", "mcqueen-burlina-dazed"], { announced: "2026-12-01" }),
  p("stella-mccartney", "Stella McCartney", "stella-mccartney", "Founder and creative director", "all", "2001", null, "founder", ["w-smccartney", "w-stella"]),
  p("jonathan-anderson", "Jonathan Anderson", "jw-anderson", "Founder", "all", "2008", null, "founder", ["w-anderson", "w-jwa", "jw-anderson-numero"]),
  p("vivienne-westwood", "Vivienne Westwood", "vivienne-westwood", "Co-founder and designer", "all", "1971", "2022", "founder", ["w-vwestwood", "w-westwood"]),

  /* US */
  p("ralph-lauren", "Ralph Lauren", "ralph-lauren", "Founder, executive chairman and chief creative officer", "all", "1967", null, "founder", ["w-rlauren", "w-rl"]),
  p("marc-jacobs", "Marc Jacobs", "marc-jacobs", "Founder and creative director", "all", "1984", null, "founder", ["w-mjacobs", "w-mj"]),
  p("tom-ford", "Tom Ford", "tom-ford", "Founder and creative director", "all", "2005", "2023", "founder", ["w-ford", "w-tomford"]),
  p("haider-ackermann", "Haider Ackermann", "tom-ford", "Creative director", "all", "2024-09", null, "current", ["w-ackermann", "tom-ford-ackermann-wiki", "trendland-fall26"], { v: "partially_verified" }),
  p("raf-simons", "Raf Simons", "calvin-klein", "Chief creative officer", "all", "2016", "2018", "former", ["w-simons", "w-calvin"]),
  p("jack-mccollough", "Jack McCollough", "proenza-schouler", "Co-founder and creative director", "all", "2002", "2025", "founder", ["w-proenza"]),
  p("lazaro-hernandez", "Lazaro Hernandez", "proenza-schouler", "Co-founder and creative director", "all", "2002", "2025", "founder", ["w-proenza"]),
  p("rachel-scott", "Rachel Scott", "proenza-schouler", "Creative director", "all", "2025", null, "current", ["trendland-fall26"], { v: "partially_verified" }),

  /* JAPAN */
  p("rei-kawakubo", "Rei Kawakubo", "comme-des-garcons", "Founder and designer", "all", "1969", null, "founder", ["w-kawakubo", "w-cdg"]),
  p("junya-watanabe", "Junya Watanabe", "comme-des-garcons", "Designer, Junya Watanabe label", "line", "1992", null, "current", ["w-watanabe"], { v: "partially_verified" }),
  p("issey-miyake", "Issey Miyake", "issey-miyake", "Founder and designer", "all", "1970", "2022", "founder", ["w-isseymiyake", "w-miyake"]),
  p("yohji-yamamoto", "Yohji Yamamoto", "yohji-yamamoto", "Founder and designer", "all", "1972", null, "founder", ["w-yamamoto", "w-yohji"]),
  p("chitose-abe", "Chitose Abe", "sacai", "Founder and designer", "all", "1999", null, "founder", ["w-chitose", "w-sacai"]),
  p("kenzo-takada", "Kenzo Takada", "kenzo", "Founder", "all", "1970", "1999", "founder", ["w-ktakada", "w-kenzo"]),
  p("nigo", "Nigo", "kenzo", "Artistic director", "all", "2021-09", null, "current", ["kenzo-nigo-fu", "kenzo-fw26-lvmh"], { announced: "2021-09-15", v: "partially_verified" }),

  p("hussein-chalayan", "Hussein Chalayan", "chalayan", "Founder and designer", "all", "1994", null, "founder", ["w-chalayan"]),

  /* PARIS: others */
  p("rick-owens", "Rick Owens", "rick-owens", "Founder and designer", "all", "1994", null, "founder", ["w-owens", "w-rick"]),
  p("iris-van-herpen", "Iris van Herpen", "iris-van-herpen", "Founder and designer", "haute_couture", "2007", null, "founder", ["w-vanherpen", "w-ivh"]),
  p("elie-saab", "Elie Saab", "elie-saab", "Founder and designer", "all", "1982", null, "founder", ["w-esaab", "w-saab"]),
  p("simon-porte-jacquemus", "Simon Porte Jacquemus", "jacquemus", "Founder and designer", "all", "2009", null, "founder", ["w-jacquemus-sp", "w-jacquemus"]),
  p("azzedine-alaia", "Azzedine Alaïa", "alaia", "Founder and couturier", "all", "1980", "2017", "founder", ["w-aalaia", "w-alaia"]),
  p("pieter-mulier", "Pieter Mulier", "alaia", "Creative director", "all", "2021-02", "2026", "former", ["alaia-mulier-bof", "alaia-mulier-exit"], { note: "Exit after the Summer-Fall 2026 show, announced 30 January 2026.", v: "verified" }),
  p("pierre-balmain", "Pierre Balmain", "balmain", "Founder", "all", "1945", "1982", "founder", ["w-balmain"]),
  p("olivier-rousteing", "Olivier Rousteing", "balmain", "Creative director", "all", "2011", "2025", "former", ["w-rousteing", "balmain-tron"], { v: "verified" }),
  p("antonin-tron", "Antonin Tron", "balmain", "Creative director", "all", null, null, "current", ["balmain-tron", "balmain-tron-official", "trendland-fall26"], { announced: "2025-11-12" }),
  p("paco-rabanne", "Paco Rabanne", "rabanne", "Founder", "all", "1966", "1999", "founder", ["w-prabanne", "w-rabanne"]),
  p("julien-dossena", "Julien Dossena", "rabanne", "Creative director", "all", "2013", "2026-06", "former", ["rabanne-dossena-exit"], { v: "verified" }),
  p("olivier-rousteing", "Olivier Rousteing", "rabanne", "Creative director", "all", null, null, "current", ["rabanne-rousteing"], { announced: "2026-07-14" }),
  p("jean-paul-gaultier", "Jean Paul Gaultier", "jean-paul-gaultier", "Founder and designer", "all", "1982", "2020", "founder", ["w-jpgaultier", "w-gaultier"]),
  p("duran-lantink", "Duran Lantink", "jean-paul-gaultier", "Creative director", "all", "2025-04", null, "current", ["gaultier-lantink-puig", "trendland-fall26"]),
  p("thierry-mugler", "Thierry Mugler", "mugler", "Founder and designer", "all", "1974", "2002", "founder", ["w-tmugler", "w-mugler"]),
  p("casey-cadwallader", "Casey Cadwallader", "mugler", "Creative director", "all", "2017", "2025", "former", ["mugler-freitas"]),
  p("miguel-castro-freitas", "Miguel Castro Freitas", "mugler", "Creative director", "all", "2025-03", null, "current", ["mugler-freitas", "freitas-wiki"], { v: "partially_verified" }),
  p("dries-van-noten", "Dries Van Noten", "dries-van-noten", "Founder and designer", "all", "1986", "2024", "founder", ["w-vannoten", "w-dvn"]),
  p("julian-klausner", "Julian Klausner", "dries-van-noten", "Creative director", "all", "2024", null, "current", ["dries-ss27-impression"], { v: "partially_verified" }),
];
