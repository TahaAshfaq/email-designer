import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/** Fetching user-supplied websites safely: public http(s) only, short timeouts, capped size. */

function privateIp(ip: string): boolean {
  if (ip.includes(":")) {
    const v = ip.toLowerCase();
    return v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") || v.startsWith("::ffff:127.") || v === "::";
  }
  const [a, b] = ip.split(".").map(Number) as [number, number];
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

export async function assertPublicUrl(raw: string): Promise<URL> {
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); } catch { throw new Error("That doesn't look like a website address."); }
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error("Only http and https websites are supported.");
  if (u.username || u.password || u.hostname === "localhost" || u.hostname.endsWith(".local") || u.hostname.endsWith(".internal")) throw new Error("That address isn't a public website.");
  const ips = isIP(u.hostname) ? [u.hostname] : (await lookup(u.hostname, { all: true }).catch(() => [])).map((x) => x.address);
  if (!ips.length) throw new Error("We couldn't find that website.");
  if (ips.some(privateIp)) throw new Error("That address isn't a public website.");
  return u;
}

/** GET a public page (following up to 4 redirects, each checked), returning its final URL and text. */
export async function fetchPublic(raw: string, opts: { timeoutMs?: number; maxBytes?: number; accept?: string } = {}): Promise<{ url: URL; text: string; type: string }> {
  let u = await assertPublicUrl(raw);
  for (let hop = 0; hop < 5; hop++) {
    const res = await fetch(u, {
      redirect: "manual",
      signal: AbortSignal.timeout(opts.timeoutMs ?? 6000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; EmoluBot/1.0; +https://email-designer-xi.vercel.app)", accept: opts.accept ?? "text/html,*/*;q=0.5" },
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      u = await assertPublicUrl(new URL(res.headers.get("location")!, u).toString());
      continue;
    }
    if (!res.ok) throw new Error(`The website answered with an error (${res.status}).`);
    const max = opts.maxBytes ?? 1_500_000;
    const reader = res.body?.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (reader) {
      while (size < max) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        size += value.length;
      }
      reader.cancel().catch(() => {});
    }
    return { url: u, text: new TextDecoder().decode(Buffer.concat(chunks)), type: res.headers.get("content-type") ?? "" };
  }
  throw new Error("The website redirected too many times.");
}

/** Best logo-like image for a site: a PNG/JPG icon from its HTML (email apps can't show SVG), else Google's favicon service. */
export function findLogo(html: string, base: URL): string {
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
  const attr = (tag: string, name: string) => tag.match(new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, "i"))?.[1];
  const icons = links
    .filter((t) => /rel\s*=\s*["'][^"']*(apple-touch-icon|icon)[^"']*["']/i.test(t))
    .map((t) => ({ href: attr(t, "href"), size: Number(attr(t, "sizes")?.split("x")[0] ?? 0), apple: /apple-touch-icon/i.test(t) }))
    .filter((x) => x.href && !/\.svg(\?|$)/i.test(x.href) && !/^data:/i.test(x.href))
    .sort((a, b) => Number(b.apple) - Number(a.apple) || b.size - a.size);
  if (icons[0]?.href) return new URL(decode(icons[0].href), base).toString().replace(/^http:/, "https:");
  return `https://www.google.com/s2/favicons?domain=${base.hostname}&sz=128`;
}

export function siteName(html: string, host: string): string {
  const og = html.match(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)["']/i)?.[1] ?? html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:site_name["']/i)?.[1];
  if (og) return decode(og).trim();
  const title = html.match(/<title[^>]*>([^<]{1,120})<\/title>/i)?.[1];
  if (title) return decode(title).split(/\s[|\-–—:·]\s/)[0]!.trim();
  return host.replace(/^www\./, "").split(".")[0]!.replace(/^\w/, (c) => c.toUpperCase());
}

export const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
