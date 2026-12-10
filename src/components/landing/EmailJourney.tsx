"use client";
/* eslint-disable @next/next/no-img-element -- static WebP thumbnails of real renders */

import { useEffect, useState } from "react";
import { Loader2, Paperclip } from "lucide-react";
import { Plane } from "./Plane";

/** Each kind of email: its prompt, the plain version people send today, and the Emolu design. */
const JOURNEYS = [
  {
    tab: "🚀 Product launch",
    prompt: "Announce our Workflows launch to customers. Upbeat, with a demo link.",
    subject: "Workflows is here",
    plain: [
      "Hi there,",
      "Workflows is now live! It turns the steps your team repeats every day into automations that run on their own.",
      "What you get:\n- Triggers: start a workflow from a form, a deal stage or a schedule\n- 40+ actions: send emails, update records, post to Slack\n- Guardrails: approvals and audit logs on every run",
      "Try it free: https://northwind.com/workflows",
      "Thanks,\nThe Northwind team",
    ],
    after: "/showcase/launch-bold-northwind.webp",
  },
  {
    tab: "📰 Newsletter",
    prompt: "Our March product newsletter: three highlights and a lesson we learned.",
    subject: "The March Edit",
    plain: [
      "Hi there,",
      "We spent March fixing the things you told us were almost right: faster search, calmer notifications, and a faster editor.",
      "1. Search now ranks by what you open most\n2. Quiet hours pause notifications after work\n3. Typing latency is down 60%",
      "One lesson: fewer, finished things beat many half-done ones.",
      "Until next month,\nMaya, Head of Product",
    ],
    after: "/showcase/newsletter-elegant-northwind.webp",
  },
  {
    tab: "🎟️ Event invite",
    prompt: "Invite the community to Builders' Night in SF, with an RSVP button.",
    subject: "You're invited: Builders' Night",
    plain: [
      "Hi everyone,",
      "You're invited to Builders' Night in San Francisco: live demos, honest talks and dinner.",
      "When: Thursday, March 12, 6–9 PM\nWhere: The Foundry, 500 Howard St",
      "Only 60 seats, so RSVP here: https://northwind.com/rsvp",
      "See you there,\nThe Northwind team",
    ],
    after: "/showcase/event-playful-northwind.webp",
  },
  {
    tab: "🤝 Sales follow-up",
    prompt: "A short, personal follow-up to a lead who asked about pricing.",
    subject: "Quick question about onboarding at Acme",
    plain: [
      "Hi Jordan,",
      "Congrats on doubling the customer success team this year. Teams growing that fast usually hit the same wall: setup takes days.",
      "We helped Lumen cut onboarding from 9 days to 2 by automating those steps.",
      "Worth a 20-minute call next week?",
      "Best,\nSam",
    ],
    after: "/showcase/outreach-personal-northwind.webp",
  },
];

const TYPE_MS = 28;
const HOLD_MS = 8400;

/** The plain-text email, sized to its panel so it scales like the images beside it. */
function PlainEmail({ j }: { j: (typeof JOURNEYS)[number] }) {
  return (
    <div className="h-full bg-white px-[8%] py-[7%] text-left font-[Arial,Helvetica,sans-serif] text-[4.3cqw] leading-[1.5] text-[#222]">
      <div className="border-b border-zinc-200 pb-[3cqw] text-[3.8cqw] text-zinc-500">
        <div><b className="font-semibold text-zinc-700">From:</b> Northwind</div>
        <div className="truncate"><b className="font-semibold text-zinc-700">Subject:</b> {j.subject}</div>
      </div>
      {j.plain.map((p, i) => (
        <p key={i} className="mt-[3.6cqw] whitespace-pre-line">{p.split(/(https?:\/\/\S+)/).map((part, k) => (/^https?:/.test(part) ? <span key={k} className="text-[#1a0dab] underline">{part}</span> : part))}</p>
      ))}
    </div>
  );
}

