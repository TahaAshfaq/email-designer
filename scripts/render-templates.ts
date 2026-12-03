import mjml2html from "mjml";
import { writeFileSync } from "fs";
import { TEMPLATES } from "../src/lib/email/templates";
import { DEFAULT_BRAND } from "../src/lib/email/defaults";
import { renderMjml } from "../src/lib/email/render";
const out = process.argv[2] ?? ".";
(async () => {
  for (const t of TEMPLATES) {
    const doc = t.build(DEFAULT_BRAND);
    const r = await mjml2html(renderMjml(doc, DEFAULT_BRAND), { validationLevel: "soft" });
    writeFileSync(`${out}/${t.id}.html`, r.html);
    console.log(t.id, r.html.length, "bytes", r.errors.map((e: any) => e.formattedMessage).slice(0, 5));
  }
})();
