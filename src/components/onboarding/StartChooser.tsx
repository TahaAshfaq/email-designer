"use client";

import Link from "next/link";

/** How to start an email: paste existing content, generate from a prompt, or pick a template. */
const OPTIONS = [
  { start: "paste", emoji: "📋", title: "Paste my email", body: "Already wrote it? Paste the text and Emolu designs around it. Lock the words if they're final.", tone: "bg-candy-50 border-candy-300", chip: "bg-candy-100" },
  { start: "prompt", emoji: "✨", title: "Generate from a prompt", body: "Describe what you want to send. Emolu writes it and designs it in your brand.", tone: "bg-ocean-50 border-ocean-300", chip: "bg-ocean-100" },
  { start: "templates", emoji: "🎨", title: "Start with a template", body: "Pick one of eight designed templates, already in your brand, and make it yours.", tone: "bg-amber-50 border-amber-300", chip: "bg-amber-100" },
];

export type StartKind = "paste" | "prompt" | "templates";

export function StartChooser({ animated = true, onPick }: { animated?: boolean; onPick?: (k: StartKind) => void }) {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {OPTIONS.map((o, i) => {
        const Tag = onPick ? "button" : Link;
        return (
        <Tag key={o.start} href={`/app?start=${o.start}`} type={onPick ? "button" : undefined} onClick={onPick ? () => onPick(o.start as StartKind) : undefined}
          className={`group relative flex flex-col rounded-[28px] border-2 border-b-[6px] p-7 text-left transition duration-300 hover:-translate-y-1.5 hover:rotate-[-0.8deg] active:translate-y-0.5 ${o.tone} ${animated ? "ob-pop" : ""}`}
          style={animated ? { animationDelay: `${150 + i * 110}ms` } : undefined}>
          <span className={`grid h-16 w-16 place-items-center rounded-2xl text-[32px] transition duration-300 group-hover:scale-110 group-hover:rotate-[-8deg] ${o.chip}`}>{o.emoji}</span>
          <span className="mt-6 font-fun text-[24px] font-semibold leading-tight text-ink">{o.title}</span>
          <span className="mt-2 text-[15.5px] leading-relaxed text-ink/65">{o.body}</span>
          <span className="mt-6 font-fun text-[16px] font-semibold text-candy-700 transition group-hover:translate-x-1">Let&apos;s go →</span>
        </Tag>
        );
      })}
    </div>
  );
}
