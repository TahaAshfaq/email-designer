"use client";

import { Sparkles } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "../ui";

export interface PendingRun {
  /** What the AI will do, e.g. "Design a new email". */
  action: string;
  /** The user's request, shown so they can check it before paying for it. */
  detail: string;
  /** The model that will run, e.g. "Claude Haiku". */
  model: string | null;
  /** Rough cost of one run, shown to the user. */
  estimate: string;
  run: () => void;
}

/** Asks before every Claude API call. "Run once" runs exactly this one request. */
export function ConfirmRunDialog({ pending, onClose }: { pending: PendingRun; onClose: () => void }) {
  const yes = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    yes.current?.focus();
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-zinc-950/30 p-4 backdrop-blur-[2px]" onMouseDown={onClose}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-run-title"
        aria-describedby="confirm-run-desc"
        onMouseDown={(e) => e.stopPropagation()}
        className="rise w-full max-w-[420px] overflow-hidden rounded-2xl bg-white shadow-[0_30px_80px_-20px_rgba(0,0,0,.4)] ring-1 ring-zinc-200"
      >
        <div className="px-5 pb-4 pt-5">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Sparkles size={17} />
          </div>
          <h2 id="confirm-run-title" className="text-[16px] font-semibold tracking-[-0.01em] text-zinc-900">Run Claude once?</h2>
          <p id="confirm-run-desc" className="mt-1 text-[13px] leading-relaxed text-zinc-600">
            {pending.action}. This makes one call to the Claude API on your key.
          </p>
          <div className="mt-3 rounded-lg bg-zinc-50 px-3 py-2 text-[12.5px] leading-relaxed text-zinc-700 ring-1 ring-zinc-200">
            <span className="line-clamp-3">“{pending.detail}”</span>
          </div>
          <p className="mt-3 text-[12px] text-zinc-500">{pending.model && <>Model: <span className="font-medium text-zinc-700">{pending.model}</span> · </>}Estimated cost: <span className="font-medium text-zinc-700">{pending.estimate}</span></p>
        </div>
        <div className="flex justify-end gap-2 border-t border-zinc-100 bg-zinc-50/60 px-5 py-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button ref={yes} variant="primary" onClick={() => { onClose(); pending.run(); }}>
            Yes, run once
          </Button>
        </div>
      </div>
    </div>
  );
}
