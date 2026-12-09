"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Loader2, Paperclip } from "lucide-react";
import { STYLES, StyleKey } from "@/lib/email/styles";
import { showcaseUrl } from "@/lib/landing/showcase";

const PROMPT = "Announce our Workflows launch to customers. Upbeat, with a demo link.";
const ORDER: StyleKey[] = ["bold", "playful", "editorial", "elegant", "tech", "classic", "minimal", "personal"];
const RENDER_W = 640;

type Win = Window & { __assemble?: () => void; __show?: () => void };

/**
 * The hero's live demo: a prompt types itself, the email assembles section by section, then
 * the same email cycles through the styles. All emails are real renders.
 */
export function HeroDemo() {
  const [typed, setTyped] = useState(0);
  const [phase, setPhase] = useState<"typing" | "designing" | "done">("typing");
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [scale, setScale] = useState(0.85);
  const [mounted, setMounted] = useState(1); // how many style frames have a src yet
  const box = useRef<HTMLDivElement>(null);
  const frames = useRef<(HTMLIFrameElement | null)[]>([]);
  const firstReady = useRef(false);
  const wantAssemble = useRef(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / RENDER_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const assemble = () => {
    const w = frames.current[0]?.contentWindow as Win | null;
    if (firstReady.current && w?.__assemble) w.__assemble();
    else wantAssemble.current = true;
  };

  // Type the prompt, "press" design, then assemble the first email.
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let i = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const id = setInterval(() => {
      i = reduced ? PROMPT.length : i + 1;
      setTyped(i);
      if (i >= PROMPT.length) {
        clearInterval(id);
        timers.push(setTimeout(() => setPhase("designing"), reduced ? 0 : 350));
        timers.push(setTimeout(() => { setPhase("done"); assemble(); setMounted(ORDER.length); }, reduced ? 0 : 1250));
      }
    }, 34);
    return () => { clearInterval(id); timers.forEach(clearTimeout); };
     
  }, []);

  // Cycle the styles once the email is built.
  useEffect(() => {
    if (phase !== "done" || paused) return;
    const id = setInterval(() => setActive((a) => (a + 1) % ORDER.length), 3400);
    return () => clearInterval(id);
  }, [phase, paused]);

  const onFrameLoad = (i: number) => {
    const w = frames.current[i]?.contentWindow as Win | null;
    if (i === 0) {
      firstReady.current = true;
      if (wantAssemble.current) w?.__assemble?.();
    }
  };

  const H = 620; // visible height of the email
  return (
    <div className="card3d overflow-hidden shadow-[0_30px_80px_-40px_rgba(197,13,191,.45)]">
      {/* prompt bar */}
      <div className="flex items-center gap-3 border-b-2 border-[#EFE3F3] bg-candy-50 px-4 py-3.5 sm:px-5">
        <Paperclip size={18} className="hidden shrink-0 text-candy-700/50 sm:block" />
        <div className="min-w-0 flex-1 truncate text-left font-display text-[14.5px] text-ink sm:text-[15.5px]">
          {PROMPT.slice(0, typed)}
          {phase === "typing" && <span className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[3px] animate-pulse bg-candy-600" />}
        </div>
        <span className={`btn3d btn3d-pink h-10 shrink-0 px-4 text-[14px] ${phase === "designing" ? "translate-y-[5px] !shadow-[0_1px_0_0_#C50DBF]" : ""}`} aria-hidden>
          {phase === "designing" ? <><Loader2 size={15} className="animate-spin" /> Designing</> : <><ArrowUp size={15} strokeWidth={2.6} /> Design it</>}
        </span>
      </div>

      {/* the email, cycling through styles */}
      <div className="relative bg-[repeating-linear-gradient(45deg,#FFF7FE_0_12px,#FFFFFF_12px_24px)] px-3 pt-5 sm:px-8">
        <div ref={box} className="relative mx-auto max-w-[600px] overflow-hidden rounded-t-[20px] bg-white shadow-[0_0_0_2px_#EFE3F3]" style={{ height: H }}>
          {ORDER.map((s, i) => (
            <iframe
              key={s}
              ref={(el) => { frames.current[i] = el; }}
              src={i < mounted ? showcaseUrl("launch", s, "northwind", { assemble: i === 0 }) : undefined}
              title={i === active ? `Email in the ${s} style` : ""}
              aria-hidden={i !== active}
              tabIndex={-1}
              scrolling="no"
              onLoad={() => onFrameLoad(i)}
              className="pointer-events-none absolute left-0 top-0 origin-top-left border-0 transition-opacity duration-700"
              style={{ width: RENDER_W, height: 1400, transform: `scale(${scale})`, opacity: i === active && (i > 0 || phase !== "typing") ? 1 : 0 }}
            />
          ))}
          {phase === "typing" && (
            <div className="absolute inset-0 grid place-items-center text-center">
              <div className="font-fun text-[18px] font-medium text-candy-700/60">Your email appears here ✨</div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white to-transparent" />
        </div>
      </div>

      {/* style chips */}
      <div className="flex flex-wrap items-center justify-center gap-2 border-t-2 border-[#EFE3F3] bg-white px-4 py-4">
        <span className="mr-1 font-fun text-[14px] font-semibold text-ink/50">Style:</span>
        {ORDER.map((s, i) => {
          const on = i === active && phase === "done";
          const name = STYLES.find((x) => x.key === s)!.name;
          return (
            <button key={s} type="button" aria-pressed={on}
              onClick={() => { setActive(i); setPaused(true); if (phase !== "done") { setPhase("done"); setTyped(PROMPT.length); setMounted(ORDER.length); assemble(); } }}
              className={`rounded-full px-3.5 py-1.5 font-fun text-[14px] font-semibold transition ${on ? "bg-candy-500 text-white shadow-[0_3px_0_0_#C50DBF]" : "bg-candy-50 text-ink/70 hover:bg-candy-100"}`}>
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
