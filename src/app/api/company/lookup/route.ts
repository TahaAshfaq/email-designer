import { NextResponse } from "next/server";
import { fetchPublic, findLogo, siteName } from "@/lib/web/fetchPage";
import { requireUser } from "@/lib/auth/require";

/**
 * Find a company's website (and logo) from its name, without a paid search API:
 * 1) a free company-domain lookup, 2) likely domains (name.com, .io, .co, .ai…) that actually load.
 * The onboarding shows the result in an editable field, so a wrong guess is easy to fix.
 */
const slug = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").replace(/\b(inc|llc|ltd|gmbh|co|corp|company|the)\b/g, "").trim().replace(/[\s_-]+/g, "");

async function suggestDomains(name: string): Promise<string[]> {
  try {
    const r = await fetch(`https://autocomplete.clearbit.com/v1/companies/suggest?query=${encodeURIComponent(name)}`, { signal: AbortSignal.timeout(3500) });
    if (!r.ok) return [];
    const list = (await r.json()) as { domain?: string; name?: string }[];
    return list.slice(0, 3).map((x) => x.domain).filter((d): d is string => !!d);
  } catch {
    return [];
  }
}

export async function GET(req: Request) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const name = (new URL(req.url).searchParams.get("name") ?? "").trim().slice(0, 80);
  if (name.length < 2) return NextResponse.json({ error: "Type your company name." }, { status: 400 });
  const s = slug(name);
  const guesses = [...(await suggestDomains(name)), ...(s ? ["com", "io", "co", "ai", "app"].map((tld) => `${s}.${tld}`) : [])];
  const seen = new Set<string>();
  for (const domain of guesses) {
    if (seen.has(domain)) continue;
    seen.add(domain);
    try {
      const { url, text, type } = await fetchPublic(domain, { timeoutMs: 4000, maxBytes: 400_000 });
      if (!/html/i.test(type) || text.length < 200) continue;
      const website = `${url.protocol}//${url.hostname}`;
      return NextResponse.json({ website, name: siteName(text, url.hostname), logoUrl: findLogo(text, url) }, { headers: { "cache-control": "public, max-age=86400" } });
    } catch {
      // try the next guess
    }
  }
  return NextResponse.json({ website: null, name: null, logoUrl: null });
}
