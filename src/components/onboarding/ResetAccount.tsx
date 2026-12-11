"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plane } from "@/components/landing/Plane";

/**
 * Start over: signs out and clears everything Emolu keeps in this browser (onboarding answers,
 * brand, emails, copied section), then goes to sign-up. Only this browser's data is affected.
 */
export function ResetAccount() {
  const router = useRouter();
  const [done, setDone] = useState(false);
  useEffect(() => {
    (async () => {
      try {
        const keys = Object.keys(localStorage).filter((k) => k.startsWith("aed."));
        for (const k of keys) localStorage.removeItem(k);
        await fetch("/api/auth/logout", { method: "POST" });
      } catch {
        // Nothing to clear, or storage blocked: carry on to sign-up.
      }
      setDone(true);
      setTimeout(() => router.replace("/signup"), 1200);
    })();
  }, [router]);
  return (
    <div className="grid min-h-full place-items-center bg-[linear-gradient(180deg,#FFF4FE_0%,#FFFFFF_60%,#F1FDFF_100%)] px-5 text-center text-ink">
      <div className="ob-step">
        <Plane size={64} className="bob mx-auto -scale-x-100" />
        <h1 className="mt-6 font-fun text-[30px] font-semibold">{done ? "All cleared. Fresh start!" : "Clearing your data…"}</h1>
        <p className="mt-2 text-[16px] text-ink/60">{done ? "Taking you to sign-up." : "Signing you out and removing your saved brand and emails from this browser."}</p>
      </div>
    </div>
  );
}
