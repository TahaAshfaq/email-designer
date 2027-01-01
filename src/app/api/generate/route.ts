import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { z } from "zod";
import { SYSTEM_PROMPT, editMessage, userMessage } from "@/lib/ai/prompt";
import { normalizeBrand, normalizeDoc } from "@/lib/email/defaults";
import { requireUser } from "@/lib/auth/require";
import { aiCapGate } from "@/lib/db/usage";

export const maxDuration = 300;

const MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-5-5";
const SUPPORTS_FALLBACK = /^claude-(opus|fable|sonnet)-5/.test(MODEL);
const EFFORT =(process.env.CLAUDE_EFFORT ?? "medium") as "low" | "medium" | "high";

const Body = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("generate"),
    brand: z.unknown(),
    input: z.object({
      prompt: z.string().min(3).max(4000),
      emailType: z.string().nullable(),
      audience: z.string().nullable(),
      tone: z.string().nullable(),
      content: z.string().max(8000).nullable(),
      /** Pasted email whose words must not change: only the design is Emolu's. */
      lockText: z.boolean().default(false),
    }),
  }),
  z.object({
    mode: z.literal("edit"),
    brand: z.unknown(),
    doc: z.unknown(),
    instruction: z.string().min(2).max(2000),
    selectedId: z.string().nullable(),
    /** Images or video posters the user attached (public https URLs from our uploads). */
    attachments: z.array(z.object({
      kind: z.enum(["image", "video", "file"]),
      name: z.string().max(300),
      url: z.string().url().startsWith("https://").nullable(),
      link: z.string().url().nullable(),
      width: z.number().nullable(),
      height: z.number().nullable(),
      /** Contents of a plain-text file (PDFs come by url). */
      text: z.string().max(70_000).nullable().default(null),
    })).max(6).default([]),
  }),
]);

const JSON_REPLY_INSTRUCTION = `

Reply with ONLY the EmailDoc as one JSON object in a \`\`\`json code block, no other text. Shape:
{"theme": {"preset", "layout", "corners", "buttonShape", "headingFont": null, "bodyFont": null, "primaryColor": null, "accentColor": null, "canvasColor": null},
 "sections": [{"id", "type", "variant", "background", "padding", "align", "bgColor": null, "bgImage": null, "bgDim": null, ...that type's fields}]}
Use null for an empty optional field. Links are {"label", "url"}.`;

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1]! : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  return JSON.parse(candidate);
}

export async function POST(req: Request) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    return NextResponse.json(
      { error: "The Claude API key isn't set. Add ANTHROPIC_API_KEY to the environment (see README) and restart the server." },
      { status: 503 },
    );
  }

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const body = parsed.data;
  const brand = normalizeBrand(body.brand);

  const content =
    body.mode === "generate"
      ? userMessage(body.input, brand)
      : editMessage(body.instruction, normalizeDoc(body.doc, brand), brand, body.selectedId, body.attachments);
  // Claude sees attached images (and video posters) so it can place them well and write alt text.
  // PDFs are passed as documents Claude reads; text files are included in the message itself.
  const atts = body.mode === "edit" ? body.attachments : [];
  const images = atts.flatMap((a): Anthropic.Beta.BetaContentBlockParam[] => {
    if (!a.url) return [];
    if (a.kind === "file") return [{ type: "document" as const, source: { type: "url" as const, url: a.url }, title: a.name }];
    return [{ type: "image" as const, source: { type: "url" as const, url: a.url } }];
  });

  // Daily cap (D-021): counted only for valid requests, and before anything is paid for.
  const capped = await aiCapGate(req);
  if (capped) return capped;

  const client = new Anthropic();
  const base = {
    model: MODEL,
    max_tokens: 16000,
    system: [{ type: "text" as const, text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" as const } }],
    messages: [{ role: "user" as const, content }],
    // Opt-in server-side fallback: if the model declines, the API retries on a fallback model.
    // Only some models support it (not Haiku), so it is sent only for those.
    ...(SUPPORTS_FALLBACK ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
  };

  try {
    // The EmailDoc schema has more optional/union fields than strict structured output allows
    // (the API caps it at 16), so Claude returns JSON as text and normalizeDoc() validates it.
    const res = await client.beta.messages.create({
      ...base,
      output_config: { effort: EFFORT },
      messages: [{ role: "user", content: [...images, { type: "text" as const, text: content + JSON_REPLY_INSTRUCTION }] }],
    });
    const stop = res.stop_reason;
    let raw: unknown = null;
    if (stop !== "refusal" && stop !== "max_tokens") {
      const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
      raw = extractJson(text);
    }

    if (stop === "refusal") return NextResponse.json({ error: "Claude declined this request. Try rephrasing it." }, { status: 422 });
    if (stop === "max_tokens") return NextResponse.json({ error: "The email was too long to finish. Try a shorter brief." }, { status: 422 });
    if (!raw) return NextResponse.json({ error: "Claude's answer couldn't be read. Please try again." }, { status: 502 });

    const doc = normalizeDoc(raw, brand);
    if (!doc.sections.length) return NextResponse.json({ error: "Claude returned an empty email. Please try again." }, { status: 502 });
    return NextResponse.json({ doc });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) return NextResponse.json({ error: "The Claude API key was rejected." }, { status: 401 });
    if (err instanceof Anthropic.RateLimitError) return NextResponse.json({ error: "Rate limited by the Claude API. Wait a moment and retry." }, { status: 429 });
    if (err instanceof Anthropic.APIError) return NextResponse.json({ error: `Claude API error (${err.status}): ${err.message}` }, { status: 502 });
    if (err instanceof SyntaxError) return NextResponse.json({ error: "Claude's answer wasn't valid JSON. Please try again." }, { status: 502 });
    console.error(err);
    return NextResponse.json({ error: "Something went wrong generating the email." }, { status: 500 });
  }
}

/** Which model runs, and a rough per-call cost, for the confirmation dialog. */
const ESTIMATES: { match: RegExp; label: string; generate: string; edit: string }[] = [
  { match: /^claude-haiku/, label: "Claude Haiku", generate: "under $0.01", edit: "under $0.01" },
  { match: /^claude-sonnet/, label: "Claude Sonnet", generate: "about $0.05–0.08", edit: "about $0.05" },
  { match: /^claude-opus/, label: "Claude Opus", generate: "about $0.10–0.15", edit: "about $0.10" },
  { match: /^claude-fable/, label: "Claude Fable", generate: "about $0.20–0.30", edit: "about $0.20" },
];

export async function GET() {
  const e = ESTIMATES.find((x) => x.match.test(MODEL));
  return NextResponse.json({
    model: MODEL,
    label: e?.label ?? MODEL,
    estimate: { generate: e?.generate ?? "varies by model", edit: e?.edit ?? "varies by model" },
  });
}
