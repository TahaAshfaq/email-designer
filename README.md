# AI Email Designer

Describe an email in plain words and get a professionally designed, on-brand, fully editable email that works in Gmail, Apple Mail and Outlook.

## Run it

```bash
npm install
cp .env.example .env.local   # then add your ANTHROPIC_API_KEY
npm run dev
```

Open http://localhost:3000. Templates and the editor work without a key; AI generation and AI edits need `ANTHROPIC_API_KEY`.

## How it works

```
prompt ──► Claude (structured output) ──► EmailDoc JSON ──► renderer ──► MJML ──► email-safe HTML
                ▲                              │
     chat edits ┘                    visual editor edits
```

- **The AI never writes HTML.** It returns an `EmailDoc` (`src/lib/email/schema.ts`): a subject, preheader, theme, and a list of sections chosen from a fixed library (hero, features, CTA, stats, quote, products, event, signature, footer…), each with layout variants.
- **The renderer owns design quality** (`src/lib/email/render.ts`, `tokens.ts`). Four style presets (minimal, bold, editorial, playful), automatic color contrast, card or full-width layouts, and mobile stacking. MJML compiles it into table-based HTML with inline styles.
- **Editing** happens on the same document: click any text in the preview to edit it in place; select a section to change its layout, background, spacing and content in the inspector; drag sections to reorder; undo/redo with ⌘Z.
- **AI edits** (“make it more premium”, “shorten the hero”) send the current document back to Claude, which changes only what's needed. If a section is selected, the edit is scoped to that section.

## Where things live

| Path | What |
|---|---|
| `src/lib/email/schema.ts` | Email document + brand schema (Zod) |
| `src/lib/email/render.ts` | Document → MJML, section designs |
| `src/lib/email/tokens.ts` | Colors, type scale, presets |
| `src/lib/email/templates.ts` | Starter templates |
| `src/lib/ai/prompt.ts` | Design-director system prompt |
| `src/app/api/generate` | Claude generation + edit endpoint |
| `src/app/api/render` | Compiles a document to HTML |
| `src/components/studio/*` | The editor UI |

`npm run render:templates <dir>` writes every template to HTML files for quick visual checks.

## Not built yet

Gmail OAuth drafts, accounts and saved emails (everything is in localStorage for now), image upload and AI images, brand import from a URL, pre-send checks.
