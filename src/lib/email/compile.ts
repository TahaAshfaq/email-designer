import "server-only";
import mjml2html from "mjml";
import { renderMjml } from "./render";
import { Brand, EmailDoc } from "./schema";

export interface CompileResult {
  html: string;
  warnings: string[];
  bytes: number;
}

/** EmailDoc -> final email HTML (server-side). */
export async function compileEmail(doc: EmailDoc, brand: Brand, editable = false, dark = false): Promise<CompileResult> {
  const mjml = renderMjml(doc, brand, { editable, dark });
  const out = await mjml2html(mjml, { validationLevel: "soft", minify: false, keepComments: false });
  const html = out.html;
  return {
    html,
    warnings: out.errors.map((e) => e.formattedMessage ?? e.message),
    bytes: new TextEncoder().encode(html).length,
  };
}
