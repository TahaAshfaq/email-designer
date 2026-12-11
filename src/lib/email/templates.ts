import { normalizeDoc } from "./defaults";
import { Brand, EmailDoc } from "./schema";

/**
 * Starter templates. Hand-written example documents that show off the design system and
 * double as the template library. Brand values (name, address, site) are filled in at use.
 */
export interface Template {
  id: string;
  name: string;
  purpose: string;
  build: (brand: Brand) => EmailDoc;
}

const site = (b: Brand) => b.website ?? "https://example.com";

export const TEMPLATES: Template[] = [
  {
    id: "launch",
    name: "Product launch",
    purpose: "Announcement",
    build: (b) =>
      normalizeDoc(
        {
          theme: { preset: "bold", layout: "card", corners: "round", buttonShape: "pill" },
          sections: [
            { type: "header", variant: "logo-left-links", background: "canvas", padding: "compact", links: [{ label: "Product", url: site(b) }, { label: "Pricing", url: site(b) }] },
            {
              type: "hero", variant: "centered", background: "primary", padding: "spacious", align: "center",
              eyebrow: "New · Workflows", headline: "Automate the busywork. Keep the good parts.",
              subheadline: "Workflows turns the steps your team repeats every day into automations that run on their own.",
              button: { label: "Try Workflows free", url: site(b) }, secondaryLink: { label: "Watch the 2-min demo", url: site(b) },
            },
            {
              type: "features", variant: "grid-3", background: "surface", padding: "spacious", align: "left",
              heading: "Built for how teams actually work", intro: null,
              items: [
                { icon: "⚡", title: "Triggers", body: "Start a workflow from a form, a deal stage, or a schedule." },
                { icon: "🧩", title: "40+ actions", body: "Send emails, update records, post to Slack, and more." },
                { icon: "🛡️", title: "Guardrails", body: "Approvals and audit logs on every run." },
              ],
            },
            {
              type: "stats", variant: "cards", background: "surface", padding: "normal", align: "left", heading: null,
              items: [{ value: "6 hrs", label: "saved per person, per week" }, { value: "3 min", label: "to build your first flow" }, { value: "99.9%", label: "run reliability" }],
            },
            {
              type: "quote", variant: "card", background: "surface", padding: "normal", align: "left",
              quote: "We replaced four internal scripts in an afternoon. The team finally trusts the process again.",
              author: "Priya Shah", role: "VP Operations, Lumen",
            },
            {
              type: "cta", variant: "minimal", background: "surface", padding: "spacious", align: "center",
              headline: "Your first workflow is on us", body: "Free on every plan through March.",
              button: { label: "Start building", url: site(b) }, note: null,
            },
            { type: "footer", variant: "centered", background: "canvas", padding: "normal", align: "center", companyName: b.name, address: b.address, links: [{ label: "Help center", url: site(b) }, { label: "Blog", url: site(b) }], note: "You're receiving this because you have an account.", unsubscribeLabel: "Unsubscribe" },
          ],
        },
        b,
      ),
  },
  {
    id: "newsletter",
    name: "Monthly newsletter",
    purpose: "Newsletter",
    build: (b) =>
      normalizeDoc(
        {
          theme: { preset: "editorial", layout: "card", corners: "soft", buttonShape: "rounded", headingFont: "fraunces" },
          sections: [
            { type: "header", variant: "logo-center", background: "canvas", padding: "compact" },
            {
              type: "hero", variant: "left", background: "surface", padding: "spacious", align: "left",
              eyebrow: "The March Edit", headline: "Small releases, compounding returns",
              subheadline: "This month we shipped less than usual, on purpose. Here's what came out of slowing down.",
              button: null, secondaryLink: null,
            },
            {
              type: "text", variant: "default", background: "surface", padding: "compact", align: "left", heading: null,
              body: "Hi there,\n\nWe spent March fixing the things you told us were *almost* right. The result: faster search, calmer notifications, and an editor that finally keeps up with how fast you type.\n\nHere are the three changes worth knowing about.",
            },
            {
              type: "features", variant: "numbered", background: "surface", padding: "normal", align: "left", heading: null, intro: null,
              items: [
                { icon: null, title: "Search that reads your mind", body: "Results now rank by what you open most, not just what matches." },
                { icon: null, title: "Quiet hours", body: "Notifications pause automatically outside your working hours." },
                { icon: null, title: "A faster editor", body: "Typing latency is down 60%. You'll feel it on large docs." },
              ],
            },
            {
              type: "text", variant: "callout", background: "surface", padding: "normal", align: "left", heading: "One lesson",
              body: "Every feature we cut this month made the remaining ones better. **Fewer, finished things** beat many half-done ones.",
            },
            { type: "divider", variant: "line", background: "surface", padding: "compact" },
            {
              type: "text", variant: "default", background: "surface", padding: "normal", align: "left", heading: "On our reading list",
              body: "- [The Art of Finishing](https://example.com) — on why done is a feature\n- [Calm Technology](https://example.com) — designing for attention\n- [Shape Up](https://example.com) — how small teams ship",
            },
            { type: "signature", variant: "card", background: "surface", padding: "normal", signoff: "Until next month,", name: "Maya Chen", title: "Head of Product", company: b.name },
            { type: "footer", variant: "centered", background: "canvas", padding: "normal", align: "center", companyName: b.name, address: b.address, links: [{ label: "View in browser", url: site(b) }, { label: "Archive", url: site(b) }], note: "You're getting this because you subscribed to product updates.", unsubscribeLabel: "Unsubscribe" },
          ],
        },
        b,
      ),
  },
  {
    id: "outreach",
    name: "Sales outreach",
    purpose: "Sales",
    build: (b) =>
      normalizeDoc(
        {
          theme: { preset: "minimal", layout: "full", corners: "soft", buttonShape: "rounded" },
          sections: [
            {
              type: "text", variant: "default", background: "surface", padding: "normal", align: "left", heading: null,
              body: "Hi Jordan,\n\nI noticed Acme doubled the customer success team this year — congrats. Teams growing that fast usually hit the same wall: new customers wait days for setup while CSMs copy the same steps by hand.\n\nWe helped **Lumen** cut onboarding from 9 days to 2 by automating those steps. Three things made the difference:",
            },
            {
              type: "features", variant: "list", background: "surface", padding: "compact", align: "left", heading: null, intro: null,
              items: [
                { icon: "✓", title: "Setup runs itself", body: "Accounts, permissions and welcome emails go out the moment a deal closes." },
                { icon: "✓", title: "CSMs see what's stuck", body: "One view of every customer that hasn't finished setup." },
                { icon: "✓", title: "Live in a week", body: "No engineering time needed from your side." },
              ],
            },
            {
              type: "text", variant: "default", background: "surface", padding: "compact", align: "left", heading: null,
              body: "Worth a 20-minute call next week to see if it fits? If timing's off, no worries — just reply and I'll stop here.",
            },
            {
              type: "cta", variant: "minimal", background: "surface", padding: "compact", align: "left",
              headline: "Pick a time that works", body: null, button: { label: "Book 20 minutes", url: site(b) }, note: null,
            },
            { type: "signature", variant: "card", background: "surface", padding: "normal", signoff: "Best,", name: "Sam Patel", title: "Account Executive", company: b.name, email: "sam@example.com" },
          ],
        },
        b,
      ),
  },
  {
    id: "event",
    name: "Event invitation",
    purpose: "Event",
    build: (b) =>
      normalizeDoc(
        {
          theme: { preset: "playful", layout: "card", corners: "round", buttonShape: "pill" },
          sections: [
            { type: "header", variant: "logo-center", background: "canvas", padding: "compact" },
            {
              type: "hero", variant: "centered", background: "surface", padding: "spacious", align: "center",
              eyebrow: "You're invited", headline: "Builders' Night, San Francisco",
              subheadline: "An evening of live demos, honest talks and dinner with the people building what's next.",
              button: { label: "Save your seat", url: site(b) }, secondaryLink: null,
            },
            {
              type: "event", variant: "ticket", background: "surface", padding: "normal", align: "left",
              title: "Builders' Night", date: "Thursday, March 12", time: "6:00 – 9:00 PM", location: "The Foundry, 500 Howard St",
              description: null, button: null,
            },
            {
              type: "features", variant: "grid-3", background: "tint", padding: "spacious", align: "center",
              heading: "What to expect", intro: null,
              items: [
                { icon: "🎤", title: "3 short talks", body: "Founders share what worked and what didn't." },
                { icon: "🛠️", title: "Live demos", body: "See new features before anyone else." },
                { icon: "🍜", title: "Dinner", body: "Food, drinks and time to meet people." },
              ],
            },
            {
              type: "cta", variant: "card", background: "surface", padding: "spacious", align: "center",
              headline: "Only 60 seats", body: "Spots usually go within a week. Bring a teammate if you like.",
              button: { label: "RSVP now", url: site(b) }, note: "Can't make it? We'll send the recording.",
            },
            { type: "footer", variant: "centered", background: "canvas", padding: "normal", align: "center", companyName: b.name, address: b.address, links: [], note: "You're receiving this because you're part of our community.", unsubscribeLabel: "Unsubscribe" },
          ],
        },
        b,
      ),
  },
  {
    id: "welcome",
    name: "Welcome email",
    purpose: "Onboarding",
    build: (b) =>
      normalizeDoc(
        {
          theme: { preset: "playful", layout: "card", corners: "round", buttonShape: "pill" },
          sections: [
            { type: "header", variant: "logo-center", background: "canvas", padding: "compact" },
            {
              type: "hero", variant: "centered", background: "tint", padding: "spacious", align: "center",
              eyebrow: "Welcome aboard", headline: `You're in. Let's make ${b.name} yours.`,
              subheadline: "Three quick steps and you'll be set up in under five minutes.",
              button: { label: "Finish setting up", url: site(b) }, secondaryLink: null, imageUrl: null, imageAlt: null,
            },
            {
              type: "features", variant: "numbered", background: "surface", padding: "normal", align: "left", heading: "Your first five minutes", intro: null,
              items: [
                { icon: null, title: "Add your team", body: "Invite the people you work with so everything stays in one place." },
                { icon: null, title: "Connect your tools", body: "Bring in the apps you already use. It takes one click each." },
                { icon: null, title: "Try your first workflow", body: "Pick a ready-made one and watch it run." },
              ],
            },
            {
              type: "quote", variant: "card", background: "surface", padding: "normal", align: "left",
              quote: "Setup took us ten minutes and we haven't looked back since.", author: "Priya Shah", role: "Operations Lead", avatarUrl: null,
            },
            {
              type: "cta", variant: "minimal", background: "surface", padding: "normal", align: "center",
              headline: "Questions? Just reply.", body: "A real person reads every reply, usually within a few hours.", button: { label: "Open my account", url: site(b) }, note: null,
            },
            { type: "footer", variant: "centered", background: "canvas", padding: "normal", align: "center", companyName: b.name, address: b.address, links: [{ label: "Help center", url: site(b) }], note: "You're receiving this because you just created an account.", unsubscribeLabel: "Unsubscribe" },
          ],
        },
        b,
      ),
  },
  {
    id: "sale",
    name: "Seasonal sale",
    purpose: "Promotion",
    build: (b) =>
      normalizeDoc(
        {
          theme: { preset: "bold", layout: "card", corners: "round", buttonShape: "pill" },
          sections: [
            { type: "header", variant: "logo-left-links", background: "canvas", padding: "compact", links: [{ label: "Shop", url: site(b) }, { label: "Plans", url: site(b) }] },
            {
              type: "hero", variant: "centered", background: "primary", padding: "spacious", align: "center",
              eyebrow: "Spring sale · Ends March 31", headline: "30% off every annual plan",
              subheadline: "Lock in this year's price for your whole team before the offer ends.",
              button: { label: "Upgrade and save", url: site(b) }, secondaryLink: null, imageUrl: null, imageAlt: null,
            },
            {
              type: "products", variant: "grid-2", background: "surface", padding: "normal", align: "center", heading: "Pick your plan",
              items: [
                { imageUrl: null, title: "Pro, yearly", description: "For individuals who ship every week.", price: "$100 / year (was $144)", button: { label: "Choose Pro", url: site(b) } },
                { imageUrl: null, title: "Team, yearly", description: "Shared workspaces for up to 10 people.", price: "$420 / year (was $600)", button: { label: "Choose Team", url: site(b) } },
              ],
            },
            {
              type: "features", variant: "grid-3", background: "surface", padding: "normal", align: "center", heading: null, intro: null,
              items: [
                { icon: "🔒", title: "Price locked", body: "Your rate holds for the full year." },
                { icon: "↩️", title: "30-day refund", body: "Change your mind? Get it all back." },
                { icon: "⚡", title: "Instant upgrade", body: "New limits apply right away." },
              ],
            },
            {
              type: "cta", variant: "banner", background: "dark", padding: "spacious", align: "center",
              headline: "Offer ends Sunday at midnight", body: "After that, plans go back to full price.", button: { label: "Claim 30% off", url: site(b) }, note: null,
            },
            { type: "footer", variant: "centered", background: "canvas", padding: "normal", align: "center", companyName: b.name, address: b.address, links: [], note: "You're receiving this because you're a customer.", unsubscribeLabel: "Unsubscribe" },
          ],
        },
        b,
      ),
  },
  {
    id: "changelog",
    name: "Product update",
    purpose: "Changelog",
    build: (b) =>
      normalizeDoc(
        {
          theme: { preset: "tech", layout: "card", corners: "sharp", buttonShape: "square" },
          sections: [
            { type: "header", variant: "logo-left-links", background: "surface", padding: "compact", links: [{ label: "Changelog", url: site(b) }, { label: "Docs", url: site(b) }] },
            {
              type: "hero", variant: "left", background: "dark", padding: "normal", align: "left",
              eyebrow: "Changelog · March", headline: "Four things that got faster this month",
              subheadline: "Small, focused improvements based on what you asked for.",
              button: { label: "Read the full changelog", url: site(b) }, secondaryLink: null, imageUrl: null, imageAlt: null,
            },
            {
              type: "features", variant: "list", background: "surface", padding: "normal", align: "left", heading: null, intro: null,
              items: [
                { icon: "⚡", title: "2× faster search", body: "Results now appear as you type, even in large workspaces." },
                { icon: "🔌", title: "Webhooks for every event", body: "Send any change to your own systems in real time." },
                { icon: "🌙", title: "Dark mode everywhere", body: "Including the mobile apps and email notifications." },
                { icon: "🛡️", title: "SSO for all plans", body: "Sign in with your company account, no add-on needed." },
              ],
            },
            {
              type: "text", variant: "callout", background: "surface", padding: "normal", align: "left", heading: "Coming next",
              body: "Shared templates and a faster importer are in testing now. Reply if you'd like early access.",
            },
            { type: "footer", variant: "simple", background: "canvas", padding: "normal", align: "left", companyName: b.name, address: b.address, links: [{ label: "Status", url: site(b) }], note: "You're receiving product updates because you have an account.", unsubscribeLabel: "Unsubscribe" },
          ],
        },
        b,
      ),
  },
  {
    id: "cart",
    name: "Abandoned cart",
    purpose: "E-commerce",
    build: (b) =>
      normalizeDoc(
        {
          theme: { preset: "classic", layout: "card", corners: "sharp", buttonShape: "square" },
          sections: [
            { type: "header", variant: "logo-left", background: "primary", padding: "compact" },
            {
              type: "hero", variant: "left", background: "surface", padding: "normal", align: "left",
              eyebrow: "Still thinking it over?", headline: "You left something in your cart",
              subheadline: "We saved it for you. It's here whenever you're ready.",
              button: { label: "Return to my cart", url: site(b) }, secondaryLink: null, imageUrl: null, imageAlt: null,
            },
            {
              type: "products", variant: "list", background: "surface", padding: "normal", align: "left", heading: null,
              items: [
                { imageUrl: null, title: "Everyday Tote", description: "Canvas, natural · 1 item", price: "$68", button: null },
                { imageUrl: null, title: "Weekend Cap", description: "Washed cotton, navy · 1 item", price: "$32", button: null },
              ],
            },
            {
              type: "features", variant: "grid-3", background: "tint", padding: "normal", align: "center", heading: null, intro: null,
              items: [
                { icon: "🚚", title: "Free shipping", body: "On every order over $50." },
                { icon: "↩️", title: "Easy returns", body: "30 days, no questions asked." },
                { icon: "💬", title: "Real help", body: "Reply to this email anytime." },
              ],
            },
            {
              type: "cta", variant: "card", background: "surface", padding: "normal", align: "center",
              headline: "Your cart is waiting", body: null, button: { label: "Complete my order", url: site(b) }, note: "Items in your cart aren't reserved.",
            },
            { type: "footer", variant: "simple", background: "dark", padding: "normal", align: "left", companyName: b.name, address: b.address, links: [], note: "You're receiving this because you started a checkout.", unsubscribeLabel: "Unsubscribe" },
          ],
        },
        b,
      ),
  },
];