function Label({ n, children, pink = false }: { n: number; children: React.ReactNode; pink?: boolean }) {
  return (
    <div className={`mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 font-fun text-[14px] font-semibold ${pink ? "bg-candy-100 text-candy-700" : "bg-white text-ink/60 ring-2 ring-[#EFE3F3]"}`}>
      <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] ${pink ? "bg-candy-500 text-white" : "bg-zinc-100 text-ink/50"}`}>{n}</span>
      {children}
    </div>
  );
}

/**
 * Section 2: the same email three ways. Left, the plain email people send today; middle,
 * Emolu scanning it into a design; right, the finished on-brand email. Cycles through
 * kinds of email; the tabs jump between them.
 */
export function EmailJourney() {
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState(0);
  const [run, setRun] = useState(false); // the scan + reveal are playing
  const [paused, setPaused] = useState(false);
  const [round, setRound] = useState(0); // restarts the CSS animations
  const j = JOURNEYS[idx]!;

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let i = 0;
    const id = setInterval(() => {
      i = reduced ? j.prompt.length : i + 1;
      setTyped(i);
      if (i >= j.prompt.length) {
        clearInterval(id);
        timers.push(setTimeout(() => setRun(true), reduced ? 0 : 250));
        if (!paused && !reduced) timers.push(setTimeout(() => { setRun(false); setTyped(0); setIdx((x) => (x + 1) % JOURNEYS.length); setRound((r) => r + 1); }, 250 + HOLD_MS));
      }
    }, TYPE_MS);
    return () => { clearInterval(id); timers.forEach(clearTimeout); };
  }, [idx, paused, round, j.prompt.length]);

  const pick = (i: number) => { setPaused(true); setRun(false); setTyped(0); setIdx(i); setRound((r) => r + 1); };

  return (
    <div className="relative">
      <div className="overflow-hidden rounded-[30px] border-2 border-[#EFE3F3] bg-white shadow-[0_40px_90px_-40px_rgba(197,13,191,.45)]">
        {/* prompt bar */}
        <div className="flex items-center gap-3 border-b-2 border-[#EFE3F3] bg-candy-50 px-5 py-4 sm:px-7">
          <Paperclip size={18} className="hidden shrink-0 text-candy-700/50 sm:block" />
          <div className="min-w-0 flex-1 truncate font-display text-[15px] text-ink sm:text-[16px]" aria-live="polite">
            {j.prompt.slice(0, typed)}
            {!run && <span className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[3px] animate-pulse bg-candy-600" />}
          </div>
          <span className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-candy-500 px-4 font-fun text-[14px] font-semibold text-white shadow-[0_3px_0_0_#C50DBF]" aria-hidden>
            {run ? <><Loader2 size={14} className="animate-spin" /> Designing</> : "Design it"}
          </span>
        </div>

        {/* three panels */}
        <div key={round} className={`grid gap-5 bg-[repeating-linear-gradient(-35deg,#FFF7FE_0_23px,#FFFFFF_23px_46px)] px-5 pb-6 pt-6 sm:pb-28 sm:grid-cols-3 sm:px-7 ${run ? "ej-run" : ""}`}>
          <div className="hidden sm:block">
            <Label n={1}>Your email today</Label>
            <div className="aspect-[640/900] overflow-hidden rounded-[22px] border border-[#E0E0E0] bg-white [container-type:inline-size]"><PlainEmail j={j} /></div>
          </div>
          <div>
            <Label n={2}>Emolu designs it</Label>
            <div className="relative aspect-[640/900] overflow-hidden rounded-[22px] border border-[#E0E0E0] bg-white [container-type:inline-size]">
              <img src={j.after} alt="" width={640} height={900} className="absolute inset-0 h-full w-full object-cover object-top" />
              <div className="ej-plain absolute inset-0"><PlainEmail j={j} /></div>
              <div className="ej-scan pointer-events-none absolute inset-x-0 top-0" aria-hidden>
                <div className="absolute inset-x-0 -top-20 h-20 bg-gradient-to-b from-transparent to-candy-300/30" />
                <div className="h-[3px] w-full bg-gradient-to-r from-candy-500 via-[#C084FC] to-ocean-500 shadow-[0_0_16px_4px_rgba(245,85,234,.55),0_0_30px_8px_rgba(66,167,255,.35)]" />
                <div className="absolute right-2 top-[-15px]"><Plane size={30} className="-scale-x-100" /></div>
              </div>
            </div>
          </div>
          <div className="hidden sm:block">
            <Label n={3} pink>On-brand & ready ✨</Label>
            <div className="relative aspect-[640/900] overflow-hidden rounded-[22px] border border-[#E0E0E0] bg-white">
              <div className="absolute inset-0 grid place-items-center px-6 text-center font-fun text-[16px] font-medium text-candy-700/50">Your designed email lands here</div>
              <img src={j.after} alt={`The ${j.tab.replace(/^\S+\s/, "").toLowerCase()} designed by Emolu`} width={640} height={900} className="ej-final absolute inset-0 h-full w-full object-cover object-top" />
              <span className="ej-ready absolute bottom-4 left-1/2 whitespace-nowrap rounded-full border-2 border-b-4 border-candy-300 bg-white px-3 py-1 font-fun text-[14px] font-semibold text-candy-700">✓ Copied for Gmail</span>
            </div>
          </div>
        </div>
      </div>

      {/* kinds of email */}
      {/* On phones the tabs sit under the card; from sm they float on its bottom edge. */}
      <div className="relative mt-4 flex justify-center sm:absolute sm:inset-x-0 sm:bottom-6 sm:mt-0 sm:px-4">
        <div className="flex flex-wrap justify-center gap-1.5 rounded-[28px] border-2 border-[#EFE3F3] bg-white p-1.5 shadow-lg">
          {JOURNEYS.map((x, i) => (
            <button key={x.tab} type="button" aria-pressed={i === idx} onClick={() => pick(i)}
              className={`rounded-full px-3.5 py-1.5 font-fun text-[14px] font-semibold transition ${i === idx ? "bg-candy-500 text-white shadow-[0_3px_0_0_#C50DBF]" : "text-ink/65 hover:bg-candy-50"}`}>
              {x.tab}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
