import { NextResponse } from "next/server";
import { compileEmail } from "@/lib/email/compile";
import { applyStyle, StyleKey } from "@/lib/email/styles";
import { TEMPLATES } from "@/lib/email/templates";
import { DEMO_BRANDS, SHOWCASE_STYLES } from "@/lib/landing/showcase";

/**
 * Assemble mode (for the landing hero): sections start hidden and rise in one after another
 * when the parent page calls window.__assemble() inside the frame (__reset() hides them again).
 */
const ASSEMBLE = `<style>
.em-sec{opacity:0;transform:translateY(16px);filter:blur(6px);transition:opacity .7s cubic-bezier(.2,.7,.2,1),transform .7s cubic-bezier(.2,.7,.2,1),filter .7s ease}
.em-sec.em-on{opacity:1;transform:none;filter:none}
</style><script>
document.addEventListener("DOMContentLoaded",function(){
  var root=document.body.firstElementChild; if(!root) return;
  var secs=[].slice.call(root.children); secs.forEach(function(s){s.classList.add("em-sec");});
  window.__assemble=function(){secs.forEach(function(s,i){setTimeout(function(){s.classList.add("em-on");},120+i*130);});};
  window.__show=function(){secs.forEach(function(s){s.classList.add("em-on");});};
  window.__reset=function(){secs.forEach(function(s){s.classList.remove("em-on");});};
});
</script>`;

/** A finished email for the landing page (template × style × demo brand). Cached: inputs are fixed. */
async function renderShowcase(t: string, s: StyleKey, b: string, dark: boolean, assemble: boolean): Promise<string> {
  "use cache";
  const brand = { ...DEMO_BRANDS[b]!, darkEnabled: dark || DEMO_BRANDS[b]!.darkEnabled };
  const tpl = TEMPLATES.find((x) => x.id === t)!;
  const doc = applyStyle(tpl.build(brand), s);
  const { html } = await compileEmail(doc, brand, false, dark);
  // Showcase frames are decorative: no scrollbars, links don't navigate.
  const extra = `<style>html,body{overflow:hidden!important}a{pointer-events:none}</style>${assemble ? ASSEMBLE : ""}`;
  return html.replace("</head>", `${extra}</head>`);
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const t = q.get("t") ?? "launch";
  const s = (q.get("s") ?? "minimal") as StyleKey;
  const b = q.get("b") ?? "northwind";
  if (!TEMPLATES.some((x) => x.id === t) || !SHOWCASE_STYLES.includes(s) || !(b in DEMO_BRANDS)) {
    return new NextResponse("Not found", { status: 404 });
  }
  const html = await renderShowcase(t, s, b, q.get("d") === "1", q.get("a") === "1");
  return new NextResponse(html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=3600, s-maxage=86400" },
  });
}
