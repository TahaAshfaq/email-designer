import { uid } from "../email/defaults";
import { EmailDoc, Section } from "../email/schema";

type Any = Record<string, unknown> | unknown[];

function setIn(obj: Any, keys: string[], value: unknown): Any {
  const [k, ...rest] = keys;
  if (k === undefined) return obj;
  const copy: Any = Array.isArray(obj) ? [...obj] : { ...obj };
  const cur = (copy as Record<string, unknown>)[k];
  (copy as Record<string, unknown>)[k] = rest.length ? setIn((cur ?? {}) as Any, rest, value) : value;
  return copy;
}

/** Set a value by editor path: "<sectionId>.field.sub.0.title". */
export function setByPath(doc: EmailDoc, path: string, value: unknown): EmailDoc {
  const [id, ...keys] = path.split(".");
  return {
    ...doc,
    sections: doc.sections.map((s) => (s.id === id ? (setIn(s as unknown as Any, keys, value) as unknown as Section) : s)),
  };
}

/** Remove the value at a path: an array item is spliced out, anything else becomes null. */
export function removeByPath(doc: EmailDoc, path: string): EmailDoc {
  const keys = path.split(".");
  const last = keys.at(-1)!;
  if (/^\d+$/.test(last)) {
    const parentPath = keys.slice(0, -1).join(".");
    const [id, ...rest] = keys.slice(0, -1);
    const section = doc.sections.find((s) => s.id === id) as unknown as Record<string, unknown> | undefined;
    let arr: unknown = section;
    for (const k of rest) arr = (arr as Record<string, unknown> | undefined)?.[k];
    if (!Array.isArray(arr)) return doc;
    return setByPath(doc, parentPath, arr.filter((_, i) => i !== Number(last)));
  }
  return setByPath(doc, path, null);
}

export function updateSection(doc: EmailDoc, id: string, patch: Partial<Section>): EmailDoc {
  return { ...doc, sections: doc.sections.map((s) => (s.id === id ? ({ ...s, ...patch } as Section) : s)) };
}

export function moveSection(doc: EmailDoc, id: string, dir: -1 | 1): EmailDoc {
  const i = doc.sections.findIndex((s) => s.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= doc.sections.length) return doc;
  const sections = [...doc.sections];
  [sections[i], sections[j]] = [sections[j]!, sections[i]!];
  return { ...doc, sections };
}

export function moveSectionTo(doc: EmailDoc, id: string, to: number): EmailDoc {
  const i = doc.sections.findIndex((s) => s.id === id);
  if (i < 0) return doc;
  const sections = [...doc.sections];
  const [s] = sections.splice(i, 1);
  sections.splice(Math.max(0, Math.min(to, sections.length)), 0, s!);
  return { ...doc, sections };
}

export function removeSection(doc: EmailDoc, id: string): EmailDoc {
  return { ...doc, sections: doc.sections.filter((s) => s.id !== id) };
}

export function duplicateSection(doc: EmailDoc, id: string): { doc: EmailDoc; newId: string | null } {
  const i = doc.sections.findIndex((s) => s.id === id);
  if (i < 0) return { doc, newId: null };
  const copy = { ...structuredClone(doc.sections[i]!), id: uid() };
  const sections = [...doc.sections];
  sections.splice(i + 1, 0, copy);
  return { doc: { ...doc, sections }, newId: copy.id };
}

export function insertSection(doc: EmailDoc, section: Section, afterId: string | null): EmailDoc {
  const sections = [...doc.sections];
  const i = afterId ? sections.findIndex((s) => s.id === afterId) : -1;
  // Default: before the footer if there is one, else at the end.
  const footer = sections.findIndex((s) => s.type === "footer");
  const at = i >= 0 ? i + 1 : footer >= 0 ? footer : sections.length;
  sections.splice(at, 0, section);
  return { ...doc, sections };
}

export const SECTION_LABELS: Record<Section["type"], string> = {
  header: "Header",
  hero: "Hero",
  text: "Text",
  features: "Features",
  cta: "Call to action",
  image: "Image",
  stats: "Stats",
  quote: "Testimonial",
  products: "Products",
  event: "Event",
  divider: "Divider",
  signature: "Signature",
  footer: "Footer",
};

/**
 * A section's name for the user: "Hero section", or "Text section 2" when the email has
 * more than one of that type (numbered top to bottom; the first has no number).
 */
export function sectionName(doc: EmailDoc, id: string): string | null {
  const s = doc.sections.find((x) => x.id === id);
  if (!s) return null;
  const same = doc.sections.filter((x) => x.type === s.type);
  const n = same.findIndex((x) => x.id === id) + 1;
  const base = `${SECTION_LABELS[s.type]} section`;
  return same.length > 1 && n > 1 ? `${base} ${n}` : base;
}

export function sectionSummary(s: Section): string {
  const pick = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
  const r = s as unknown as Record<string, unknown>;
  return (
    pick(r.headline) ?? pick(r.heading) ?? pick(r.title) ?? pick(r.quote) ?? pick(r.name) ?? pick(r.companyName) ??
    (typeof r.body === "string" ? r.body.replace(/[*_[\]#]/g, "").slice(0, 60) : null) ?? s.variant
  );
}
