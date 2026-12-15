/**
 * Checks that every URL in the bundled source register responds (HEAD, falling back to GET).
 *   npm run check:sources
 * Run it from a normal network connection. Some publishers block automated requests (403/429);
 * those are listed separately for manual checking rather than treated as broken.
 */
import { SOURCES } from "../src/lib/seed/sources";

const UA = "AtelierAtlasLinkCheck/1.0";
async function status(url: string): Promise<number> {
  for (const method of ["HEAD", "GET"]) {
    try {
      const r = await fetch(url, { method, redirect: "follow", headers: { "user-agent": UA }, signal: AbortSignal.timeout(15000) });
      if (r.status !== 405 && r.status !== 501) return r.status;
    } catch {
      if (method === "GET") return 0;
    }
  }
  return 0;
}

async function main() {
  const broken: string[] = [];
  const blocked: string[] = [];
  let ok = 0;
  for (let i = 0; i < SOURCES.length; i += 8) {
    await Promise.all(
      SOURCES.slice(i, i + 8).map(async (s) => {
        const st = await status(s.url);
        if (st >= 200 && st < 400) ok++;
        else if (st === 403 || st === 429 || st === 401) blocked.push(`${st} ${s.id} ${s.url}`);
        else broken.push(`${st || "ERR"} ${s.id} ${s.url}`);
      }),
    );
  }
  console.log(`OK: ${ok}/${SOURCES.length}`);
  if (blocked.length) console.log(`\nBlocked automated access (check manually):\n${blocked.join("\n")}`);
  if (broken.length) console.log(`\nBroken or unreachable:\n${broken.join("\n")}`);
  process.exit(broken.length ? 1 : 0);
}
main();
