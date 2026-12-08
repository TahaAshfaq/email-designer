import { NextResponse } from "next/server";

/**
 * Video links in emails: email apps can't play video, so the editor makes a poster image
 * (thumbnail + play button) that links to the video.
 *   GET ?url=<video page>  -> { provider, title, thumbnail } (thumbnail is proxied through ?img=)
 *   GET ?img=<thumbnail>   -> the image bytes, same-origin so the editor can draw it on a canvas
 */
const IMG_HOSTS = ["i.ytimg.com", "img.youtube.com", "i.vimeocdn.com", "cdn.loom.com"];

function youtubeId(u: URL): string | null {
  if (u.hostname === "youtu.be") return u.pathname.slice(1) || null;
  if (/(^|\.)youtube\.com$/.test(u.hostname)) {
    if (u.searchParams.get("v")) return u.searchParams.get("v");
    const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/);
    return m ? m[1]! : null;
  }
  return null;
}

async function oembed(endpoint: string): Promise<{ title?: string; thumbnail_url?: string } | null> {
  try {
    const r = await fetch(endpoint, { headers: { accept: "application/json" } });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;

  const img = q.get("img");
  if (img) {
    let u: URL;
    try { u = new URL(img); } catch { return new NextResponse("Bad image URL", { status: 400 }); }
    if (u.protocol !== "https:" || !IMG_HOSTS.includes(u.hostname)) return new NextResponse("Host not allowed", { status: 400 });
    const r = await fetch(u).catch(() => null);
    if (!r?.ok) return new NextResponse("Not found", { status: 404 });
    return new NextResponse(await r.arrayBuffer(), { headers: { "content-type": r.headers.get("content-type") ?? "image/jpeg", "cache-control": "public, max-age=86400" } });
  }

  const raw = q.get("url") ?? "";
  let u: URL;
  try { u = new URL(raw); } catch { return NextResponse.json({ error: "That doesn't look like a link." }, { status: 400 }); }
  if (u.protocol !== "https:" && u.protocol !== "http:") return NextResponse.json({ error: "That doesn't look like a link." }, { status: 400 });

  const proxied = (t?: string) => (t ? `/api/video-info?img=${encodeURIComponent(t)}` : null);
  const yt = youtubeId(u);
  if (yt) {
    const o = await oembed(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(raw)}`);
    return NextResponse.json({ provider: "YouTube", title: o?.title ?? null, thumbnail: proxied(`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`) });
  }
  if (/(^|\.)vimeo\.com$/.test(u.hostname)) {
    const o = await oembed(`https://vimeo.com/api/oembed.json?width=1280&url=${encodeURIComponent(raw)}`);
    return NextResponse.json({ provider: "Vimeo", title: o?.title ?? null, thumbnail: proxied(o?.thumbnail_url) });
  }
  if (/(^|\.)loom\.com$/.test(u.hostname)) {
    const o = await oembed(`https://www.loom.com/v1/oembed?url=${encodeURIComponent(raw)}`);
    return NextResponse.json({ provider: "Loom", title: o?.title ?? null, thumbnail: proxied(o?.thumbnail_url) });
  }
  // Any other video page: no thumbnail; the editor draws a branded poster instead.
  return NextResponse.json({ provider: null, title: null, thumbnail: null });
}
