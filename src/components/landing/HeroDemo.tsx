"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Loader2, Paperclip } from "lucide-react";
import { StyleKey } from "@/lib/email/styles";
import { showcaseUrl } from "@/lib/landing/showcase";

/** Different kinds of email, each designed from its own one-line prompt. */
const DEMOS: { label: string; prompt: string; t: string; s: StyleKey }[] = [
  { label: "🚀 Product launch", prompt: "Announce our Workflows launch to customers. Upbeat, with a demo link.", t: "launch", s: "bold" },
  { label: "📰 Newsletter", prompt: "Our March product newsletter: three highlights and a lesson we learned.", t: "newsletter", s: "editorial" },
  { label: "🎟️ Event invite", prompt: "Invite the community to Builders' Night in SF, with an RSVP button.", t: "event", s: "playful" },
  { label: "🤝 Sales follow-up", prompt: "A short, personal follow-up to a lead who asked about pricing.", t: "outreach", s: "personal" },
];
const RENDER_W = 640;
const HOLD_MS = 5200;

type Win = Window & { __assemble?: () => void; __show?: () => void; __reset?: () => void };

/**
 * The hero's live demo: a prompt types itself, the email designs itself section by section,
 * then the next kind of email follows. All emails are real renders.
 */
export function HeroDemo() {
  const [item, setItem] = useState(0); // the prompt being typed / designed
  const [shown, setShown] = useState<number | null>(null); // the email on screen
  const [typed, setTyped] = useState(0);
  const [phase, setPhase] = useState<"typing" | "designing" | "done">("typing");
  const [paused, setPaused] = useState(false);
  const [scale, setScale] = useState(0.85);
  const box = useRef<HTMLDivElement>(null);
  const frames = useRef<(HTMLIFrameElement | null)[]>([]);
  const ready = useRef<boolean[]>([]);
  const pending = useRef<number | null>(null);
  const reduced = useRef(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / RENDER_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const win = (i: number) => frames.current[i]?.contentWindow as Win | null;
  const build = (i: number, instant = false) => {
    if (!ready.current[i]) { pending.current = i; return; }
    const w = win(i);
    if (instant || reduced.current) w?.__show?.();
    else { w?.__reset?.(); w?.__assemble?.(); }
  };

  // Type the current prompt, "press" design, then build that email.
  useEffect(() => {
    if (paused) return;
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const text = DEMOS[item]!.prompt;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let i = 0;
    const id = setInterval(() => {
      i = reduced.current ? text.length : i + 1;
      setTyped(i);
      if (i >= text.length) {
        clearInterval(id);
        timers.push(setTimeout(() => setPhase("designing"), reduced.current ? 0 : 300));
        timers.push(setTimeout(() => { setPhase("done"); setShown(item); build(item); }, reduced.current ? 0 : 1100));
        // Then on to the next kind of email.
        if (!reduced.current) timers.push(setTimeout(() => { setPhase("typing"); setTyped(0); setItem((x) => (x + 1) % DEMOS.length); }, 1100 + HOLD_MS));
      }
    }, 30);
    return () => { clearInterval(id); timers.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, paused]);

  const pick = (i: number) => {
    setPaused(true);
    setItem(i);
    setTyped(DEMOS[i]!.prompt.length);
    setPhase("done");
    setShown(i);
    build(i, true);
  };

  const onFrameLoad = (i: number) => {
    ready.current[i] = true;
    if (pending.current === i) { pending.current = null; build(i); }
  };

  const H = 620; // visible height of the email
  const prompt = DEMOS[item]!.prompt;
  return (
    <div className="card3d overflow-hidden shadow-[0_30px_80px_-40px_rgba(197,13,191,.45)]">
      {/* prompt bar */}
      <div className="flex items-center gap-3 border-b-2 border-[#EFE3F3] bg-candy-50 px-4 py-3.5 sm:px-5">
        <Paperclip size={18} className="hidden shrink-0 text-candy-700/50 sm:block" />
        <div className="min-w-0 flex-1 truncate text-left font-display text-[14.5px] text-ink sm:text-[15.5px]" aria-live="polite">
          {prompt.slice(0, typed)}
          {phase === "typing" && <span className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[3px] animate-pulse bg-candy-600" />}
        </div>
        <span className={`btn3d btn3d-pink h-10 shrink-0 px-4 text-[14px] ${phase === "designing" ? "translate-y-[5px] !shadow-[0_1px_0_0_#C50DBF]" : ""}`} aria-hidden>
          {phase === "designing" ? <><Loader2 size={15} className="animate-spin" /> Designing</> : <><ArrowUp size={15} strokeWidth={2.6} /> Design it</>}
        </span>
      </div>

      {/* the email */}
      <div className="relative bg-[repeating-linear-gradient(45deg,#FFF7FE_0_12px,#FFFFFF_12px_24px)] px-3 pt-5 sm:px-8">
        <div ref={box} className="relative mx-auto max-w-[600px] overflow-hidden rounded-t-[20px] bg-white shadow-[0_0_0_2px_#EFE3F3]" style={{ height: H }}>
          {DEMOS.map((d, i) => (
            <iframe
              key={d.t}
              ref={(el) => { frames.current[i] = el; }}
              src={showcaseUrl(d.t, d.s, "northwind", { assemble: true })}
              loading={i === 0 ? "eager" : "lazy"}
              title={i === shown ? `${d.label.replace(/^\S+\s/, "")} email designed by Emolu` : ""}
              aria-hidden={i !== shown}
              tabIndex={-1}
              scrolling="no"
              onLoad={() => onFrameLoad(i)}
              className="pointer-events-none absolute left-0 top-0 origin-top-left border-0 transition-opacity duration-500"
              style={{ width: RENDER_W, height: 1400, transform: `scale(${scale})`, opacity: i === shown ? 1 : 0 }}
            />
          ))}
          {shown === null && (
            <div className="absolute inset-0 grid place-items-center text-center">
              <div className="font-fun text-[18px] font-medium text-candy-700/60">Your email appears here ✨</div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white to-transparent" />
        </div>
      </div>

      {/* kinds of email */}
      <div className="flex flex-wrap items-center justify-center gap-2 border-t-2 border-[#EFE3F3] bg-white px-4 py-4">
        {DEMOS.map((d, i) => {
          const on = i === item;
          return (
            <button key={d.t} type="button" aria-pressed={on} onClick={() => pick(i)}
              className={`rounded-full px-3.5 py-1.5 font-fun text-[14.5px] font-semibold transition ${on ? "bg-candy-500 text-white shadow-[0_3px_0_0_#C50DBF]" : "bg-candy-50 text-ink/70 hover:bg-candy-100"}`}>
              {d.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
