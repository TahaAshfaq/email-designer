"use client";

import { useEffect, useState } from "react";
import { STYLES, StyleKey } from "@/lib/email/styles";
import { showcaseUrl } from "@/lib/landing/showcase";
import { EmailFrame } from "./EmailFrame";

/** Pick a style, see the same email redesigned. Other styles are warmed in the background. */
export function StyleGallery() {
  const [k, setK] = useState<StyleKey>("bold");
  useEffect(() => {
    const id = setTimeout(() => STYLES.forEach((s) => fetch(showcaseUrl("launch", s.key)).catch(() => {})), 1500);
    return () => clearTimeout(id);
  }, []);
  const cur = STYLES.find((s) => s.key === k)!;
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[300px_1fr] lg:gap-12">
      <div role="tablist" aria-label="Email styles" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-1">
        {STYLES.map((s) => {
          const on = s.key === k;
          return (
            <button key={s.key} role="tab" aria-selected={on} onClick={() => setK(s.key)}
              className={`group rounded-xl px-4 py-3 text-left transition ${on ? "bg-white shadow-[0_1px_2px_rgba(0,0,0,.05),0_8px_24px_-12px_rgba(79,70,229,.35)] ring-1 ring-brand-200" : "hover:bg-white/70"}`}>
              <div className={`font-display text-[15px] font-semibold ${on ? "text-brand-700" : "text-zinc-800"}`}>{s.name}</div>
              <div className="text-[13px] text-zinc-500">{s.desc}</div>
            </button>
          );
        })}
      </div>
      <div className="relative">
        <div className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,.06),0_30px_60px_-30px_rgba(0,0,0,.35)] ring-1 ring-zinc-900/5">
          <div className="flex h-10 items-center gap-1.5 border-b border-zinc-100 bg-zinc-50/80 px-4">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-200" /><span className="h-2.5 w-2.5 rounded-full bg-zinc-200" /><span className="h-2.5 w-2.5 rounded-full bg-zinc-200" />
            <span className="ml-3 text-[12px] font-medium text-zinc-400">Product launch · {cur.name}</span>
          </div>
          <EmailFrame src={showcaseUrl("launch", k)} title={`Product launch email in the ${cur.name} style`} maxHeight={760} />
        </div>
      </div>
    </div>
  );
}
