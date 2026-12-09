"use client";

import { useEffect, useState } from "react";

/** Types the hero prompt out once, like someone writing it. */
export function TypedPrompt({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    // With reduced motion the whole prompt appears in one step.
    const step = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? text.length : 1;
    let i = 0;
    const id = setInterval(() => { i += step; setN(i); if (i >= text.length) clearInterval(id); }, 28);
    return () => clearInterval(id);
  }, [text]);
  return (
    <span>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{text.slice(0, n)}<span className="ml-px inline-block h-[1.05em] w-[2px] translate-y-[2px] animate-pulse bg-brand-500" /></span>
    </span>
  );
}
